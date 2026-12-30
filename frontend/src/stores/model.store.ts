// ═══════════════════════════════════════════════════════
//  Model Store (Zustand + Devtools)
//  Manages AI model configs — list, add, update, remove,
//  set default, test connectivity.
// ═══════════════════════════════════════════════════════

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { modelsApi } from '@/lib/api';
import type {
  AIModelConfig,
  AddModelRequest,
  UpdateModelRequest,
  DefaultType,
} from '@/types/model.types';
import type { ApiError } from '@/types/api.types';

// ── State shape ──────────────────────────────────────

interface ModelState {
  models: AIModelConfig[];
  isLoading: boolean;
  testResult: { success: boolean; message: string } | null;
  error: string | null;
}

interface ModelActions {
  fetchModels: () => Promise<void>;
  addModel: (req: AddModelRequest) => Promise<AIModelConfig | undefined>;
  updateModel: (id: string, req: UpdateModelRequest) => Promise<AIModelConfig | undefined>;
  removeModel: (id: string) => Promise<void>;
  setDefault: (id: string, type: DefaultType) => Promise<void>;
  testModel: (id: string) => Promise<void>;
  clearTestResult: () => void;
}

// ── Store ────────────────────────────────────────────

export const useModelStore = create<ModelState & ModelActions>()(
  devtools(
    (set) => ({
      // — initial state
      models: [],
      isLoading: false,
      testResult: null,
      error: null,

      // — actions

      fetchModels: async () => {
        set({ isLoading: true, error: null }, false, 'models/fetch:start');
        try {
          const res = await modelsApi.getAll();
          set(
            { models: res.data, isLoading: false },
            false,
            'models/fetch:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'models/fetch:error',
          );
        }
      },

      addModel: async (req) => {
        set({ isLoading: true, error: null }, false, 'models/add:start');
        try {
          const res = await modelsApi.add(req);
          const model = res.data;
          set(
            (s) => ({
              models: [...s.models, model],
              isLoading: false,
            }),
            false,
            'models/add:success',
          );
          return model;
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'models/add:error',
          );
          throw err;
        }
      },

      updateModel: async (id, req) => {
        set({ isLoading: true, error: null }, false, 'models/update:start');
        try {
          const res = await modelsApi.update(id, req);
          const updated = res.data;
          set(
            (s) => ({
              models: s.models.map((m) => (m.id === id ? updated : m)),
              isLoading: false,
            }),
            false,
            'models/update:success',
          );
          return updated;
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'models/update:error',
          );
          throw err;
        }
      },

      removeModel: async (id) => {
        set({ isLoading: true, error: null }, false, 'models/remove:start');
        try {
          await modelsApi.remove(id);
          set(
            (s) => ({
              models: s.models.filter((m) => m.id !== id),
              isLoading: false,
            }),
            false,
            'models/remove:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'models/remove:error',
          );
          throw err;
        }
      },

      setDefault: async (id, type) => {
        set({ error: null }, false, 'models/setDefault:start');
        try {
          const res = await modelsApi.setDefault(id, { type });
          const updated = res.data;
          // When setting a new default, clear the old defaults of that type
          set(
            (s) => ({
              models: s.models.map((m) => {
                if (m.id === id) return updated;
                // Clear old defaults for the affected type(s)
                if (type === 'summary' || type === 'both') {
                  if (m.isDefaultForSummary) {
                    return { ...m, isDefaultForSummary: false };
                  }
                }
                if (type === 'quiz' || type === 'both') {
                  if (m.isDefaultForQuiz) {
                    return { ...m, isDefaultForQuiz: false };
                  }
                }
                return m;
              }),
            }),
            false,
            'models/setDefault:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { error: apiErr.message },
            false,
            'models/setDefault:error',
          );
          throw err;
        }
      },

      testModel: async (id) => {
        set(
          { isLoading: true, testResult: null, error: null },
          false,
          'models/test:start',
        );
        try {
          const res = await modelsApi.test(id);
          const data = res.data;
          set(
            {
              isLoading: false,
              testResult: {
                success: data.success,
                message: data.message || `Connected in ${data.responseTimeMs}ms`,
              },
            },
            false,
            'models/test:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            {
              isLoading: false,
              testResult: {
                success: false,
                message: apiErr.message,
              },
            },
            false,
            'models/test:error',
          );
        }
      },

      clearTestResult: () => {
        set({ testResult: null }, false, 'models/clearTestResult');
      },
    }),
    { name: 'ModelStore' },
  ),
);
