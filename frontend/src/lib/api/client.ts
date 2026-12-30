// ═══════════════════════════════════════════════════════
//  Axios API Client
//  • withCredentials (httpOnly cookies)
//  • CSRF double-submit cookie injection
//  • Silent token refresh on 401 with queued retry
//  • Transforms errors to ApiError shape
// ═══════════════════════════════════════════════════════

import axios from 'axios';
import type { ApiError } from '@/types/api.types';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

/** Read a cookie value by name (client-side only). */
function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(
    new RegExp('(?:^|;\\s*)' + name + '=([^;]*)')
  );
  return match ? decodeURIComponent(match[1]) : undefined;
}

// ── Axios instance ───────────────────────────────────

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 60_000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor — CSRF ───────────────────────

apiClient.interceptors.request.use((config) => {
  const csrfToken = getCookie('csrf-token');
  if (csrfToken) {
    config.headers.set('x-csrf-token', csrfToken);
  }
  return config;
});

// ── Response interceptor — token refresh ─────────────

let isRefreshing = false;
let refreshSubscribers: ((success: boolean) => void)[] = [];

const subscribeToRefresh = (cb: (success: boolean) => void) => {
  refreshSubscribers.push(cb);
};

const notifySubscribers = (success: boolean) => {
  refreshSubscribers.forEach((cb) => cb(success));
  refreshSubscribers = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as typeof error.config & {
      _retry?: boolean;
    };

    // Only attempt refresh on 401, not on the refresh endpoint itself
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        // Wait for the ongoing refresh
        return new Promise((resolve, reject) => {
          subscribeToRefresh((success) => {
            if (success) {
              resolve(apiClient(original));
            } else {
              reject(error);
            }
          });
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        await axios.post(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        notifySubscribers(true);
        isRefreshing = false;
        return apiClient(original);
      } catch (refreshError) {
        notifySubscribers(false);
        isRefreshing = false;

        // Redirect to login only in the browser
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }

        return Promise.reject(refreshError);
      }
    }

    // ── Transform to ApiError ──────────────────────
    const apiError: ApiError = {
      message:
        ((error.response?.data as Record<string, unknown>)
          ?.message as string) ||
        error.message ||
        'An unexpected error occurred',
      statusCode: error.response?.status || 500,
      code: (error.response?.data as Record<string, unknown>)
        ?.code as string | undefined,
      errors: (error.response?.data as Record<string, unknown>)
        ?.errors as Record<string, string[]> | undefined,
    };

    return Promise.reject(apiError);
  }
);

export default apiClient;
