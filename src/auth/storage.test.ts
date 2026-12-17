import { describe, expect, it } from 'vitest';
import { makeJwt } from '../test/jwt';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  getTokenExpiry,
  isTokenExpired,
  saveAuthSession,
} from './storage';

describe('auth storage', () => {
  it('saves, reads and clears the session', () => {
    const token = makeJwt({ exp: Date.now() / 1000 + 3600 });
    saveAuthSession(token, { email: 'test@test.com', name: 'Test' });
    expect(getStoredToken()).toBe(token);
    expect(getStoredUser()).toEqual({ email: 'test@test.com', name: 'Test' });

    clearAuthSession();
    expect(getStoredToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it('drops an expired token on read', () => {
    saveAuthSession(makeJwt({ exp: Date.now() / 1000 - 60 }), { email: 'a@b.c' });
    expect(getStoredToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it('reads the exp claim', () => {
    expect(getTokenExpiry(makeJwt({ exp: 1797519814 }))).toBe(1797519814000);
    expect(getTokenExpiry(makeJwt({}))).toBeNull();
    expect(getTokenExpiry('not-a-jwt')).toBeNull();
    expect(isTokenExpired(makeJwt({ exp: 100 }), 100_001)).toBe(true);
    expect(isTokenExpired(makeJwt({ exp: 100 }), 99_000)).toBe(false);
    // Tokens without exp are left to the server to reject.
    expect(isTokenExpired('opaque-token')).toBe(false);
  });

  it('ignores a corrupted stored user', () => {
    localStorage.setItem('cms_auth_user', '{bad json');
    expect(getStoredUser()).toBeNull();
  });
});
