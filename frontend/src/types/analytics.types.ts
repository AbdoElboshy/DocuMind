// ═══════════════════════════════════════════════════════
//  Analytics Types
//  Usage stats, quiz performance, model usage.
// ═══════════════════════════════════════════════════════

export interface UsageStats {
  totalDocuments: number;
  totalSummaries: number;
  totalQuizzes: number;
  tokensConsumed: {
    summaries: number;
    quizzes: number;
    total: number;
  };
  documentsByStatus: Record<string, number>;
}

export interface QuizPerformanceOverall {
  totalAttempts: number;
  avgScore: number;
  highestScore: number;
  lowestScore: number;
}

export interface QuizPerformanceAttempt {
  id: string;
  quizTitle: string;
  difficulty: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  completedAt: string;
}

export interface QuizPerformanceDifficulty {
  difficulty: string;
  avgScore: number;
  attempts: number;
}

export interface QuizPerformance {
  overall: QuizPerformanceOverall;
  recentAttempts: QuizPerformanceAttempt[];
  byDifficulty: QuizPerformanceDifficulty[];
}

export interface ModelUsage {
  id: string;
  provider: string;
  modelName: string;
  displayName: string;
  isActive: boolean;
  totalRequests: number;
  lastUsedAt: string | null;
  summaries: { count: number; tokensUsed: number };
  quizzes: { count: number; tokensUsed: number };
  totalTokens: number;
}
