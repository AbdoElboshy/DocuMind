import { SummaryType, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from '../utils/errors.js';
import { getDocumentText, getDocument } from './document.service.js';
import { getSummaryPrompts } from './ai/prompt-templates/summary.prompts.js';
import * as modelManager from './ai/model-manager.js';

// ═══════════════════════════════════════════════════════
//  Summary Service
//  Generate, list, get, delete, export summaries.
// ═══════════════════════════════════════════════════════

// ── Types ───────────────────────────────────────────

export interface SummaryFilters {
  documentId?: string;
  type?: SummaryType;
  page: number;
  limit: number;
}

export interface PaginatedSummaries {
  summaries: Awaited<ReturnType<typeof prisma.summary.findMany>>;
  total: number;
  page: number;
  limit: number;
}

// ── Generate ────────────────────────────────────────

/**
 * Generate a new AI summary for a document.
 *
 * Flow:
 * 1. Verify document ownership + READY status
 * 2. Fetch extracted text
 * 3. Build prompts for the requested summary type
 * 4. Call AI via model manager
 * 5. Persist summary to DB
 */
export async function generateSummary(
  userId: string,
  documentId: string,
  modelConfigId: string,
  type: SummaryType,
  customPrompt?: string,
) {
  /* ① Verify doc ownership + readiness */
  await getDocument(userId, documentId);
  const text = await getDocumentText(documentId);

  /* ② Build prompts */
  const { systemPrompt, userPrompt } = getSummaryPrompts(
    type,
    text,
    customPrompt,
  );

  /* ③ Generate via AI */
  const aiResponse = await modelManager.generate(userId, modelConfigId, {
    systemPrompt,
    userPrompt,
  });

  /* ④ Persist */
  const summary = await prisma.summary.create({
    data: {
      userId,
      documentId,
      modelConfigId,
      type,
      content: aiResponse.content,
      customPrompt: customPrompt ?? null,
      tokensUsed: aiResponse.tokensUsed.total,
      generationTimeMs: aiResponse.generationTimeMs,
    },
    include: {
      document: { select: { originalName: true } },
      modelConfig: { select: { displayName: true, provider: true } },
    },
  });

  logger.info('Summary generated', {
    summaryId: summary.id,
    userId,
    documentId,
    type,
    tokensUsed: aiResponse.tokensUsed.total,
    timeMs: aiResponse.generationTimeMs,
  });

  return summary;
}

// ── List ────────────────────────────────────────────

/**
 * Paginated summary list for a user.
 */
export async function getSummaries(
  userId: string,
  filters: SummaryFilters,
): Promise<PaginatedSummaries> {
  const { documentId, type, page, limit } = filters;

  const where: Prisma.SummaryWhereInput = { userId };

  if (documentId) where.documentId = documentId;
  if (type) where.type = type;

  const skip = (page - 1) * limit;

  const [summaries, total] = await Promise.all([
    prisma.summary.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        document: { select: { originalName: true } },
        modelConfig: { select: { displayName: true, provider: true } },
      },
    }),
    prisma.summary.count({ where }),
  ]);

  return { summaries, total, page, limit };
}

// ── Get Single ──────────────────────────────────────

/**
 * Fetch a single summary, verifying ownership.
 */
export async function getSummary(userId: string, summaryId: string) {
  const summary = await prisma.summary.findUnique({
    where: { id: summaryId },
    include: {
      document: { select: { originalName: true } },
      modelConfig: { select: { displayName: true, provider: true } },
    },
  });

  if (!summary) {
    throw new NotFoundError('Summary not found');
  }

  if (summary.userId !== userId) {
    throw new ForbiddenError('You do not have access to this summary');
  }

  return summary;
}

// ── Delete ──────────────────────────────────────────

/**
 * Delete a summary (ownership verified).
 */
export async function deleteSummary(
  userId: string,
  summaryId: string,
): Promise<void> {
  const summary = await getSummary(userId, summaryId);

  await prisma.summary.delete({ where: { id: summary.id } });

  logger.info('Summary deleted', { summaryId, userId });
}

// ── Export ───────────────────────────────────────────

/**
 * Export a summary in the requested format.
 */
export async function exportSummary(
  userId: string,
  summaryId: string,
  format: 'txt' | 'md',
): Promise<{ content: string; filename: string; contentType: string }> {
  const summary = await getSummary(userId, summaryId);

  const docName =
    (summary as Record<string, unknown> & { document?: { originalName?: string } })
      .document?.originalName ?? 'document';

  const baseName = docName.replace(/\.[^.]+$/, '');
  const typeLabel = summary.type.toLowerCase().replace(/_/g, '-');

  if (format === 'txt') {
    const header = [
      `Summary: ${typeLabel}`,
      `Document: ${docName}`,
      `Generated: ${summary.createdAt.toISOString()}`,
      '─'.repeat(60),
      '',
    ].join('\n');

    return {
      content: header + summary.content,
      filename: `${baseName}-summary-${typeLabel}.txt`,
      contentType: 'text/plain; charset=utf-8',
    };
  }

  /* Markdown */
  const header = [
    `# Summary — ${typeLabel.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
    '',
    `**Document:** ${docName}  `,
    `**Generated:** ${summary.createdAt.toISOString()}`,
    '',
    '---',
    '',
  ].join('\n');

  return {
    content: header + summary.content,
    filename: `${baseName}-summary-${typeLabel}.md`,
    contentType: 'text/markdown; charset=utf-8',
  };
}
