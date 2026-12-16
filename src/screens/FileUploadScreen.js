import React, { useState } from 'react';
import { singleFileUpload, multipleFilesUpload } from '../data/api';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

const ACCEPTED_EXTENSIONS = '.pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg';

const readServerError = (err) => {
  const data = err && err.response ? err.response.data : null;
  if (typeof data === 'string' && data.trim()) return data;
  if (data && data.error) return data.error;
  if (err && err.message) return err.message;
  return 'Unknown error';
};

const FileUploadScreen = ({ onSingleAnalyzed, onBatchAnalyzed }) => {
  const [mode, setMode] = useState('single');
  const [singleFile, setSingleFile] = useState(null);
  const [multipleFiles, setMultipleFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const uploadOptions = {
    onUploadProgress: (progressEvent) => {
      const { loaded, total } = progressEvent;
      if (total) {
        const pct = Math.min(92, Math.floor((loaded * 100) / total));
        setProgress(pct);
      }
    },
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isProcessing) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDropSingle = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const dropped = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null;
    if (dropped) {
      setSingleFile(dropped);
      setProgress(0);
      setFeedback({ type: '', text: '' });
    }
  };

  const handleDropBatch = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const dropped = e.dataTransfer && e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (dropped.length > 0) {
      setMultipleFiles(dropped);
      setProgress(0);
      setFeedback({ type: '', text: '' });
    }
  };

  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    if (!singleFile) {
      setFeedback({ type: 'error', text: 'Select a file to analyze.' });
      return;
    }
    try {
      setIsProcessing(true);
      setFeedback({ type: 'info', text: 'Analyzing document...' });
      const formData = new FormData();
      formData.append('file', singleFile);

      const createdDoc = await singleFileUpload(formData, uploadOptions);
      setProgress(100);
      setSingleFile(null);
      const input = document.getElementById('single-file-input');
      if (input) input.value = '';
      setFeedback({ type: 'success', text: `Saved "${createdDoc.fileName}"` });
      if (onSingleAnalyzed) onSingleAnalyzed(createdDoc);
    } catch (err) {
      setProgress(0);
      setFeedback({
        type: 'error',
        text: readServerError(err),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    if (!multipleFiles || multipleFiles.length === 0) {
      setFeedback({ type: 'error', text: 'Select at least one file.' });
      return;
    }
    const count = multipleFiles.length;
    if (count > 20) {
      setFeedback({ type: 'error', text: 'Maximum 20 files per batch.' });
      return;
    }
    try {
      setIsProcessing(true);
      setFeedback({ type: 'info', text: `Analyzing ${count} files...` });
      const formData = new FormData();
      formData.append('title', title.trim() || `Batch (${count} files)`);
      for (let i = 0; i < count; i++) {
        formData.append('files', multipleFiles[i]);
      }

      const createdBatch = await multipleFilesUpload(formData, uploadOptions);
      setProgress(100);
      setMultipleFiles([]);
      setTitle('');
      const input = document.getElementById('multi-file-input');
      if (input) input.value = '';
      setFeedback({ type: 'success', text: `Saved batch (${count} files)` });
      if (onBatchAnalyzed) onBatchAnalyzed(createdBatch);
    } catch (err) {
      setProgress(0);
      setFeedback({
        type: 'error',
        text: readServerError(err),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <aside className="upload-panel">
      <div className="panel-header-row">
        <h2 className="panel-title">Upload Document</h2><span className="step-badge">Step 1 · Upload</span>
        <div className="mode-switch">
          <button
            type="button"
            className={`mode-btn ${mode === 'single' ? 'active' : ''}`}
            onClick={() => {
              setMode('single');
              setProgress(0);
              setFeedback({ type: '', text: '' });
            }}
          >
            Single
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'batch' ? 'active' : ''}`}
            onClick={() => {
              setMode('batch');
              setProgress(0);
              setFeedback({ type: '', text: '' });
            }}
          >
            Batch
          </button>
        </div>
      </div>

      {mode === 'single' ? (
        <form onSubmit={handleSingleSubmit}>
          <label
            htmlFor="single-file-input"
            className={`drop-zone ${isDragging ? 'drop-zone--active' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDropSingle}
          >
            <span className="drop-title">
              {singleFile ? singleFile.name : 'Drop file or browse'}
            </span>
            <span className="drop-sub">
              {singleFile
                ? `${(singleFile.size / 1024).toFixed(1)} KB`
                : 'PDF, DOCX, TXT, MD, CSV, JSON, PNG, JPG'}
            </span>
            <input
              id="single-file-input"
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              className="hidden-file-input"
              disabled={isProcessing}
              onChange={(e) => {
                setSingleFile(e.target.files[0] || null);
                setProgress(0);
                setFeedback({ type: '', text: '' });
              }}
            />
          </label>

          <div className="action-row">
            <button
              type="submit"
              className="btn-primary"
              disabled={isProcessing || !singleFile}
            >
              {isProcessing ? 'Analyzing...' : 'Analyze'}
            </button>
            {(isProcessing || progress > 0) && (
              <div className="progress-box">
                <CircularProgressbar
                  value={progress}
                  text={`${progress}%`}
                  styles={buildStyles({
                    textSize: '26px',
                    pathColor: '#0f6cbd',
                    textColor: '#242424',
                    trailColor: '#edebe9',
                  })}
                />
              </div>
            )}
          </div>
        </form>
      ) : (
        <form onSubmit={handleBatchSubmit}>
          <div className="form-group">
            <input
              id="batch-title-input"
              type="text"
              className="text-input"
              value={title}
              disabled={isProcessing}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Collection title (optional)"
            />
          </div>

          <label
            htmlFor="multi-file-input"
            className={`drop-zone ${isDragging ? 'drop-zone--active' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDropBatch}
          >
            <span className="drop-title">
              {multipleFiles.length > 0
                ? `${multipleFiles.length} file(s) selected`
                : 'Drop files or browse'}
            </span>
            <span className="drop-sub">Up to 20 files per batch</span>
            <input
              id="multi-file-input"
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              className="hidden-file-input"
              multiple
              disabled={isProcessing}
              onChange={(e) => {
                setMultipleFiles(e.target.files || []);
                setProgress(0);
                setFeedback({ type: '', text: '' });
              }}
            />
          </label>

          <div className="action-row">
            <button
              type="submit"
              className="btn-primary"
              disabled={isProcessing || multipleFiles.length === 0}
            >
              {isProcessing ? 'Analyzing...' : 'Analyze Batch'}
            </button>
            {(isProcessing || progress > 0) && (
              <div className="progress-box">
                <CircularProgressbar
                  value={progress}
                  text={`${progress}%`}
                  styles={buildStyles({
                    textSize: '26px',
                    pathColor: '#0f6cbd',
                    textColor: '#242424',
                    trailColor: '#edebe9',
                  })}
                />
              </div>
            )}
          </div>
        </form>
      )}

      {feedback.text && (
        <div className={`status-banner status-${feedback.type}`}>
          {feedback.text}
        </div>
      )}
    </aside>
  );
};

export default FileUploadScreen;
