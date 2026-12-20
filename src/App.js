import { computeTextMetrics } from "./utils/textMetrics";
import { downloadMarkdownReport } from "./utils/downloadHelper";
import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import FileUploadScreen from './screens/FileUploadScreen';
import {
  getSingleFiles,
  getSingleFileById,
  getMultipleFiles,
  deleteSingleFile, clearAllDocuments,
  deleteMultipleFile,
  reanalyzeSingleFile,
  exportSingleFile,
  exportMultipleFile,
  compareDocuments,
} from './data/api';

const CATEGORIES = [
  'All',
  'Legal / Contract',
  'Financial Report',
  'Academic / Research',
  'Technical Documentation',
  'General Document',
];

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const escapeCsvCell = (value) => {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const downloadClientBlob = (content, mimeType, filename) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const buildIntegrityReport = (doc) => {
  if (!doc) return null;
  const text = doc.extractedText || '';
  const totalChars =
    typeof doc.totalChars === 'number' && doc.totalChars > 0
      ? doc.totalChars
      : text.length;
  const isImage = Boolean(doc.fileType && doc.fileType.startsWith('image/'));
  const analyzedChars =
    typeof doc.analyzedChars === 'number' && doc.analyzedChars > 0
      ? doc.analyzedChars
      : doc.aiAnalyzed
      ? isImage
        ? totalChars
        : Math.min(totalChars, 8000)
      : 0;

  let sourceLabel = 'Native Text Layer';
  if (isImage) {
    sourceLabel = text.trim().length > 0 ? 'Vision OCR Layer' : 'Raw Image Scan';
  } else if (doc.extractedText === undefined) {
    sourceLabel = 'Checking layer...';
  } else if (totalChars === 0) {
    sourceLabel = 'Empty / Scan Layer';
  }

  let coverageLabel = 'Local parser only';
  let isPartialCoverage = false;
  if (doc.aiAnalyzed) {
    if (totalChars > 0 && analyzedChars < totalChars) {
      const pct = Math.max(1, Math.round((analyzedChars / totalChars) * 100));
      coverageLabel = `Partial AI: ${pct}% (${analyzedChars.toLocaleString('en-US')} / ${totalChars.toLocaleString('en-US')} chars)`;
      isPartialCoverage = true;
    } else {
      coverageLabel = '100% AI coverage';
    }
  }

  const anomalies = Array.isArray(doc.anomalies) ? [...doc.anomalies] : [];
  if (anomalies.length === 0 && doc.extractedText !== undefined) {
    if (text.trim().length < 15 && !(isImage && doc.aiAnalyzed)) {
      anomalies.push(
        'EMPTY_TEXT_LAYER: No readable plain text layer detected (scanned or image-only document).'
      );
    }
    if (text.includes('\uFFFD')) {
      anomalies.push(
        'CORRUPTED_ENCODING: Replacement characters detected in extracted text.'
      );
    }
    if (isPartialCoverage) {
      anomalies.push(
        `PARTIAL_AI_COVERAGE: AI analyzed ${analyzedChars.toLocaleString('en-US')} of ${totalChars.toLocaleString('en-US')} chars. Full file is preserved on export.`
      );
    }
  }

  const coveragePct = totalChars > 0
    ? (doc.aiAnalyzed ? Math.max(1, Math.min(100, Math.round((analyzedChars / totalChars) * 100))) : 0)
    : 0;

  return {
    sourceLabel,
    coverageLabel,
    isPartialCoverage,
    totalChars,
    analyzedChars,
    coveragePct,
    anomalies,
    hasAnomalies: anomalies.length > 0,
  };
};

const deriveStructureUnits = (doc) => {
  if (!doc) return [];
  if (Array.isArray(doc.structureUnits) && doc.structureUnits.length > 0) {
    return doc.structureUnits;
  }
  const text = doc.extractedText || "";
  if (!text.trim()) return [];
  const paras = text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const chunks = [];
  for (let i = 0; i < paras.length; i += 3) {
    const slice = paras.slice(i, i + 3).join("\n\n");
    chunks.push({
      label: `Section ${chunks.length + 1}`,
      charCount: slice.length,
      wordCount: slice.split(/\s+/).filter(Boolean).length,
      preview: slice.length > 120 ? slice.slice(0, 117) + "..." : slice,
    });
    if (chunks.length >= 12) break;
  }
  return chunks;
};

const buildDryRunPreview = (doc, audit) => {
  if (!doc) return null;
  const textLen = (doc.extractedText || "").length;
  const estChars =
    typeof doc.totalChars === "number" && doc.totalChars > textLen
      ? doc.totalChars
      : textLen;
  const estPages = Math.max(1, Math.ceil((estChars || 400) / 1800));
  const hasWarnings = Boolean(
    (audit && audit.hasAnomalies) || (!doc.aiAnalyzed && doc.aiError)
  );
  return {
    estChars,
    estPages,
    hasWarnings,
    warningCount: (audit && audit.anomalies ? audit.anomalies.length : 0) + (!doc.aiAnalyzed && doc.aiError ? 1 : 0),
  };
};

const buildSearchHitContext = (doc, query, units) => {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery || !doc) return null;
  const hay = String(doc.extractedText || "");
  if (!hay) return null;

  const lowerHay = hay.toLowerCase();
  const lowerQ = cleanQuery.toLowerCase();
  const idx = lowerHay.indexOf(lowerQ);
  if (idx === -1) return null;

  const start = Math.max(0, idx - 55);
  const end = Math.min(hay.length, idx + cleanQuery.length + 55);
  const before = (start > 0 ? "..." : "") + hay.slice(start, idx);
  const match = hay.slice(idx, idx + cleanQuery.length);
  const after = hay.slice(idx + cleanQuery.length, end) + (end < hay.length ? "..." : "");

  let sectionLabel = "Full Document";
  if (Array.isArray(units) && units.length > 0 && hay.length > 0) {
    const ratio = idx / hay.length;
    const unitIdx = Math.min(units.length - 1, Math.max(0, Math.floor(ratio * units.length)));
    sectionLabel = units[unitIdx].label || `Section ${unitIdx + 1}`;
  }

  return { before, match, after, sectionLabel };
};

const buildMultiChunkSummaries = (doc, units, chunkSize = 1800, overlap = 240) => {
  const text = String(doc?.extractedText || "").trim();
  if (!text) return [];

  const safeChunkSize = Math.max(400, Number(chunkSize) || 1800);
  const safeOverlap = Math.max(0, Math.min(Math.floor(safeChunkSize / 3), Number(overlap) || 240));
  const step = Math.max(1, safeChunkSize - safeOverlap);

  if (text.length <= safeChunkSize) {
    const firstSentence = text.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
    const secLabel = Array.isArray(units) && units[0] ? units[0].label : "Full Text";
    return [
      {
        index: 1,
        sectionLabel: secLabel,
        startChar: 0,
        endChar: text.length,
        excerpt: firstSentence.slice(0, 220) || text.slice(0, 220),
      },
    ];
  }

  const chunks = [];
  let cursor = 0;
  let idx = 1;

  while (cursor < text.length && chunks.length < 12) {
    const end = Math.min(text.length, cursor + safeChunkSize);
    const slice = text.slice(cursor, end).trim();
    if (slice) {
      const sentences = slice
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const summaryLine = sentences.slice(0, 2).join(" ") || slice.slice(0, 200);

      let sectionLabel = `Part ${idx}`;
      if (Array.isArray(units) && units.length > 0 && text.length > 0) {
        const ratio = cursor / text.length;
        const unitIdx = Math.min(units.length - 1, Math.max(0, Math.floor(ratio * units.length)));
        sectionLabel = units[unitIdx].label || sectionLabel;
      }

      chunks.push({
        index: idx,
        sectionLabel,
        startChar: cursor,
        endChar: end,
        excerpt: summaryLine.slice(0, 220),
      });
      idx += 1;
    }
    if (end >= text.length) break;
    cursor += step;
  }

  return chunks;
};

const buildBatchCrossAnalytics = (batch) => {
  const files = Array.isArray(batch?.files) ? batch.files : [];
  const totalWords = files.reduce((acc, f) => acc + (Number(f?.wordCount) || 0), 0);
  const avgWords = files.length > 0 ? Math.round(totalWords / files.length) : 0;

  const categoryCounts = {};
  const keywordDocCounts = {};

  for (const f of files) {
    const cat = f?.category || "General Document";
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

    const seenInDoc = new Set();
    const kws = Array.isArray(f?.keywords) ? f.keywords : [];
    for (const kw of kws) {
      const norm = String(kw || "").toLowerCase().trim();
      if (norm && !seenInDoc.has(norm)) {
        seenInDoc.add(norm);
        keywordDocCounts[norm] = (keywordDocCounts[norm] || 0) + 1;
      }
    }
  }

  const categoriesSummary = Object.entries(categoryCounts).map(([name, count]) => `${name}: ${count}`);
  const sharedKeywords =
    files.length >= 2
      ? Object.entries(keywordDocCounts)
          .filter(([, count]) => count >= 2)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([kw, count]) => `${kw} (${count}/${files.length})`)
      : [];

  return {
    totalWords,
    avgWords,
    categoriesSummary,
    sharedKeywords,
  };
};

const buildContextualVisuals = (doc) => {
  if (!doc) return null;

  if (Array.isArray(doc.contextualMetrics) && doc.contextualMetrics.length > 0) {
    const ctxType = String(doc.documentContext || "general");
    const badgeMap = {
      flight_itinerary: "Flight & Travel",
      travel: "Travel & Tickets",
      resume: "Candidate Profile",
      financial_billing: "Financial Overview",
      legal_contract: "Legal & Terms",
      technical_spec: "Technical Specs",
      academic_paper: "Academic Summary",
    };
    const cards = doc.contextualMetrics
      .filter((m) => m && m.label && m.value)
      .filter((m) => !/fraternity/i.test(String(m.label) + " " + String(m.value)))
      .slice(0, 3)
      .map((m) => ({
        label: String(m.label),
        value: String(m.value),
        sub: m.unit ? `Unit: ${m.unit}` : "Extracted by AI context",
        accent:
          m.kind === "flight" || ctxType === "flight_itinerary"
            ? "flight"
            : m.kind === "finance" || ctxType === "financial_billing"
            ? "finance"
            : "flight",
      }));
    if (cards.length > 0) {
      return {
        contextType: ctxType,
        badge: badgeMap[ctxType] || `Context: ${ctxType} (AI)`,
        cards,
      };
    }
  }

  const text = String(doc.extractedText || "");
  const summary = String(doc.summary || "");
  const title = String(doc.fileName || "");
  const hay = `${title}\n${summary}\n${text.slice(0, 4000)}`;

  const isFlight =
    /\b(flight|boarding pass|airline|airport|departure|arrival|terminal|gate|layover|aircraft| авиабилет|рейс|вылет|прил[её]т|аэропорт|перел[её]т)\b/i.test(
      hay
    );

  if (isFlight) {
    const durMatch =
      hay.match(/\b(\d{1,2})\s*(?:h|hr|hrs|hours?|ч|час(?:а|ов)?)\s*(?:(\d{1,2})\s*(?:m|min|mins|minutes?|м|мин(?:ут(?:ы)?)?))?/i) ||
      hay.match(/duration[^\n\r]{0,30}?(\d{1,2}[:h]\d{0,2})/i);
    const routeMatch =
      hay.match(/\b([A-Z]{3})\s*(?:->|→|-|to|—)\s*([A-Z]{3})\b/) ||
      hay.match(/(?:from|из)\s+([A-Za-zА-Яа-яЁё\s-]{2,22}?)\s+(?:to|в|до)\s+([A-Za-zА-Яа-яЁё\s-]{2,22}?)(?:[.,;\n]|$)/i);
    const times = Array.from(hay.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)).map((m) => m[0]);

    const cards = [];
    if (durMatch) {
      const hPart = durMatch[1] ? `${durMatch[1]}h` : "";
      const mPart = durMatch[2] ? ` ${durMatch[2]}m` : "";
      cards.push({
        label: "Flight Duration",
        value: `${hPart}${mPart}`.trim(),
        sub: "Detected from itinerary context",
        accent: "flight",
      });
    } else if (times.length >= 2) {
      cards.push({
        label: "Schedule Window",
        value: `${times[0]} → ${times[1]}`,
        sub: "Departure to arrival time",
        accent: "flight",
      });
    }

    if (routeMatch) {
      cards.push({
        label: "Route",
        value: `${String(routeMatch[1]).trim()} → ${String(routeMatch[2]).trim()}`,
        sub: "Origin to destination",
        accent: "flight",
      });
    }

    if (times.length >= 2 && !durMatch) {
      cards.push({
        label: "Timestamps",
        value: `${times[0]} / ${times[1]}`,
        sub: "Recorded times in ticket",
        accent: "flight",
      });
    }

    if (cards.length > 0) {
      return {
        contextType: "flight",
        badge: "Context: Flight / Travel",
        cards: cards.slice(0, 3),
      };
    }
  }

  const isFinancial =
    doc.category === "Financial Report" ||
    /\b(invoice|total|amount due|subtotal|tax|vat|usd|eur|pln|kzt|руб|сч[её]т|итого|оплата|сумма)\b/i.test(
      hay
    );

  if (isFinancial) {
    const moneyMatches = Array.from(
      hay.matchAll(/(?:[$€£]|USD|EUR|PLN|KZT|RUB)\s*\d[\d,\s.]*|\d[\d,\s.]*\s*(?:USD|EUR|PLN|KZT|RUB|\$|€|£)/gi)
    ).map((m) => m[0].trim());
    if (moneyMatches.length > 0) {
      return {
        contextType: "financial",
        badge: "Context: Financial / Billing",
        cards: moneyMatches.slice(0, 3).map((amt, i) => ({
          label: i === 0 ? "Primary Amount" : `Amount #${i + 1}`,
          value: amt,
          sub: "Extracted financial figure",
          accent: "finance",
        })),
      };
    }
  }

  return null;
};

const hlText=(t,q)=>{const a=String(t||""),b=String(q||"").trim();if(!b)return a;const l=a.toLowerCase(),k=b.toLowerCase(),r=[];let i=0,p=l.indexOf(k,0),n=0;while(p!==-1){if(p>i)r.push(a.slice(i,p));r.push(<mark key={n++} className="text-highlight">{a.slice(p,p+b.length)}</mark>);i=p+b.length;p=l.indexOf(k,i);}if(i<a.length)r.push(a.slice(i));return r;};function App() {
  React.useEffect(()=>{const h=e=>{if(e.key==="Escape"){setSearchQuery("");setDocQ("");setExportMenuOpen(false);}};window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h);},[]);
  const [singleFiles, setSingleFiles] = useState([]);
  const [multipleFiles, setMultipleFiles] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [activeTab, setActiveTab] = useState('single');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery,setSearchQuery]=useState("");const [docQ,setDocQ]=useState("");const [cfm,setCfm]=useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [apiConnected, setApiConnected] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [selectedChunkIndex, setSelectedChunkIndex] = useState(null);
  const focusedChunkRef = React.useRef(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState('');
  const [exportNotice, setExportNotice] = useState('');
  const [exportingBatchKey, setExportingBatchKey] = useState("");
  const [dryRunOpen] = useState(false);
  const [detailLevel, setDetailLevel] = useState("medium");
  const [compareTargetId, setCompareTargetId] = useState("");
  const [compareResult, setCompareResult] = useState(null);
  const [isComparing, setIsComparing] = useState(false);

  const searchInputRef = useRef(null);
  const exportMenuRef = useRef(null);

  const handleSingleAnalyzed = (createdDoc) => {
    setApiConnected(true);
    if (!createdDoc) return;
    setCompareResult(null);
    setSelectedDoc(createdDoc);
    if (createdDoc._id) {
      setSingleFiles((prev) => {
        const exists = prev.some((item) => item._id === createdDoc._id);
        return exists
          ? prev.map((item) => (item._id === createdDoc._id ? createdDoc : item))
          : [createdDoc, ...prev];
      });
    }
  };

  const handleBatchAnalyzed = (createdBatch) => {
    setApiConnected(true);
    if (!createdBatch) return;
    setCompareResult(null);
    if (createdBatch._id) {
      setMultipleFiles((prev) => {
        const exists = prev.some((item) => item._id === createdBatch._id);
        return exists
          ? prev.map((item) => (item._id === createdBatch._id ? createdBatch : item))
          : [createdBatch, ...prev];
      });
    }
    if (Array.isArray(createdBatch.files) && createdBatch.files.length > 0) {
      setSelectedDoc({ ...createdBatch.files[0], _fromBatch: true });
    }
  };

  const selectDocument = async (doc, isBatchItem = false) => {
    setExportMenuOpen(false);
    setExportNotice('');
    setCompareResult(null);
    const nextDoc = isBatchItem ? { ...doc, _fromBatch: true } : doc;
    setSelectedDoc(nextDoc);
    if (isBatchItem || !doc || !doc._id || doc.extractedText !== undefined) return;
    try {
      setIsLoadingText(true);
      const fullDoc = await getSingleFileById(doc._id);
      if (fullDoc) {
        setSelectedDoc((prev) => (prev && prev._id === fullDoc._id ? fullDoc : prev));
        setSingleFiles((prev) =>
          prev.map((item) => (item._id === fullDoc._id ? fullDoc : item))
        );
      }
    } catch (error) {
      // Keep metadata view if full text fetch fails
    } finally {
      setIsLoadingText(false);
    }
  };

  const showExportToast = (text) => {
    setExportNotice(text);
    setTimeout(() => {
      setExportNotice((prev) => (prev === text ? '' : prev));
    }, 3200);
  };

  const handleServerSingleExport = async (format, mode) => {
    if (!selectedDoc || !selectedDoc._id || selectedDoc._fromBatch) return;
    setExportMenuOpen(false);
    const label = `${format.toUpperCase()} (${mode})`;
    try {
      setExportingFormat(label);
      const savedAs = await exportSingleFile(
        selectedDoc._id,
        format,
        mode,
        selectedDoc.fileName
      );
      showExportToast(`Downloaded ${savedAs}`);
    } catch (error) {
      showExportToast(`Export failed: ${error.message}`);
    } finally {
      setExportingFormat('');
    }
  };

  const handleClientSingleExport = (format, mode) => {
    if (!selectedDoc) return;
    setExportMenuOpen(false);
    const baseName = (selectedDoc.fileName || 'document').replace(/\.[^/.]+$/, '') || 'document';
    const textBody = selectedDoc.extractedText || 'No plain text content extracted.';

    if (format === 'md' && mode === 'document') {
      const md = `# ${baseName}\n\n${textBody}\n`;
      downloadClientBlob(md, 'text/markdown;charset=utf-8', `${baseName}.md`);
      showExportToast(`Downloaded ${baseName}.md`);
      return;
    }

    if (format === 'html' && mode === 'document') {
      const paragraphs = textBody
        .split(/\n+/)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('\n');
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(baseName)}</title>
<style>body{font-family:Segoe UI,Arial,sans-serif;max-width:820px;margin:40px auto;padding:0 20px;line-height:1.65;color:#1b1a19;}h1{border-bottom:1px solid #e1dfdd;padding-bottom:10px;}</style>
</head>
<body>
<h1>${escapeHtml(baseName)}</h1>
${paragraphs}
</body>
</html>`;
      downloadClientBlob(html, 'text/html;charset=utf-8', `${baseName}.html`);
      showExportToast(`Downloaded ${baseName}.html`);
      return;
    }

    if (format === 'txt' && mode === 'document') {
      downloadClientBlob(textBody, 'text/plain;charset=utf-8', `${baseName}.txt`);
      showExportToast(`Downloaded ${baseName}.txt`);
      return;
    }

    if (format === 'json' && mode === 'report') {
      const audit = buildIntegrityReport(selectedDoc);
      const payload = {
        fileName: selectedDoc.fileName,
        category: selectedDoc.category || 'General Document',
        fileSize: selectedDoc.fileSize || null,
        wordCount: selectedDoc.wordCount || 0,
        aiAnalyzed: Boolean(selectedDoc.aiAnalyzed),
        integrityAudit: audit,
        summary: selectedDoc.summary || '',
        keyFindings: selectedDoc.keyFindings || [],
        multiChunkSummaries: multiChunkSummaries,
        keywords: selectedDoc.keywords || [],
        extractedText: selectedDoc.extractedText || '',
        exportedAt: new Date().toISOString(),
      };
      downloadClientBlob(
        JSON.stringify(payload, null, 2),
        'application/json;charset=utf-8',
        `${baseName}-report.json`
      );
      showExportToast(`Downloaded ${baseName}-report.json`);
      return;
    }

    const lines = [
      `Document: ${selectedDoc.fileName || 'Untitled'}`,
      `Category: ${selectedDoc.category || 'General Document'}`,
      `Size: ${selectedDoc.fileSize || '—'} | Words: ${selectedDoc.wordCount || 0}`,
      '',
      'SUMMARY',
      selectedDoc.summary || 'No summary available.',
      '',
      ...(Array.isArray(multiChunkSummaries) && multiChunkSummaries.length > 0
        ? [
            'MULTI-CHUNK COVERAGE',
            ...multiChunkSummaries.map(
              (c) => `- Chunk ${c.index} (${c.sectionLabel}, chars ${c.startChar}-${c.endChar}): ${c.excerpt}`
            ),
            '',
          ]
        : []),
    ];
    if (selectedDoc.keyFindings && selectedDoc.keyFindings.length > 0) {
      lines.push('KEY TAKEAWAYS');
      selectedDoc.keyFindings.forEach((item, idx) => lines.push(`${idx + 1}. ${item}`));
      lines.push('');
    }
    if (selectedDoc.extractedText) {
      lines.push('DOCUMENT TEXT');
      lines.push(selectedDoc.extractedText);
    }
    downloadClientBlob(
      lines.join('\n'),
      'text/plain;charset=utf-8',
      `${baseName}-report.txt`
    );
    showExportToast(`Downloaded ${baseName}-report.txt`);
  };

  const handleBatchExport = async (batch, format, e) => {
    if (e) e.stopPropagation();
    if (!batch) return;
    const baseTitle = (batch.title || 'batch-collection').replace(/\.[^/.]+$/, '') || 'batch-collection';

    if (format === 'csv') {
      const header = ['File Name', 'Category', 'Words', 'Size', 'AI Analyzed', 'Summary', 'Keywords'];
      const rows = (batch.files || []).map((f) => [
        escapeCsvCell(f.fileName || 'Untitled'),
        escapeCsvCell(f.category || 'General Document'),
        escapeCsvCell(f.wordCount || 0),
        escapeCsvCell(f.fileSize || 'N/A'),
        escapeCsvCell(f.aiAnalyzed ? 'Yes' : 'No'),
        escapeCsvCell(f.summary || ''),
        escapeCsvCell(Array.isArray(f.keywords) ? f.keywords.join('; ') : ''),
      ]);
      const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
      downloadClientBlob(csvContent, 'text/csv;charset=utf-8', `${baseTitle}-batch.csv`);
      showExportToast(`Downloaded ${baseTitle}-batch.csv`);
      return;
    }

    const key = `${batch._id}:${format}`;
    try {
      setExportingBatchKey(key);
      const savedAs = await exportMultipleFile(batch._id, format, batch.title);
      showExportToast(`Downloaded ${savedAs}`);
    } catch (error) {
      showExportToast(`Batch export failed: ${error.message}`);
    } finally {
      setExportingBatchKey('');
    }
  };

  const handleCompareDocuments = async () => {
    if (!selectedDoc || !selectedDoc._id || !compareTargetId) return;
    try {
      setIsComparing(true);
      const res = await compareDocuments(selectedDoc._id, compareTargetId);
      setCompareResult(res);
    } catch (error) {
      showExportToast(`Comparison failed: ${error.message}`);
    } finally {
      setIsComparing(false);
    }
  };

  const loadAllData = async (autoSelectFirst = false) => {
    try {
      const [singles, batches] = await Promise.all([
        getSingleFiles(),
        getMultipleFiles(),
      ]);
      setSingleFiles(singles);
      setMultipleFiles(batches);
      setApiConnected(true);
      if (autoSelectFirst && singles.length > 0) {
        selectDocument(singles[0]);
      }
    } catch (error) {
      setApiConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setExportMenuOpen(false);
      }
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        setActiveTab('single');
        if (searchInputRef.current) searchInputRef.current.focus();
      }
    };
    const handleClickOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);


  const handleReanalyze = async () => {
    if (!selectedDoc || !selectedDoc._id || selectedDoc._fromBatch) return;
    try {
      setIsReanalyzing(true);
      const updatedDoc = await reanalyzeSingleFile(selectedDoc._id);
      setSelectedDoc(updatedDoc);
      setSingleFiles((prev) =>
        prev.map((item) => (item._id === updatedDoc._id ? updatedDoc : item))
      );
    } catch (error) {
      const data = error && error.response ? error.response.data : null;
      const message =
        (typeof data === 'string' && data) || (data && data.error) || error.message;
      showExportToast(`Analysis failed: ${message}`);
    } finally {
      setIsReanalyzing(false);
    }
  };

  const handleDelete = async (id, e) => { if (e) e.stopPropagation(); try { await deleteSingleFile(id); const updated = singleFiles.filter((item) => item._id !== id); setSingleFiles(updated); if (selectedDoc && selectedDoc._id === id) { if (updated.length > 0) selectDocument(updated[0]); else setSelectedDoc(null); } showExportToast("Document deleted"); } catch (error) { const st = error && error.response ? error.response.status : 0; if (st === 404) { const updated = singleFiles.filter((item) => item._id !== id); setSingleFiles(updated); if (selectedDoc && selectedDoc._id === id) setSelectedDoc(updated[0] || null); showExportToast("Removed missing record"); return; } const msg = (error && error.response && error.response.data && error.response.data.error) || error.message || "Delete failed"; showExportToast("Delete error: " + msg); } };

  const handleDeleteBatch = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await deleteMultipleFile(id);
      const targetBatch = multipleFiles.find((b) => b._id === id);
      setMultipleFiles((prev) => prev.filter((item) => item._id !== id));
      if (
        targetBatch &&
        selectedDoc &&
        targetBatch.files.some((f) => f.filePath && f.filePath === selectedDoc.filePath)
      ) {
        setSelectedDoc(null);
      }
    } catch (error) {
      showExportToast(`Failed to delete batch collection: ${(error && error.message) || "Unknown error"}`);
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'Just now';
    const d = new Date(isoString);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const filteredSingleFiles = singleFiles
    .filter((file) => {
      const matchesCategory =
        selectedCategory === 'All' || file.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        (file.fileName && file.fileName.toLowerCase().includes(q)) ||
        (file.summary && file.summary.toLowerCase().includes(q)) ||
        (file.keywords && file.keywords.some((kw) => kw.toLowerCase().includes(q))) ||
        (file.extractedText && file.extractedText.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    })
    .sort((a, b) => {
      if (sortBy === 'words') return (b.wordCount || 0) - (a.wordCount || 0);
      if (sortBy === 'name') return (a.fileName || '').localeCompare(b.fileName || '');
      return 0;
    });

  const integrityAudit = buildIntegrityReport(selectedDoc);
  const structureUnits = deriveStructureUnits(selectedDoc);
  const multiChunkSummaries = buildMultiChunkSummaries(selectedDoc, structureUnits);
  const contextualVisuals = buildContextualVisuals(selectedDoc);
  const activeChunk =
    selectedChunkIndex !== null
      ? multiChunkSummaries.find((c) => c.index === selectedChunkIndex) || null
      : null;
  const dryRunPreview = buildDryRunPreview(selectedDoc, integrityAudit);
  const canUseServerSingleExport = Boolean(
    selectedDoc && selectedDoc._id && !selectedDoc._fromBatch
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-block">
            <span className="brand-mark" aria-hidden="true">D</span>
            <h1 className="brand-title">DocAnalyzer</h1>
          </div>

          <div className="topbar-meta">
            {exportNotice && (
              <span className="export-toast">{exportNotice}</span>
            )}
            <span className="meta-counter">
              {singleFiles.length} {singleFiles.length === 1 ? 'document' : 'documents'} ·{' '}
              {multipleFiles.length} {multipleFiles.length === 1 ? 'batch' : 'batches'}
            </span>
            {!apiConnected && (
              <span className="connection-alert">Server offline</span>
            )}
          </div>
        </div>
      </header>

      <main className="workspace">
        <FileUploadScreen onBatchAnalyzed={handleBatchAnalyzed} onSingleAnalyzed={handleSingleAnalyzed}/>

        <div className="content-column">
          <section className="result-spotlight">
            <div className="spotlight-header">
              <div className="spotlight-heading-group">
                {selectedDoc ? (
                  <>
                    <div className="spotlight-title-row">
                      <h2 className="spotlight-title">{selectedDoc.fileName}</h2>
                      {selectedDoc.documentContext && selectedDoc.documentContext !== "general" && (<span className="doc-type-pill">{({travel_ticket:"Travel / Ticket",flight_itinerary:"Flight Itinerary",resume_profile:"Resume / CV",financial_billing:"Financial / Billing",legal_contract:"Legal / Contract",technical_spec:"Technical Spec",academic_paper:"Academic Paper"}[selectedDoc.documentContext] || selectedDoc.documentContext)}</span>)}
                    </div>
                    <div className="doc-meta-line">
                      <span>{selectedDoc.category || 'General Document'}</span>
                      <span className="meta-sep">·</span>
                      <span>{selectedDoc.fileSize || '—'}</span>
                      <span className="meta-sep">·</span>
                      <span>{selectedDoc.wordCount||0} words (~{Math.max(1,Math.ceil((selectedDoc.wordCount||0)/200))} min read)</span>
                      <span className="meta-sep">·</span>
                      <span>{formatDate(selectedDoc.createdAt)}</span>
                    </div>
                  </>
                ) : (
                  <div><h2 className="spotlight-title">Ready to Analyze</h2><p className="doc-meta-line">Step 2 · Upload a file on the left to extract text, summary &amp; keywords</p></div>
                )}
              </div>

              {selectedDoc && (
                <div className="spotlight-actions">
                  {canUseServerSingleExport && (
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={isReanalyzing}
                      onClick={handleReanalyze}
                    >
                      {isReanalyzing ? 'Analyzing...' : 'Re-analyze'}
                    </button>
                  )}

                  

                  <div className="export-dropdown" ref={exportMenuRef}>
                    <button
                      type="button"
                      className="btn-outline btn-export-trigger"
                      aria-haspopup="menu"
                      aria-expanded={exportMenuOpen}
                      disabled={Boolean(exportingFormat)}
                      onClick={() => setExportMenuOpen((prev) => !prev)}
                    >
                      {exportingFormat
                        ? `Exporting ${exportingFormat}...`
                        : 'Convert / Export ▾'}
                    </button>

                    {exportMenuOpen && (
                      <div className="export-menu" role="menu">
                        <div className="export-menu-section">
                          <div className="export-menu-heading">
                            Convert Document (Source Text Only)
                          </div>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            disabled={!canUseServerSingleExport}
                            onClick={() => handleServerSingleExport('docx', 'document')}
                          >
                            <span>Word Document (.docx)</span>
                            <span className="export-badge">Server</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            disabled={!canUseServerSingleExport}
                            onClick={() => handleServerSingleExport('pdf', 'document')}
                          >
                            <span>PDF Document (.pdf)</span>
                            <span className="export-badge">Server</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            onClick={() => handleClientSingleExport('md', 'document')}
                          >
                            <span>Markdown (.md)</span>
                            <span className="export-badge">Text</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            onClick={() => handleClientSingleExport('html', 'document')}
                          >
                            <span>HTML Page (.html)</span>
                            <span className="export-badge">Web</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            onClick={() => handleClientSingleExport('txt', 'document')}
                          >
                            <span>Plain Text (.txt)</span>
                            <span className="export-badge">UTF-8</span>
                          </button>
                        </div>

                        <div className="export-menu-divider" />

                        <div className="export-menu-section">
                          <div className="export-menu-heading">
                            Export Full AI Report (Summary + Text)
                          </div>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            disabled={!canUseServerSingleExport}
                            onClick={() => handleServerSingleExport('docx', 'report')}
                          >
                            <span>Report Word (.docx)</span>
                            <span className="export-badge">Full</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            disabled={!canUseServerSingleExport}
                            onClick={() => handleServerSingleExport('pdf', 'report')}
                          >
                            <span>Report PDF (.pdf)</span>
                            <span className="export-badge">Full</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            disabled={!canUseServerSingleExport}
                            onClick={() => handleServerSingleExport('xlsx', 'report')}
                          >
                            <span>Excel Workbook (.xlsx)</span>
                            <span className="export-badge">Sheet</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            onClick={() => handleClientSingleExport('json', 'report')}
                          >
                            <span>Structured Data (.json)</span>
                            <span className="export-badge">API</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="export-menu-item"
                            onClick={() => handleClientSingleExport('txt', 'report')}
                          >
                            <span>Report Plain Text (.txt)</span>
                            <span className="export-badge">UTF-8</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedDoc.filePath && (
                    <a
                      href={`/${selectedDoc.filePath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline"
                    >
                      Open Original
                    </a>
                  )}
                </div>
              )}
            </div>

            {selectedDoc && dryRunOpen && dryRunPreview && (
              <div className="dryrun-panel" aria-label="Export Dry-Run Preview">
                <div className="dryrun-title">
                  Dry-Run Export Preview · {selectedDoc.fileName}
                </div>
                <div className="dryrun-metrics">
                  <span>Estimated size: ~{dryRunPreview.estPages} {dryRunPreview.estPages === 1 ? "page" : "pages"} ({dryRunPreview.estChars.toLocaleString("en-US")} chars)</span>
                  <span>
                    {dryRunPreview.hasWarnings
                      ? `Audit notices: ${dryRunPreview.warningCount} (review before exporting)`
                      : "Audit status: ready for clean export"}
                  </span>
                </div>
              </div>
            )}

            {selectedDoc && integrityAudit && integrityAudit.totalChars > 0 && (
              <div className="coverage-meter" aria-label="AI text coverage progress">
                <div className="coverage-meter-head">
                  <span>AI Coverage</span>
                  <span>
                    {integrityAudit.analyzedChars.toLocaleString("en-US")} /{" "}
                    {integrityAudit.totalChars.toLocaleString("en-US")} chars (
                    {integrityAudit.coveragePct}%)
                  </span>
                </div>
                <div className="coverage-meter-track">
                  <div
                    className={`coverage-meter-fill ${integrityAudit.isPartialCoverage ? "is-partial" : "is-full"}`}
                    style={{ width: `${Math.max(0, Math.min(100, integrityAudit.coveragePct))}%` }}
                  />
                </div>
              </div>
            )}

            {selectedDoc && integrityAudit && (
              <div className="integrity-strip" aria-label="Document Integrity Passport">
                <span className="integrity-chip">
                  <strong>Source:</strong> {integrityAudit.sourceLabel}
                </span>
                
                <span
                  className={`integrity-chip ${
                    integrityAudit.hasAnomalies ? 'integrity-chip--warn' : 'integrity-chip--ok'
                  }`}
                >
                  <strong>Audit:</strong>{' '}
                  {integrityAudit.hasAnomalies
                    ? `${integrityAudit.anomalies.length} ${
                        integrityAudit.anomalies.length === 1 ? 'notice' : 'notices'
                      }`
                    : 'Clean UTF-8'}
                </span>
                <span className="integrity-chip integrity-chip--ok">
                  <strong>Export:</strong> Byte-exact · Unaltered by AI
                </span>
              </div>
            )}

            {selectedDoc && integrityAudit && integrityAudit.hasAnomalies && (
              <div className="anomaly-banner">
                {integrityAudit.anomalies.map((note, idx) => (
                  <div key={idx}>{note}</div>
                ))}
              </div>
            )}

            {selectedDoc && !selectedDoc.aiAnalyzed && selectedDoc.aiError && (
              <div className="ai-diagnostic-bar">{selectedDoc.aiError}</div>
            )}

            {!selectedDoc ? (
              <div className="empty-spotlight">
                Upload a file on the left or choose an existing document from the archive below.
              </div>
            ) : (
              <div className="spotlight-body" data-detail-level={detailLevel}>
                <div className="quick-copy-bar" role="group" aria-label="Quick document actions">
                  <button
                    type="button"
                    className="btn-outline btn-compact"
                    onClick={() => {
                      const summaryText = selectedDoc.summary || "";
                      if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(summaryText).catch(() => {});
                      }
                      showExportToast("Summary copied");
                    }}
                  >
                    Copy Summary
                  </button>
                  <button
                    type="button"
                    className="btn-outline btn-compact"
                    onClick={() => {
                      const fullText = selectedDoc.extractedText || selectedDoc.summary || "";
                      if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(fullText).catch(() => {});
                      }
                      showExportToast("Document text copied");
                    }}
                  >
                    Copy Text
                  </button>
                </div>

                <div className="doc-kpi-strip" aria-label="Document summary metrics"><div className="doc-kpi-item"><span className="doc-kpi-label">Lexical %</span><span className="doc-kpi-value">{computeTextMetrics(selectedDoc.extractedText).lexicalDiversity}%</span></div>
                  <div className="doc-kpi-item">
                    <span className="doc-kpi-label">Words</span>
                    <span className="doc-kpi-value">{(selectedDoc.wordCount || 0).toLocaleString("en-US")}</span>
                  </div>
                  <div className="doc-kpi-item">
                    <span className="doc-kpi-label">Size</span>
                    <span className="doc-kpi-value">{selectedDoc.fileSize || "—"}</span>
                  </div>
                  <div className="doc-kpi-item">
                    <span className="doc-kpi-label">Added</span>
                    <span className="doc-kpi-value">{formatDate(selectedDoc.createdAt)}</span>
                  </div>
                  <div className="doc-kpi-item">
                    <span className="doc-kpi-label">AI Status</span>
                    <span className="doc-kpi-value">{selectedDoc.aiAnalyzed ? "Analyzed" : "Local"}</span>
                  </div>
                </div>

                <div className="detail-level-bar" role="group" aria-label="Description depth level">
                  <span className="detail-level-label">Description Depth:</span>
                  {[
                    { id: "minimal", label: "Minimal" },
                    { id: "medium", label: "Medium" },
                    { id: "deep", label: "Deep" },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      className={`detail-level-btn ${detailLevel === lvl.id ? "is-active" : ""}`}
                      aria-pressed={detailLevel === lvl.id}
                      onClick={() => { setDetailLevel(lvl.id); if (lvl.id !== "deep") setSelectedChunkIndex(null); }}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
                {contextualVisuals && (
                  <div className="contextual-visual-panel" aria-label="Contextual Visual Metrics">
                    <div className="contextual-visual-header">
                      <span className="box-label">{contextualVisuals.badge}</span>
                    </div>
                    <div className="contextual-visual-grid">
                      {contextualVisuals.cards.map((card, idx) => (
                        <div key={idx} className={`contextual-metric-card accent-${card.accent}`}>
                          <div className="contextual-metric-label">{card.label}</div>
                          <div className="contextual-metric-value">{card.value}</div>
                          <div className="contextual-metric-sub">{card.sub}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="analysis-grid">
                  <div className="analysis-block">
                    <span className="box-label">Summary</span>
                    <p className="summary-paragraph">
                      {selectedDoc.summary || 'No summary generated.'}
                    </p>

                    {detailLevel !== "minimal" && selectedDoc.keyFindings && selectedDoc.keyFindings.length > 0 && (
                      <>
                        <span className="box-label findings-heading">
                          Key Takeaways
                        </span>
                        <ul className="findings-list">
                          {selectedDoc.keyFindings.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </>
                    )}

                    {detailLevel !== "minimal" && selectedDoc.extractedEntities && selectedDoc.extractedEntities.length > 0 && (
                      <>
                        <span className="box-label findings-heading">
                          Extracted Facts
                        </span>
                        <div className="keyword-row">
                          {selectedDoc.extractedEntities.map((ent, idx) => (
                            <button
                              key={idx}
                              type="button"
                              className="kw-tag"
                              onClick={() => setSearchQuery(ent)}
                            >
                              {ent}
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    {detailLevel !== "minimal" && selectedDoc.keywords && selectedDoc.keywords.length > 0 && (
                      <div className="keyword-row">
                        {selectedDoc.keywords.map((kw, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="kw-tag"
                            onClick={() => setSearchQuery(kw)}
                          >
                            {kw}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                    {detailLevel === "deep" && structureUnits.length > 0 && (
                      <div className="structure-block">
                        <span className="box-label findings-heading">
                          Document Sections ({structureUnits.length})
                        </span>
                        <div className="structure-list">
                          {structureUnits.map((u, idx) => (
                            <div key={idx} className="structure-item">
                              <div className="structure-item-head">
                                <strong>{u.label}</strong>
                                <span>{u.wordCount || 0} words</span>
                              </div>
                              <div className="structure-preview">{u.preview}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {detailLevel === "deep" && (
                    <div className="structure-block multi-chunk-block">
                      <span className="box-label findings-heading">
                        Multi-Chunk Coverage ({multiChunkSummaries.length})
                      </span>
                      {multiChunkSummaries.length === 0 ? (
                        <div className="empty-state-inline">
                          No text chunks available yet.
                        </div>
                      ) : (
                        <div className="multi-chunk-list">
                          {multiChunkSummaries.map((chunk) => (
                            <div
                              key={`chunk-${chunk.index}`}
                              role="button"
                              tabIndex={0}
                              className={`multi-chunk-item multi-chunk-item-interactive ${activeChunk && activeChunk.index === chunk.index ? 'active' : ''}`}
                              onClick={() =>
                                setSelectedChunkIndex((prev) => (prev === chunk.index ? null : chunk.index))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedChunkIndex((prev) => (prev === chunk.index ? null : chunk.index));
                                }
                              }}
                            >
                              <div className="multi-chunk-head">
                                <strong>
                                  Chunk {chunk.index} · {chunk.sectionLabel}
                                </strong>
                                <span>
                                  chars {chunk.startChar}–{chunk.endChar}
                                </span>
                              </div>
                              <div className="multi-chunk-excerpt">{chunk.excerpt}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    )}

                    {detailLevel === "deep" && canUseServerSingleExport && singleFiles.filter((f) => f._id !== selectedDoc._id).length > 0 && (
                    <div className="compare-box">
                        <span className="box-label">Compare With Another Version</span>
                        <div className="compare-controls">
                          <select
                            aria-label="Select document to compare"
                            className="sort-select compare-select"
                            value={compareTargetId}
                            onChange={(e) => setCompareTargetId(e.target.value)}
                          >
                            <option value="">Choose file...</option>
                            {singleFiles
                              .filter((f) => f._id !== selectedDoc._id)
                              .map((f) => (
                                <option key={f._id} value={f._id}>
                                  {f.fileName}
                                </option>
                              ))}
                          </select>
                          <button
                            type="button"
                            className="btn-outline"
                            disabled={!compareTargetId || isComparing}
                            onClick={handleCompareDocuments}
                          >
                            {isComparing ? "Comparing..." : "Run Diff"}
                          </button>
                        </div>

                        {compareResult && (
                          <div className="diff-summary">
                            <div>
                              Similarity: <strong>{compareResult.similarityPct}%</strong> · Added: <strong>+{compareResult.addedCount}</strong> · Removed: <strong>-{compareResult.removedCount}</strong>
                            </div>
                            {compareResult.added && compareResult.added.length > 0 && (
                              <div className="diff-lines diff-added">
                                + {compareResult.added.slice(0, 3).join(" | ")}
                              </div>
                            )}
                            {compareResult.removed && compareResult.removed.length > 0 && (
                              <div className="diff-lines diff-removed">
                                - {compareResult.removed.slice(0, 3).join(" | ")}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                  <div className="analysis-block">
                    <div className="box-header-row">
                      <span className="box-label">Document Text</span>
                      <div className="text-actions-row"><button type="button" className="btn-secondary" onClick={()=>downloadMarkdownReport(selectedDoc)}>Export .MD</button><input type="search" className="text-find-input" placeholder="Find in text..." aria-label="Find in document text" value={docQ} onChange={e=>setDocQ(e.target.value)}/>
                        {activeChunk && multiChunkSummaries.length > 1 && (<button type="button" className="btn-copy" onClick={() => setSelectedChunkIndex(null)}>Clear Chunk Focus ({activeChunk.startChar}–{activeChunk.endChar})</button>)}
                      </div>
                    </div>
                    <div className="extracted-text-box">
                      {isLoadingText ? (
                        'Loading text...'
                      ) : !selectedDoc.extractedText ? (
                        'No plain text content extracted.'
                      ) : activeChunk && multiChunkSummaries.length > 1 ? (
                        <>
                          {selectedDoc.extractedText.slice(0, activeChunk.startChar)}
                          <mark ref={focusedChunkRef} className="chunk-focus-mark">
                            {selectedDoc.extractedText.slice(activeChunk.startChar, activeChunk.endChar)}
                          </mark>
                          {selectedDoc.extractedText.slice(activeChunk.endChar)}
                        </>
                      ) : (
                        hlText(selectedDoc.extractedText||"No plain text content extracted.",docQ)
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="registry-panel">
            <div className="registry-toolbar">
              <div className="view-tabs">
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'single' ? 'active' : ''}`}
                  onClick={() => setActiveTab('single')}
                >
                  Documents ({singleFiles.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'multiple' ? 'active' : ''}`}
                  onClick={() => setActiveTab('multiple')}
                >
                  Batches ({multipleFiles.length})
                </button>
              </div>

              {activeTab === 'single' && (
                <div className="search-wrap">
                  {(singleFiles.length > 0 || multipleFiles.length > 0) && (
                    <button
                      type="button"
                      className={`btn-delete ${cfm ? "is-confirming" : ""}`}
                      onClick={async () => {
                        if (!cfm) {
                          setCfm(true);
                          return;
                        }
                        try {
                          if (typeof clearAllDocuments === "function") {
                            await clearAllDocuments();
                          }
                          setSingleFiles([]);
                          setMultipleFiles([]);
                          setSelectedDoc(null);
                          showExportToast("Workspace cleared");
                        } catch (error) {
                          showExportToast(`Clear failed: ${(error && error.message) || "server error"}`);
                        } finally {
                          setCfm(false);
                        }
                      }}
                    >
                      {cfm ? "Confirm Clear?" : "Clear All"}
                    </button>
                  )}
                  <input
                    type="text"
                    className="search-input"
                    ref={searchInputRef}
                    placeholder="Search documents... (/)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="clear-search"
                      onClick={() => setSearchQuery('')}
                    >
                      Clear
                    </button>
                  )}
                  <select
                    aria-label="Sort documents"
                    className="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="newest">Newest</option>
                    <option value="words">Word count</option>
                    <option value="name">Name A–Z</option>
                  </select>
                </div>
              )}
            </div>

            {activeTab === 'single' && (
              <>
                <div className="category-bar">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`cat-chip ${
                        selectedCategory === cat ? 'active' : ''
                      }`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <div className="empty-state">Loading documents...</div>
                ) : filteredSingleFiles.length === 0 ? (
                  <div className="empty-state">
                    No matching documents.{" "}
                    {(searchQuery.trim() || selectedCategory !== "All") && (
                      <button
                        type="button"
                        className="btn-inline-reset"
                        onClick={() => {
                          setSearchQuery("");
                          setSelectedCategory("All");
                        }}
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="archive-list">
                    {filteredSingleFiles.map((file) => {
                      const isSelected = selectedDoc && selectedDoc._id === file._id;
                      const hit = buildSearchHitContext(file, searchQuery, deriveStructureUnits(file));
                      return (
                        <div
                          key={file._id}
                          className={`archive-row ${isSelected ? 'selected-row' : ''}`}
                          onClick={() => selectDocument(file)}
                        >
                          <div className="archive-row-main">
                            <span className="archive-filename">{file.fileName}</span>
                            <span className="archive-category">
                              {file.category || 'General Document'}
                            </span>
                            <span className="archive-meta">
                              {file.wordCount || 0} words · {file.fileSize || '0 B'}
                            </span>
                            {hit && (
                              <div className="search-hit-box">
                                <span className="search-hit-section">{hit.sectionLabel}</span>
                                <span className="search-hit-snippet">
                                  {hit.before}
                                  <mark className="search-hit-mark">{hit.match}</mark>
                                  {hit.after}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="archive-row-actions">
                            <button
                              type="button"
                              className="btn-delete"
                              onClick={(e) => handleDelete(file._id, e)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === 'multiple' && (
              <div className="archive-list">
                {multipleFiles.length === 0 ? (
                  <div className="empty-state">No batch collections yet.</div>
                ) : (
                  multipleFiles.map((batch) => (
                    <div key={batch._id} className="doc-card">
                      <div className="doc-card-top">
                        <div className="doc-title-row">
                          <h3 className="doc-filename">{batch.title}</h3>
                          <span className="archive-meta">
                            {batch.files.length} files · {formatDate(batch.createdAt)}
                          </span>
                        </div>
                        <div className="batch-export-bar">
                          <button
                            type="button"
                            className="btn-batch-export"
                            disabled={exportingBatchKey === `${batch._id}:xlsx`}
                            onClick={(e) => handleBatchExport(batch, 'xlsx', e)}
                          >
                            {exportingBatchKey === `${batch._id}:xlsx`
                              ? 'Exporting...'
                              : 'Excel (.xlsx)'}
                          </button>
                          <button
                            type="button"
                            className="btn-batch-export"
                            onClick={(e) => handleBatchExport(batch, 'csv', e)}
                          >
                            CSV (.csv)
                          </button>
                          <button
                            type="button"
                            className="btn-batch-export"
                            disabled={exportingBatchKey === `${batch._id}:docx`}
                            onClick={(e) => handleBatchExport(batch, 'docx', e)}
                          >
                            {exportingBatchKey === `${batch._id}:docx`
                              ? 'Exporting...'
                              : 'Word (.docx)'}
                          </button>
                          <button
                            type="button"
                            className="btn-batch-export"
                            disabled={exportingBatchKey === `${batch._id}:pdf`}
                            onClick={(e) => handleBatchExport(batch, 'pdf', e)}
                          >
                            {exportingBatchKey === `${batch._id}:pdf`
                              ? 'Exporting...'
                              : 'PDF (.pdf)'}
                          </button>
                          <button
                            type="button"
                            className="btn-delete"
                            onClick={(e) => handleDeleteBatch(batch._id, e)}
                          >
                            Delete Batch
                          </button>
                        </div>
                      </div>
                      {batch.batchSummary && (
                        <p className="field-hint">{batch.batchSummary}</p>
                      )}

                      {(() => {
                        const stats = buildBatchCrossAnalytics(batch);
                        return (
                          <div className="batch-analytics-bar">
                            <div className="batch-stat-pill">
                              Total Words: <strong>{stats.totalWords}</strong> · Avg: <strong>{stats.avgWords}</strong>
                            </div>
                            {stats.categoriesSummary.length > 0 && (
                              <div className="batch-stat-pill">
                                Categories: <strong>{stats.categoriesSummary.join(', ')}</strong>
                              </div>
                            )}
                            {stats.sharedKeywords.length > 0 && (
                              <div className="batch-stat-pill">
                                Shared Tags: <strong>{stats.sharedKeywords.join(', ')}</strong>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                      <table className="batch-table">
                        <thead>
                          <tr>
                            <th>File Name</th>
                            <th>Category</th>
                            <th>Words</th>
                            <th>Size</th>
                          </tr>
                        </thead>
                        <tbody>
                          {batch.files.map((item, idx) => (
                            <tr
                              key={idx}
                              className="clickable-tr"
                              onClick={() => selectDocument(item, true)}
                            >
                              <td className="mono-cell">{item.fileName}</td>
                              <td>{item.category}</td>
                              <td className="mono-cell">{item.wordCount}</td>
                              <td className="mono-cell">{item.fileSize}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
