// ═══════════════════════════════════════════════════════
//  Admin API Service
//  stats · users · smtp
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse } from '@/types/api.types';
import type {
  AdminUser,
  SystemStats,
  SmtpSettings,
  GetUsersParams,
  GetUsersResponse,
  CreateUserInput,
  UpdateUserInput,
  SuspendUserInput,
  ResetUserPasswordInput,
  SmtpSettingsInput,
} from '@/types/admin.types';

export const adminApi = {
  /** Get system-wide stats */
  getStats() {
    return apiClient
      .get<ApiResponse<SystemStats>>('/admin/stats')
      .then((r) => r.data);
  },

  /** List all users with optional filters */
  getUsers(params?: GetUsersParams) {
    return apiClient
      .get<ApiResponse<GetUsersResponse>>('/admin/users', { params })
      .then((r) => r.data);
  },

  /** Get a single user by ID */
  getUserById(id: string) {
    return apiClient
      .get<ApiResponse<AdminUser>>(`/admin/users/${id}`)
      .then((r) => r.data);
  },

  /** Create a new user */
  createUser(data: CreateUserInput) {
    return apiClient
      .post<ApiResponse<AdminUser>>('/admin/users', data)
      .then((r) => r.data);
  },

  /** Update an existing user */
  updateUser(id: string, data: UpdateUserInput) {
    return apiClient
      .patch<ApiResponse<AdminUser>>(`/admin/users/${id}`, data)
      .then((r) => r.data);
  },

  /** Delete a user */
  deleteUser(id: string) {
    return apiClient
      .delete<ApiResponse<null>>(`/admin/users/${id}`)
      .then((r) => r.data);
  },

  /** Suspend a user */
  suspendUser(id: string, data: SuspendUserInput) {
    return apiClient
      .post<ApiResponse<AdminUser>>(`/admin/users/${id}/suspend`, data)
      .then((r) => r.data);
  },

  /** Unsuspend a user */
  unsuspendUser(id: string) {
    return apiClient
      .post<ApiResponse<AdminUser>>(`/admin/users/${id}/unsuspend`)
      .then((r) => r.data);
  },

  /** Reset a user's password (admin-initiated) */
  resetUserPassword(id: string, data: ResetUserPasswordInput) {
    return apiClient
      .post<ApiResponse<null>>(`/admin/users/${id}/reset-password`, data)
      .then((r) => r.data);
  },

  /** Get SMTP settings */
  getSmtpSettings() {
    return apiClient
      .get<ApiResponse<SmtpSettings | null>>('/admin/smtp')
      .then((r) => r.data);
  },

  /** Save SMTP settings */
  saveSmtpSettings(data: SmtpSettingsInput) {
    return apiClient
      .post<ApiResponse<SmtpSettings>>('/admin/smtp', data)
      .then((r) => r.data);
  },

  /** Test SMTP connection */
  testSmtpConnection(data: SmtpSettingsInput) {
    return apiClient
      .post<ApiResponse<{ success: boolean; message: string }>>('/admin/smtp/test', data)
      .then((r) => r.data);
  },
};
