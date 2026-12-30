// ═══════════════════════════════════════════════════════
//  Summary Store (Zustand + Devtools)
//  Manages summary list, generation, detail, delete.
// ═══════════════════════════════════════════════════════

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { summariesApi } from '@/lib/api';
import type {
  Summary,
  GenerateSummaryRequest,
  GetSummariesParams,
} from '@/types/summary.types';
import type { ApiError } from '@/types/api.types';

// ── State shape ──────────────────────────────────────

interface SummaryState {
  summaries: Summary[];
  currentSummary: Summary | null;
  total: number;
  page: number;
  isLoading: boolean;
  isGenerating: boolean;
  error: string | null;
}

interface SummaryActions {
  generateSummary: (req: GenerateSummaryRequest) => Promise<Summary | undefined>;
  fetchSummaries: (filters?: GetSummariesParams) => Promise<void>;
  fetchSummary: (id: string) => Promise<void>;
  deleteSummary: (id: string) => Promise<void>;
  clearCurrent: () => void;
}

// ── Store ────────────────────────────────────────────

export const useSummaryStore = create<SummaryState & SummaryActions>()(
  devtools(
    (set) => ({
      // — initial state
      summaries: [],
      currentSummary: null,
      total: 0,
      page: 1,
      isLoading: false,
      isGenerating: false,
      error: null,

      // — actions

      generateSummary: async (req) => {
        set(
          { isGenerating: true, error: null },
          false,
          'summaries/generate:start',
        );
        try {
          const res = await summariesApi.generate(req);
          const summary = res.data;
          set(
            (s) => ({
              summaries: [summary, ...s.summaries],
              total: s.total + 1,
              currentSummary: summary,
              isGenerating: false,
            }),
            false,
            'summaries/generate:success',
          );
          return summary;
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isGenerating: false, error: apiErr.message },
            false,
            'summaries/generate:error',
          );
          throw err;
        }
      },

      fetchSummaries: async (filters) => {
        set(
          { isLoading: true, error: null },
          false,
          'summaries/fetch:start',
        );
        try {
          const res = await summariesApi.getAll(filters);
          set(
            {
              summaries: res.data,
              total: res.meta.total,
              page: res.meta.page,
              isLoading: false,
            },
            false,
            'summaries/fetch:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'summaries/fetch:error',
          );
        }
      },

      fetchSummary: async (id) => {
        set(
          { isLoading: true, error: null },
          false,
          'summaries/fetchOne:start',
        );
        try {
          const res = await summariesApi.getOne(id);
          set(
            { currentSummary: res.data, isLoading: false },
            false,
            'summaries/fetchOne:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'summaries/fetchOne:error',
          );
          throw err;
        }
      },

      deleteSummary: async (id) => {
        set(
          { isLoading: true, error: null },
          false,
          'summaries/delete:start',
        );
        try {
          await summariesApi.delete(id);
          set(
            (s) => ({
              summaries: s.summaries.filter((sm) => sm.id !== id),
              total: s.total - 1,
              isLoading: false,
              currentSummary:
                s.currentSummary?.id === id ? null : s.currentSummary,
            }),
            false,
            'summaries/delete:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'summaries/delete:error',
          );
          throw err;
        }
      },

      clearCurrent: () => {
        set({ currentSummary: null }, false, 'summaries/clearCurrent');
      },
    }),
    { name: 'SummaryStore' },
  ),
);
