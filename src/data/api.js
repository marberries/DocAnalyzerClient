/**
 * HTTP client layer for communicating with the DocAnalyzerMERN REST API.
 * All requests are proxied to localhost:5001 in development via setupProxy.js.
 */
import axios from 'axios';

axios.defaults.timeout = 60000;

const apiUrl = '/api/';

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      error.message = 'Request timed out after 60 seconds. Please try again.';
    } else if (!error.response) {
      error.message = 'Network error: unable to reach the document analysis server.';
    } else if (error.response.data && (error.response.data.error || error.response.data.message)) {
      error.message = error.response.data.error || error.response.data.message;
    }
    return Promise.reject(error);
  }
);

/**
 * Uploads and analyzes a single document (PDF, DOCX, TXT, JSON, or image).
 * @param {FormData} data Multipart form payload containing the `file` field.
 * @param {object} [options] Optional Axios request configuration (e.g. `onUploadProgress`).
 * @returns {Promise<object>} Analyzed document record.
 */
export const singleFileUpload = async (data, options) => {
  const response = await axios.post(apiUrl + 'singleFile', data, options);
  return response.data;
};

/**
 * Re-runs AI analysis on an existing single document by ID.
 * @param {string} id MongoDB ObjectId of the document.
 * @returns {Promise<object>} Updated document record.
 */
export const reanalyzeSingleFile = async (id) => {
  const response = await axios.post(apiUrl + 'reanalyze/' + encodeURIComponent(id));
  return response.data;
};

/**
 * Fetches the archive list of single documents (compact metadata by default).
 * @param {object} [params] Optional query parameters (`compact`, `category`, `q`).
 * @returns {Promise<Array<object>>} List of document metadata objects.
 */
export const getSingleFiles = async (params = {}) => {
  const { data } = await axios.get(apiUrl + 'getSingleFiles', {
    params: { compact: true, ...params }
  });
  return data;
};

/**
 * Fetches full details (including `extractedText`) for a single document by ID.
 * @param {string} id MongoDB ObjectId of the document.
 * @returns {Promise<object>} Full document record.
 */
export const getSingleFileById = async (id) => {
  const { data } = await axios.get(apiUrl + 'singleFile/' + encodeURIComponent(id));
  return data;
};

/**
 * Uploads and analyzes a batch of documents under a collection title.
 * @param {FormData} data Multipart form payload containing `title` and `files`.
 * @param {object} [options] Optional Axios request configuration (e.g. `onUploadProgress`).
 * @returns {Promise<object>} Created batch collection record.
 */
export const multipleFilesUpload = async (data, options) => {
  const response = await axios.post(apiUrl + 'multipleFiles', data, options);
  return response.data;
};

/**
 * Fetches all batch document collections.
 * @returns {Promise<Array<object>>} List of batch collection records.
 */
export const getMultipleFiles = async () => {
  const { data } = await axios.get(apiUrl + 'getMultipleFiles');
  return data;
};

/**
 * Deletes a single document record by ID.
 * @param {string} id MongoDB ObjectId of the document.
 * @returns {Promise<object>} Deletion confirmation payload.
 */
export const deleteSingleFile = async (id) => {
  const { data } = await axios.delete(apiUrl + encodeURIComponent(id));
  return data;
};

/**
 * Deletes a batch document collection by ID.
 * @param {string} id MongoDB ObjectId of the batch collection.
 * @returns {Promise<object>} Deletion confirmation payload.
 */
export const deleteMultipleFile = async (id) => {
  const { data } = await axios.delete(apiUrl + 'multipleFiles/' + encodeURIComponent(id));
  return data;
};

/**
 * Fetches aggregate archive statistics from the backend.
 * @returns {Promise<object>} Archive statistics payload.
 */
export const getStats = async () => {
  const { data } = await axios.get(apiUrl + 'stats');
  return data;
};

/**
 * Checks backend API, database, and Gemini AI configuration health.
 * @returns {Promise<object>} Health status payload.
 */
export const getHealth = async () => {
  const { data } = await axios.get(apiUrl + 'health');
  return data;
};
