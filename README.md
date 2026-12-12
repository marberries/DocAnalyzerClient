# DocAnalyzerClient — React Full-Stack Document Analysis Interface

[![Client CI](https://github.com/marberries/DocAnalyzerClient/actions/workflows/ci.yml/badge.svg)](https://github.com/marberries/DocAnalyzerClient/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)
![Axios](https://img.shields.io/badge/Axios-1.x-5A29E4?logo=axios&logoColor=white)
![Proxy](https://img.shields.io/badge/API%20Proxy-localhost%3A5001-1d4ed8)
![Release](https://img.shields.io/badge/Release-v1.1.0-blue)

A **React 19** web application for uploading, analyzing, searching, and managing documents with AI-generated metadata. Designed to work alongside the **[marberries/DocAnalyzerMERN](https://github.com/marberries/DocAnalyzerMERN)** REST API backend.

---

## Core Capabilities

- **Real-Time Service Telemetry:** Top status bar monitors backend availability (`Backend :5001 Online`), MongoDB connectivity (`DB: connected`), Gemini API key readiness (`AI: ready`), and live archive counts.
- **Dual Upload Workflows (`Step 1 · Input Document`):**
  - **Single File Mode:** Upload individual documents (`PDF`, `DOCX`, `TXT`, `MD`, `CSV`, `JSON`, `PNG`, `JPG`, `JPEG`) with upload progress tracking.
  - **Multiple Files Mode:** Batch-upload up to **20 documents** under a custom collection title with client-side extension and file-count validation.
- **Interactive Analysis Spotlight (`Step 2 · Analysis Output`):**
  - Displays word count, file size, extracted keyword count, and processing timestamp.
  - Renders an English **Executive Summary**, bulleted **Key Takeaways**, clickable keyword filter tags, and a scrollable **Extracted Document Text** viewer.
  - Supports one-click **Re-analyze with AI** (`POST /api/reanalyze/:id`) and direct file download (`Download / Open Original`).
- **Searchable Document Registry (`Step 3 · Indexed Archive`):**
  - **Single Documents Tab:** Instant search across filenames, summaries, and tags, combined with one-click category filtering (`Legal / Contract`, `Financial Report`, `Academic / Research`, `Technical Documentation`, `General Document`).
  - **Batch Collections Tab:** Displays aggregated `batchSummary` insights, nested file tables, and full batch deletion (`Delete Batch`).

---

## Client-Server Architecture

```mermaid
flowchart LR
    Browser["Browser (:3000)"] --> ReactApp["React 19 UI (App.js)"]
    ReactApp -->|Axios /api/*| Proxy["setupProxy.js\n(http-proxy-middleware)"]
    ReactApp -->|Download /uploads/*| Proxy
    Proxy -->|HTTP :5001| ExpressAPI["DocAnalyzerMERN Express API"]
    ExpressAPI --> Gemini["Google Gemini AI"]
    ExpressAPI --> Mongo[("MongoDB")]
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **UI Framework** | React `19.3`, React DOM `19.3`, Create React App (`react-scripts 5.0.1`) |
| **HTTP & Proxying** | `axios`, `http-proxy-middleware` (`/api` and `/uploads` -> `http://localhost:5001`) |
| **Progress Visualization** | `react-circular-progressbar` |
| **Testing & CI** | Jest, `@testing-library/react`, `@testing-library/jest-dom`, GitHub Actions |

---

## Project Structure

```text
DocAnalyzerClient/
├── .github/workflows/ci.yml        # Automated Jest test and production build workflow
├── docs/
│   └── USER_GUIDE.md               # Step-by-step launch and interface workflow guide
├── public/                         # Static assets and HTML entry template
├── src/
│   ├── data/api.js                 # Axios HTTP client layer for all /api/* endpoints
│   ├── screens/FileUploadScreen.js # Single and batch upload panel with validation
│   ├── App.js                      # Main application state, Spotlight, and archive views
│   ├── App.css                     # Responsive dashboard layout and styling
│   ├── App.test.js                 # Component tests for search and batch collections
│   ├── setupProxy.js               # Development proxy forwarding to localhost:5001
│   └── index.js                    # React root entry point
├── CHANGELOG.md                    # Release version history
└── package.json                    # Dependencies and npm scripts
```

---

## Quick Start

Ensure the **[DocAnalyzerMERN](https://github.com/marberries/DocAnalyzerMERN)** backend server is running on port `5001` before starting the client.

### 1. Clone and Install Dependencies

```bash
git clone [https://github.com/marberries/DocAnalyzerClient.git](https://github.com/marberries/DocAnalyzerClient.git)
cd DocAnalyzerClient
npm install
```

### 2. Start the Development Server

```bash
npm start
```

Open `http://localhost:3000` in a browser. Requests to `/api/*` and `/uploads/*` are proxied automatically to `http://localhost:5001`.

### 3. Run Tests & Production Build

```bash
# Run automated component tests in CI mode
CI=true npm test

# Build optimized production bundle into build/
npm run build
```

---

## User Guide

Step-by-step startup and interface workflow instructions are available in [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

## v1.2.0 Highlights

- **Drag-and-Drop Upload:** Single and batch drop zones support native file drag-and-drop alongside file picker browsing.
- **Compact Archive & On-Demand Text:** Fetches lightweight archive metadata via `GET /api/getSingleFiles?compact=true` and loads full `extractedText` via `GET /api/singleFile/:id` on selection.
- **Productivity Controls:** One-click `Copy Text` button with confirmation state, `/` keyboard shortcut to focus search, and secondary outline styling for `Re-analyze with AI` on verified documents.
