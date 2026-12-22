# Deployment Guide

## Production Build

```bash
npx eslint src
CI=true npm test -- --watchAll=false
CI=true npm run build
```

The compiled static assets are written to `build/`.

## Reverse Proxy Routing

When serving the built app behind Nginx or Docker Compose, proxy `/api` and `/uploads` to the backend container/service so the client can use relative API URLs without embedding environment-specific secrets.
