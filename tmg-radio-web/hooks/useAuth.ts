'use client';

import { useState, useEffect, useCallback, createContext, useContext, createElement, ReactNode } from 'react';
import api, { saveTokens, clearTokens, logoutRequest, getAccessToken } from '@/lib/api';
import { AuthUser } from '@/types';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: async () => { throw new Error('AuthProvider ausente'); },
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Tenta restaurar sessão ao carregar (refresh automático via interceptor se expirado)
  useEffect(() => {
    if (!getAccessToken()) {
      setIsLoading(false);
      return;
    }
    api.get('/api/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => clearTokens())
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const { data } = await api.post('/api/auth/login', { email, password });
    // Defensivo: se a API migrar p/ cookie httpOnly, tokens podem vir ausentes.
    saveTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    return data.user as AuthUser;
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest(); // revoga na API + limpa tokens (sempre)
    setUser(null);
    window.location.href = '/admin/login';
  }, []);

  return createElement(
    AuthContext.Provider,
    { value: { user, isLoading, login, logout } },
    children
  );
}

export const useAuth = () => useContext(AuthContext);
