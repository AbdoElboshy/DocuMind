// ═══════════════════════════════════════════════════════
//  Documents API Service
//  upload · list · detail · delete · reprocess
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type { Document, GetDocumentsParams } from '@/types/document.types';

export const documentsApi = {
  /** Upload a document (multipart/form-data with progress) */
  upload(
    file: File,
    onProgress?: (percent: number) => void
  ) {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient
      .post<ApiResponse<Document>>('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300_000, // 5 min for large files
        onUploadProgress: (e) => {
          if (onProgress && e.total) {
            onProgress(Math.round((e.loaded * 100) / e.total));
          }
        },
      })
      .then((r) => r.data);
  },

  /** List documents with pagination + filters */
  getAll(params?: GetDocumentsParams) {
    return apiClient
      .get<PaginatedResponse<Document>>('/documents', { params })
      .then((r) => r.data);
  },

  /** Get a single document by ID */
  getOne(id: string) {
    return apiClient
      .get<ApiResponse<Document>>(`/documents/${id}`)
      .then((r) => r.data);
  },

  /** Delete a document */
  delete(id: string) {
    return apiClient
      .delete<ApiResponse<null>>(`/documents/${id}`)
      .then((r) => r.data);
  },

  /** Reprocess a failed document */
  reprocess(id: string) {
    return apiClient
      .post<ApiResponse<Document>>(`/documents/${id}/reprocess`)
      .then((r) => r.data);
  },
};
