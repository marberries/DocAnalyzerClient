# Changelog

All notable changes to the React frontend client are documented in this file.

## [1.1.0] - 2026-12-11

### Added
- Batch collection deletion (`deleteMultipleFile`) and display of `batchSummary` cards in the UI.
- API client methods for repository analytics (`getStats`) and filtered document queries.
- Automated component tests covering search filtering and batch management (`CI=true npm test`).
- GitHub Actions CI workflow verifying tests and production builds (`npm run build`).

### Fixed
- Restricted file input extensions via `accept` attribute to supported document and image formats.
- Added client-side validation enforcing the 20-file maximum limit per batch upload.
