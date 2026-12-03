import express, { type Request, type Response, type NextFunction } from 'express';
import {
  getDatasetMetadata,
  getFilterOptions,
  getReportDateBounds,
  searchRecords,
  filterRecords,
  getRows,
  getReportByACN,
  DATASET,
  DATASET_CONFIG,
  FILTER_NAMES,
  InvalidQuery,
  DEFAULT_SCOPE,
} from './neonClient.js';
import { runAgentConversation } from './agent.js';
import { describeChatError } from './chatErrors.js';
import { writeReport, ReportWriteError } from './reportWrites.js';

const app = express();
app.use(express.json({ limit: '1mb' }));

// This app is shared by Vercel and the local server; importing it has no startup side effects.
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Log incoming API calls
app.use('/api', (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// Endpoint: Dataset Metadata & Health
app.get('/api/dataset/info', async (_req: Request, res: Response) => {
  try {
    const metadata = await getDatasetMetadata();
    res.json(metadata);
  } catch (err: any) {
    res.status(500).json({
      error: 'Failed to retrieve dataset metadata',
      message: err instanceof InvalidQuery ? err.message : 'The server could not complete the request.',
      dataset: DATASET,
      config: DATASET_CONFIG,
    });
  }
});

// Endpoint: Full-text Search
app.get('/api/records/search', async (req: Request, res: Response) => {
  try {
    const query = String(req.query.query || '');
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 10;
    const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : 0;
    const scope = String(req.query.scope || DEFAULT_SCOPE);

    if (!query.trim()) {
      res.status(400).json({ error: 'Search query parameter (query) is required.' });
      return;
    }

    const result = await searchRecords(query, limit, offset, scope);
    res.json(result);
  } catch (err: any) {
    const status = err instanceof InvalidQuery ? 400 : 500;
    res.status(status).json({
      error: 'Search operation failed',
      message: err instanceof InvalidQuery ? err.message : 'The server could not complete the request.',
    });
  }
});

app.get('/api/records/date-bounds', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  try { res.json(await getReportDateBounds()); }
  catch { res.status(503).json({ error: 'Report date limits are unavailable. Please try again.' }); }
});

app.get('/api/records/filter-options', async (_req, res) => {
  try {
    res.json(await getFilterOptions());
  } catch {
    res.status(500).json({ error: 'Filter suggestions are unavailable. You can still enter values manually.' });
  }
});

// Endpoint: Guided filters (all supplied conditions must match).
app.get('/api/records/filter', async (req: Request, res: Response) => {
  try {
    const where = String(req.query.where || '');
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 10;
    const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : 0;
    const scope = String(req.query.scope || DEFAULT_SCOPE);

    const filters = Object.fromEntries(FILTER_NAMES.flatMap((name) =>
      typeof req.query[name] === 'string' ? [[name, req.query[name]]] : []));
    const result = await filterRecords(Object.keys(filters).length ? filters : where, limit, offset, scope);
    res.json(result);
  } catch (err: any) {
    const status = err instanceof InvalidQuery ? 400 : 500;
    res.status(status).json({
      error: 'Filter operation failed',
      message: err instanceof InvalidQuery ? err.message : 'The server could not complete the request.',
    });
  }
});

// Endpoint: Sequential Row Sampling / Browsing
app.get('/api/records/rows', async (req: Request, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 10;
    const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : 0;
    const scope = String(req.query.scope || DEFAULT_SCOPE);

    const result = await getRows(limit, offset, scope);
    res.json(result);
  } catch (err: any) {
    res.status(err instanceof InvalidQuery ? 400 : 500).json({
      error: 'Failed to retrieve rows',
      message: err instanceof InvalidQuery ? err.message : 'The server could not complete the request.',
    });
  }
});

// Endpoint: Lookup Report by ACN
app.get('/api/records/acn/:acn', async (req: Request, res: Response) => {
  try {
    const acn = req.params.acn;
    const scope = String(req.query.scope || DEFAULT_SCOPE);

    if (!acn || !/^\d+$/.test(acn)) {
      res.status(400).json({ error: 'ACN must be a valid digit string.' });
      return;
    }

    const result = await getReportByACN(acn, scope);
    res.json(result);
  } catch (err: any) {
    res.status(err instanceof InvalidQuery ? 400 : 500).json({
      error: 'Failed to lookup report by ACN',
      message: err instanceof InvalidQuery ? err.message : 'The server could not complete the request.',
    });
  }
});

// Public editing is intentional for this app. SQL credentials remain server-side.
for (const [method, path, action] of [
  ['post', '/api/records', 'create'],
  ['patch', '/api/records/acn/:acn', 'update'],
  ['delete', '/api/records/acn/:acn', 'delete'],
] as const) {
  app[method](path, async (req: Request, res: Response) => {
    try {
      if (!req.is('application/json')) {
        res.status(415).json({ error: 'Send report changes as application/json.' }); return;
      }
      const record = await writeReport({ action, acn: req.params.acn, fields: req.body?.fields, revision: req.body?.revision });
      res.status(action === 'create' ? 201 : 200).json(action === 'delete' ? { deleted: true, acn: req.params.acn } : { record });
    } catch (error) {
      const status = error instanceof ReportWriteError ? error.status : 500;
      res.status(status).json({ error: 'Report change failed', message: error instanceof ReportWriteError ? error.message : 'The report could not be changed. Please try again.' });
    }
  });
}

// Endpoint: Interactive Agent Chat
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { message, history = [] } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message content is required.' });
      return;
    }

    const response = await runAgentConversation(message, history);
    res.json(response);
  } catch (err: any) {
    const failure = describeChatError(err);
    console.error('[Chat Error]', failure.message);
    res.status(failure.status).json({
      error: 'Agent conversation failed',
      message: failure.message,
    });
  }
});

app.use((error: { type?: string }, _req: Request, res: Response, next: NextFunction) => {
  if (error.type === 'entity.too.large') { res.status(413).json({ error: 'The report is too large. Keep the request below 1 MB.' }); return; }
  if (error.type === 'entity.parse.failed') { res.status(400).json({ error: 'Send a valid JSON request.' }); return; }
  next(error);
});

// Unknown API URLs must not fall through to the frontend's HTML fallback.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

export default app;
