# Frontend API Client Contract

All calls in `src/data/api.js` use relative `/api/` paths so one production build works across local development and Docker Compose.

## Proxy Routing

- **Development (`npm start`):** `src/setupProxy.js` forwards `/api` and `/uploads` to `http://localhost:5001`.
- **Docker / Production:** `nginx.conf` proxies `/api/` and `/uploads/` to `http://backend:5001`.

## Core Functions

- `getSingleFiles` / `getSingleFileById` — compact archive listing and lazy full-text fetch.
- `getMultipleFiles` — batch collection listing.
- `singleFileUpload` / `multipleFilesUpload` — multipart uploads with progress callbacks.
- `reanalyzeSingleFile` — re-runs backend analysis on an existing record.
- `fetchDocumentAnalytics` / `redactDocumentText` — readability metrics and PII redaction.
- `exportSingleFile` / `exportMultipleFile` — blob downloads (DOCX, PDF, XLSX).
- `clearAllDocuments` — bulk archive clear (respects backend `DISABLE_CLEAR_ALL`).
