# ADR 0001: Semantic Testing Library Queries

- **Status:** Accepted
- **Context:** Direct DOM queries like `document.querySelector` trigger `testing-library/no-node-access` under strict ESLint CI checks.
- **Decision:** Require Testing Library queries (`getByRole`, `getByLabelText`, `getAllByText`) in `src/App.test.js` rather than suppressing lint rules.
- **Consequences:** Tests reflect real user-visible behavior and stay green under `npx eslint src`.
