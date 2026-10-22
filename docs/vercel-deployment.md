# Deploy AeroSafety to Vercel

The React frontend is built with Vite and served from `dist/`. All `/api/*`
requests are routed to `api/index.ts`, which exports the shared Express app in
`src/server/app.ts`. Browser requests stay on the same origin, so no separate
API URL or CORS configuration is needed.

## Project settings

1. Import this repository into Vercel and use the repository root as the Root Directory.
2. Use **Vite** as the Framework Preset and **Node.js 22.x** as the runtime.
3. Keep the settings supplied by `vercel.json`:
   - Install command: `npm ci`
   - Build command: `npm run build`
   - Output directory: `dist`
4. Add `GEMINI_API_KEY` in Settings > Environment Variables for Production and,
   if needed, Preview and Development. Optional overrides are listed in `.env.example`.
5. Deploy. Redeploy after changing environment variables.

Vercel serves static assets and invokes the API function directly; it does not run
`npm start` or use the Dockerfile. Do not set `PORT` on Vercel or prefix secrets
with `VITE_`, which exposes values to the browser bundle.

## Verify a deployment

- Open `/`: the AeroSafety interface should load.
- Open `/api/health`: expect `{"status":"ok"}`. This checks the function without contacting external services.
- Open `/api/dataset/info`: expect dataset metadata; this checks the upstream dataset service.
- Open `/api/records/rows?limit=1&scope=train`: expect one report.
- Send a chat message in the interface to verify Gemini credentials and model access.
- Open `/api/does-not-exist`: expect a JSON 404 rather than the frontend HTML.
- Refresh a frontend URL such as `/explorer`: the SPA should still load.

## Local checks

Use Node.js 22 (22.12 or newer), then run:

```sh
npm ci
npm run lint
npm test
npm run build
npm start
```

`npm start` serves the built frontend and API on port 3000. For development,
copy `.env.example` to `.env`, set your key, and use `npm run dev` for Vite HMR.
`npm run preview` only previews static frontend output; use `npm start` to test the API too.

## Runtime behavior

- The API function has a 300-second maximum duration for multi-step Gemini tool calls.
  Enable Fluid compute in the project. Slow upstream calls can still exceed that budget.
- Dataset metadata is cached only in each warm function instance. Cold starts fetch it
  again; no background warm-up runs at import time and no persistent filesystem is needed.
- The chat model is the existing `gemini-3.8-flash` setting in `src/server/agent.ts`.
  The deployment smoke check must verify that this model is available to your API key.
- `.vercelignore` excludes local environment files from CLI uploads. Keep actual keys
  in Vercel settings and keep only `.env.example` under version control.
  This repository previously tracked `.env`; rotate any real credentials from that
  file before deployment because removing it from tracking does not erase Git history.

References: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite),
[Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js), and
[function duration](https://vercel.com/docs/functions/configuring-functions/duration).
