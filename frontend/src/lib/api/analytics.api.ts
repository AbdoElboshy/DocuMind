// ═══════════════════════════════════════════════════════
//  Analytics API Service
//  usage · quiz performance · model usage
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse } from '@/types/api.types';
import type {
  UsageStats,
  QuizPerformance,
  ModelUsage,
} from '@/types/analytics.types';

export const analyticsApi = {
  /** Get overall usage statistics */
  getUsageStats() {
    return apiClient
      .get<ApiResponse<UsageStats>>('/analytics/usage')
      .then((r) => r.data);
  },

  /** Get quiz performance analytics */
  getQuizPerformance() {
    return apiClient
      .get<ApiResponse<QuizPerformance>>('/analytics/quiz-performance')
      .then((r) => r.data);
  },

  /** Get per-model usage analytics */
  getModelUsage() {
    return apiClient
      .get<ApiResponse<ModelUsage[]>>('/analytics/model-usage')
      .then((r) => r.data);
  },
};
