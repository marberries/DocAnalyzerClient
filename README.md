# Document Analyzer — React Client (v1.6.0)

Frontend workspace for the **Document Analyzer** application.

## Workspace Structure
1. **Upload Document (Left Panel):** Switch between `Single` and `Batch` upload modes.
2. **Result Spotlight (Top Right):** Displays active document metadata, summary, key takeaways, keywords, Lexical Diversity %, PII redaction, `.MD` report export, and extracted text (`Minimal` / `Medium` / `Deep` depth toggles).
3. **Documents & Batches Archive (Bottom Right):** Search with in-text highlighting and match counter, sort, filter by category, switch active documents, delete individual records, or clear the workspace with two-step confirmation.

## Highlights (v1.6.0)
- Relative `/api/` requests (proxied via `setupProxy.js` in development and `nginx.conf` in Docker)
- Non-blocking toast notifications instead of browser `alert()` dialogs
- Guarded bulk archive clearing (`DELETE /api/clearAll`) and PII redaction integration
- Multi-stage Docker build (`node:22-alpine` → `nginx:alpine`) with `/api/` and `/uploads/` reverse proxy (`client_max_body_size 30m`)

## Local Development
Requires Node.js and the backend API running on `http://localhost:5001`. Note that `.npmrc` sets `legacy-peer-deps=true`.

- `npm start` — Run development server
- `CI=true npm test -- --watchAll=false` — Run Jest test suite
- `CI=true npm run build` — Build production bundle

## Running with Docker
Build and run the full stack from the sibling `DocAnalyzerMERN` directory:

```bash
cd ../DocAnalyzerMERN
docker compose up -d --build
```

The app will be available at `http://localhost:3000`.

## Demo Fixtures & MongoDB Verification

Ready-to-upload anonymized fixtures (`TXT`, `MD`, `JSON`, `CSV`) live in `../DocAnalyzerMERN/samples/`.

- Start the full stack from `DocAnalyzerMERN` with `docker compose up -d --build` and open `http://localhost:3000`.
- Inspect persisted records in `singlefiles` / `multiplefiles` via VS Code or Compass at `mongodb://127.0.0.1:27017/docanalyzer`.
- Run `npm run check-hygiene` alongside ESLint, tests, and production build before pushing.
