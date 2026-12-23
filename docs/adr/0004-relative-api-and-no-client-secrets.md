# ADR 0004: Relative API Calls and Zero Client-Side Secrets

- **Status:** Accepted
- **Context:** Variables prefixed with `REACT_APP_` are statically embedded into public browser bundles by `react-scripts`.
- **Decision:** Keep API calls relative to `/api/` (proxied by `src/setupProxy.js` in dev and `nginx.conf` in Docker) and prohibit storing private keys, tokens, or database URIs in client configuration.
- **Consequences:** Credentials stay exclusively on the backend, and the compiled `build/` bundle remains portable across environments.
