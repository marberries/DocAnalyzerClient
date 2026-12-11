/**
 * HTTP client layer for communicating with the DocAnalyzerMERN REST API.
 * All requests are proxied to localhost:5001 in development via setupProxy.js.
 */
import axios from 'axios';

axios.defaults.timeout = 60000;

const apiUrl = '/api/';

export const singleFileUpload = async (data, options) => {
  try {
    const response = await axios.post(apiUrl + 'singleFile', data, options);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const reanalyzeSingleFile = async (id) => {
  try {
    const response = await axios.post(apiUrl + 'reanalyze/' + id);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getSingleFiles = async (params = {}) => {
  try {
    const { data } = await axios.get(apiUrl + 'getSingleFiles', { params: { compact: true, ...params } });
    return data;
  } catch (error) {
    throw error;
  }
};

export const getSingleFileById = async (id) => {
  try {
    const { data } = await axios.get(apiUrl + 'singleFile/' + id);
    return data;
  } catch (error) {
    throw error;
  }
};

export const multipleFilesUpload = async (data, options) => {
  try {
    const response = await axios.post(apiUrl + 'multipleFiles', data, options);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getMultipleFiles = async () => {
  try {
    const { data } = await axios.get(apiUrl + 'getMultipleFiles');
    return data;
  } catch (error) {
    throw error;
  }
};

export const deleteSingleFile = async (id) => {
  try {
    const { data } = await axios.delete(apiUrl + id);
    return data;
  } catch (error) {
    throw error;
  }
};

export const deleteMultipleFile = async (id) => {
  try {
    const { data } = await axios.delete(apiUrl + 'multipleFiles/' + id);
    return data;
  } catch (error) {
    throw error;
  }
};

export const getStats = async () => {
  const { data } = await axios.get(apiUrl + 'stats');
  return data;
};

export const getHealth = async () => {
  const { data } = await axios.get('/api/health');
  return data;
};
