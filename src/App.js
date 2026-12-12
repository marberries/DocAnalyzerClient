import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import FileUploadScreen from './screens/FileUploadScreen';
import {
  getSingleFiles, getSingleFileById,
  getMultipleFiles,
  deleteSingleFile,
  deleteMultipleFile,
  reanalyzeSingleFile,
  getHealth,
} from './data/api';

const CATEGORIES = [
  'All',
  'Legal / Contract',
  'Financial Report',
  'Academic / Research',
  'Technical Documentation',
  'General Document',
];

function App() {
  const [singleFiles, setSingleFiles] = useState([]);
  const [multipleFiles, setMultipleFiles] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [activeTab, setActiveTab] = useState('single');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [apiConnected, setApiConnected] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [health, setHealth] = useState(null);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const searchInputRef = useRef(null);
  const selectDocument = async (d) => { setCopiedText(false); setSelectedDoc(d); if (!d || !d._id || d.extractedText !== undefined) return; try { setIsLoadingText(true); const f = await getSingleFileById(d._id); if (f) { setSelectedDoc(p => p && p._id === f._id ? f : p); setSingleFiles(p => p.map(x => x._id === f._id ? f : x)); } } catch (e) {} finally { setIsLoadingText(false); } };
  const handleCopyText = async () => { if (!selectedDoc?.extractedText) return; try { await navigator.clipboard?.writeText(selectedDoc.extractedText); setCopiedText(true); setTimeout(() => setCopiedText(false), 2000); } catch (e) {} };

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
  useEffect(() => { const h = (e) => { if (e.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) { e.preventDefault(); setActiveTab('single'); searchInputRef.current?.focus(); } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);

  useEffect(() => {
    let active = true;

    const loadHealth = async () => {
      try {
        const data = await getHealth();
        if (active) setHealth(data);
      } catch (error) {
        if (active) setHealth(null);
      }
    };

    loadHealth();
    const timer = setInterval(loadHealth, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleSingleAnalyzed = (newDoc) => {
    setActiveTab('single');
    setSelectedCategory('All');
    setSearchQuery('');
    setSelectedDoc(newDoc);
    loadAllData(false);
  };

  const handleBatchAnalyzed = (newBatch) => {
    setActiveTab('multiple');
    if (newBatch && newBatch.files && newBatch.files.length > 0) {
      setSelectedDoc(newBatch.files[0]);
    }
    loadAllData(false);
  };

  const handleReanalyze = async () => {
    if (!selectedDoc || !selectedDoc._id) return;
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
      alert(`Failed to run AI analysis: ${message}`);
    } finally {
      setIsReanalyzing(false);
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await deleteSingleFile(id);
      const updated = singleFiles.filter((item) => item._id !== id);
      setSingleFiles(updated);
      if (selectedDoc && selectedDoc._id === id) {
        if (updated.length > 0) selectDocument(updated[0]); else setSelectedDoc(null);
      }
    } catch (error) {
      alert('Failed to delete record from database.');
    }
  };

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
      alert("Failed to delete batch collection from database.");
    }
  };

  const getCategoryClass = (category) => {
    switch (category) {
      case 'Legal / Contract':
        return 'badge badge-legal';
      case 'Financial Report':
        return 'badge badge-finance';
      case 'Academic / Research':
        return 'badge badge-academic';
      case 'Technical Documentation':
        return 'badge badge-tech';
      default:
        return 'badge badge-general';
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'Just now';
    const d = new Date(isoString);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredSingleFiles = singleFiles.filter((file) => {
    const matchesCategory =
      selectedCategory === 'All' || file.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      (file.fileName && file.fileName.toLowerCase().includes(q)) ||
      (file.summary && file.summary.toLowerCase().includes(q)) ||
      (file.keywords && file.keywords.some((kw) => kw.toLowerCase().includes(q)));
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-block">
            <h1 className="brand-title">DocAnalyzer</h1>
            <span className="brand-sep">/</span>
            <span className="brand-subtitle">
              Intelligent Document Parsing & Metadata Registry
            </span>
          </div>

          <div className="topbar-meta">
            <span className="meta-counter">
              Database: <strong>{singleFiles.length}</strong> docs ·{' '}
              <strong>{multipleFiles.length}</strong> batches
            </span>
            <span
              className={`connection-pill ${
                apiConnected ? 'pill-online' : 'pill-offline'
              }`}
            >
              <span className="dot" />
              {apiConnected ? 'Backend :5001 Online' : 'Backend Offline'}
            </span>
            {health && (
              <span
                className={`connection-pill ${
                  health.database === 'connected' ? 'pill-online' : 'pill-offline'
                }`}
              >
                <span className="dot" />
                DB: {health.database}
              </span>
            )}
            {health && (
              <span
                className={`connection-pill ${
                  health.aiKeyValid ? 'pill-online' : 'pill-offline'
                }`}
              >
                <span className="dot" />
                AI:{' '}
                {health.aiKeyValid
                  ? 'ready'
                  : health.aiConfigured
                  ? 'key invalid'
                  : 'not configured'}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="workspace">
        <FileUploadScreen onBatchAnalyzed={handleBatchAnalyzed} onSingleAnalyzed={handleSingleAnalyzed} hasDocuments={singleFiles.length > 0} />

        <div className="content-column">
          <section className="result-spotlight">
            <div className="spotlight-header">
              <div>
                <div className="step-badge">STEP 2 · ANALYSIS OUTPUT</div>
                {selectedDoc ? (
                  <div className="spotlight-title-row">
                    <h2 className="spotlight-title">{selectedDoc.fileName}</h2>
                    <span className={getCategoryClass(selectedDoc.category)}>
                      {selectedDoc.category || 'General Document'}
                    </span>
                    <span
                      className={`ai-pill ${
                        selectedDoc.aiAnalyzed ? 'ai-yes' : 'ai-no'
                      }`}
                    >
                      {selectedDoc.aiAnalyzed
                        ? 'Gemini AI Verified'
                        : 'Local Text Parser'}
                    </span>
                  </div>
                ) : (
                  <h2 className="spotlight-title">No Document Selected Yet</h2>
                )}
              </div>

              {selectedDoc && (
                <div className="spotlight-actions">
                  {selectedDoc._id && (
                    <button
                      type="button"
                      className={selectedDoc.aiAnalyzed ? 'btn-outline' : 'btn-reanalyze'}
                      disabled={isReanalyzing}
                      onClick={handleReanalyze}
                    >
                      {isReanalyzing ? 'Running AI...' : 'Re-analyze with AI'}
                    </button>
                  )}
                  {selectedDoc.filePath && (
                    <a
                      href={`/${selectedDoc.filePath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline"
                    >
                      Download / Open Original
                    </a>
                  )}
                </div>
              )}
            </div>

            {selectedDoc && !selectedDoc.aiAnalyzed && selectedDoc.aiError && (
              <div className="ai-diagnostic-bar">
                <strong>AI Status Notice:</strong> {selectedDoc.aiError}
              </div>
            )}

            {!selectedDoc ? (
              <div className="empty-spotlight">
                Upload a document on the left panel or click any item in the archive below to view its structured analysis here.
              </div>
            ) : (
              <div className="spotlight-body">
                <div className="metrics-strip">
                  <div className="metric-item">
                    <span className="metric-label">Word Count</span>
                    <span className="metric-value">
                      {selectedDoc.wordCount || 0}
                    </span>
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">File Size</span>
                    <span className="metric-value">{selectedDoc.fileSize}</span>
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Keywords Found</span>
                    <span className="metric-value">
                      {selectedDoc.keywords ? selectedDoc.keywords.length : 0}
                    </span>
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Processed At</span>
                    <span className="metric-value">
                      {formatDate(selectedDoc.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="analysis-grid">
                  <div className="analysis-block">
                    <span className="box-label">Executive Summary (English)</span>
                    <p className="summary-paragraph">
                      {selectedDoc.summary || 'No summary generated.'}
                    </p>

                    {selectedDoc.keyFindings &&
                      selectedDoc.keyFindings.length > 0 && (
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

                    {selectedDoc.keywords &&
                      selectedDoc.keywords.length > 0 && (
                        <div className="keyword-row">
                          <span className="kw-prefix">Extracted Tags:</span>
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

                  <div className="analysis-block">
                    <div className="box-header-row"><span className="box-label" style={{marginBottom:0}}>Extracted Document Text (Readable View)</span><button type="button" className="btn-copy" disabled={!selectedDoc.extractedText||isLoadingText} onClick={handleCopyText}>{copiedText?'Copied!':'Copy Text'}</button></div><div className="extracted-text-box">{isLoadingText?'Loading full document text...':selectedDoc.extractedText||'No plain text content was extracted from this file.'}</div>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="registry-panel">
            <div className="step-badge">STEP 3 · INDEXED ARCHIVE</div>
            <div className="registry-toolbar">
              <div className="view-tabs">
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'single' ? 'active' : ''}`}
                  onClick={() => setActiveTab('single')}
                >
                  Single Documents ({singleFiles.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${
                    activeTab === 'multiple' ? 'active' : ''
                  }`}
                  onClick={() => setActiveTab('multiple')}
                >
                  Batch Collections ({multipleFiles.length})
                </button>
              </div>

              {activeTab === 'single' && (
                <div className="search-wrap">
                  <input
                    type="text"
                    className="search-input"
                    ref={searchInputRef} placeholder="Search archive... (press /)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="clear-search"
                      onClick={() => setSearchQuery('')}
                    >
                      Reset
                    </button>
                  )}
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
                  <div className="empty-state">Loading records...</div>
                ) : filteredSingleFiles.length === 0 ? (
                  <div className="empty-state">
                    No documents found for this filter.
                  </div>
                ) : (
                  <div className="archive-list">
                    {filteredSingleFiles.map((file) => {
                      const isSelected =
                        selectedDoc && selectedDoc._id === file._id;
                      return (
                        <div
                          key={file._id}
                          className={`archive-row ${
                            isSelected ? 'selected-row' : ''
                          }`}
                          onClick={() => selectDocument(file)}
                        >
                          <div className="archive-row-main">
                            <span className={getCategoryClass(file.category)}>
                              {file.category || 'General Document'}
                            </span>
                            <span className="archive-filename">
                              {file.fileName}
                            </span>
                            <span className="archive-meta">
                              {file.wordCount || 0} words · {file.fileSize}
                            </span>
                          </div>

                          <div className="archive-row-actions">
                            <button
                              type="button"
                              className="btn-inspect"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectDocument(file);
                              }}
                            >
                              {isSelected ? 'Viewing' : 'Inspect'}
                            </button>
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
                  <div className="empty-state">
                    No batch collections indexed yet.
                  </div>
                ) : (
                  multipleFiles.map((batch) => (
                    <div key={batch._id} className="doc-card">
                      <div className="doc-card-top">
                        <div className="doc-title-row">
                          <span className="badge badge-tech">
                            {batch.files.length} files
                          </span>
                          <h3 className="doc-filename">{batch.title}</h3>
                        </div>
                        <div className="archive-row-actions">
                          <span className="archive-meta">
                            {formatDate(batch.createdAt)}
                          </span>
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

                      <table className="batch-table">
                        <thead>
                          <tr>
                            <th>File Name</th>
                            <th>Category</th>
                            <th>Words</th>
                            <th>Size</th>
                            <th>Inspect</th>
                          </tr>
                        </thead>
                        <tbody>
                          {batch.files.map((item, idx) => (
                            <tr
                              key={idx}
                              className="clickable-tr"
                              onClick={() => selectDocument(item)}
                            >
                              <td className="mono-cell">{item.fileName}</td>
                              <td>{item.category}</td>
                              <td className="mono-cell">{item.wordCount}</td>
                              <td className="mono-cell">{item.fileSize}</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn-inspect"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    selectDocument(item);
                                  }}
                                >
                                  Inspect
                                </button>
                              </td>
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

      <footer className="app-footer">
        <span>DocAnalyzer MERN Client · Full-Stack Document Analysis System</span>
        <span>API Proxy: /api → http://localhost:5001</span>
      </footer>
    </div>
  );
}

export default App;
