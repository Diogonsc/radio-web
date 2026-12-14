import axios from 'axios';
import { API_URL } from '@/lib/config';

// NOTA (FE-04/SEC-06): os tokens ainda ficam em localStorage porque a API
// ainda não emite cookie httpOnly. Quando a API passar a setar o refresh em
// cookie httpOnly, remover o armazenamento do refresh daqui e manter
// `withCredentials: true`. Até lá, logout chama a API para revogar a sessão.

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  withCredentials: true, // inofensivo sem cookie; pronto p/ cookie httpOnly da API
});

const ACCESS_KEY = 'tmg_access_token';
const REFRESH_KEY = 'tmg_refresh_token';

export const saveTokens = (accessToken?: string | null, refreshToken?: string | null) => {
  if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
  // Refresh com rotação: só sobrescreve se a API devolver um novo.
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
};

export const clearTokens = () => {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
};

export const getAccessToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem(ACCESS_KEY) : null;

export const getRefreshToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem(REFRESH_KEY) : null;

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Refresh com fila única (FE-14): N respostas 401 simultâneas disparam
// um único POST /auth/refresh; as demais aguardam o mesmo resultado.
let refreshPromise: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refresh = getRefreshToken();
      if (!refresh) throw new Error('no refresh token');
      const { data } = await axios.post(
        `${API_URL}/api/auth/refresh`,
        { refresh_token: refresh },
        { withCredentials: true },
      );
      if (!data?.access_token) throw new Error('refresh sem access_token');
      saveTokens(data.access_token, data.refresh_token);
      return data.access_token as string;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

const isAuthEndpoint = (url?: string) =>
  !!url && /\/auth\/(login|refresh|logout)/.test(url);

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthEndpoint(original.url)
    ) {
      original._retry = true;
      try {
        const access = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        clearTokens();
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
          window.location.href = '/admin/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

/**
 * Logout real (FE-14): pede à API para revogar a sessão e SEMPRE limpa os
 * tokens locais, mesmo se a API estiver fora ou ainda não tiver a rota
 * (404 é tolerado de forma defensiva enquanto o backend entrega o logout).
 */
export async function logoutRequest(): Promise<void> {
  const refresh = getRefreshToken();
  try {
    await api.post('/api/auth/logout', refresh ? { refresh_token: refresh } : {});
  } catch {
    /* rota ausente/erro de rede: a limpeza local abaixo é o mínimo garantido */
  } finally {
    clearTokens();
  }
}

export default api;
