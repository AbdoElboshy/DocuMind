// ═══════════════════════════════════════════════════════
//  API Response Types
//  Standardized response wrappers matching backend format.
// ═══════════════════════════════════════════════════════

/** Standard API success response */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

/** Paginated API response */
export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/** Structured API error */
export interface ApiError {
  message: string;
  statusCode: number;
  code?: string;
  errors?: Record<string, string[]>;
}
