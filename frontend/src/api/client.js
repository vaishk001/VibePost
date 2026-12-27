import axios from 'axios';
import { APP_CONFIG } from '../config/env';

let inMemoryAccessToken = null;
let refreshPromise = null;
let unauthorizedHandler = null;

export const SESSION_HINT_KEY = 'vp_session_active';

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function setSessionHint(active) {
  try {
    if (active) {
      localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function hasSessionHint() {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function onSessionExpired(handler) {
  unauthorizedHandler = handler;
}

export const apiClient = axios.create({
  baseURL: APP_CONFIG.apiBaseUrl,
  withCredentials: true,
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: APP_CONFIG.apiBaseUrl,
  withCredentials: true,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryAccessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/signup',
  '/auth/refresh',
  '/auth/logout',
];

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/auth/refresh')
      .then((res) => {
        const data = res.data?.data;
        if (data?.accessToken) {
          setAccessToken(data.accessToken);
        }
        setSessionHint(true);
        return data;
      })
      .catch((err) => {
        setAccessToken(null);
        setSessionHint(false);
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';
    const shouldSkip =
      !originalRequest ||
      originalRequest._retry ||
      originalRequest._skipAuthRefresh ||
      SKIP_REFRESH_PATHS.some((path) => url.includes(path));

    if (status === 401 && !shouldSkip && hasSessionHint()) {
      originalRequest._retry = true;
      try {
        const data = await refreshAccessToken();
        if (data?.accessToken) {
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        } else {
          delete originalRequest.headers.Authorization;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

