import axios from 'axios';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 20000 });
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('stockroom-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    sessionStorage.removeItem('stockroom-token');
    window.dispatchEvent(new Event('stockroom:unauthorized'));
  }
  return Promise.reject(error);
});

export function messageFrom(error) {
  return error.response?.data?.message || error.message || 'Something went wrong';
}
