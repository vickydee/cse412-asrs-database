// Load local configuration before evaluating modules that read environment variables.
import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'node:url';
import app from '../src/server/app.js';

async function startServer() {
  const isProduction = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
  const distDir = fileURLToPath(new URL('../dist/', import.meta.url));

  if (isProduction) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => res.sendFile('index.html', { root: distDir }));
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`[AeroSafety] Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server boot error:', err);
  process.exit(1);
});
