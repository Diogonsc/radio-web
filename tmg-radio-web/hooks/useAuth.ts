'use client';

import { useState, useEffect, createContext, useContext, createElement, ReactNode } from 'react';
import api, { saveTokens, clearTokens } from '@/lib/api';
import { AuthUser } from '@/types';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Tenta restaurar sessão ao carregar
  useEffect(() => {
    const token = localStorage.getItem('tmg_access_token');
    if (!token) {
      setIsLoading(false);
      return;
    }
    api.get('/api/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => clearTokens())
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    saveTokens(data.access_token, data.refresh_token);
    setUser(data.user);
  };

  const logout = () => {
    clearTokens();
    setUser(null);
    window.location.href = '/admin/login';
  };

  return createElement(
    AuthContext.Provider,
    { value: { user, isLoading, login, logout } },
    children
  );
}

export const useAuth = () => useContext(AuthContext);
