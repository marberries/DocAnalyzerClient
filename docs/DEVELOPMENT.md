# Development Guide

## Environment

- Node.js `22` (see `.nvmrc`)
- `.npmrc` sets `legacy-peer-deps=true` for React Scripts dependency compatibility.

## API Proxy

In local development, `src/setupProxy.js` forwards `/api` and `/uploads` requests to `http://localhost:5001`.
If you need a custom backend base URL, copy `.env.example` and configure `REACT_APP_API_URL`.

## Security Reminder

Values prefixed with `REACT_APP_` are embedded into the browser bundle at build time. Never put private API keys or database credentials in frontend environment variables.
