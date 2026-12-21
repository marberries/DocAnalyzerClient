# Changelog

All notable changes to the React frontend client are documented in this file.

## [1.6.1] - 2026-12-21

### Changed
- Upgraded Client CI workflow to Node.js 22 and added explicit `npx eslint src` step before tests and production build.
- Synced client release version and changelog with `DocAnalyzerMERN` `v1.6.1`.

## [1.2.0] - 2026-12-12

### Added
- Drag-and-drop file upload zones for single and batch document modes.
- On-demand full-text fetching (`GET /api/singleFile/:id`) paired with compact archive listing (`?compact=true`).
- One-click `Copy Text` action with confirmation state and `/` search shortcut.

### Changed
- Styled `Re-analyze with AI` as a secondary outline button for already AI-verified documents.
- Hid the idle 0% progress circle until an upload begins and made the workflow guide collapsible.

## [1.1.0] - 2026-12-11

### Added
- Batch collection deletion (`deleteMultipleFile`) and display of `batchSummary` cards in the UI.
- API client methods for repository analytics (`getStats`) and filtered document queries.
- Automated component tests covering search filtering and batch management (`CI=true npm test`).
- GitHub Actions CI workflow verifying tests and production builds (`npm run build`).

### Fixed
- Restricted file input extensions via `accept` attribute to supported document and image formats.
- Added client-side validation enforcing the 20-file maximum limit per batch upload.
