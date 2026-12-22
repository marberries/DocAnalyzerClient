# Troubleshooting

## Peer Dependency Errors on npm install

The repository includes `.npmrc` with `legacy-peer-deps=true` for React Scripts compatibility. Run `npm ci` or `npm install` from the repo root so `.npmrc` is honored.

## ESLint testing-library/no-node-access

Avoid `document.querySelector`, `.parentElement`, or `.closest()` in tests. Use semantic Testing Library queries such as `screen.getByRole`, `getByLabelText`, or `getAllByText(..., { selector })`.

## API Proxy Connection Errors

In local development, `src/setupProxy.js` targets `http://localhost:5001`. Ensure `DocAnalyzerMERN` is running before opening the UI.
