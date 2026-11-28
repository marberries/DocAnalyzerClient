# DocAnalyzer — Client

React 19 single-page application for the DocAnalyzer document analysis API.
The Express/MongoDB backend lives in a separate repository (`DocAnalyzerMERN`).

## Features

- Upload a single document or a batch under a collection name.
- Automatic text extraction, summary, topic category, keywords and key findings.
- Analysis view with word count, file size, processing date and extracted text.
- Archive with keyword search, category filter and batch collections.
- Re-run AI analysis for a stored document and delete documents.
- Upload progress indicator and a backend connection status pill.

## Requirements

- Node.js 20 or newer
- The DocAnalyzer server running on `http://localhost:5001`

## Setup

```bash
npm install
npm start          # http://localhost:3000
```

`src/setupProxy.js` forwards `/api` and `/uploads` to the backend on port 5001,
so no environment variables are needed for local development.

For a production build:

```bash
npm run build
```

## Structure

```
src/
  App.js                      layout, archive, search and filter
  screens/FileUploadScreen.js upload form and progress
  data/api.js                 axios calls to the REST API
  setupProxy.js               dev proxy to :5001
```

## Notes

- The backend stores originals in its `uploads/` folder and metadata in MongoDB
  Atlas; see the server repository for setup and environment variables.
- If the API is not running, the header shows "Backend Offline" and uploads
  return an error banner.

## Troubleshooting

- **Header shows `Backend Offline`** — the API is not running on port 5001, or
  the dev proxy in `src/setupProxy.js` cannot reach it.
- **Header shows `DB: disconnected`** — MongoDB Atlas is unreachable: the current
  IP is not whitelisted or the cluster is paused. Check `GET /api/health`.
- **Header shows `AI: key invalid`** — the Gemini key is missing or revoked;
  replace `GEMINI_API_KEY` in the server `.env` and restart the API.
- **`aiAnalyzed: false` in the result** — Gemini was overloaded or the free-tier
  daily quota is exhausted. The document is stored with a local summary; retry
  later with "Re-analyze with AI".
- **Upload fails with "File is too large"** — the API limit is 25 MB per file
  and 20 files per batch.
