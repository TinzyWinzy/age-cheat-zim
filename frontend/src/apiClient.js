/**
 * Centralised API client.
 * Automatically attaches the JWT token from localStorage
 * to every request, so individual components don't need to manage auth.
 */
import API_URL from './apiConfig';

const getToken = () => {
  return localStorage.getItem('agetrust_token') || '';
};

const getApiKey = () => {
  return import.meta.env.VITE_API_KEY || localStorage.getItem('agetrust_api_key') || '';
};

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const apiKey = getApiKey();
  const headers = {
    ...options.headers,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
}

export default apiFetch;