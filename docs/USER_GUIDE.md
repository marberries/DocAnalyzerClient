# DocAnalyzerClient User & Workflow Guide

## 1. Full-Stack Startup (Two Terminal Tabs)

1. **Terminal Tab 1 — Backend (`DocAnalyzerMERN`):**
   ```bash
   cd DocAnalyzerMERN
   npm start
   ```
   Confirm that `Server is listening on http://localhost:5001` and `Connected to MongoDB...` appear in the console.

2. **Terminal Tab 2 — Frontend (`DocAnalyzerClient`):**
   ```bash
   cd DocAnalyzerClient
   npm start
   ```
   Open `http://localhost:3000` and verify the three status indicators in the top-right header: `Backend :5001 Online`, `DB: connected`, and `AI: ready`.

---

## 2. Interface Workflow

### Step 1: Upload & Analyze
- **Single File:** Select a supported file (`.pdf`, `.docx`, `.txt`, `.md`, `.csv`, `.json`, `.png`, `.jpg`, `.jpeg`) up to 25 MB and click **Analyze Document**.
- **Multiple Files:** Enter a batch title in `Collection Name`, select between 1 and 20 files, and click **Analyze Batch**.

### Step 2: Analysis Output
- Newly analyzed documents appear automatically in the central Spotlight panel.
- Click **Re-analyze with AI** to re-process an existing document through Gemini AI (useful for documents originally indexed with the local fallback parser).
- Click **Download / Open Original** to open or download the raw uploaded file in a new browser tab.

### Step 3: Indexed Archive
- Use **Search archive...** to filter records by filename, summary text, or extracted tags. Clicking any tag chip in the Spotlight panel also filters the archive by that keyword.
- Use the category filter bar to isolate specific document classes.
- Click **Delete** or **Delete Batch** to remove records from MongoDB and delete associated files from server storage.
