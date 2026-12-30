import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';
import * as quizService from '../services/quiz.service.js';
import type { QuizGenerateConfig, QuizFilters } from '../services/quiz.service.js';

// ═══════════════════════════════════════════════════════
//  Quiz Controller
//  Generate, list, play, review, submit, attempts, delete.
// ═══════════════════════════════════════════════════════

// ── Generate Quiz ───────────────────────────────────

export async function generate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const { documentId, modelConfigId, questionCount, difficulty, questionTypes, focusArea } = req.body;

    const config: QuizGenerateConfig = {
      questionCount,
      difficulty,
      questionTypes,
      focusArea,
    };

    const quiz = await quizService.generateQuiz(
      userId,
      documentId,
      modelConfigId,
      config,
    );

    sendSuccess({
      res,
      data: quiz,
      message: 'Quiz generated successfully',
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
}

// ── Get All Quizzes ─────────────────────────────────

export async function getAll(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const filters: QuizFilters = {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
      documentId: req.query.documentId as string | undefined,
      difficulty: req.query.difficulty as QuizFilters['difficulty'],
    };

    const result = await quizService.getQuizzes(userId, filters);

    sendSuccess({
      res,
      data: result.quizzes,
      message: 'Quizzes retrieved',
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

// ── Get Quiz (Play Mode — no answers) ───────────────

export async function getOne(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const quiz = await quizService.getQuiz(userId, id);

    sendSuccess({
      res,
      data: quiz,
      message: 'Quiz retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Get Quiz with Answers (Review Mode) ─────────────

export async function getWithAnswers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const quiz = await quizService.getQuizWithAnswers(userId, id);

    sendSuccess({
      res,
      data: quiz,
      message: 'Quiz with answers retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Submit Attempt ──────────────────────────────────

export async function submitAttempt(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;
    const { answers, timeTakenSeconds } = req.body;

    const result = await quizService.submitAttempt(
      userId,
      id,
      answers,
      timeTakenSeconds,
    );

    sendSuccess({
      res,
      data: result,
      message: `Quiz completed — ${result.score}/${result.total} (${result.percentage}%)`,
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
}

// ── Get Attempts ────────────────────────────────────

export async function getAttempts(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    const attempts = await quizService.getAttempts(userId, id);

    sendSuccess({
      res,
      data: attempts,
      message: 'Quiz attempts retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Delete Quiz ─────────────────────────────────────

export async function deleteOne(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const id = req.params.id as string;

    await quizService.deleteQuiz(userId, id);

    sendSuccess({
      res,
      message: 'Quiz deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}
