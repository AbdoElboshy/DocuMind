import fs from 'fs/promises';
import path from 'path';
import { DocumentStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import {
  AppError,
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from '../utils/errors.js';
import { getParser } from './document/parser-factory.js';

// ═══════════════════════════════════════════════════════
//  Document Service
//  Upload, process, query, delete, reprocess documents.
// ═══════════════════════════════════════════════════════

// ── Types ───────────────────────────────────────────

export interface DocumentFilters {
  search?: string;
  mimeType?: string;
  status?: DocumentStatus;
  sortBy?: 'createdAt' | 'originalName' | 'fileSize' | 'pageCount';
  sortOrder?: 'asc' | 'desc';
  page: number;
  limit: number;
}

export interface PaginatedDocuments {
  documents: Awaited<ReturnType<typeof prisma.document.findMany>>;
  total: number;
  page: number;
  limit: number;
}

// ── Upload ──────────────────────────────────────────

/**
 * Create a document record, move the uploaded file to the storage
 * directory, then kick off async processing.
 */
export async function uploadDocument(
  userId: string,
  file: Express.Multer.File,
) {
  /* ① Determine storage path */
  const userDir = path.resolve(env.UPLOAD_DIR, userId);
  await fs.mkdir(userDir, { recursive: true });

  const storedName = `${Date.now()}-${file.originalname}`;
  const storedPath = path.join(userDir, storedName);

  /* ② Create DB record (UPLOADING) */
  const document = await prisma.document.create({
    data: {
      userId,
      fileName: storedName,
      originalName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      filePath: storedPath,
      status: 'UPLOADING',
    },
  });

  try {
    /* ③ Move temp file → permanent path */
    await fs.rename(file.path, storedPath);
  } catch {
    /* If rename fails (cross-device), fall back to copy + delete */
    await fs.copyFile(file.path, storedPath);
    await fs.unlink(file.path).catch(() => {});
  }

  /* ④ Mark PROCESSING + kick off parse (fire-and-forget) */
  await prisma.document.update({
    where: { id: document.id },
    data: { status: 'PROCESSING' },
  });

  processDocument(document.id).catch((err) => {
    logger.error('Background document processing failed', {
      documentId: document.id,
      error: err instanceof Error ? err.message : 'Unknown',
    });
  });

  /* ⑤ Return the (PROCESSING) document immediately */
  return prisma.document.findUniqueOrThrow({ where: { id: document.id } });
}

// ── Process ─────────────────────────────────────────

/**
 * Parse a document file, extract text + page count, update status.
 */
export async function processDocument(documentId: string): Promise<void> {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });

  if (!document) {
    throw new NotFoundError('Document not found');
  }

  try {
    const parser = getParser(document.mimeType);
    const result = await parser.parse(document.filePath);

    await prisma.document.update({
      where: { id: documentId },
      data: {
        textContent: result.text,
        pageCount: result.pageCount,
        status: 'READY',
        errorMessage: null,
      },
    });

    logger.info('Document processed successfully', {
      documentId,
      pageCount: result.pageCount,
      textLength: result.text.length,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown processing error';

    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: 'FAILED',
        errorMessage,
      },
    });

    logger.error('Document processing failed', {
      documentId,
      error: errorMessage,
    });

    throw error;
  }
}

// ── List ────────────────────────────────────────────

/**
 * Paginated, filterable document list.
 */
export async function getDocuments(
  userId: string,
  filters: DocumentFilters,
): Promise<PaginatedDocuments> {
  const { search, mimeType, status, sortBy, sortOrder, page, limit } = filters;

  /* Build WHERE clause */
  const where: Prisma.DocumentWhereInput = { userId };

  if (search) {
    where.originalName = { contains: search };
  }
  if (mimeType) {
    where.mimeType = mimeType;
  }
  if (status) {
    where.status = status;
  }

  /* Build ORDER BY */
  const orderBy: Prisma.DocumentOrderByWithRelationInput = {
    [sortBy ?? 'createdAt']: sortOrder ?? 'desc',
  };

  const skip = (page - 1) * limit;

  const [documents, total] = await Promise.all([
    prisma.document.findMany({ where, orderBy, skip, take: limit }),
    prisma.document.count({ where }),
  ]);

  return { documents, total, page, limit };
}

// ── Get Single ──────────────────────────────────────

/**
 * Fetch a single document, verifying ownership.
 */
export async function getDocument(userId: string, documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });

  if (!document) {
    throw new NotFoundError('Document not found');
  }

  if (document.userId !== userId) {
    throw new ForbiddenError('You do not have access to this document');
  }

  return document;
}

// ── Delete ──────────────────────────────────────────

/**
 * Delete a document from the DB and remove its file from disk.
 */
export async function deleteDocument(
  userId: string,
  documentId: string,
): Promise<void> {
  const document = await getDocument(userId, documentId);

  /* Delete DB record (cascades summaries, quizzes) */
  await prisma.document.delete({ where: { id: document.id } });

  /* Delete file from disk (best-effort) */
  await fs.unlink(document.filePath).catch((err) => {
    logger.warn('Failed to delete document file from disk', {
      documentId,
      filePath: document.filePath,
      error: err instanceof Error ? err.message : 'Unknown',
    });
  });

  logger.info('Document deleted', { documentId, userId });
}

// ── Get Text ────────────────────────────────────────

/**
 * Return the extracted text for a document.
 * Throws if the document hasn't been successfully processed.
 */
export async function getDocumentText(documentId: string): Promise<string> {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: { status: true, textContent: true },
  });

  if (!document) {
    throw new NotFoundError('Document not found');
  }

  if (document.status !== 'READY') {
    throw new ValidationError(
      `Document is not ready for use (current status: ${document.status}). Please wait for processing to complete.`,
    );
  }

  if (!document.textContent) {
    throw new AppError('Document has no extracted text content', 500);
  }

  return document.textContent;
}

// ── Reprocess ───────────────────────────────────────

/**
 * Re-parse a document (e.g. after parser improvements).
 */
export async function reprocessDocument(
  userId: string,
  documentId: string,
) {
  const document = await getDocument(userId, documentId);

  /* Reset to PROCESSING */
  await prisma.document.update({
    where: { id: document.id },
    data: {
      status: 'PROCESSING',
      textContent: null,
      pageCount: 0,
      errorMessage: null,
    },
  });

  /* Re-parse (fire-and-forget) */
  processDocument(document.id).catch((err) => {
    logger.error('Document reprocessing failed', {
      documentId,
      error: err instanceof Error ? err.message : 'Unknown',
    });
  });

  return prisma.document.findUniqueOrThrow({ where: { id: document.id } });
}
