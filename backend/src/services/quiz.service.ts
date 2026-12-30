import { QuizDifficulty, QuestionType, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from '../utils/errors.js';
import { getDocumentText, getDocument } from './document.service.js';
import {
  getQuizPrompts,
  parseQuizResponse,
  type ParsedQuizQuestion,
} from './ai/prompt-templates/quiz.prompts.js';
import * as modelManager from './ai/model-manager.js';
import { truncateText } from '../utils/helpers.js';

// ═══════════════════════════════════════════════════════
//  Quiz Service
//  Generate, list, play, submit, delete quizzes.
// ═══════════════════════════════════════════════════════

// ── Types ───────────────────────────────────────────

export interface QuizGenerateConfig {
  questionCount: number;
  difficulty: QuizDifficulty;
  questionTypes: QuestionType[];
  focusArea?: string;
}

export interface QuizFilters {
  documentId?: string;
  difficulty?: QuizDifficulty;
  page: number;
  limit: number;
}

export interface PaginatedQuizzes {
  quizzes: unknown[];
  total: number;
  page: number;
  limit: number;
}

export interface AnswerInput {
  questionId: string;
  answer: string;
}

export interface GradedResult {
  questionId: string;
  correct: boolean;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
}

export interface AttemptResult {
  attemptId: string;
  score: number;
  total: number;
  percentage: number;
  results: GradedResult[];
}

// ── Generate ────────────────────────────────────────

/**
 * Generate a quiz from a document using AI.
 *
 * Flow:
 * 1. Verify document ownership + READY status
 * 2. Fetch extracted text
 * 3. Build prompts
 * 4. Call AI, parse response
 * 5. Create Quiz + QuizQuestions in a transaction
 */
export async function generateQuiz(
  userId: string,
  documentId: string,
  modelConfigId: string,
  config: QuizGenerateConfig,
) {
  /* ① Verify doc ownership + readiness */
  const doc = await getDocument(userId, documentId);
  const text = await getDocumentText(documentId);

  /* ② Build prompts */
  const { systemPrompt, userPrompt } = getQuizPrompts({
    documentText: text,
    questionCount: config.questionCount,
    difficulty: config.difficulty,
    questionTypes: config.questionTypes,
    focusArea: config.focusArea,
  });

  /* ③ Generate via AI */
  const aiResponse = await modelManager.generate(userId, modelConfigId, {
    systemPrompt,
    userPrompt,
  });

  /* ④ Parse + validate JSON */
  const parsedQuestions = parseQuizResponse(aiResponse.content);

  /* ⑤ Persist in a transaction */
  const title = `Quiz — ${truncateText(doc.originalName, 50)} (${config.difficulty})`;

  const quiz = await prisma.$transaction(async (tx) => {
    const createdQuiz = await tx.quiz.create({
      data: {
        userId,
        documentId,
        modelConfigId,
        title,
        difficulty: config.difficulty,
        questionCount: parsedQuestions.length,
        focusArea: config.focusArea ?? null,
        tokensUsed: aiResponse.tokensUsed.total,
        generationTimeMs: aiResponse.generationTimeMs,
      },
    });

    /* Bulk-create questions */
    await tx.quizQuestion.createMany({
      data: parsedQuestions.map((q, i) => ({
        quizId: createdQuiz.id,
        type: q.type,
        questionText: q.questionText,
        options: q.options as Prisma.InputJsonValue ?? Prisma.JsonNull,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        orderIndex: i,
      })),
    });

    return tx.quiz.findUniqueOrThrow({
      where: { id: createdQuiz.id },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
        document: { select: { originalName: true } },
      },
    });
  });

  logger.info('Quiz generated', {
    quizId: quiz.id,
    userId,
    documentId,
    questionCount: parsedQuestions.length,
    tokensUsed: aiResponse.tokensUsed.total,
    timeMs: aiResponse.generationTimeMs,
  });

  return quiz;
}

// ── List ────────────────────────────────────────────

/**
 * Paginated quiz list with document name + best score.
 */
export async function getQuizzes(
  userId: string,
  filters: QuizFilters,
): Promise<PaginatedQuizzes> {
  const { documentId, difficulty, page, limit } = filters;

  const where: Prisma.QuizWhereInput = { userId };
  if (documentId) where.documentId = documentId;
  if (difficulty) where.difficulty = difficulty;

  const skip = (page - 1) * limit;

  const [rawQuizzes, total] = await Promise.all([
    prisma.quiz.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        document: { select: { originalName: true } },
        attempts: {
          where: { userId },
          orderBy: { score: 'desc' },
          take: 1,
          select: { score: true, totalQuestions: true },
        },
      },
    }),
    prisma.quiz.count({ where }),
  ]);

  /* Flatten the best attempt into the quiz object */
  const quizzes = rawQuizzes.map((q) => {
    const bestAttempt = q.attempts[0] ?? null;
    const { attempts, ...quiz } = q;
    return {
      ...quiz,
      bestScore: bestAttempt
        ? { score: bestAttempt.score, total: bestAttempt.totalQuestions }
        : null,
    };
  });

  return { quizzes, total, page, limit };
}

// ── Get (Play Mode — no answers) ────────────────────

/**
 * Return a quiz with questions but WITHOUT correctAnswer / explanation.
 * Used when the user is actively taking the quiz.
 */
export async function getQuiz(userId: string, quizId: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: {
        orderBy: { orderIndex: 'asc' },
        select: {
          id: true,
          type: true,
          questionText: true,
          options: true,
          orderIndex: true,
          /* correctAnswer and explanation excluded */
        },
      },
      document: { select: { originalName: true } },
    },
  });

  if (!quiz) throw new NotFoundError('Quiz not found');
  if (quiz.userId !== userId) throw new ForbiddenError('You do not have access to this quiz');

  return quiz;
}

// ── Get with Answers (Review Mode) ──────────────────

/**
 * Return quiz with full question details INCLUDING correctAnswer + explanation.
 * Used for review after a quiz attempt.
 */
export async function getQuizWithAnswers(userId: string, quizId: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: { orderBy: { orderIndex: 'asc' } },
      document: { select: { originalName: true } },
      modelConfig: { select: { displayName: true, provider: true } },
    },
  });

  if (!quiz) throw new NotFoundError('Quiz not found');
  if (quiz.userId !== userId) throw new ForbiddenError('You do not have access to this quiz');

  return quiz;
}

// ── Submit Attempt ──────────────────────────────────

/**
 * Grade a quiz attempt and persist the result.
 */
export async function submitAttempt(
  userId: string,
  quizId: string,
  answers: AnswerInput[],
  timeTakenSeconds?: number,
): Promise<AttemptResult> {
  /* Verify access */
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: { orderBy: { orderIndex: 'asc' } },
    },
  });

  if (!quiz) throw new NotFoundError('Quiz not found');
  if (quiz.userId !== userId) throw new ForbiddenError('You do not have access to this quiz');

  /* Build lookup of user answers by questionId */
  const answerMap = new Map(answers.map((a) => [a.questionId, a.answer]));

  /* Grade each question */
  const results: GradedResult[] = quiz.questions.map((q) => {
    const userAnswer = answerMap.get(q.id) ?? '';
    const correct = normalizeAnswer(userAnswer) === normalizeAnswer(q.correctAnswer);

    return {
      questionId: q.id,
      correct,
      userAnswer,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation ?? '',
    };
  });

  const score = results.filter((r) => r.correct).length;
  const total = quiz.questions.length;

  /* Persist attempt */
  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId,
      userId,
      answers: answers as unknown as Prisma.InputJsonValue,
      score,
      totalQuestions: total,
      timeTakenSeconds: timeTakenSeconds ?? null,
      completedAt: new Date(),
    },
  });

  logger.info('Quiz attempt submitted', {
    attemptId: attempt.id,
    quizId,
    userId,
    score,
    total,
    percentage: Math.round((score / total) * 100),
  });

  return {
    attemptId: attempt.id,
    score,
    total,
    percentage: Math.round((score / total) * 100),
    results,
  };
}

// ── Get Attempts ────────────────────────────────────

/**
 * List all attempts for a quiz by the current user, newest first.
 */
export async function getAttempts(userId: string, quizId: string) {
  /* Verify ownership */
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: { userId: true },
  });

  if (!quiz) throw new NotFoundError('Quiz not found');
  if (quiz.userId !== userId) throw new ForbiddenError('You do not have access to this quiz');

  return prisma.quizAttempt.findMany({
    where: { quizId, userId },
    orderBy: { createdAt: 'desc' },
  });
}

// ── Delete ──────────────────────────────────────────

/**
 * Delete a quiz (questions + attempts cascade via Prisma).
 */
export async function deleteQuiz(
  userId: string,
  quizId: string,
): Promise<void> {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: { id: true, userId: true },
  });

  if (!quiz) throw new NotFoundError('Quiz not found');
  if (quiz.userId !== userId) throw new ForbiddenError('You do not have access to this quiz');

  await prisma.quiz.delete({ where: { id: quiz.id } });

  logger.info('Quiz deleted', { quizId, userId });
}

// ── Helpers ─────────────────────────────────────────

/**
 * Normalize an answer for case-insensitive, whitespace-tolerant comparison.
 */
function normalizeAnswer(answer: string): string {
  return answer.trim().toLowerCase().replace(/\s+/g, ' ');
}
