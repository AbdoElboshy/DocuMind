import { Request } from 'express';
import { UserRole } from '@prisma/client';

/** Extend Express Request with auth data */
export interface AuthenticatedRequest extends Request {
  userId: string;
  userEmail: string;
  userRole: UserRole;
  /** Session ID — available after refresh-based auth, not JWT-only auth */
  sessionId?: string;
  isSuperAdmin?: boolean;
}

/** Standard API response shape */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  meta?: Record<string, unknown>;
}

/** API error response shape */
export interface ApiErrorResponse {
  success: false;
  message: string;
  code: string;
  errors?: Record<string, string[]>;
}

/** Pagination metadata */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** Encrypted data structure (AES-256-GCM) */
export interface EncryptedPayload {
  iv: string;
  content: string;
  authTag: string;
}
