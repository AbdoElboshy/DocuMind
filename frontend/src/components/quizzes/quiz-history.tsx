'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  Brain,
  FileText,
  Trophy,
  Search,
  Trash2,
  Play,
  Eye,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuizStore } from '@/stores/quiz.store';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Quiz, QuizDifficulty } from '@/types/quiz.types';

// ═══════════════════════════════════════════════════════
//  Quiz History — Card grid with search, filter, sort
// ═══════════════════════════════════════════════════════

// ── Helpers ──────────────────────────────────────────

function getDifficultyBadge(difficulty: QuizDifficulty) {
  switch (difficulty) {
    case 'EASY':
      return { variant: 'success' as const, label: 'Easy' };
    case 'MEDIUM':
      return { variant: 'warning' as const, label: 'Medium' };
    case 'HARD':
      return { variant: 'error' as const, label: 'Hard' };
    case 'MIXED':
      return { variant: 'default' as const, label: 'Mixed' };
  }
}

// ── Sort options ─────────────────────────────────────

type SortOption = 'newest' | 'oldest' | 'title';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title A–Z' },
];

const ITEMS_PER_PAGE = 12;

// ── Main Component ───────────────────────────────────

export function QuizHistory() {
  const router = useRouter();
  const {
    quizzes,
    total,
    isLoading,
    fetchQuizzes,
    deleteQuiz,
  } = useQuizStore();

  // ── Local state ────────────────────────────────────

  const [search, setSearch] = React.useState('');
  const [difficulty, setDifficulty] = React.useState<string>('all');
  const [sort, setSort] = React.useState<SortOption>('newest');
  const [page, setPage] = React.useState(1);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const searchTimeout = React.useRef<ReturnType<typeof setTimeout>>();

  // ── Fetch on mount and filter changes ──────────────

  React.useEffect(() => {
    const params: Record<string, unknown> = {
      page,
      limit: ITEMS_PER_PAGE,
    };
    if (difficulty !== 'all') {
      params.difficulty = difficulty;
    }
    fetchQuizzes(params as { page?: number; limit?: number; difficulty?: QuizDifficulty });
  }, [fetchQuizzes, page, difficulty]);

  // ── Derived / filtered data ────────────────────────

  const filteredQuizzes = React.useMemo(() => {
    let list = [...quizzes];

    // Search by document name or quiz title
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (quiz) =>
          quiz.title.toLowerCase().includes(q) ||
          quiz.document?.originalName.toLowerCase().includes(q),
      );
    }

    // Sort
    switch (sort) {
      case 'newest':
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'oldest':
        list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'title':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }

    return list;
  }, [quizzes, search, sort]);

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  // ── Search with debounce ───────────────────────────

  const handleSearch = React.useCallback((value: string) => {
    setSearch(value);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      setPage(1);
    }, 300);
  }, []);

  // ── Delete handler ─────────────────────────────────

  const handleDelete = React.useCallback(
    async (id: string) => {
      setIsDeleting(true);
      try {
        await deleteQuiz(id);
        toast({
          title: 'Quiz deleted',
          description: 'The quiz has been permanently deleted.',
        });
        setDeletingId(null);
      } catch {
        toast({
          title: 'Delete failed',
          description: 'Could not delete the quiz. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsDeleting(false);
      }
    },
    [deleteQuiz],
  );

  // ── Loading skeleton ───────────────────────────────

  if (isLoading && quizzes.length === 0) {
    return (
      <div className="space-y-4">
        {/* Toolbar skeleton */}
        <div className="flex flex-wrap gap-3">
          <Skeleton variant="rect" className="h-10 w-64" />
          <Skeleton variant="rect" className="h-10 w-36" />
          <Skeleton variant="rect" className="h-10 w-36" />
        </div>
        {/* Card skeletons */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="rect" className="h-52 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Toolbar ────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by document or title…"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={difficulty} onValueChange={(v) => { setDifficulty(v); setPage(1); }}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="EASY">Easy</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HARD">Hard</SelectItem>
            <SelectItem value="MIXED">Mixed</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* ── Empty state ───────────────────────────── */}
      {filteredQuizzes.length === 0 && !isLoading && (
        <EmptyState
          icon={<Brain className="h-10 w-10" />}
          title="No quizzes yet"
          description="Generate your first quiz from a document to get started."
          action={
            <Button
              onClick={() => router.push('/quizzes')}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Create Quiz
            </Button>
          }
        />
      )}

      {/* ── Card Grid ─────────────────────────────── */}
      {filteredQuizzes.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredQuizzes.map((quiz, i) => (
            <QuizCard
              key={quiz.id}
              quiz={quiz}
              index={i}
              onPlay={() => router.push(`/quizzes/play/${quiz.id}`)}
              onViewResults={() => router.push(`/quizzes/${quiz.id}/results`)}
              onDelete={() => setDeletingId(quiz.id)}
            />
          ))}
        </div>
      )}

      {/* ── Pagination ────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * ITEMS_PER_PAGE + 1}–
            {Math.min(page * ITEMS_PER_PAGE, total)} of {total}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(
                (p) =>
                  p === 1 ||
                  p === totalPages ||
                  Math.abs(p - page) <= 1,
              )
              .reduce<(number | 'ellipsis')[]>((acc, p, idx, arr) => {
                if (idx > 0 && p - (arr[idx - 1] as number) > 1) {
                  acc.push('ellipsis');
                }
                acc.push(p);
                return acc;
              }, [])
              .map((p, idx) =>
                p === 'ellipsis' ? (
                  <span
                    key={`e-${idx}`}
                    className="px-2 text-sm text-muted-foreground"
                  >
                    …
                  </span>
                ) : (
                  <Button
                    key={p}
                    variant={p === page ? 'default' : 'outline'}
                    size="icon"
                    onClick={() => setPage(p)}
                    className="h-8 w-8 text-xs"
                  >
                    {p}
                  </Button>
                ),
              )}
            <Button
              variant="outline"
              size="icon"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ── Delete Confirm ────────────────────────── */}
      <ConfirmDialog
        open={!!deletingId}
        onOpenChange={(open) => {
          if (!open) setDeletingId(null);
        }}
        title="Delete Quiz"
        message="This will permanently delete this quiz and all its attempts. This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={() => {
          if (deletingId) handleDelete(deletingId);
        }}
      />
    </div>
  );
}

// ── Quiz Card ────────────────────────────────────────

interface QuizCardProps {
  quiz: Quiz;
  index: number;
  onPlay: () => void;
  onViewResults: () => void;
  onDelete: () => void;
}

function QuizCard({ quiz, index, onPlay, onViewResults, onDelete }: QuizCardProps) {
  const diffBadge = getDifficultyBadge(quiz.difficulty);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card hover className="flex h-full flex-col">
        <CardContent className="flex flex-1 flex-col p-5">
          {/* Document name */}
          <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">
              {quiz.document?.originalName ?? 'Unknown document'}
            </span>
          </div>

          {/* Quiz title */}
          <h4 className="mb-2 line-clamp-2 font-semibold leading-snug">
            {quiz.title}
          </h4>

          {/* Meta row */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant={diffBadge.variant}>{diffBadge.label}</Badge>
            <span className="text-xs text-muted-foreground">
              {quiz.questionCount} questions
            </span>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(quiz.createdAt), {
                addSuffix: true,
              })}
            </span>
          </div>

          {/* Stats row */}
          <div className="mb-4 flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Trophy className="h-4 w-4 text-amber-500" />
              Best score
            </span>
          </div>

          {/* Action buttons */}
          <div className="mt-auto flex items-center gap-2">
            <Button size="sm" onClick={onPlay} className="gap-1.5">
              <Play className="h-3.5 w-3.5" />
              Take Quiz
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onViewResults}
              className="gap-1.5"
            >
              <Eye className="h-3.5 w-3.5" />
              Results
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={onDelete}
              className="ml-auto h-8 w-8 text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
