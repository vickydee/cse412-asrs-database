// Vercel invokes Express directly. Never start a listener or Vite in this entry point.
import app from '../src/server/app.js';

export default app;
