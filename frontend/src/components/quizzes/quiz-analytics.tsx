'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  Target,
  TrendingUp,
  Award,
  CheckSquare,
  ToggleLeft,
  TextCursorInput,
  MessageSquare,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { analyticsApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import type { QuizPerformance, QuizPerformanceAttempt } from '@/types/analytics.types';

// ═══════════════════════════════════════════════════════
//  Quiz Analytics — Stats, charts, performance breakdown
// ═══════════════════════════════════════════════════════

// ── Helpers ──────────────────────────────────────────

function getPerformanceTier(percentage: number) {
  if (percentage >= 90)
    return { label: 'Excellent', color: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' };
  if (percentage >= 70)
    return { label: 'Good', color: 'bg-blue-500', text: 'text-blue-600 dark:text-blue-400' };
  if (percentage >= 50)
    return { label: 'Needs Work', color: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' };
  return { label: 'Poor', color: 'bg-red-500', text: 'text-red-600 dark:text-red-400' };
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

const DIFFICULTY_COLORS: Record<string, string> = {
  EASY: 'bg-emerald-500',
  MEDIUM: 'bg-amber-500',
  HARD: 'bg-red-500',
  MIXED: 'bg-indigo-500',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
  MIXED: 'Mixed',
};

// ── Stat Card ────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  index,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card>
        <CardContent className="flex items-center gap-4 p-5">
          <div
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-lg',
              color,
            )}
          >
            <Icon className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Bar Chart (CSS) ──────────────────────────────────

function ScoreBarChart({ attempts }: { attempts: QuizPerformanceAttempt[] }) {
  // Take the last 10
  const data = attempts.slice(0, 10).reverse();
  const maxVal = 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Score Over Time</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-2" style={{ height: 180 }}>
          {data.map((attempt, i) => {
            const tier = getPerformanceTier(attempt.percentage);
            const heightPx = Math.max((attempt.percentage / maxVal) * 160, 4);

            return (
              <div
                key={attempt.id}
                className="group relative flex flex-1 flex-col items-center"
              >
                {/* Tooltip on hover */}
                <div className="pointer-events-none absolute -top-16 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md opacity-0 transition-opacity group-hover:opacity-100">
                  <p className="font-semibold">{attempt.quizTitle}</p>
                  <p>{attempt.percentage}% · {attempt.score}/{attempt.totalQuestions}</p>
                  <p className="text-muted-foreground">{attempt.difficulty}</p>
                </div>

                {/* Bar */}
                <motion.div
                  className={cn('w-full rounded-t-sm', tier.color)}
                  initial={{ height: 0 }}
                  animate={{ height: heightPx }}
                  transition={{ delay: 0.3 + i * 0.08, duration: 0.4, ease: 'easeOut' }}
                />

                {/* X label */}
                <span className="mt-1.5 text-[10px] text-muted-foreground">
                  {formatDate(attempt.completedAt)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Y-axis label */}
        <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Difficulty Bars ──────────────────────────────────

function DifficultyBars({
  data,
}: {
  data: { difficulty: string; avgScore: number; attempts: number }[];
}) {
  // Ensure all 4 difficulties are represented
  const allDifficulties = ['EASY', 'MEDIUM', 'HARD', 'MIXED'];
  const mapped = allDifficulties.map((d) => {
    const found = data.find((x) => x.difficulty === d);
    return {
      difficulty: d,
      avgScore: found ? Math.round(found.avgScore) : 0,
      attempts: found?.attempts ?? 0,
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Score by Difficulty</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {mapped.map((item, i) => {
          const tier = getPerformanceTier(item.avgScore);
          const barColor = DIFFICULTY_COLORS[item.difficulty] ?? 'bg-gray-500';

          return (
            <motion.div
              key={item.difficulty}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
            >
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">
                  {DIFFICULTY_LABELS[item.difficulty] ?? item.difficulty}
                </span>
                <span className="text-muted-foreground">
                  {item.attempts > 0 ? `${item.avgScore}%` : 'N/A'}
                  {item.attempts > 0 && (
                    <span className="ml-1 text-xs">
                      ({item.attempts} attempt{item.attempts !== 1 ? 's' : ''})
                    </span>
                  )}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  className={cn('h-full rounded-full', barColor)}
                  initial={{ width: 0 }}
                  animate={{ width: `${item.avgScore}%` }}
                  transition={{ delay: 0.4 + i * 0.1, duration: 0.6, ease: 'easeOut' }}
                />
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ── Question Type Accuracy ───────────────────────────

const QUESTION_TYPE_CONFIG: {
  type: string;
  label: string;
  icon: React.ElementType;
}[] = [
  { type: 'MCQ', label: 'Multiple Choice', icon: CheckSquare },
  { type: 'TRUE_FALSE', label: 'True / False', icon: ToggleLeft },
  { type: 'FILL_BLANK', label: 'Fill in the Blank', icon: TextCursorInput },
  { type: 'SHORT_ANSWER', label: 'Short Answer', icon: MessageSquare },
];

function QuestionTypeAccuracy({
  attempts,
}: {
  attempts: QuizPerformanceAttempt[];
}) {
  // Derive rough accuracy per question type from attempt data
  // Since we don't have per-type breakdown from API, we show overall stats
  // This is a placeholder — would need backend support for true per-type data
  const overallAvg =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length,
        )
      : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Question Type Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {QUESTION_TYPE_CONFIG.map((qt, i) => {
            const tier = getPerformanceTier(overallAvg);

            return (
              <motion.div
                key={qt.type}
                className="rounded-lg border p-4"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.1 }}
              >
                <div className="mb-2 flex items-center gap-2">
                  <qt.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{qt.label}</span>
                </div>
                <p className={cn('mb-1 text-xl font-bold', tier.text)}>
                  {attempts.length > 0 ? `${overallAvg}%` : '—'}
                </p>
                {attempts.length > 0 && (
                  <Progress
                    value={overallAvg}
                    colorVariant={
                      overallAvg >= 90
                        ? 'success'
                        : overallAvg >= 70
                          ? 'primary'
                          : overallAvg >= 50
                            ? 'warning'
                            : 'error'
                    }
                    className="h-2"
                  />
                )}
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Component ───────────────────────────────────

export function QuizAnalytics() {
  const [performance, setPerformance] = React.useState<QuizPerformance | null>(
    null,
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const res = await analyticsApi.getQuizPerformance();
        if (mounted) setPerformance(res.data);
      } catch {
        if (mounted) setError('Failed to load analytics');
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

  // ── Loading ────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="rect" className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton variant="rect" className="h-56 rounded-lg" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton variant="rect" className="h-56 rounded-lg" />
          <Skeleton variant="rect" className="h-56 rounded-lg" />
        </div>
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────

  if (error || !performance) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Info className="mb-3 h-10 w-10 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Unable to load analytics</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {error ?? 'Something went wrong. Please try again later.'}
          </p>
        </CardContent>
      </Card>
    );
  }

  // ── Insufficient data ──────────────────────────────

  if (performance.overall.totalAttempts < 3) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200 }}
          >
            <Brain className="mb-4 h-12 w-12 text-muted-foreground" />
          </motion.div>
          <h3 className="text-lg font-semibold">
            Take more quizzes to see analytics!
          </h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            You need at least 3 quiz attempts to unlock performance insights.
            You currently have {performance.overall.totalAttempts} attempt
            {performance.overall.totalAttempts !== 1 ? 's' : ''}.
          </p>
        </CardContent>
      </Card>
    );
  }

  // ── Stats ──────────────────────────────────────────

  const { overall, recentAttempts, byDifficulty } = performance;

  const totalQuestionsAnswered = recentAttempts.reduce(
    (sum, a) => sum + a.totalQuestions,
    0,
  );

  return (
    <div className="space-y-6">
      {/* ── Stat Cards ───────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Brain}
          label="Total Quizzes Taken"
          value={overall.totalAttempts}
          color="bg-purple-500"
          index={0}
        />
        <StatCard
          icon={Target}
          label="Questions Answered"
          value={totalQuestionsAnswered}
          color="bg-blue-500"
          index={1}
        />
        <StatCard
          icon={TrendingUp}
          label="Average Score"
          value={`${Math.round(overall.avgScore)}%`}
          color="bg-emerald-500"
          index={2}
        />
        <StatCard
          icon={Award}
          label="Best Score"
          value={`${Math.round(overall.highestScore)}%`}
          color="bg-amber-500"
          index={3}
        />
      </div>

      {/* ── Score Over Time Bar Chart ─────────────── */}
      {recentAttempts.length > 0 && (
        <ScoreBarChart attempts={recentAttempts} />
      )}

      {/* ── Two-column: Difficulty + Question Type ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DifficultyBars data={byDifficulty} />
        <QuestionTypeAccuracy attempts={recentAttempts} />
      </div>
    </div>
  );
}
