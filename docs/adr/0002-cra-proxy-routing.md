# ADR 0002: Dev Proxy and Relative API Paths

- **Status:** Accepted
- **Context:** Hardcoding localhost ports in client code breaks Docker Compose and reverse-proxy deployments.
- **Decision:** Route `/api` and `/uploads` via `src/setupProxy.js` in development and reverse-proxy rules in production, keeping client calls relative.
- **Consequences:** One build works across local dev and containerized environments without rebuilding for port changes.
