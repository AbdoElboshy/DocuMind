// ═══════════════════════════════════════════════════════
//  Auth API Service
//  login · register · logout · refresh · 2FA · password
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse } from '@/types/api.types';
import type {
  User,
  LoginRequest,
  LoginResponse,
  Verify2FALoginRequest,
  RegisterRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ResetPasswordWithCodeRequest,
  Enable2FAResponse,
  Verify2FARequest,
} from '@/types/auth.types';

export const authApi = {
  /** Login with email + password */
  login(data: LoginRequest) {
    return apiClient
      .post<ApiResponse<LoginResponse>>('/auth/login', data)
      .then((r) => r.data);
  },

  /** Verify 2FA code during login */
  verify2FALogin(data: Verify2FALoginRequest) {
    return apiClient
      .post<ApiResponse<{ user: User }>>('/auth/2fa/verify-login', data)
      .then((r) => r.data);
  },

  /** Register a new account */
  register(data: RegisterRequest) {
    return apiClient
      .post<ApiResponse<{ user: User }>>('/auth/register', data)
      .then((r) => r.data);
  },

  /** Logout (clears httpOnly cookies) */
  logout() {
    return apiClient
      .post<ApiResponse<null>>('/auth/logout')
      .then((r) => r.data);
  },

  /** Refresh the access token using refresh token cookie */
  refreshToken() {
    return apiClient
      .post<ApiResponse<null>>('/auth/refresh')
      .then((r) => r.data);
  },

  /** Get the currently authenticated user */
  getMe() {
    return apiClient
      .get<ApiResponse<User>>('/auth/me')
      .then((r) => r.data);
  },

  /** Send a forgot-password email */
  forgotPassword(data: ForgotPasswordRequest) {
    return apiClient
      .post<ApiResponse<null>>('/auth/forgot-password', data)
      .then((r) => r.data);
  },

  /** Reset the password with a token */
  resetPassword(data: ResetPasswordRequest) {
    return apiClient
      .post<ApiResponse<null>>('/auth/reset-password', data)
      .then((r) => r.data);
  },

  /** Enable 2FA — returns secret + QR code */
  enable2FA() {
    return apiClient
      .post<ApiResponse<Enable2FAResponse>>('/auth/2fa/enable')
      .then((r) => r.data);
  },

  /** Verify 2FA setup with a TOTP code */
  verify2FA(data: Verify2FARequest) {
    return apiClient
      .post<ApiResponse<null>>('/auth/2fa/verify', data)
      .then((r) => r.data);
  },

  /** Disable 2FA */
  disable2FA() {
    return apiClient
      .post<ApiResponse<null>>('/auth/2fa/disable')
      .then((r) => r.data);
  },

  /** Verify email with token */
  verifyEmail(token: string) {
    return apiClient
      .get<ApiResponse<null>>(`/auth/verify-email?token=${token}`)
      .then((r) => r.data);
  },

  /** Reset password using 6-digit code (code-based flow) */
  resetPasswordWithCode(data: ResetPasswordWithCodeRequest) {
    return apiClient
      .post<ApiResponse<null>>('/auth/reset-password-with-code', data)
      .then((r) => r.data);
  },
};
