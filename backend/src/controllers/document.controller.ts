import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';
import * as documentService from '../services/document.service.js';
import type { DocumentFilters } from '../services/document.service.js';

// ═══════════════════════════════════════════════════════
//  Document Controller
//  Upload, list, get, delete, reprocess documents.
// ═══════════════════════════════════════════════════════

// ── Upload Document ─────────────────────────────────

export async function upload(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const file = req.file;

    if (!file) {
      res.status(400).json({
        success: false,
        message: 'No file uploaded',
        code: 'NO_FILE',
      });
      return;
    }

    const document = await documentService.uploadDocument(userId, file);

    sendSuccess({
      res,
      data: document,
      message: 'Document uploaded successfully. Processing has started.',
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
}

// ── Get All Documents ───────────────────────────────

export async function getAll(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const filters: DocumentFilters = {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
      search: req.query.search as string | undefined,
      mimeType: req.query.mimeType as string | undefined,
      status: req.query.status as DocumentFilters['status'],
      sortBy: (req.query.sortBy as DocumentFilters['sortBy']) ?? 'createdAt',
      sortOrder: (req.query.sortOrder as DocumentFilters['sortOrder']) ?? 'desc',
    };

    const result = await documentService.getDocuments(userId, filters);

    sendSuccess({
      res,
      data: result.documents,
      message: 'Documents retrieved',
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

// ── Get One Document ────────────────────────────────

export async function getOne(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const document = await documentService.getDocument(userId, id);

    sendSuccess({
      res,
      data: document,
      message: 'Document retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Delete Document ─────────────────────────────────

export async function deleteOne(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    await documentService.deleteDocument(userId, id);

    sendSuccess({
      res,
      message: 'Document deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

// ── Reprocess Document ──────────────────────────────

export async function reprocess(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const document = await documentService.reprocessDocument(userId, id);

    sendSuccess({
      res,
      data: document,
      message: 'Document reprocessing started',
    });
  } catch (error) {
    next(error);
  }
}
