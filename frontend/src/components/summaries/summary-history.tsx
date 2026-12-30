'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  BookOpen,
  List,
  Briefcase,
  Pencil,
  Search,
  Copy,
  Download,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSummaryStore } from '@/stores/summary.store';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Summary, SummaryType } from '@/types/summary.types';
import { summariesApi } from '@/lib/api';

// ═══════════════════════════════════════════════════════
//  Summary History
//  Paginated card list with search, filter, accordion.
// ═══════════════════════════════════════════════════════

// ── Helpers ──────────────────────────────────────────

const SUMMARY_TYPE_CONFIG: Record<
  SummaryType,
  { label: string; icon: React.ElementType; color: string }
> = {
  BRIEF: { label: 'Brief', icon: FileText, color: 'bg-blue-500/15 text-blue-700 dark:text-blue-400' },
  DETAILED: { label: 'Detailed', icon: BookOpen, color: 'bg-purple-500/15 text-purple-700 dark:text-purple-400' },
  BULLET_POINTS: { label: 'Bullet Points', icon: List, color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  EXECUTIVE: { label: 'Executive', icon: Briefcase, color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
  CUSTOM: { label: 'Custom', icon: Pencil, color: 'bg-pink-500/15 text-pink-700 dark:text-pink-400' },
};

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

function renderMarkdown(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold mt-5 mb-2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-6 mb-3">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li class="ml-4 list-decimal">$2</li>')
    .replace(/\n\n/g, '</p><p class="mb-3">')
    .replace(/\n/g, '<br />')
    .replace(/^/, '<p class="mb-3">')
    .replace(/$/, '</p>');
}

// ── Constants ────────────────────────────────────────

const PAGE_SIZE = 10;

// ═══════════════════════════════════════════════════════
//  Component
// ═══════════════════════════════════════════════════════

export function SummaryHistory() {
  const router = useRouter();
  const {
    summaries,
    total,
    page,
    isLoading,
    fetchSummaries,
    deleteSummary,
  } = useSummaryStore();

  // ── Local state ────────────────────────────────────
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<string>('all');
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Summary | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [copied, setCopied] = React.useState<string | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);

  // ── Fetch summaries ────────────────────────────────
  React.useEffect(() => {
    const params: Record<string, unknown> = {
      page: currentPage,
      limit: PAGE_SIZE,
    };
    if (typeFilter !== 'all') {
      params.type = typeFilter;
    }
    fetchSummaries(params as { page?: number; limit?: number; type?: SummaryType });
  }, [fetchSummaries, currentPage, typeFilter]);

  // ── Filtered by search (client-side on loaded page) ─
  const filtered = React.useMemo(() => {
    if (!search.trim()) return summaries;
    const q = search.toLowerCase();
    return summaries.filter(
      (s) =>
        (s.document?.originalName ?? '').toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q),
    );
  }, [summaries, search]);

  // ── Pagination ─────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // ── Handlers ───────────────────────────────────────

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteSummary(deleteTarget.id);
      setDeleteTarget(null);
      setExpandedId(null);
    } catch {
      // error handled by store
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopy = async (summary: Summary) => {
    await navigator.clipboard.writeText(summary.content);
    setCopied(summary.id);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleExport = async (summary: Summary, format: 'txt' | 'md') => {
    try {
      const blob = await summariesApi.export(summary.id, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `summary-${summary.id}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      const blob = new Blob([summary.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `summary-${summary.id}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // ── Loading state ──────────────────────────────────
  if (isLoading && summaries.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Skeleton variant="rect" className="h-10 flex-1" />
          <Skeleton variant="rect" className="h-10 w-40" />
        </div>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rect" className="h-28 w-full" />
        ))}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════
  //  Render
  // ═════════════════════════════════════════════════════

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search summaries..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          className="flex-1"
        />
        <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setCurrentPage(1); }}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {(Object.entries(SUMMARY_TYPE_CONFIG) as [SummaryType, typeof SUMMARY_TYPE_CONFIG[SummaryType]][]).map(
              ([type, config]) => (
                <SelectItem key={type} value={type}>
                  {config.label}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
      </div>

      {/* Empty state */}
      {!isLoading && filtered.length === 0 && (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No summaries yet"
          description={
            search || typeFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Generate your first summary to see it here'
          }
          action={
            !search && typeFilter === 'all' ? (
              <Button
                size="sm"
                onClick={() => router.push('/dashboard/summaries')}
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Generate your first summary
              </Button>
            ) : undefined
          }
          className="py-12"
        />
      )}

      {/* Summary cards */}
      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((summary) => {
            const isExpanded = expandedId === summary.id;
            const typeConfig = SUMMARY_TYPE_CONFIG[summary.type];
            const TypeIcon = typeConfig.icon;

            return (
              <motion.div
                key={summary.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card hover className="overflow-hidden">
                  {/* Header row — clickable to expand */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : summary.id)
                    }
                    className="flex w-full items-start gap-3 p-4 text-left"
                  >
                    <FileText className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium">
                          {summary.document?.originalName ?? 'Unknown document'}
                        </span>
                        <Badge
                          className={cn(
                            'gap-1 border-0 text-[10px]',
                            typeConfig.color,
                          )}
                        >
                          <TypeIcon className="h-3 w-3" />
                          {typeConfig.label}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatRelativeDate(summary.createdAt)}
                        {summary.tokensUsed > 0 &&
                          ` · ${summary.tokensUsed.toLocaleString()} tokens`}
                      </p>
                      {!isExpanded && (
                        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                          {summary.content.slice(0, 150)}
                          {summary.content.length > 150 && '...'}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 pt-1">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {/* Expanded content */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="border-t px-4 pb-4 pt-3">
                          <div
                            className="prose prose-sm dark:prose-invert max-w-none"
                            dangerouslySetInnerHTML={{
                              __html: renderMarkdown(summary.content),
                            }}
                          />

                          {/* Actions */}
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopy(summary);
                              }}
                            >
                              {copied === summary.id ? (
                                <>
                                  <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                                  Copied!
                                </>
                              ) : (
                                <>
                                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                                  Copy
                                </>
                              )}
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <Download className="mr-1.5 h-3.5 w-3.5" />
                                  Export
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start">
                                <DropdownMenuItem
                                  onClick={() => handleExport(summary, 'txt')}
                                >
                                  Export as TXT
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleExport(summary, 'md')}
                                >
                                  Export as Markdown
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>

                            <Button
                              variant="outline"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(summary);
                              }}
                            >
                              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages} · {total} total
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Summary"
        message={`Are you sure you want to delete this ${deleteTarget ? SUMMARY_TYPE_CONFIG[deleteTarget.type].label.toLowerCase() : ''} summary? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
