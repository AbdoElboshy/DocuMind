import { z } from 'zod';

// ═══════════════════════════════════════════════════════
//  Summary Validators
//  Zod schemas for summary endpoints.
// ═══════════════════════════════════════════════════════

/** Prisma SummaryType enum values */
const summaryTypeEnum = z.enum([
  'BRIEF',
  'DETAILED',
  'BULLET_POINTS',
  'EXECUTIVE',
  'CUSTOM',
]);

// ── Generate Summary ────────────────────────────────

export const generateSummarySchema = z.object({
  documentId: z.string().uuid('Invalid document ID'),
  modelConfigId: z.string().uuid('Invalid model config ID'),
  type: summaryTypeEnum,
  customPrompt: z
    .string()
    .max(500, 'Custom prompt must be at most 500 characters')
    .optional(),
});

export type GenerateSummaryInput = z.infer<typeof generateSummarySchema>;

// ── Get Summaries (query params) ────────────────────

export const getSummariesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  documentId: z.string().uuid('Invalid document ID').optional(),
  type: summaryTypeEnum.optional(),
});

export type GetSummariesInput = z.infer<typeof getSummariesSchema>;

// ── Summary ID (route params) ───────────────────────

export const summaryIdSchema = z.object({
  id: z.string().uuid('Invalid summary ID format'),
});

export type SummaryIdParam = z.infer<typeof summaryIdSchema>;

// ── Export Format (query params) ────────────────────

export const exportFormatSchema = z.object({
  format: z.enum(['txt', 'md']).default('md'),
});

export type ExportFormatInput = z.infer<typeof exportFormatSchema>;
