// ═══════════════════════════════════════════════════════
//  API Barrel Export
//  Re-exports all API service modules for clean imports:
//    import { authApi, documentsApi } from '@/lib/api';
// ═══════════════════════════════════════════════════════

export { default as apiClient } from './client';
export { authApi } from './auth.api';
export { documentsApi } from './documents.api';
export { summariesApi } from './summaries.api';
export { quizzesApi } from './quizzes.api';
export { modelsApi } from './models.api';
export { usersApi } from './users.api';
export { analyticsApi } from './analytics.api';
export { adminApi } from './admin.api';
