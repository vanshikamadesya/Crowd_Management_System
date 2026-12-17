import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { saveAuthSession } from '../auth/storage';
import { makeJwt } from '../test/jwt';
import { apiClient, getRequestErrorMessage, registerUnauthorizedHandler } from './client';

type Handlers = {
  handlers: Array<{
    fulfilled: (v: unknown) => unknown;
    rejected: (e: unknown) => unknown;
  }>;
};

const requestInterceptor = (config: InternalAxiosRequestConfig) =>
  (apiClient.interceptors.request as unknown as Handlers).handlers[0].fulfilled(config) as InternalAxiosRequestConfig;
const responseRejected = (error: unknown) =>
  (apiClient.interceptors.response as unknown as Handlers).handlers[0].rejected(error) as Promise<never>;

function httpError(status: number, url: string, data: unknown = {}) {
  const config = { url, headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  return new AxiosError('fail', 'ERR', config, {}, {
    status,
    statusText: '',
    headers: {},
    config,
    data,
  });
}

describe('api client', () => {
  it('adds the bearer token', () => {
    const token = makeJwt({ exp: Date.now() / 1000 + 3600 });
    saveAuthSession(token, { email: 'a@b.c' });
    const config = requestInterceptor({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig);
    expect(config.headers.Authorization).toBe(`Bearer ${token}`);
  });

  it('sends no Authorization header when signed out', () => {
    const config = requestInterceptor({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig);
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('ends the session on a 401', async () => {
    const handler = vi.fn();
    const unregister = registerUnauthorizedHandler(handler);
    saveAuthSession(makeJwt({ exp: Date.now() / 1000 + 3600 }), { email: 'a@b.c' });

    await expect(responseRejected(httpError(401, '/sites'))).rejects.toBeInstanceOf(AxiosError);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('cms_auth_token')).toBeNull();
    unregister();
  });

  it('ends the session on 403 "Invalid or expired token" (what this API sends for a bad JWT)', async () => {
    const handler = vi.fn();
    const unregister = registerUnauthorizedHandler(handler);
    await expect(
      responseRejected(httpError(403, '/sites', { message: 'Invalid or expired token' })),
    ).rejects.toBeDefined();
    expect(handler).toHaveBeenCalledTimes(1);
    unregister();
  });

  it('keeps the session on other 403s (permission denied)', async () => {
    const handler = vi.fn();
    const unregister = registerUnauthorizedHandler(handler);
    await expect(
      responseRejected(httpError(403, '/user/create', { errorMessage: 'You are not allowed to create user' })),
    ).rejects.toBeDefined();
    expect(handler).not.toHaveBeenCalled();
    unregister();
  });

  it('does not log out on a failed login (wrong password)', async () => {
    const handler = vi.fn();
    const unregister = registerUnauthorizedHandler(handler);
    await expect(responseRejected(httpError(401, '/auth/login'))).rejects.toBeDefined();
    expect(handler).not.toHaveBeenCalled();
    unregister();
  });

  it('extracts readable error messages', () => {
    expect(getRequestErrorMessage(httpError(404, '/sites/x', { errorMessage: 'Site not found' }))).toBe(
      'Site not found',
    );
    expect(getRequestErrorMessage(httpError(400, '/x', { message: 'Bad payload' }))).toBe('Bad payload');
    expect(getRequestErrorMessage(httpError(500, '/x', ''), 'Fallback')).toBe('Fallback');

    const network = new AxiosError('Network Error', 'ERR_NETWORK', undefined, {});
    expect(getRequestErrorMessage(network)).toBe('Unable to reach the server. Please check your connection.');
    expect(getRequestErrorMessage(new Error('Plain'))).toBe('Plain');
  });
});
