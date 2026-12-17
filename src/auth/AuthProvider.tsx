import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginApi } from '../api/auth';
import { registerUnauthorizedHandler } from '../api/client';
import type { AuthUser, LoginRequest } from '../types/auth';
import { AuthContext } from './authContext';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  getTokenExpiry,
  saveAuthSession,
} from './storage';
import { ROUTES } from '../routes/paths';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  const logout = useCallback(() => {
    clearAuthSession();
    setToken(null);
    setUser(null);
    navigate(ROUTES.login, { replace: true });
  }, [navigate]);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
      navigate(ROUTES.login, { replace: true });
    });
  }, [navigate]);

  // Log out when the token expires, instead of leaving a dashboard that can no
  // longer load data or receive live updates.
  useEffect(() => {
    if (!token) return;
    const expiry = getTokenExpiry(token);
    if (expiry === null) return;
    const MAX_TIMEOUT = 2_147_483_647;
    const timer = window.setTimeout(logout, Math.min(Math.max(expiry - Date.now(), 0), MAX_TIMEOUT));
    return () => window.clearTimeout(timer);
  }, [token, logout]);

  const login = useCallback(async (credentials: LoginRequest) => {
    const result = await loginApi(credentials);
    saveAuthSession(result.token, result.user);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
