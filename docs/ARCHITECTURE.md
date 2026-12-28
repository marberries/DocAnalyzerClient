# Frontend Architecture

## Overview

`DocAnalyzerClient` is a React single-page application built with Vite. It communicates with `DocAnalyzerMERN` through relative `/api` requests and receives uploaded source-file links through `/uploads`.

## Responsibilities

- `src/App.jsx` coordinates workspace state, selected document details, filters, exports, and upload callbacks.
- `src/screens/FileUploadScreen.jsx` presents single-file and batch upload flows.
- `src/data/api.js` contains Axios request wrappers for the backend contract.
- `src/utils/documentAnalysis.jsx` contains pure analysis presentation helpers, including coverage and structure summaries.
- `src/utils/` contains reusable text and download helpers.
- `src/styles/` divides base, workspace, panel, and finishing styles, imported by the application stylesheet entry.
- `src/App.test.jsx` and utility tests use Vitest with React Testing Library.

## Build and verification

Vite provides the development server and production build. Vitest runs the test suite. `npm run verify` runs ESLint, tests, and the production build. The current local migration is visible in the working tree; the current branch commit history does not yet include it.
