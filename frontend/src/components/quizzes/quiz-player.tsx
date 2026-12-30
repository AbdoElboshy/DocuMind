'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  X,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Check,
  Minus,
  Flag,
  AlertTriangle,
  Loader2,
  CheckSquare,
  ToggleLeft,
  TextCursorInput,
  MessageSquare,
  Send,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuizStore } from '@/stores/quiz.store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import type { QuizQuestion, QuestionType } from '@/types/quiz.types';

// ═══════════════════════════════════════════════════════
//  Quiz Player — Full-screen focused quiz experience
//  Header (title/timer/exit) → Progress → Question →
//  Navigation dots → Review → Submit
// ═══════════════════════════════════════════════════════

// ── Question type config ─────────────────────────────

const QUESTION_TYPE_CONFIG: Record<
  QuestionType,
  { label: string; icon: React.ElementType; color: string }
> = {
  MCQ: {
    label: 'Multiple Choice',
    icon: CheckSquare,
    color: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  },
  TRUE_FALSE: {
    label: 'True / False',
    icon: ToggleLeft,
    color: 'bg-purple-500/15 text-purple-700 dark:text-purple-400',
  },
  FILL_BLANK: {
    label: 'Fill in the Blank',
    icon: TextCursorInput,
    color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
  SHORT_ANSWER: {
    label: 'Short Answer',
    icon: MessageSquare,
    color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  },
};

// ── MCQ option labels ────────────────────────────────

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

// ── Timer helper ─────────────────────────────────────

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// ── Props ────────────────────────────────────────────

interface QuizPlayerProps {
  quizId: string;
}

// ═══════════════════════════════════════════════════════
//  Component
// ═══════════════════════════════════════════════════════

export function QuizPlayer({ quizId }: QuizPlayerProps) {
  const router = useRouter();
  const {
    currentQuiz,
    isLoading,
    fetchQuiz,
    submitAttempt,
  } = useQuizStore();

  // ── Local state ────────────────────────────────────
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [flagged, setFlagged] = React.useState<Set<string>>(new Set());
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [timerSeconds, setTimerSeconds] = React.useState(0);
  const [showReview, setShowReview] = React.useState(false);
  const [showExitConfirm, setShowExitConfirm] = React.useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // ── Fetch quiz on mount ────────────────────────────
  React.useEffect(() => {
    fetchQuiz(quizId);
  }, [fetchQuiz, quizId]);

  // ── Timer ──────────────────────────────────────────
  React.useEffect(() => {
    const interval = setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // ── Derived ────────────────────────────────────────
  const questions: QuizQuestion[] = React.useMemo(() => {
    if (!currentQuiz || !('questions' in currentQuiz)) return [];
    return [...currentQuiz.questions].sort((a, b) => a.orderIndex - b.orderIndex);
  }, [currentQuiz]);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex] ?? null;
  const answeredCount = Object.keys(answers).length;
  const progressPct = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  // ── Answer handler ─────────────────────────────────
  const setAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  // ── Flag toggle ────────────────────────────────────
  const toggleFlag = (questionId: string) => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  // ── Navigation ─────────────────────────────────────
  const goToQuestion = (index: number) => {
    if (index >= 0 && index < totalQuestions) {
      setCurrentIndex(index);
      setShowReview(false);
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      setShowReview(true);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  };

  // ── Submit ─────────────────────────────────────────
  const handleSubmit = async () => {
    setShowSubmitConfirm(false);
    setIsSubmitting(true);
    try {
      const attemptAnswers = questions.map((q) => ({
        questionId: q.id,
        answer: answers[q.id] ?? '',
      }));
      await submitAttempt(quizId, {
        answers: attemptAnswers,
        timeTakenSeconds: timerSeconds,
      });
      router.push(`/dashboard/quizzes`);
    } catch {
      setIsSubmitting(false);
    }
  };

  // ── Exit ───────────────────────────────────────────
  const handleExit = () => {
    router.push('/dashboard/quizzes');
  };

  // ── Loading state ──────────────────────────────────
  if (isLoading || !currentQuiz || questions.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading quiz...</p>
        <div className="w-full max-w-md space-y-3">
          <Skeleton variant="rect" className="h-12 w-full" />
          <Skeleton variant="rect" className="h-48 w-full" />
          <Skeleton variant="rect" className="h-10 w-full" />
        </div>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════
  //  Review Screen
  // ═════════════════════════════════════════════════════

  if (showReview) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-3xl space-y-6 py-4"
      >
        {/* Header */}
        <div className="text-center">
          <h2 className="text-xl font-bold">Review Your Answers</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {answeredCount} of {totalQuestions} questions answered ·{' '}
            {formatTime(timerSeconds)}
          </p>
        </div>

        {/* Question grid */}
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
          {questions.map((q, i) => {
            const isAnswered = !!answers[q.id];
            const isFlagged = flagged.has(q.id);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goToQuestion(i)}
                className={cn(
                  'relative flex h-12 w-full items-center justify-center rounded-lg border text-sm font-medium transition-all hover:shadow-sm',
                  isAnswered
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                    : 'border-muted bg-muted/30 text-muted-foreground',
                )}
              >
                {i + 1}
                {isFlagged && (
                  <Flag className="absolute -right-1 -top-1 h-3 w-3 text-amber-500" />
                )}
                {isAnswered ? (
                  <Check className="absolute bottom-0.5 right-0.5 h-3 w-3 text-emerald-600" />
                ) : (
                  <Minus className="absolute bottom-0.5 right-0.5 h-3 w-3 text-muted-foreground/50" />
                )}
              </button>
            );
          })}
        </div>

        {/* Summary */}
        {answeredCount < totalQuestions && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-600 dark:bg-amber-950/30">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-sm text-amber-800 dark:text-amber-300">
              You have {totalQuestions - answeredCount} unanswered question
              {totalQuestions - answeredCount !== 1 ? 's' : ''}. Unanswered
              questions will be marked as incorrect.
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => setShowReview(false)}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Go Back
          </Button>
          <Button
            onClick={() => setShowSubmitConfirm(true)}
            disabled={isSubmitting}
            isLoading={isSubmitting}
          >
            <Send className="mr-2 h-4 w-4" />
            Submit Quiz
          </Button>
        </div>

        {/* Submit confirmation */}
        <ConfirmDialog
          open={showSubmitConfirm}
          onOpenChange={setShowSubmitConfirm}
          title="Submit Quiz"
          message={`You have answered ${answeredCount} of ${totalQuestions} questions. Are you sure you want to submit?`}
          confirmLabel="Submit"
          isLoading={isSubmitting}
          onConfirm={handleSubmit}
        />
      </motion.div>
    );
  }

  // ═════════════════════════════════════════════════════
  //  Question View
  // ═════════════════════════════════════════════════════

  const typeConfig = currentQuestion
    ? QUESTION_TYPE_CONFIG[currentQuestion.type]
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4 py-4">
      {/* ── Header bar ───────────────────────────────── */}
      <div className="flex items-center justify-between rounded-lg border bg-card p-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">
            {currentQuiz.title}
          </h2>
          {currentQuiz.document && (
            <p className="truncate text-xs text-muted-foreground">
              {currentQuiz.document.originalName}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1.5">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-mono text-sm font-medium tabular-nums">
              {formatTime(timerSeconds)}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setShowExitConfirm(true)}
          >
            <X className="h-4 w-4" />
            <span className="ml-1 hidden sm:inline">Exit</span>
          </Button>
        </div>
      </div>

      {/* ── Progress ─────────────────────────────────── */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Question {currentIndex + 1} of {totalQuestions}
          </span>
          <span>{answeredCount} answered</span>
        </div>
        <Progress value={progressPct} colorVariant="primary" className="h-2" />
      </div>

      {/* ── Question card ────────────────────────────── */}
      {currentQuestion && typeConfig && (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="overflow-hidden">
              <CardContent className="p-6 sm:p-8">
                {/* Question header */}
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">
                      Q{currentIndex + 1}
                    </span>
                    <Badge
                      className={cn(
                        'gap-1 border-0 text-[10px]',
                        typeConfig.color,
                      )}
                    >
                      <typeConfig.icon className="h-3 w-3" />
                      {typeConfig.label}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                      'h-8 w-8',
                      flagged.has(currentQuestion.id) && 'text-amber-500',
                    )}
                    onClick={() => toggleFlag(currentQuestion.id)}
                    title={
                      flagged.has(currentQuestion.id)
                        ? 'Remove flag'
                        : 'Flag for review'
                    }
                  >
                    <Bookmark
                      className={cn(
                        'h-4 w-4',
                        flagged.has(currentQuestion.id) && 'fill-amber-500',
                      )}
                    />
                  </Button>
                </div>

                {/* Question text */}
                <p className="mb-6 text-lg font-medium leading-relaxed">
                  {currentQuestion.questionText}
                </p>

                {/* Answer area */}
                <div className="space-y-3">
                  {/* ── MCQ ──────────────────────────── */}
                  {currentQuestion.type === 'MCQ' &&
                    currentQuestion.options?.map((option, oi) => {
                      const label = OPTION_LABELS[oi] ?? String(oi + 1);
                      const isSelected = answers[currentQuestion.id] === option;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() =>
                            setAnswer(currentQuestion.id, option)
                          }
                          className={cn(
                            'flex w-full items-center gap-3 rounded-lg border p-3.5 text-left transition-all hover:bg-accent',
                            isSelected &&
                              'border-primary bg-primary/5 ring-1 ring-primary',
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium transition-colors',
                              isSelected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-muted-foreground/30 text-muted-foreground',
                            )}
                          >
                            {label}
                          </span>
                          <span className="text-sm">{option}</span>
                        </button>
                      );
                    })}

                  {/* ── TRUE_FALSE ───────────────────── */}
                  {currentQuestion.type === 'TRUE_FALSE' && (
                    <div className="grid grid-cols-2 gap-3">
                      {['True', 'False'].map((val) => {
                        const isSelected =
                          answers[currentQuestion.id] === val;
                        const isTrue = val === 'True';
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setAnswer(currentQuestion.id, val)
                            }
                            className={cn(
                              'flex h-20 items-center justify-center rounded-lg border text-lg font-medium transition-all',
                              isSelected
                                ? isTrue
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-red-500 bg-red-500 text-white'
                                : isTrue
                                  ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30'
                                  : 'border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30',
                            )}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* ── FILL_BLANK ──────────────────── */}
                  {currentQuestion.type === 'FILL_BLANK' && (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Fill in the blank below:
                      </p>
                      <Input
                        placeholder="Type your answer..."
                        value={answers[currentQuestion.id] ?? ''}
                        onChange={(e) =>
                          setAnswer(currentQuestion.id, e.target.value)
                        }
                        className="text-base"
                      />
                    </div>
                  )}

                  {/* ── SHORT_ANSWER ────────────────── */}
                  {currentQuestion.type === 'SHORT_ANSWER' && (
                    <Textarea
                      placeholder="Write your answer..."
                      value={answers[currentQuestion.id] ?? ''}
                      onChange={(e) =>
                        setAnswer(currentQuestion.id, e.target.value)
                      }
                      rows={3}
                      className="text-base"
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      )}

      {/* ── Navigation footer ────────────────────────── */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrev}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="mr-1 h-4 w-4" />
          Previous
        </Button>

        {/* Question dots */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {questions.map((q, i) => {
            const isAnswered = !!answers[q.id];
            const isCurrent = i === currentIndex;
            const isFlagged = flagged.has(q.id);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goToQuestion(i)}
                title={`Question ${i + 1}${isFlagged ? ' (flagged)' : ''}`}
                className={cn(
                  'h-3 w-3 rounded-full transition-all',
                  isCurrent && 'ring-2 ring-primary ring-offset-2',
                  isAnswered
                    ? 'bg-primary'
                    : isFlagged
                      ? 'bg-amber-400'
                      : 'bg-muted-foreground/30',
                )}
              />
            );
          })}
        </div>

        <Button
          variant={isLastQuestion ? 'default' : 'outline'}
          size="sm"
          onClick={handleNext}
        >
          {isLastQuestion ? (
            <>
              Review & Submit
              <ChevronRight className="ml-1 h-4 w-4" />
            </>
          ) : (
            <>
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </>
          )}
        </Button>
      </div>

      {/* ── Exit confirmation ────────────────────────── */}
      <ConfirmDialog
        open={showExitConfirm}
        onOpenChange={setShowExitConfirm}
        title="Exit Quiz"
        message="Are you sure you want to exit? Your progress will be lost."
        confirmLabel="Exit"
        variant="destructive"
        onConfirm={handleExit}
      />
    </div>
  );
}
