# Document Analyzer — React Client (v1.4.6)

Frontend workspace for the **Document Analyzer** application.

## Workspace Structure
1. **Upload Document (Left Panel):** Switch between `Single` and `Batch` upload modes.
2. **Result Spotlight (Top Right):** Displays active document metadata, summary, key takeaways, keywords, and extracted text (defaulting to clean `Medium` depth, with `Minimal` and `Deep` toggles).
3. **Documents & Batches Archive (Bottom Right):** Search, sort, filter by category, switch active documents, or delete records.

## Scripts
- `npm start` — Run development server
- `CI=true npm test -- --watchAll=false` — Run Jest component test suite
- `CI=true npm run build` — Build production bundle

## v1.6.0 Updates
- In-text search highlighting and match counter
- One-click `.MD` report export & Lexical Diversity % KPI
- Bulk archive clearing (`DELETE /api/clearAll`) & PII redaction
