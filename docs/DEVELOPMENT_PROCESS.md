# Frontend Development Process

## Structure

The client is a React 19 single-page app built with Vite. `src/App.jsx` still coordinates the main workspace: document selection, filtering, comparison, and export actions. Upload flows are in `src/screens/FileUploadScreen.jsx`; the content-layer and coverage display is in `src/components/DocumentIntegrityPanel.jsx`. API requests are grouped in `src/data/api.js`. Reusable document analysis and download logic is under `src/utils/`, and `App.css` imports four purpose-grouped files from `src/styles/`.

This leaves `App.jsx` as a large orchestration component (1,313 lines at this snapshot). The utility and upload boundaries reduce some coupling, but the main workspace has not yet been split into smaller screen components. That is a known maintenance limit; no claim is made that the UI is fully decoupled.

## Changes and evidence

The `refactor/v1.7-modular` branch contains the helper and CSS split, the CRA-to-Vite migration, and `DocumentIntegrityPanel.jsx`. The Vite migration uses `npm start`, `npm test` (Vitest), and `npm run build`; the CI workflow runs those same commands after ESLint. The old CRA-only `--watchAll=false` argument was removed because Vitest rejects it.

The displayed content layers distinguish original extracted text, normalized text, AI-analyzed character counts, and generated summaries. Zero extracted characters do not display 100% coverage. `src/utils/documentAnalysis.test.js` and `src/utils/textMetrics.edge.test.js` cover the related presentation and edge cases.

## Tool use

The project owner supplied the course requirements and product direction and is responsible for review. ChatGPT supported technical discussion and development assistance. Codex inspected and changed the code, added regression coverage, and ran verification for this delivery. Google Gemini is the application's runtime analysis provider, not the coding assistant. Git records commits but does not support reliable line-by-line attribution.

## Verification snapshot

On 25 December 2026, `npm run verify` completed: ESLint passed, Vitest passed 24/24 tests, and the Vite production build succeeded. `npm audit --omit=dev` reported zero vulnerabilities. The frontend was also built and served in a disposable Docker acceptance stack; its Nginx `/api/health` proxy reached the test backend. GitHub Actions passed for frontend commit `f500b89`: push run `51824002014` and pull request run `51824006864`. Both runs reported a non-blocking Node.js 20 deprecation warning for `actions/checkout@v4` and `actions/setup-node@v4`.
