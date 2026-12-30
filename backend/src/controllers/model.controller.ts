import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';
import * as modelConfigService from '../services/model-config.service.js';
import type { DefaultType } from '../services/model-config.service.js';

// ═══════════════════════════════════════════════════════
//  Model Config Controller
//  CRUD + set-default + test for AI model configurations.
// ═══════════════════════════════════════════════════════

// ── Add Model ───────────────────────────────────────

export async function addModel(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const model = await modelConfigService.addModel(userId, req.body);

    sendSuccess({
      res,
      data: model,
      message: 'AI model configuration added',
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
}

// ── Update Model ────────────────────────────────────

export async function updateModel(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const model = await modelConfigService.updateModel(userId, id, req.body);

    sendSuccess({
      res,
      data: model,
      message: 'AI model configuration updated',
    });
  } catch (error) {
    next(error);
  }
}

// ── Remove Model ────────────────────────────────────

export async function removeModel(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const result = await modelConfigService.removeModel(userId, id);

    sendSuccess({
      res,
      data: result,
      message: 'AI model configuration deleted',
    });
  } catch (error) {
    next(error);
  }
}

// ── Get All Models ──────────────────────────────────

export async function getModels(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const models = await modelConfigService.getModels(userId);

    sendSuccess({
      res,
      data: models,
      message: 'AI model configurations retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Set Default ─────────────────────────────────────

export async function setDefault(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;
    const { type } = req.body as { type: DefaultType };

    const model = await modelConfigService.setDefault(userId, id, type);

    sendSuccess({
      res,
      data: model,
      message: `Model set as default for ${type}`,
    });
  } catch (error) {
    next(error);
  }
}

// ── Test Model ──────────────────────────────────────

export async function testModel(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const result = await modelConfigService.testModel(userId, id);

    sendSuccess({
      res,
      data: result,
      message: result.success
        ? 'Model connection test passed'
        : 'Model connection test failed',
    });
  } catch (error) {
    next(error);
  }
}
