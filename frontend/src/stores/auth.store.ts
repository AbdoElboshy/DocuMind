'use client';

// ═══════════════════════════════════════════════════════
//  Auth Store (Zustand + Devtools)
//  Manages user session, login, register, logout, and
//  auth-check (rehydrate from cookie on page load).
// ═══════════════════════════════════════════════════════

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { authApi } from '@/lib/api';
import type { User, LoginRequest, RegisterRequest, LoginResponse } from '@/types/auth.types';
import type { ApiError } from '@/types/api.types';

// ── State shape ──────────────────────────────────────

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  /** 2FA flow: temp token returned when requiresTwoFactor */
  tempToken: string | null;
  requiresTwoFactor: boolean;
}

interface AuthActions {
  login: (req: LoginRequest) => Promise<LoginResponse | undefined>;
  verify2FALogin: (code: string) => Promise<void>;
  register: (req: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  clearError: () => void;
  setUser: (user: User) => void;
}

// ── Store ────────────────────────────────────────────

export const useAuthStore = create<AuthState & AuthActions>()(
  devtools(
    (set, get) => ({
      // — initial state
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      tempToken: null,
      requiresTwoFactor: false,

      // — actions

      login: async (req) => {
        set({ isLoading: true, error: null }, false, 'auth/login:start');
        try {
          const res = await authApi.login(req);
          const data = res.data;

          if (data.requiresTwoFactor && data.tempToken) {
            set(
              {
                isLoading: false,
                requiresTwoFactor: true,
                tempToken: data.tempToken,
              },
              false,
              'auth/login:2fa-required',
            );
            return data;
          }

          if (data.user) {
            set(
              {
                user: data.user,
                isAuthenticated: true,
                isLoading: false,
                requiresTwoFactor: false,
                tempToken: null,
              },
              false,
              'auth/login:success',
            );
          }
          return data;
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'auth/login:error',
          );
          throw err;
        }
      },

      verify2FALogin: async (code) => {
        const { tempToken } = get();
        if (!tempToken) {
          set({ error: 'No 2FA session found' }, false, 'auth/2fa:no-token');
          return;
        }
        set({ isLoading: true, error: null }, false, 'auth/2fa:start');
        try {
          const res = await authApi.verify2FALogin({ tempToken, code });
          set(
            {
              user: res.data.user,
              isAuthenticated: true,
              isLoading: false,
              requiresTwoFactor: false,
              tempToken: null,
            },
            false,
            'auth/2fa:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'auth/2fa:error',
          );
          throw err;
        }
      },

      register: async (req) => {
        set({ isLoading: true, error: null }, false, 'auth/register:start');
        try {
          const res = await authApi.register(req);
          set(
            {
              user: res.data.user,
              isAuthenticated: true,
              isLoading: false,
            },
            false,
            'auth/register:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'auth/register:error',
          );
          throw err;
        }
      },

      logout: async () => {
        set({ isLoading: true }, false, 'auth/logout:start');
        try {
          await authApi.logout();
        } catch {
          // ignore — cookies cleared server-side
        } finally {
          set(
            {
              user: null,
              isAuthenticated: false,
              isLoading: false,
              error: null,
              tempToken: null,
              requiresTwoFactor: false,
            },
            false,
            'auth/logout:done',
          );
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
      },

      checkAuth: async () => {
        set({ isLoading: true }, false, 'auth/check:start');
        try {
          const res = await authApi.getMe();
          set(
            {
              user: res.data,
              isAuthenticated: true,
              isLoading: false,
            },
            false,
            'auth/check:success',
          );
        } catch {
          set(
            {
              user: null,
              isAuthenticated: false,
              isLoading: false,
            },
            false,
            'auth/check:unauthenticated',
          );
        }
      },

      clearError: () => {
        set({ error: null }, false, 'auth/clearError');
      },

      setUser: (user) => {
        set({ user, isAuthenticated: true }, false, 'auth/setUser');
      },
    }),
    { name: 'AuthStore' },
  ),
);
