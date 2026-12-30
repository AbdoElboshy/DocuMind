// ═══════════════════════════════════════════════════════
//  Quiz Store (Zustand + Devtools)
//  Manages quiz list, generation, play/review, attempts,
//  submit & grading, delete.
// ═══════════════════════════════════════════════════════

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { quizzesApi } from '@/lib/api';
import type {
  Quiz,
  QuizWithQuestions,
  QuizWithAnswers,
  QuizAttempt,
  QuizResult,
  GenerateQuizRequest,
  SubmitAttemptRequest,
  GetQuizzesParams,
} from '@/types/quiz.types';
import type { ApiError } from '@/types/api.types';

// ── State shape ──────────────────────────────────────

interface QuizState {
  quizzes: Quiz[];
  currentQuiz: QuizWithQuestions | QuizWithAnswers | null;
  currentAttemptResult: QuizResult | null;
  attempts: QuizAttempt[];
  total: number;
  page: number;
  isLoading: boolean;
  isGenerating: boolean;
  error: string | null;
}

interface QuizActions {
  generateQuiz: (req: GenerateQuizRequest) => Promise<QuizWithQuestions | undefined>;
  fetchQuizzes: (filters?: GetQuizzesParams) => Promise<void>;
  fetchQuiz: (id: string) => Promise<void>;
  fetchQuizWithAnswers: (id: string) => Promise<void>;
  submitAttempt: (quizId: string, data: SubmitAttemptRequest) => Promise<QuizResult | undefined>;
  fetchAttempts: (quizId: string) => Promise<void>;
  deleteQuiz: (id: string) => Promise<void>;
  clearCurrent: () => void;
  clearAttemptResult: () => void;
}

// ── Store ────────────────────────────────────────────

export const useQuizStore = create<QuizState & QuizActions>()(
  devtools(
    (set) => ({
      // — initial state
      quizzes: [],
      currentQuiz: null,
      currentAttemptResult: null,
      attempts: [],
      total: 0,
      page: 1,
      isLoading: false,
      isGenerating: false,
      error: null,

      // — actions

      generateQuiz: async (req) => {
        set(
          { isGenerating: true, error: null },
          false,
          'quizzes/generate:start',
        );
        try {
          const res = await quizzesApi.generate(req);
          const quiz = res.data;
          set(
            (s) => ({
              quizzes: [quiz, ...s.quizzes],
              total: s.total + 1,
              currentQuiz: quiz,
              isGenerating: false,
            }),
            false,
            'quizzes/generate:success',
          );
          return quiz;
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isGenerating: false, error: apiErr.message },
            false,
            'quizzes/generate:error',
          );
          throw err;
        }
      },

      fetchQuizzes: async (filters) => {
        set(
          { isLoading: true, error: null },
          false,
          'quizzes/fetch:start',
        );
        try {
          const res = await quizzesApi.getAll(filters);
          set(
            {
              quizzes: res.data,
              total: res.meta.total,
              page: res.meta.page,
              isLoading: false,
            },
            false,
            'quizzes/fetch:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'quizzes/fetch:error',
          );
        }
      },

      fetchQuiz: async (id) => {
        set(
          { isLoading: true, error: null },
          false,
          'quizzes/fetchOne:start',
        );
        try {
          const res = await quizzesApi.getOne(id);
          set(
            { currentQuiz: res.data, isLoading: false },
            false,
            'quizzes/fetchOne:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'quizzes/fetchOne:error',
          );
          throw err;
        }
      },

      fetchQuizWithAnswers: async (id) => {
        set(
          { isLoading: true, error: null },
          false,
          'quizzes/fetchAnswers:start',
        );
        try {
          const res = await quizzesApi.getWithAnswers(id);
          set(
            { currentQuiz: res.data, isLoading: false },
            false,
            'quizzes/fetchAnswers:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'quizzes/fetchAnswers:error',
          );
          throw err;
        }
      },

      submitAttempt: async (quizId, data) => {
        set(
          { isLoading: true, error: null },
          false,
          'quizzes/submit:start',
        );
        try {
          const res = await quizzesApi.submitAttempt(quizId, data);
          const result = res.data;
          set(
            { currentAttemptResult: result, isLoading: false },
            false,
            'quizzes/submit:success',
          );
          return result;
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'quizzes/submit:error',
          );
          throw err;
        }
      },

      fetchAttempts: async (quizId) => {
        set(
          { isLoading: true, error: null },
          false,
          'quizzes/fetchAttempts:start',
        );
        try {
          const res = await quizzesApi.getAttempts(quizId);
          set(
            { attempts: res.data, isLoading: false },
            false,
            'quizzes/fetchAttempts:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'quizzes/fetchAttempts:error',
          );
        }
      },

      deleteQuiz: async (id) => {
        set(
          { isLoading: true, error: null },
          false,
          'quizzes/delete:start',
        );
        try {
          await quizzesApi.delete(id);
          set(
            (s) => ({
              quizzes: s.quizzes.filter((q) => q.id !== id),
              total: s.total - 1,
              isLoading: false,
              currentQuiz:
                s.currentQuiz?.id === id ? null : s.currentQuiz,
            }),
            false,
            'quizzes/delete:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'quizzes/delete:error',
          );
          throw err;
        }
      },

      clearCurrent: () => {
        set({ currentQuiz: null }, false, 'quizzes/clearCurrent');
      },

      clearAttemptResult: () => {
        set(
          { currentAttemptResult: null },
          false,
          'quizzes/clearAttemptResult',
        );
      },
    }),
    { name: 'QuizStore' },
  ),
);
