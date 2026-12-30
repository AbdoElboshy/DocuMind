// ═══════════════════════════════════════════════════════
//  Auth Types
//  User, login, register, password reset, auth state.
// ═══════════════════════════════════════════════════════

export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  role: UserRole;
  isSuperAdmin: boolean;
  twoFactorEnabled: boolean;
  isVerified: boolean;
  isSuspended: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user?: User;
  requiresTwoFactor?: boolean;
  tempToken?: string;
}

export interface Verify2FALoginRequest {
  tempToken: string;
  code: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ResetPasswordWithCodeRequest {
  email: string;
  code: string;
  newPassword: string;
}

export interface Enable2FAResponse {
  secret: string;
  qrCodeUrl: string;
  otpauthUrl: string;
}

export interface Verify2FARequest {
  code: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
