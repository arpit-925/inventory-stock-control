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
  const status = error?.response?.status;
  const serverMessage = error?.response?.data?.message;
  if (status === 400) {
    const issues = error.response.data?.issues;
    if (Array.isArray(issues) && issues.length) {
      return issues.map((issue) => `${issue.path?.join?.('.') || 'Field'}: ${issue.message}`).join('; ');
    }
    return serverMessage || 'The submitted item details are invalid. Check the fields and try again.';
  }
  if (status === 401) return serverMessage || 'Your session has expired. Please sign in again.';
  if (status === 403) return serverMessage || 'You do not have permission to update this item.';
  if (status === 404) return serverMessage || 'This inventory item could not be found.';
  if (status === 503) {
    return 'The server is starting up or temporarily unavailable. Please try again in a moment.';
  }
  if (status >= 500) return serverMessage || 'The server could not complete the request. Please try again later.';
  if (serverMessage) return serverMessage;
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
