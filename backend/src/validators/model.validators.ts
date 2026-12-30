import { z } from 'zod';

// ═══════════════════════════════════════════════════════
//  AI Model Config Validators
//  Zod schemas for model management endpoints.
// ═══════════════════════════════════════════════════════

/** Allowed provider enum values (mirrors Prisma AIProvider) */
const providerEnum = z.enum(['OPENAI', 'ANTHROPIC', 'GOOGLE', 'CUSTOM']);

// ── Add Model ───────────────────────────────────────

export const addModelSchema = z.object({
  provider: providerEnum,
  modelName: z.string().min(1, 'Model name is required').trim(),
  displayName: z
    .string()
    .min(1, 'Display name is required')
    .max(100, 'Display name must be at most 100 characters')
    .trim(),
  apiKey: z.string().min(10, 'API key must be at least 10 characters'),
  baseUrl: z.string().url('Base URL must be a valid URL').optional(),
  temperature: z.number().min(0).max(2).default(0.7).optional(),
  maxTokens: z.number().int().min(100).max(128000).default(4096).optional(),
  topP: z.number().min(0).max(1).default(1.0).optional(),
  customSystemPrompt: z
    .string()
    .max(2000, 'Custom system prompt must be at most 2000 characters')
    .optional(),
});

export type AddModelInput = z.infer<typeof addModelSchema>;

// ── Update Model ────────────────────────────────────

export const updateModelSchema = z.object({
  displayName: z
    .string()
    .max(100, 'Display name must be at most 100 characters')
    .trim()
    .optional(),
  apiKey: z.string().min(10, 'API key must be at least 10 characters').optional(),
  baseUrl: z.string().url('Base URL must be a valid URL').nullable().optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().min(100).max(128000).optional(),
  topP: z.number().min(0).max(1).optional(),
  customSystemPrompt: z
    .string()
    .max(2000, 'Custom system prompt must be at most 2000 characters')
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

export type UpdateModelInput = z.infer<typeof updateModelSchema>;

// ── Set Default ─────────────────────────────────────

export const setDefaultSchema = z.object({
  type: z.enum(['summary', 'quiz', 'both']),
});

export type SetDefaultInput = z.infer<typeof setDefaultSchema>;

// ── UUID Param ──────────────────────────────────────

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid model ID format'),
});

export type UUIDParam = z.infer<typeof uuidParamSchema>;
