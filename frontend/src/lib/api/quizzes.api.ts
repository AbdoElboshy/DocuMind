// ═══════════════════════════════════════════════════════
//  Quizzes API Service
//  generate · list · detail · answers · submit · attempts
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse, PaginatedResponse } from '@/types/api.types';
import type {
  Quiz,
  QuizWithQuestions,
  QuizWithAnswers,
  QuizAttempt,
  GenerateQuizRequest,
  SubmitAttemptRequest,
  QuizResult,
  GetQuizzesParams,
} from '@/types/quiz.types';

export const quizzesApi = {
  /** Generate a quiz from a document */
  generate(data: GenerateQuizRequest) {
    return apiClient
      .post<ApiResponse<QuizWithQuestions>>('/quizzes', data)
      .then((r) => r.data);
  },

  /** List quizzes with pagination + filters */
  getAll(params?: GetQuizzesParams) {
    return apiClient
      .get<PaginatedResponse<Quiz>>('/quizzes', { params })
      .then((r) => r.data);
  },

  /** Get a quiz with questions (no answers — play mode) */
  getOne(id: string) {
    return apiClient
      .get<ApiResponse<QuizWithQuestions>>(`/quizzes/${id}`)
      .then((r) => r.data);
  },

  /** Get a quiz with answers (review mode) */
  getWithAnswers(id: string) {
    return apiClient
      .get<ApiResponse<QuizWithAnswers>>(`/quizzes/${id}/answers`)
      .then((r) => r.data);
  },

  /** Submit a quiz attempt for grading */
  submitAttempt(quizId: string, data: SubmitAttemptRequest) {
    return apiClient
      .post<ApiResponse<QuizResult>>(`/quizzes/${quizId}/attempts`, data)
      .then((r) => r.data);
  },

  /** Get all attempts for a quiz */
  getAttempts(quizId: string) {
    return apiClient
      .get<ApiResponse<QuizAttempt[]>>(`/quizzes/${quizId}/attempts`)
      .then((r) => r.data);
  },

  /** Delete a quiz */
  delete(id: string) {
    return apiClient
      .delete<ApiResponse<null>>(`/quizzes/${id}`)
      .then((r) => r.data);
  },
};
