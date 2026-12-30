import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { prisma } from '../config/database.js';
import { sendSuccess } from '../utils/response.js';
import { logger } from '../utils/logger.js';

// ═══════════════════════════════════════════════════════
//  Analytics Controller
//  Usage stats, quiz performance, model usage.
// ═══════════════════════════════════════════════════════

// ── Usage Stats ─────────────────────────────────────

export async function getUsageStats(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const [
      totalDocuments,
      totalSummaries,
      totalQuizzes,
      documentsByStatus,
      tokenStats,
    ] = await Promise.all([
      prisma.document.count({ where: { userId } }),
      prisma.summary.count({ where: { userId } }),
      prisma.quiz.count({ where: { userId } }),

      /* Documents grouped by status */
      prisma.document.groupBy({
        by: ['status'],
        where: { userId },
        _count: { status: true },
      }),

      /* Total tokens consumed across summaries + quizzes */
      Promise.all([
        prisma.summary.aggregate({
          where: { userId },
          _sum: { tokensUsed: true },
        }),
        prisma.quiz.aggregate({
          where: { userId },
          _sum: { tokensUsed: true },
        }),
      ]),
    ]);

    const summaryTokens = tokenStats[0]._sum.tokensUsed ?? 0;
    const quizTokens = tokenStats[1]._sum.tokensUsed ?? 0;

    const statusBreakdown: Record<string, number> = {};
    for (const row of documentsByStatus) {
      statusBreakdown[row.status] = row._count.status;
    }

    sendSuccess({
      res,
      data: {
        totalDocuments,
        totalSummaries,
        totalQuizzes,
        tokensConsumed: {
          summaries: summaryTokens,
          quizzes: quizTokens,
          total: summaryTokens + quizTokens,
        },
        documentsByStatus: statusBreakdown,
      },
      message: 'Usage statistics retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Quiz Performance ────────────────────────────────

export async function getQuizPerformance(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const [avgStats, recentAttempts, byDifficulty] = await Promise.all([
      /* Overall average score */
      prisma.quizAttempt.aggregate({
        where: { userId },
        _avg: { score: true },
        _count: { id: true },
        _max: { score: true },
        _min: { score: true },
      }),

      /* Score over time — last 20 attempts */
      prisma.quizAttempt.findMany({
        where: { userId },
        select: {
          id: true,
          score: true,
          totalQuestions: true,
          completedAt: true,
          createdAt: true,
          quiz: {
            select: {
              title: true,
              difficulty: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),

      /* Avg score grouped by difficulty */
      prisma.$queryRaw<
        { difficulty: string; avg_score: number; attempts: bigint }[]
      >`
        SELECT q.difficulty,
               CAST(AVG(qa.score) AS DECIMAL(10,4)) AS avg_score,
               COUNT(qa.id) AS attempts
        FROM quiz_attempts qa
        JOIN quizzes q ON q.id = qa.quiz_id
        WHERE qa.user_id = ${userId}
        GROUP BY q.difficulty
        ORDER BY q.difficulty
      `,
    ]);

    const performanceByDifficulty = byDifficulty.map((row) => ({
      difficulty: row.difficulty,
      avgScore: Math.round((row.avg_score ?? 0) * 100) / 100,
      attempts: Number(row.attempts),
    }));

    sendSuccess({
      res,
      data: {
        overall: {
          totalAttempts: avgStats._count.id,
          avgScore: Math.round((avgStats._avg.score ?? 0) * 100) / 100,
          highestScore: avgStats._max.score ?? 0,
          lowestScore: avgStats._min.score ?? 0,
        },
        recentAttempts: recentAttempts.map((a) => ({
          id: a.id,
          quizTitle: a.quiz.title,
          difficulty: a.quiz.difficulty,
          score: a.score,
          totalQuestions: a.totalQuestions,
          percentage: Math.round((a.score / a.totalQuestions) * 100),
          completedAt: a.completedAt ?? a.createdAt,
        })),
        byDifficulty: performanceByDifficulty,
      },
      message: 'Quiz performance retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Model Usage ─────────────────────────────────────

export async function getModelUsage(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const [modelConfigs, summaryByModel, quizByModel] = await Promise.all([
      /* All user's model configs with usage counts */
      prisma.aIModelConfig.findMany({
        where: { userId },
        select: {
          id: true,
          provider: true,
          modelName: true,
          displayName: true,
          isActive: true,
          totalRequests: true,
          lastUsedAt: true,
          createdAt: true,
        },
        orderBy: { totalRequests: 'desc' },
      }),

      /* Tokens used per model (summaries) */
      prisma.summary.groupBy({
        by: ['modelConfigId'],
        where: { userId, modelConfigId: { not: null } },
        _sum: { tokensUsed: true },
        _count: { id: true },
      }),

      /* Tokens used per model (quizzes) */
      prisma.quiz.groupBy({
        by: ['modelConfigId'],
        where: { userId, modelConfigId: { not: null } },
        _sum: { tokensUsed: true },
        _count: { id: true },
      }),
    ]);

    /* Merge token data into model configs */
    const summaryMap = new Map(
      summaryByModel.map((s) => [
        s.modelConfigId,
        { tokens: s._sum.tokensUsed ?? 0, count: s._count.id },
      ]),
    );
    const quizMap = new Map(
      quizByModel.map((q) => [
        q.modelConfigId,
        { tokens: q._sum.tokensUsed ?? 0, count: q._count.id },
      ]),
    );

    const models = modelConfigs.map((m) => {
      const summaryUsage = summaryMap.get(m.id) ?? { tokens: 0, count: 0 };
      const quizUsage = quizMap.get(m.id) ?? { tokens: 0, count: 0 };

      return {
        id: m.id,
        provider: m.provider,
        modelName: m.modelName,
        displayName: m.displayName,
        isActive: m.isActive,
        totalRequests: m.totalRequests,
        lastUsedAt: m.lastUsedAt,
        summaries: { count: summaryUsage.count, tokensUsed: summaryUsage.tokens },
        quizzes: { count: quizUsage.count, tokensUsed: quizUsage.tokens },
        totalTokens: summaryUsage.tokens + quizUsage.tokens,
      };
    });

    sendSuccess({
      res,
      data: models,
      message: 'Model usage retrieved',
    });
  } catch (error) {
    next(error);
  }
}
