# Frontend Architecture

## Overview

`DocAnalyzerClient` is a React single-page application communicating with `DocAnalyzerMERN` over relative `/api` paths.

## Key Files

- `src/App.js` — main workspace state, upload coordination, spotlight analysis view, archive list, and export actions.
- `src/App.css` — layout and component styling, including search highlights and toast notifications.
- `src/data/api.js` — Axios API client wrappers for backend endpoints.
- `src/setupProxy.js` — local dev proxy forwarding `/api` and `/uploads` to `http://localhost:5001`.
- `src/utils/` — active client helpers (`downloadHelper.js`, `textMetrics.js`).
- `src/App.test.js` — React Testing Library integration tests with mocked API calls.
