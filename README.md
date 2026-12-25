# Document Analyzer - Frontend (React 19 Client, v1.6.1)

> **Frontend UI only.** To launch the full app (backend + MongoDB + frontend), **START HERE:** https://github.com/marberries/DocAnalyzerMERN

---

## Quick Start (Full Stack via Docker Compose)

Clone **both repositories into the same parent folder**, then run Docker Compose from `DocAnalyzerMERN`:

```bash
mkdir docanalyzer && cd docanalyzer
git clone https://github.com/marberries/DocAnalyzerMERN.git
git clone https://github.com/marberries/DocAnalyzerClient.git
cd DocAnalyzerMERN
docker compose up -d --build
```

Open http://localhost:3000 once containers are healthy (`docker compose ps`).

### Optional: Enable Live Gemini AI

Without an API key, the app runs with built-in local analysis (`aiAnalyzed: false`).
To enable live Gemini AI, get a free key from Google AI Studio (https://aistudio.google.com) and run from `DocAnalyzerMERN`:

```bash
GEMINI_API_KEY="YOUR_GEMINI_API_KEY" docker compose up -d --build
```

(Or set `GEMINI_API_KEY=...` inside `DocAnalyzerMERN/.env`. Never put API keys in `DocAnalyzerClient`.)

Verify at http://localhost:3000/api/health?checkAi=true (look for `"aiKeyValid":true`).

---

## Local Development (Without Docker)

Requires Node.js 22 (`.nvmrc`) and the backend API on http://localhost:5001. `.npmrc` sets `legacy-peer-deps=true` for the current dependency tree.

- `npm ci` - Install dependencies
- `npm start` - Start Vite on http://localhost:5173
- `npx eslint src` - Run ESLint
- `npm test` - Run Vitest once
- `npm run build` - Build the production bundle

The Vite development server proxies `/api/` and `/uploads/` to port 5001 through `vite.config.*`. `src/setupProxy.js` is a leftover CRA file and is not used by Vite.

In Docker, the app is built via multi-stage `node:22-alpine` -> `nginx:alpine` and `nginx.conf` proxies `/api/` and `/uploads/` (`client_max_body_size 30m`).
