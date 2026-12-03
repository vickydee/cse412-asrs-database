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
4. Add `DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_BASE_URL` and `RC_LLM_MODEL` in Settings > Environment Variables for Production and,
   if needed, Preview and Development. Optional overrides are listed in `.env.example`.
5. Deploy. Redeploy after changing environment variables.

Vercel serves static assets and invokes the API function directly; it does not run
`npm start` or use the Dockerfile. Do not set `PORT` on Vercel or prefix secrets
with `VITE_`, which exposes values to the browser bundle.

## Verify a deployment

- Open `/`: the AeroSafety interface should load.
- Open `/api/health`: expect `{"status":"ok"}`. This checks the function without contacting external services.
- Open `/api/dataset/info`: expect dataset metadata; this checks the Neon connection.
- Open `/api/records/rows?limit=1`: expect one report from the full collection.
- Send a chat message in the interface to verify ASU RC credentials and model access.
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
copy `.env.example` to `.env`, set your Neon and RC credentials, and use `npm run dev` for Vite HMR.
`npm run preview` only previews static frontend output; use `npm start` to test the API too.

## Runtime behavior

- The API function has a 300-second maximum duration for multi-step ASU RC tool calls.
  Enable Fluid compute in the project. Slow upstream calls can still exceed that budget.
- Dataset metadata is read from Neon. The server initializes database connections on demand.
- The chat model is selected by `RC_LLM_MODEL`. Verify that the model supports function calling.
- `.vercelignore` excludes local environment files from CLI uploads. Keep actual keys
  in Vercel settings and keep only `.env.example` under version control.
  This repository previously tracked `.env`; rotate any real credentials from that
  file before deployment because removing it from tracking does not erase Git history.

References: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite),
[Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js), and
[function duration](https://vercel.com/docs/functions/configuring-functions/duration).

## Neon and ASU RC settings

Use a Neon connection string for the populated ASRS database branch. The Add Report,
Edit report, and Delete report controls require write privileges on that same database.
If `DATABASE_URL` already uses the table-owning role, no environment change is needed.
For a separate application role, substitute its name for `asrs_app` below. Run these
grants as the table owner; no table migration is required for the supplied `schema2.sql`.

```sql
GRANT USAGE ON SCHEMA asrs, asrs_erd TO asrs_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON asrs.source_report,
  asrs_erd.report, asrs_erd.event, asrs_erd.place, asrs_erd.environment,
  asrs_erd.aircraft, asrs_erd.report_narrative, asrs_erd.event_anomaly,
  asrs_erd.report_contributing_factor, asrs_erd.contributing_factor TO asrs_app;
GRANT USAGE, SELECT ON SEQUENCE asrs_erd.event_event_id_seq,
  asrs_erd.contributing_factor_factor_id_seq TO asrs_app;
```

Editing is intentionally public: anyone who can open this app can create, update,
or delete reports. Deletes require confirmation in the UI. The chat agent retains
read-only tools. Writes use the existing Neon driver with a request-scoped transaction;
the connection closes before the API responds. See the [driver documentation](https://github.com/neondatabase/serverless).

Test writes with a new disposable report number: create it in Add Report, find it
with filters, edit its details, then delete that test report. Do not use an imported
report for the deletion smoke test. Dataset counts and visible result cards refresh
after successful writes.

Set `OPENAI_BASE_URL=https://openai.rc.asu.edu/v1` and choose an exact Voyager ID
with function calling for `RC_LLM_MODEL`. Keep the RC key and Neon URL on the server.
After redeploying, open `/api/records/acn/1574675` and check for the original synopsis
and narratives. In chat, ask for the top five primary problems in California and
check that the `countReportsByPrimaryProblem` tool runs.

## Remove obsolete configuration after migration

Keep `DATABASE_URL`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, and `RC_LLM_MODEL` for
the current Vercel deployment. `OPENAI_API_KEY` is the ASU RC credential even
though its name includes OpenAI. `OPENAI_BASE_URL` and `RC_LLM_MODEL` are settings,
not secrets. Local or container hosting can also use `PORT` and `NODE_ENV`.

The current code no longer reads `GEMINI_API_KEY`, `HF_TOKEN`, `HF_DATASET`,
`HF_CONFIG`, `HF_SPLIT`, `APP_URL`, or `DISABLE_HMR`. Remove those entries from
this project's environment settings and local `.env` after verifying the new
deployment. Keep integration-managed variables unless you have checked whether
the integration needs them. Environment changes apply to new deployments.

Deleting an environment variable does not revoke its credential. Revoke an unused
Gemini or Hugging Face key at its provider only after checking that other apps do
not need it. Older versions of this app may still need the old credentials for a
rollback. If a real credential was committed in the previously tracked `.env`,
revoke or rotate it; deleting the file does not remove it from Git history.

Hugging Face was the original import source. Runtime report queries read Neon
PostgreSQL and do not require a Hugging Face token. The Dockerfile and container instructions remain an
optional way to run the current app and are not part of the retired integration.
