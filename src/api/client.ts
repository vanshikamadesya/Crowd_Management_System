import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { clearAuthSession, getStoredToken } from '../auth/storage';
import { extractApiErrorMessage } from '../types/api';

type UnauthorizedCallback = () => void;

let onUnauthorized: UnauthorizedCallback | null = null;

/** Ends the session (clears storage and tells the app to go to login). */
export function notifyUnauthorized(): void {
  clearAuthSession();
  onUnauthorized?.();
}

export function registerUnauthorizedHandler(callback: UnauthorizedCallback): () => void {
  onUnauthorized = callback;
  return () => {
    if (onUnauthorized === callback) {
      onUnauthorized = null;
    }
  };
}

const apiBaseUrl = import.meta.env.VITE_API_URL ?? '';

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';
    const isLoginRequest = requestUrl.includes('/auth/login');
    // The API answers 401 for a missing token but 403 "Invalid or expired token"
    // for a bad one; both mean the session is over.
    const isTokenRejected =
      status === 401 ||
      (status === 403 &&
        /token/i.test(extractApiErrorMessage(error.response?.data, '')));

    if (isTokenRejected && !isLoginRequest) {
      notifyUnauthorized();
    }

    return Promise.reject(error);
  },
);

export function getRequestErrorMessage(
  error: unknown,
  fallback = 'Request failed. Please try again.',
): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return extractApiErrorMessage(error.response.data, fallback);
    }
    if (error.request) {
      return 'Unable to reach the server. Please check your connection.';
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
