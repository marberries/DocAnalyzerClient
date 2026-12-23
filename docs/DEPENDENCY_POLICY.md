# Dependency & Dependabot Policy

## Upgrading Safely

- Always verify Dependabot pull requests against `npx eslint src`, `CI=true npm test -- --watchAll=false`, and `CI=true npm run build`.
- Avoid running `npm audit fix --force` blindly: `react-scripts@5` constrains several transitive packages and forced major bumps can break builds.
- Keep `.npmrc` with `legacy-peer-deps=true` for reproducible `npm ci` runs.

## Known Caution: `http-proxy-middleware`

- Do **not** auto-merge major upgrades of `http-proxy-middleware` (e.g., `2.x` -> `4.x`) without updating and manually testing `src/setupProxy.js` under `npm start`, because middleware APIs changed across major versions.
- Patch/minor upgrades to `@testing-library/jest-dom` can be merged after verifying tests pass in CI.
