import React from 'react';

export const CATEGORIES = [
  'All',
  'Legal / Contract',
  'Financial Report',
  'Academic / Research',
  'Technical Documentation',
  'General Document',
];

export const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const escapeCsvCell = (value) => {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const downloadClientBlob = (content, mimeType, filename) => {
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

export const buildIntegrityReport = (doc) => {
  if (!doc) return null;
  const text = doc.extractedText || '';
  const totalChars =
    typeof doc.totalChars === 'number' && doc.totalChars > 0
      ? doc.totalChars
      : text.length;
  const isImage = Boolean(doc.fileType && doc.fileType.startsWith('image/'));
  const analyzedChars =
    typeof doc.analyzedChars === 'number' && doc.analyzedChars >= 0
      ? Math.min(totalChars, doc.analyzedChars)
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
    if (totalChars === 0) {
      coverageLabel = 'AI coverage unavailable (no extracted characters)';
      isPartialCoverage = true;
    } else if (analyzedChars < totalChars) {
      const pct = Math.floor((analyzedChars / totalChars) * 100);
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

  const coveragePct =
    totalChars > 0 && doc.aiAnalyzed
      ? analyzedChars >= totalChars
        ? 100
        : Math.floor((analyzedChars / totalChars) * 100)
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

export const deriveStructureUnits = (doc) => {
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

export const buildDryRunPreview = (doc, audit) => {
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

export const buildSearchHitContext = (doc, query, units) => {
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

export const buildMultiChunkSummaries = (doc, units, chunkSize = 1800, overlap = 240) => {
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

export const buildBatchCrossAnalytics = (batch) => {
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

export const buildContextualVisuals = (doc) => {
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

  const flightPattern = new RegExp(
  '(?:^|[^a-zA-Zа-яА-ЯёЁ0-9_])' +
    '(flight|boarding pass|airline|airport|departure|arrival|' +
    'terminal|gate|layover|aircraft|авиабилет|рейс|вылет|прил[её]т|аэропорт|перел[её]т)' +
    '(?=$|[^a-zA-Zа-яА-ЯёЁ0-9_])',
  'i'
);
const isFlight = flightPattern.test(hay);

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

export const hlText = (t, q) => {
  const source = String(t || '');
  const needle = String(q || '').trim();
  if (!needle) return source;
  const lowerSource = source.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const parts = [];
  let cursor = 0;
  let matchIdx = lowerSource.indexOf(lowerNeedle, 0);
  let keyIdx = 0;
  while (matchIdx !== -1) {
    if (matchIdx > cursor) parts.push(source.slice(cursor, matchIdx));
    parts.push(
      <mark key={keyIdx} className="text-highlight">
        {source.slice(matchIdx, matchIdx + needle.length)}
      </mark>
    );
    keyIdx += 1;
    cursor = matchIdx + needle.length;
    matchIdx = lowerSource.indexOf(lowerNeedle, cursor);
  }
  if (cursor < source.length) parts.push(source.slice(cursor));
  return parts;
};

