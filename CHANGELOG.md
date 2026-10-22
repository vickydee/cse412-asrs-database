# Changelog

## [Unreleased] - 2026-10-22

### Added

- Vercel configuration for a Vite frontend and a shared Node.js API function,
  with API rewrites, SPA fallback, and a 300-second function duration.
- `api/index.ts` as the Vercel function entry point and `/api/health` for deployment checks.
- `.env.example`, `.nvmrc`, and `.vercelignore` for environment setup and deployment hygiene.
- A Vercel deployment guide and API smoke tests that do not require external credentials.
- `package-lock.json` for reproducible dependency installation with `npm ci`.

### Changed

- Extracted API routes from `server.ts` into `src/server/app.ts`; moved local startup
  to `scripts/server.ts` so importing the Vercel function starts no listener or Vite server.
- Load local environment variables before evaluating dataset configuration and load Vite
  only for development. Removed startup-only dataset warm-up.
- Made `npm start` consistently serve the production build on Windows and Unix,
  selected Node.js 22, and kept the TypeScript runner available for standalone production.
- Return JSON 404 responses for unknown API paths instead of falling through to the SPA.
- Renamed `Dockerfile.vercel` to `Dockerfile` for optional container hosting and fixed
  its Node version, port, source paths, and nonexistent `server.js` startup target.
- Excluded Vercel local state and environment files from container build context.
- Removed the Unix-only cleanup command for obsolete build targets.
- Removed the unused direct esbuild pin that conflicted with Vite 8's peer dependency.

### Security

- Removed `.env` from Git tracking while preserving the local file; future commits use
  `.env.example` for configuration guidance. Previously committed credentials remain
  in Git history and should be rotated.
