// ═══════════════════════════════════════════════════════
//  Admin Types
// ═══════════════════════════════════════════════════════

export type UserRole = 'USER' | 'ADMIN';

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isSuperAdmin: boolean;
  isVerified: boolean;
  isActive: boolean;
  isSuspended: boolean;
  suspendedAt: string | null;
  suspendedReason: string | null;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  lastLoginIp: string | null;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    documents: number;
    summaries: number;
    quizzes: number;
  };
}

export interface SystemStats {
  users: {
    total: number;
    active: number;
    suspended: number;
    admins: number;
    newThisMonth: number;
  };
  content: {
    documents: number;
    summaries: number;
    quizzes: number;
  };
}

export interface SmtpSettings {
  id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  isActive: boolean;
  updatedAt: string;
}

export interface GetUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isSuspended?: boolean;
}

export interface GetUsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateUserInput {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role?: UserRole;
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface SuspendUserInput {
  reason: string;
}

export interface ResetUserPasswordInput {
  newPassword: string;
}

export interface SmtpSettingsInput {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
}
