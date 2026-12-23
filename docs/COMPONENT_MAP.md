# Frontend Component & Module Map

Logical responsibilities currently hosted inside `src/App.js` (useful baseline for future component extraction):

| Section | Responsibility | Backing Module |
| --- | --- | --- |
| Upload controls | Single and batch multipart uploads with progress state | `src/data/api.js` |
| Spotlight view | Summary, takeaways, keywords, and contextual metric cards | `src/utils/textMetrics.js` |
| Integrity & chunks | Coverage counts, source layer label, and multi-chunk excerpts | `src/App.js` |
| Archive & search | Category/text filtering, `/` and `Escape` shortcuts, match highlights | `src/App.js` |
| Exports | Markdown quick download and DOCX/PDF/XLSX/CSV/JSON exports | `src/utils/downloadHelper.js`, `src/data/api.js` |
| Batch collections | Grouped archive view, shared keywords, and batch export | `src/data/api.js` |
| Destructive guards | Inline two-step `Clear All` confirmation and toast feedback | `src/data/api.js` |
