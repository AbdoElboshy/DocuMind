import { z } from 'zod';

// ═══════════════════════════════════════════════════════
//  Document Validators
//  Zod schemas for document endpoints.
// ═══════════════════════════════════════════════════════

/** Prisma DocumentStatus enum values */
const documentStatusEnum = z.enum([
  'UPLOADING',
  'PROCESSING',
  'READY',
  'FAILED',
]);

// ── Get Documents (query params) ────────────────────

export const getDocumentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().optional(),
  mimeType: z.string().optional(),
  status: documentStatusEnum.optional(),
  sortBy: z
    .enum(['createdAt', 'originalName', 'fileSize'])
    .default('createdAt')
    .optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc').optional(),
});

export type GetDocumentsInput = z.infer<typeof getDocumentsSchema>;

// ── Document ID (route params) ──────────────────────

export const documentIdSchema = z.object({
  id: z.string().uuid('Invalid document ID format'),
});

export type DocumentIdParam = z.infer<typeof documentIdSchema>;
