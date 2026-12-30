// ═══════════════════════════════════════════════════════
//  Models API Service
//  add · update · remove · list · setDefault · test
// ═══════════════════════════════════════════════════════

import apiClient from './client';
import type { ApiResponse } from '@/types/api.types';
import type {
  AIModelConfig,
  AddModelRequest,
  UpdateModelRequest,
  SetDefaultRequest,
  TestModelResult,
} from '@/types/model.types';

export const modelsApi = {
  /** Add a new AI model configuration */
  add(data: AddModelRequest) {
    return apiClient
      .post<ApiResponse<AIModelConfig>>('/ai-models', data)
      .then((r) => r.data);
  },

  /** List all model configs for the current user */
  getAll() {
    return apiClient
      .get<ApiResponse<AIModelConfig[]>>('/ai-models')
      .then((r) => r.data);
  },

  /** Get a single model config */
  getOne(id: string) {
    return apiClient
      .get<ApiResponse<AIModelConfig>>(`/ai-models/${id}`)
      .then((r) => r.data);
  },

  /** Update a model configuration */
  update(id: string, data: UpdateModelRequest) {
    return apiClient
      .patch<ApiResponse<AIModelConfig>>(`/ai-models/${id}`, data)
      .then((r) => r.data);
  },

  /** Remove a model configuration */
  remove(id: string) {
    return apiClient
      .delete<ApiResponse<null>>(`/ai-models/${id}`)
      .then((r) => r.data);
  },

  /** Set a model as default (for summary, quiz, or both) */
  setDefault(id: string, data: SetDefaultRequest) {
    return apiClient
      .patch<ApiResponse<AIModelConfig>>(`/ai-models/${id}/default`, data)
      .then((r) => r.data);
  },

  /** Test a model's connectivity */
  test(id: string) {
    return apiClient
      .post<ApiResponse<TestModelResult>>(`/ai-models/${id}/test`)
      .then((r) => r.data);
  },
};
