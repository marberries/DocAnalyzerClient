# Frontend Development Process

## Current architecture

The client is a React 19 single-page application built with Vite. `src/App.jsx` coordinates the document workspace and `src/screens/FileUploadScreen.jsx` handles upload workflows. API calls are grouped in `src/data/api.js`; analytical and download helpers live under `src/utils/`; styles are split into functional modules under `src/styles/`. The Vite migration is present in the local working tree and has not been committed in the currently checked-out feature branch.

## Instructor feedback addressed

The v1.7 branch work extracted analytical helpers from the main app, divided the large stylesheet, replaced the misleading “Byte-exact” UI wording with explicit original, normalized, and AI-analyzed character metrics, and removed artificial coverage floors. Commit `585470b` moves the app entry point and build/test tooling from Create React App to Vite/Vitest. Commit `7b5cfe0` extracts content-layer, warning, and coverage presentation into `DocumentIntegrityPanel.jsx`. Commit `696ae47` tracks the Vite root `index.html` required for clean checkouts and production builds.

## AI-assisted development transparency

Google Gemini is the application's runtime document-analysis provider. ChatGPT supported technical discussion, design exploration, error explanations, and development assistance. Codex supported codebase inspection, refactoring, regression-test work, and verification for this delivery. The human project owner set goals and requirements, made product decisions, and is responsible for review and acceptance. Git does not provide a reliable line-by-line human/AI authorship record, so no finer attribution is claimed.

## Current verification snapshot

For this delivery, ESLint completed successfully, Vitest passed 24/24 tests, and `vite build` produced the production bundle. The backend verification and dependency-audit results are documented in the project technical report. These results were run against the current local working tree.

## Limits of the available history

The checked-out feature branch includes the v1.7 modular refactor, the Vite migration, and the integrity-panel extraction, all dated 2026-12-25. Earlier project chronology and individual authorship cannot be established from the checked-in history available in this repository. Historical test counts in previous notes are not current verification results.
