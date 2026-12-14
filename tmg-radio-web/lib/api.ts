import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  timeout: 30000,
});

// ─── Injeta token em todas as requisições ─────────────────────────────────────
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('tmg_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// ─── Interceptor de resposta — refresh automático ────────────────────────────
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      try {
        const refresh = localStorage.getItem('tmg_refresh_token');
        if (!refresh) throw new Error('no refresh token');

        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/auth/refresh`,
          { refresh_token: refresh },
        );

        localStorage.setItem('tmg_access_token', data.access_token);
        localStorage.setItem('tmg_refresh_token', data.refresh_token);

        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch {
        localStorage.removeItem('tmg_access_token');
        localStorage.removeItem('tmg_refresh_token');
        window.location.href = '/admin/login';
      }
    }

    return Promise.reject(error);
  },
);

export default api;

// ─── Helpers de auth storage ──────────────────────────────────────────────────
export const saveTokens = (accessToken: string, refreshToken: string) => {
  localStorage.setItem('tmg_access_token', accessToken);
  localStorage.setItem('tmg_refresh_token', refreshToken);
};

export const clearTokens = () => {
  localStorage.removeItem('tmg_access_token');
  localStorage.removeItem('tmg_refresh_token');
};

export const getAccessToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem('tmg_access_token') : null;
