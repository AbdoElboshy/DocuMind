'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle,
  XCircle,
  MinusCircle,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Download,
  ArrowLeft,
  Clock,
  CheckSquare,
  ToggleLeft,
  TextCursorInput,
  MessageSquare,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type {
  QuizResult,
  QuizGradedQuestion,
  QuestionType,
} from '@/types/quiz.types';

// ═══════════════════════════════════════════════════════
//  Quiz Results — Shown after quiz submission
//  Score hero (animated ring) + per-question breakdown
//  + action buttons
// ═══════════════════════════════════════════════════════

// ── Helpers ──────────────────────────────────────────

function getPerformance(percentage: number) {
  if (percentage >= 90)
    return { label: 'Excellent', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500', ring: 'stroke-emerald-500' };
  if (percentage >= 70)
    return { label: 'Good', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500', ring: 'stroke-blue-500' };
  if (percentage >= 50)
    return { label: 'Needs Improvement', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500', ring: 'stroke-amber-500' };
  return { label: 'Poor', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500', ring: 'stroke-red-500' };
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

const QUESTION_TYPE_CONFIG: Record<
  QuestionType,
  { label: string; icon: React.ElementType }
> = {
  MCQ: { label: 'Multiple Choice', icon: CheckSquare },
  TRUE_FALSE: { label: 'True / False', icon: ToggleLeft },
  FILL_BLANK: { label: 'Fill in the Blank', icon: TextCursorInput },
  SHORT_ANSWER: { label: 'Short Answer', icon: MessageSquare },
};

// ── Animated Score Ring ──────────────────────────────

function ScoreRing({
  percentage,
  score,
  total,
}: {
  percentage: number;
  score: number;
  total: number;
}) {
  const performance = getPerformance(percentage);
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        width="200"
        height="200"
        viewBox="0 0 200 200"
        className="-rotate-90"
      >
        {/* Background circle */}
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          className="text-muted/20"
        />
        {/* Animated progress circle */}
        <motion.circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className={performance.ring}
          initial={{ strokeDasharray: circumference, strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-3xl font-bold"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.8, type: 'spring', stiffness: 200 }}
        >
          {score}/{total}
        </motion.span>
        <motion.span
          className={cn('text-lg font-semibold', performance.color)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
        >
          {percentage}%
        </motion.span>
      </div>
    </div>
  );
}

// ── Question Result Card ─────────────────────────────

function QuestionResultCard({
  question,
  index,
  questionType,
}: {
  question: QuizGradedQuestion;
  index: number;
  questionType?: QuestionType;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const isSkipped = !question.yourAnswer || question.yourAnswer.trim() === '';
  const isCorrect = question.correct;

  // Determine card style
  const cardStyle = isSkipped
    ? 'bg-gray-50 dark:bg-gray-900/50 border-l-4 border-l-gray-400'
    : isCorrect
      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-l-4 border-l-emerald-500'
      : 'bg-red-50 dark:bg-red-950/30 border-l-4 border-l-red-500';

  const StatusIcon = isSkipped
    ? MinusCircle
    : isCorrect
      ? CheckCircle
      : XCircle;

  const statusColor = isSkipped
    ? 'text-gray-500'
    : isCorrect
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-red-600 dark:text-red-400';

  const typeConfig = questionType
    ? QUESTION_TYPE_CONFIG[questionType]
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card className={cn('overflow-hidden', cardStyle)}>
        <CardContent className="p-4">
          {/* Header row */}
          <div className="flex items-start gap-3">
            <StatusIcon className={cn('mt-0.5 h-5 w-5 flex-shrink-0', statusColor)} />
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-muted-foreground">
                  Q{index + 1}
                </span>
                {typeConfig && (
                  <Badge variant="outline" className="gap-1 text-xs">
                    <typeConfig.icon className="h-3 w-3" />
                    {typeConfig.label}
                  </Badge>
                )}
              </div>

              {/* Answers */}
              {isSkipped ? (
                <div className="mt-2 space-y-1">
                  <p className="text-sm italic text-gray-500">Not answered</p>
                  <p className="text-sm">
                    <span className="text-muted-foreground">Correct answer: </span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {question.correctAnswer}
                    </span>
                  </p>
                </div>
              ) : isCorrect ? (
                <div className="mt-2">
                  <p className="text-sm">
                    <span className="text-muted-foreground">Your answer: </span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {question.yourAnswer}
                    </span>
                  </p>
                </div>
              ) : (
                <div className="mt-2 space-y-1">
                  <p className="text-sm">
                    <span className="text-muted-foreground">Your answer: </span>
                    <span className="font-medium text-red-700 dark:text-red-400">
                      {question.yourAnswer}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="text-muted-foreground">Correct answer: </span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {question.correctAnswer}
                    </span>
                  </p>
                </div>
              )}

              {/* Expandable explanation (for incorrect / skipped) */}
              {!isCorrect && question.explanation && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setExpanded(!expanded)}
                    className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 transition-transform',
                        expanded && 'rotate-180',
                      )}
                    />
                    {expanded ? 'Hide' : 'Show'} explanation
                  </button>
                  <AnimatePresence>
                    {expanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="mt-2 rounded-md bg-background/60 p-3 text-sm text-muted-foreground">
                          {question.explanation}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Props ────────────────────────────────────────────

export interface QuizResultsProps {
  result: QuizResult;
  quizId: string;
  quizTitle?: string;
  timeTakenSeconds?: number;
  /** Question types map: questionId → QuestionType */
  questionTypes?: Record<string, QuestionType>;
  onRetake?: () => void;
}

// ── Main Component ───────────────────────────────────

export function QuizResults({
  result,
  quizId,
  quizTitle,
  timeTakenSeconds,
  questionTypes,
  onRetake,
}: QuizResultsProps) {
  const router = useRouter();
  const performance = getPerformance(result.percentage);

  // ── Export results ─────────────────────────────────

  const handleExport = React.useCallback(() => {
    const lines: string[] = [
      '═══════════════════════════════════════',
      `  DocuMind AI — Quiz Results`,
      '═══════════════════════════════════════',
      '',
      quizTitle ? `Quiz: ${quizTitle}` : '',
      `Score: ${result.score}/${result.total} (${result.percentage}%)`,
      `Performance: ${performance.label}`,
      timeTakenSeconds
        ? `Time Taken: ${formatTime(timeTakenSeconds)}`
        : '',
      '',
      '───────────────────────────────────────',
      '  Question Breakdown',
      '───────────────────────────────────────',
      '',
    ].filter(Boolean);

    result.results.forEach((q, i) => {
      const isSkipped = !q.yourAnswer || q.yourAnswer.trim() === '';
      lines.push(`Q${i + 1}: ${q.correct ? '✅ Correct' : isSkipped ? '⏭️ Skipped' : '❌ Incorrect'}`);
      if (!isSkipped) {
        lines.push(`  Your answer: ${q.yourAnswer}`);
      }
      if (!q.correct) {
        lines.push(`  Correct answer: ${q.correctAnswer}`);
        if (q.explanation) {
          lines.push(`  Explanation: ${q.explanation}`);
        }
      }
      lines.push('');
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quiz-results-${result.attemptId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [result, quizTitle, timeTakenSeconds, performance.label]);

  // ── Retake handler ─────────────────────────────────

  const handleRetake = React.useCallback(() => {
    if (onRetake) {
      onRetake();
    } else {
      router.push(`/quizzes/play/${quizId}`);
    }
  }, [onRetake, router, quizId]);

  // ── Counts ─────────────────────────────────────────

  const correctCount = result.results.filter((q) => q.correct).length;
  const skippedCount = result.results.filter(
    (q) => !q.yourAnswer || q.yourAnswer.trim() === '',
  ).length;
  const incorrectCount = result.total - correctCount - skippedCount;

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-32 lg:pb-8">
      {/* ── Score Hero Section ────────────────────── */}
      <motion.div
        className="flex flex-col items-center text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <ScoreRing
          percentage={result.percentage}
          score={result.score}
          total={result.total}
        />

        {/* Performance label */}
        <motion.p
          className={cn('mt-4 text-xl font-bold', performance.color)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4 }}
        >
          {performance.label}
        </motion.p>

        {/* Time taken */}
        {timeTakenSeconds != null && timeTakenSeconds > 0 && (
          <motion.div
            className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
          >
            <Clock className="h-4 w-4" />
            Completed in {formatTime(timeTakenSeconds)}
          </motion.div>
        )}

        {/* Quick stat pills */}
        <motion.div
          className="mt-4 flex items-center gap-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8 }}
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle className="h-3.5 w-3.5" />
            {correctCount} correct
          </span>
          {incorrectCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-800 dark:bg-red-900/40 dark:text-red-300">
              <XCircle className="h-3.5 w-3.5" />
              {incorrectCount} incorrect
            </span>
          )}
          {skippedCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              <MinusCircle className="h-3.5 w-3.5" />
              {skippedCount} skipped
            </span>
          )}
        </motion.div>
      </motion.div>

      {/* ── Per-question Breakdown ────────────────── */}
      <div>
        <h3 className="mb-4 text-lg font-semibold">Question Breakdown</h3>
        <div className="space-y-3">
          {result.results.map((q, i) => (
            <QuestionResultCard
              key={q.questionId}
              question={q}
              index={i}
              questionType={questionTypes?.[q.questionId]}
            />
          ))}
        </div>
      </div>

      {/* ── Action Buttons (sticky on mobile) ─────── */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 p-4 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3">
          <Button onClick={handleRetake} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Retake Quiz
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push('/quizzes')}
            className="gap-2"
          >
            <Sparkles className="h-4 w-4" />
            New Quiz
          </Button>
          <Button
            variant="ghost"
            onClick={handleExport}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Export Results
          </Button>
          <Button
            variant="ghost"
            onClick={() => router.push('/quizzes')}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Quizzes
          </Button>
        </div>
      </div>
    </div>
  );
}
