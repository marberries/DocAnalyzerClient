import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import FileUploadScreen from './screens/FileUploadScreen';
import {
  getSingleFiles,
  getSingleFileById,
  getMultipleFiles,
  deleteSingleFile,
  deleteMultipleFile,
  reanalyzeSingleFile,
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
  const [sortBy, setSortBy] = useState('newest');
  const [apiConnected, setApiConnected] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const searchInputRef = useRef(null);

  const selectDocument = async (doc) => {
    setCopiedText(false);
    setSelectedDoc(doc);
    if (!doc || !doc._id || doc.extractedText !== undefined) return;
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

  const handleCopyText = async () => {
    if (!selectedDoc || !selectedDoc.extractedText) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(selectedDoc.extractedText);
        setCopiedText(true);
        setTimeout(() => setCopiedText(false), 2000);
      }
    } catch (error) {
      // Ignore clipboard permission errors
    }
  };

  const handleExportReport = () => {
    if (!selectedDoc) return;
    const lines = [
      `Document: ${selectedDoc.fileName || 'Untitled'}`,
      `Category: ${selectedDoc.category || 'General Document'}`,
      `Size: ${selectedDoc.fileSize || '—'} | Words: ${selectedDoc.wordCount || 0}`,
      '',
      'SUMMARY',
      selectedDoc.summary || 'No summary available.',
      '',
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
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const baseName = (selectedDoc.fileName || 'document').replace(/\.[^/.]+$/, '');
    link.href = url;
    link.download = `${baseName}-report.txt`;
    link.click();
    URL.revokeObjectURL(url);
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
      if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        setActiveTab('single');
        if (searchInputRef.current) searchInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
      alert(`Analysis failed: ${message}`);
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
        if (updated.length > 0) selectDocument(updated[0]);
        else setSelectedDoc(null);
      }
    } catch (error) {
      alert('Failed to delete document.');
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
      alert('Failed to delete batch collection.');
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
        (file.keywords && file.keywords.some((kw) => kw.toLowerCase().includes(q)));
      return matchesCategory && matchesQuery;
    })
    .sort((a, b) => {
      if (sortBy === 'words') return (b.wordCount || 0) - (a.wordCount || 0);
      if (sortBy === 'name') return (a.fileName || '').localeCompare(b.fileName || '');
      return 0;
    });

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-block">
            <span className="brand-mark" aria-hidden="true">D</span>
            <h1 className="brand-title">DocAnalyzer</h1>
          </div>

          <div className="topbar-meta">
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
        <FileUploadScreen
          onBatchAnalyzed={handleBatchAnalyzed}
          onSingleAnalyzed={handleSingleAnalyzed}
        />

        <div className="content-column">
          <section className="result-spotlight">
            <div className="spotlight-header">
              <div className="spotlight-heading-group">
                {selectedDoc ? (
                  <>
                    <h2 className="spotlight-title">{selectedDoc.fileName}</h2>
                    <div className="doc-meta-line">
                      <span>{selectedDoc.category || 'General Document'}</span>
                      <span className="meta-sep">·</span>
                      <span>{selectedDoc.fileSize || '—'}</span>
                      <span className="meta-sep">·</span>
                      <span>{selectedDoc.wordCount || 0} words</span>
                      <span className="meta-sep">·</span>
                      <span>{formatDate(selectedDoc.createdAt)}</span>
                    </div>
                  </>
                ) : (
                  <h2 className="spotlight-title">Select a document</h2>
                )}
              </div>

              {selectedDoc && (
                <div className="spotlight-actions">
                  {selectedDoc._id && (
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={isReanalyzing}
                      onClick={handleReanalyze}
                    >
                      {isReanalyzing ? 'Analyzing...' : 'Re-analyze'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={handleExportReport}
                  >
                    Export .txt
                  </button>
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

            {selectedDoc && !selectedDoc.aiAnalyzed && selectedDoc.aiError && (
              <div className="ai-diagnostic-bar">{selectedDoc.aiError}</div>
            )}

            {!selectedDoc ? (
              <div className="empty-spotlight">
                Upload a file on the left or choose an existing document from the archive below.
              </div>
            ) : (
              <div className="spotlight-body">
                <div className="analysis-grid">
                  <div className="analysis-block">
                    <span className="box-label">Summary</span>
                    <p className="summary-paragraph">
                      {selectedDoc.summary || 'No summary generated.'}
                    </p>

                    {selectedDoc.keyFindings && selectedDoc.keyFindings.length > 0 && (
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

                    {selectedDoc.keywords && selectedDoc.keywords.length > 0 && (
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

                  <div className="analysis-block">
                    <div className="box-header-row">
                      <span className="box-label">Document Text</span>
                      <button
                        type="button"
                        className="btn-copy"
                        disabled={!selectedDoc.extractedText || isLoadingText}
                        onClick={handleCopyText}
                      >
                        {copiedText ? 'Copied' : 'Copy Text'}
                      </button>
                    </div>
                    <div className="extracted-text-box">
                      {isLoadingText
                        ? 'Loading text...'
                        : selectedDoc.extractedText ||
                          'No plain text content extracted.'}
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
                  <div className="empty-state">No matching documents.</div>
                ) : (
                  <div className="archive-list">
                    {filteredSingleFiles.map((file) => {
                      const isSelected = selectedDoc && selectedDoc._id === file._id;
                      return (
                        <div
                          key={file._id}
                          className={`archive-row ${
                            isSelected ? 'selected-row' : ''
                          }`}
                          onClick={() => selectDocument(file)}
                        >
                          <div className="archive-row-main">
                            <span className="archive-filename">{file.fileName}</span>
                            <span className="archive-category">
                              {file.category || 'General Document'}
                            </span>
                            <span className="archive-meta">
                              {file.wordCount || 0} words · {file.fileSize}
                            </span>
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
                        <div className="archive-row-actions">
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
