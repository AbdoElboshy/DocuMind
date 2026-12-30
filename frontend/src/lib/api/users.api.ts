// ═══════════════════════════════════════════════════════
//  Users API Service
//  profile · update · change password · delete account
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse } from '@/types/api.types';
import type { User } from '@/types/auth.types';

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export const usersApi = {
  /** Get the current user's profile */
  getProfile() {
    return apiClient
      .get<ApiResponse<User>>('/users/profile')
      .then((r) => r.data);
  },

  /** Update the current user's profile */
  updateProfile(data: UpdateProfileRequest) {
    return apiClient
      .patch<ApiResponse<User>>('/users/profile', data)
      .then((r) => r.data);
  },

  /** Change the current user's password */
  changePassword(data: ChangePasswordRequest) {
    return apiClient
      .post<ApiResponse<null>>('/users/change-password', data)
      .then((r) => r.data);
  },

  /** Delete the current user's account */
  deleteAccount() {
    return apiClient
      .delete<ApiResponse<null>>('/users/account')
      .then((r) => r.data);
  },
};
