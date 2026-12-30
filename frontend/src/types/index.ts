/** Shared TypeScript types for the frontend */

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  meta?: Record<string, unknown>;
}

export interface ApiError {
  success: false;
  message: string;
  code: string;
  errors?: Record<string, string[]>;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface Document {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  status: 'PROCESSING' | 'READY' | 'FAILED';
  pageCount: number | null;
  createdAt: string;
  updatedAt: string;
}

export type SummaryType = 'BRIEF' | 'DETAILED' | 'BULLET_POINTS' | 'EXECUTIVE' | 'CUSTOM';

export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER';

export type AiProvider = 'OPENAI' | 'ANTHROPIC' | 'GOOGLE';
