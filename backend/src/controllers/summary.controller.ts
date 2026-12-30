import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';
import * as summaryService from '../services/summary.service.js';
import type { SummaryFilters } from '../services/summary.service.js';
import type { SummaryType } from '@prisma/client';

// ═══════════════════════════════════════════════════════
//  Summary Controller
//  Generate, list, get, delete, export summaries.
// ═══════════════════════════════════════════════════════

// ── Generate Summary ────────────────────────────────

export async function generate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const { documentId, modelConfigId, type, customPrompt } = req.body;

    const summary = await summaryService.generateSummary(
      userId,
      documentId,
      modelConfigId,
      type as SummaryType,
      customPrompt,
    );

    sendSuccess({
      res,
      data: summary,
      message: 'Summary generated successfully',
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
}

// ── Get All Summaries ───────────────────────────────

export async function getAll(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const filters: SummaryFilters = {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
      documentId: req.query.documentId as string | undefined,
      type: req.query.type as SummaryFilters['type'],
    };

    const result = await summaryService.getSummaries(userId, filters);

    sendSuccess({
      res,
      data: result.summaries,
      message: 'Summaries retrieved',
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

// ── Get One Summary ─────────────────────────────────

export async function getOne(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const summary = await summaryService.getSummary(userId, id);

    sendSuccess({
      res,
      data: summary,
      message: 'Summary retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Delete Summary ──────────────────────────────────

export async function deleteOne(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    await summaryService.deleteSummary(userId, id);

    sendSuccess({
      res,
      message: 'Summary deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

// ── Export Summary ──────────────────────────────────

export async function exportOne(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;
    const format = (req.query.format as 'txt' | 'md') ?? 'md';

    const result = await summaryService.exportSummary(userId, id, format);

    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.status(200).send(result.content);
  } catch (error) {
    next(error);
  }
}
