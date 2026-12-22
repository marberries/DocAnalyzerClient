# ADR 0003: Keep legacy-peer-deps Enabled in .npmrc

- **Status:** Accepted
- **Context:** `react-scripts` brings older peer dependency ranges that can fail strict `npm ci` runs under newer npm versions.
- **Decision:** Track `legacy-peer-deps=true` in the repository `.npmrc`.
- **Consequences:** Deterministic installs locally and in GitHub Actions without manual CLI flags.
