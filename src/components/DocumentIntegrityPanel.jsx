import React from 'react';

function DocumentIntegrityPanel({
  selectedDoc,
  integrityAudit,
  dryRunPreview,
  dryRunOpen,
  onToggleDryRun,
}) {
  if (!selectedDoc || !integrityAudit) return null;

  return (
    <>
      {integrityAudit.totalChars > 0 && (
        <div className="coverage-meter" aria-label="AI text coverage progress">
          <div className="coverage-meter-head">
            <span>AI Coverage</span>
            <span>
              {integrityAudit.analyzedChars.toLocaleString('en-US')} /{' '}
              {integrityAudit.totalChars.toLocaleString('en-US')} chars (
              {integrityAudit.coveragePct}%)
            </span>
          </div>
          <div className="coverage-meter-track">
            <div
              className={`coverage-meter-fill ${integrityAudit.isPartialCoverage ? 'is-partial' : 'is-full'}`}
              style={{ width: `${Math.max(0, Math.min(100, integrityAudit.coveragePct))}%` }}
            />
          </div>
        </div>
      )}

      <div className="integrity-strip" aria-label="Document Integrity Passport">
        <span className="integrity-chip">
          <strong>Source:</strong> {integrityAudit.sourceLabel}
        </span>
        <span
          className={`integrity-chip ${integrityAudit.hasAnomalies ? 'integrity-chip--warn' : 'integrity-chip--ok'}`}
        >
          <strong>Audit:</strong>{' '}
          {integrityAudit.hasAnomalies
            ? `${integrityAudit.anomalies.length} ${integrityAudit.anomalies.length === 1 ? 'notice' : 'notices'}`
            : 'Clean UTF-8'}
        </span>
        <span
          className={`integrity-chip ${selectedDoc.encodingWarning ? 'integrity-chip--warn' : 'integrity-chip--ok'}`}
        >
          <strong>Layers:</strong>{' '}
          {selectedDoc.contentLayers && selectedDoc.contentLayers.originalChars > 0
            ? `Original (${selectedDoc.contentLayers.originalChars.toLocaleString('en-US')})` +
              ` / Normalized (${selectedDoc.contentLayers.normalizedChars.toLocaleString('en-US')})` +
              ` / AI (${selectedDoc.contentLayers.aiAnalyzedChars.toLocaleString('en-US')})`
            : 'Original (file) / Normalized (export) / AI'}
        </span>
        {dryRunPreview && (
          <button
            type="button"
            className="btn-copy"
            aria-expanded={dryRunOpen}
            onClick={onToggleDryRun}
          >
            {dryRunOpen ? 'Hide Dry-Run' : 'Dry-Run Preview'}
          </button>
        )}
      </div>

      {integrityAudit.hasAnomalies && (
        <div className="anomaly-banner">
          {integrityAudit.anomalies.map((note, idx) => (
            <div key={`${idx}-${note}`}>{note}</div>
          ))}
        </div>
      )}
    </>
  );
}

export default DocumentIntegrityPanel;
