import axios from 'axios';

const TOKEN_KEY = 'stockroom-token';

function resolveApiBaseUrl() {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return '/api';
  return raw.replace(/\/+$/, '');
}

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage write errors in restricted browser contexts
  }
}

export function clearStoredToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 45000,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    clearStoredToken();
    window.dispatchEvent(new Event('stockroom:unauthorized'));
  }
  return Promise.reject(error);
});

let warmupPromise = null;
export function wakeServer() {
  if (!warmupPromise) {
    warmupPromise = api.get('/health').catch(() => {}).finally(() => {
      warmupPromise = null;
    });
  }
  return warmupPromise;
}

export function messageFrom(error) {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.response?.status === 503) {
    return 'The server is starting up or temporarily unavailable. Please try again in a moment.';
  }
  if (error?.code === 'ECONNABORTED' || error?.message?.toLowerCase().includes('timeout')) {
    return 'The server took too long to respond. It may be waking up — please try again.';
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'You appear to be offline. Check your internet connection and try again.';
  }
  if (!error?.response) {
    return 'Unable to connect to the server. Please check your connection and try again.';
  }
  return error.message || 'Something went wrong';
}
