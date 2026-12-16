/**
 * HTTP client layer for communicating with the DocAnalyzerMERN REST API.
 * All requests are proxied to localhost:5001 in development via setupProxy.js.
 */
import axios from 'axios';

axios.defaults.timeout = 60000;

const apiUrl = '/api/';

const parseBlobError = async (blob) => {
  try {
    const text = await blob.text();
    const parsed = JSON.parse(text);
    return parsed.error || parsed.message || null;
  } catch (ignored) {
    return null;
  }
};

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.code === 'ECONNABORTED') {
      error.message = 'Request timed out after 60 seconds. Please try again.';
    } else if (!error.response) {
      error.message = 'Network error: unable to reach the document analysis server.';
    } else if (error.response.data instanceof Blob) {
      const extracted = await parseBlobError(error.response.data);
      if (extracted) error.message = extracted;
    } else if (error.response.data && (error.response.data.error || error.response.data.message)) {
      error.message = error.response.data.error || error.response.data.message;
    }
    return Promise.reject(error);
  }
);

const extractFilenameFromDisposition = (headerValue, fallbackName) => {
  if (!headerValue) return fallbackName;
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch (ignored) { /* fall through */ }
  }
  const asciiMatch = headerValue.match(/filename="?([^";]+)"?/i);
  if (asciiMatch && asciiMatch[1]) {
    return asciiMatch[1].trim();
  }
  return fallbackName;
};

const triggerBrowserDownload = (blobData, filename) => {
  const url = URL.createObjectURL(blobData);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const singleFileUpload = async (data, options) => {
  const response = await axios.post(apiUrl + 'singleFile', data, options);
  return response.data;
};

export const reanalyzeSingleFile = async (id) => {
  const response = await axios.post(apiUrl + 'reanalyze/' + encodeURIComponent(id));
  return response.data;
};

export const getSingleFiles = async (params = {}) => {
  const { data } = await axios.get(apiUrl + 'getSingleFiles', {
    params: { compact: true, ...params }
  });
  return data;
};

export const getSingleFileById = async (id) => {
  const { data } = await axios.get(apiUrl + 'singleFile/' + encodeURIComponent(id));
  return data;
};

/**
 * Downloads a single document converted to DOCX, PDF, or XLSX.
 * @param {string} id MongoDB ObjectId of the document.
 * @param {'docx'|'pdf'|'xlsx'} format Target file format.
 * @param {'document'|'report'} mode Export content mode.
 * @param {string} [fallbackName] Default filename if header is absent.
 */
export const exportSingleFile = async (id, format = 'docx', mode = 'report', fallbackName = 'document') => {
  const response = await axios.get(apiUrl + 'singleFile/' + encodeURIComponent(id) + '/export', {
    params: { format, mode },
    responseType: 'blob'
  });
  const suffix = mode === 'report' ? '-report' : '';
  const defaultFile = `${fallbackName.replace(/\.[^/.]+$/, '') || 'document'}${suffix}.${format}`;
  const filename = extractFilenameFromDisposition(response.headers['content-disposition'], defaultFile);
  triggerBrowserDownload(response.data, filename);
  return filename;
};

export const multipleFilesUpload = async (data, options) => {
  const response = await axios.post(apiUrl + 'multipleFiles', data, options);
  return response.data;
};

export const getMultipleFiles = async () => {
  const { data } = await axios.get(apiUrl + 'getMultipleFiles');
  return data;
};

/**
 * Downloads a batch collection report in XLSX, DOCX, or PDF format.
 * @param {string} id MongoDB ObjectId of the batch collection.
 * @param {'xlsx'|'docx'|'pdf'} format Target file format.
 * @param {string} [fallbackTitle] Default collection title.
 */
export const exportMultipleFile = async (id, format = 'xlsx', fallbackTitle = 'batch-collection') => {
  const response = await axios.get(apiUrl + 'multipleFiles/' + encodeURIComponent(id) + '/export', {
    params: { format },
    responseType: 'blob'
  });
  const defaultFile = `${fallbackTitle.replace(/\.[^/.]+$/, '') || 'batch-collection'}-batch.${format}`;
  const filename = extractFilenameFromDisposition(response.headers['content-disposition'], defaultFile);
  triggerBrowserDownload(response.data, filename);
  return filename;
};

export const deleteSingleFile = async (id) => {
  const { data } = await axios.delete(apiUrl + encodeURIComponent(id));
  return data;
};

export const deleteMultipleFile = async (id) => {
  const { data } = await axios.delete(apiUrl + 'multipleFiles/' + encodeURIComponent(id));
  return data;
};

export const getStats = async () => {
  const { data } = await axios.get(apiUrl + 'stats');
  return data;
};

export const compareDocuments = async (sourceId, targetId) => {
  const { data } = await axios.post(apiUrl + "compare", { sourceId, targetId });
  return data;
};

export const getHealth = async () => {
  const { data } = await axios.get(apiUrl + 'health');
  return data;
};

export const clearAllDocuments = async () => { const b = (process.env.REACT_APP_API_URL || "http://localhost:8080/api").replace(/\/$/, ""); return (await axios.delete(`${b}/clearAll`)).data; };

export const fetchDocumentAnalytics=async(id)=>{const b=(process.env.REACT_APP_API_URL||"http://localhost:8080/api").replace(/\/$/,"");return(await axios.get(`${b}/singleFile/${id}/analytics`)).data;};
export const redactDocumentText=async(id)=>{const b=(process.env.REACT_APP_API_URL||"http://localhost:8080/api").replace(/\/$/,"");return(await axios.post(`${b}/singleFile/${id}/redact`)).data;};
