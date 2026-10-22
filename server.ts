import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import {
  getDatasetMetadata,
  searchRecords,
  filterRecords,
  getRows,
  getReportByACN,
  HF_DATASET,
  HF_CONFIG,
  DEFAULT_SCOPE,
} from './src/server/hfClient.js';
import { runAgentConversation } from './src/server/agent.js';

dotenv.config();

const app = express();
app.use(express.json());

// Log incoming API calls
app.use('/api', (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// Endpoint: Dataset Metadata & Health
app.get('/api/dataset/info', async (req: Request, res: Response) => {
  try {
    const force = req.query.force === 'true';
    const metadata = await getDatasetMetadata(force);
    res.json(metadata);
  } catch (err: any) {
    res.status(500).json({
      error: 'Failed to retrieve dataset metadata',
      message: err.message || String(err),
      dataset: HF_DATASET,
      config: HF_CONFIG,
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
    const status = err.message?.includes('HTTP 400') ? 400 : 500;
    res.status(status).json({
      error: 'Search operation failed',
      message: err.message || String(err),
    });
  }
});

// Endpoint: Exact-match Filter
app.get('/api/records/filter', async (req: Request, res: Response) => {
  try {
    const where = String(req.query.where || '');
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 10;
    const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : 0;
    const scope = String(req.query.scope || DEFAULT_SCOPE);

    if (!where.trim()) {
      res.status(400).json({ error: 'Filter predicate parameter (where) is required.' });
      return;
    }

    const result = await filterRecords(where, limit, offset, scope);
    res.json(result);
  } catch (err: any) {
    const status = err.message?.includes('Invalid predicate') || err.message?.includes('HTTP 400') ? 400 : 500;
    res.status(status).json({
      error: 'Filter operation failed',
      message: err.message || String(err),
    });
  }
});

// Endpoint: Sequential Row Sampling / Browsing
app.get('/api/records/rows', async (req: Request, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 10;
    const offset = req.query.offset ? parseInt(String(req.query.offset), 10) : 0;
    const scope = String(req.query.scope || 'train');

    const result = await getRows(limit, offset, scope);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({
      error: 'Failed to retrieve rows',
      message: err.message || String(err),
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
    res.status(500).json({
      error: 'Failed to lookup report by ACN',
      message: err.message || String(err),
    });
  }
});

// Endpoint: Interactive Agent Chat
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { message, scope = DEFAULT_SCOPE, history = [] } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message content is required.' });
      return;
    }

    const response = await runAgentConversation(message, scope, history);
    res.json(response);
  } catch (err: any) {
    console.error('[Chat Error]:', err);
    res.status(500).json({
      error: 'Agent conversation failed',
      message: err.message || String(err),
    });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  const rootDir = process.cwd();

  if (isProduction) {
    app.use(express.static(path.resolve(rootDir, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(rootDir, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = parseInt(process.env.PORT || '3000', 10);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AeroSafety] Server listening on http://0.0.0.0:${PORT}`);
    // Pre-cache dataset metadata on boot
    getDatasetMetadata().then((meta) => {
      console.log(`[NASA ASRS Database] Source: ${meta.dataset}, splits: [${meta.splits.join(', ')}], total rows: ${meta.totalRows}`);
    }).catch((err) => {
      console.warn(`[NASA ASRS Database] Initial metadata warm-up: ${err.message}`);
    });
  });
}

startServer().catch((err) => {
  console.error('Fatal server boot error:', err);
  process.exit(1);
});
