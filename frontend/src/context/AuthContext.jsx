import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/authApi';
import {
  hasSessionHint,
  onSessionExpired,
  setAccessToken,
  setSessionHint,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(() => hasSessionHint());

  const clearAuthState = useCallback(() => {
    setAccessToken(null);
    setSessionHint(false);
    setUser(null);
  }, []);

  useEffect(() => {
    onSessionExpired(() => {
      clearAuthState();
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    });
  }, [clearAuthState, queryClient]);

  useEffect(() => {
    if (!hasSessionHint()) {
      setIsInitializing(false);
      return undefined;
    }

    let cancelled = false;

    async function hydrateSession() {
      try {
        // apiClient's response interceptor automatically handles a single 401 refresh rotation.
        const data = await authApi.me();
        if (!cancelled && data?.user) {
          setUser(data.user);
        }
      } catch {
        if (!cancelled) clearAuthState();
      } finally {
        if (!cancelled) {
          setIsInitializing(false);
        }
      }
    }

    hydrateSession();

    return () => {
      cancelled = true;
    };
  }, [clearAuthState]);

  const applyAuthSession = useCallback(
    (data) => {
      if (data?.accessToken) {
        setAccessToken(data.accessToken);
      }
      setSessionHint(true);
      setUser(data.user);
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['post'] });
    },
    [queryClient]
  );

  const login = useCallback(
    async ({ identifier, password }) => {
      const data = await authApi.login({ identifier, password });
      applyAuthSession(data);
      return data.user;
    },
    [applyAuthSession]
  );

  const signup = useCallback(
    async (payload) => {
      const data = await authApi.signup(payload);
      applyAuthSession(data);
      return data.user;
    },
    [applyAuthSession]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if request fails
    }
    clearAuthState();
    queryClient.invalidateQueries({ queryKey: ['posts'] });
    queryClient.invalidateQueries({ queryKey: ['post'] });
  }, [clearAuthState, queryClient]);

  const logoutAll = useCallback(async () => {
    await authApi.logoutAll();
    clearAuthState();
    queryClient.invalidateQueries({ queryKey: ['posts'] });
    queryClient.invalidateQueries({ queryKey: ['post'] });
  }, [clearAuthState, queryClient]);

  const updateCurrentUser = useCallback((nextUser) => {
    if (nextUser) {
      setUser(nextUser);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      login,
      signup,
      logout,
      logoutAll,
      updateCurrentUser,
      clearAuthState,
    }),
    [user, isInitializing, login, signup, logout, logoutAll, updateCurrentUser, clearAuthState]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

