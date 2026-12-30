// ═══════════════════════════════════════════════════════
//  Summaries API Service
//  generate · list · detail · delete · export
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type {
  Summary,
  GenerateSummaryRequest,
  GetSummariesParams,
  ExportFormat,
} from '@/types/summary.types';

export const summariesApi = {
  /** Generate a summary for a document */
  generate(data: GenerateSummaryRequest) {
    return apiClient
      .post<ApiResponse<Summary>>('/summaries', data)
      .then((r) => r.data);
  },

  /** List summaries with pagination + filters */
  getAll(params?: GetSummariesParams) {
    return apiClient
      .get<PaginatedResponse<Summary>>('/summaries', { params })
      .then((r) => r.data);
  },

  /** Get a single summary */
  getOne(id: string) {
    return apiClient
      .get<ApiResponse<Summary>>(`/summaries/${id}`)
      .then((r) => r.data);
  },

  /** Delete a summary */
  delete(id: string) {
    return apiClient
      .delete<ApiResponse<null>>(`/summaries/${id}`)
      .then((r) => r.data);
  },

  /** Export a summary as txt or md (returns blob) */
  export(id: string, format: ExportFormat) {
    return apiClient
      .get<Blob>(`/summaries/${id}/export`, {
        params: { format },
        responseType: 'blob',
      })
      .then((r) => r.data);
  },
};
