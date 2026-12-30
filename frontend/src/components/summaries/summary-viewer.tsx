'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FileText,
  BookOpen,
  List,
  Briefcase,
  Pencil,
  Copy,
  Download,
  Trash2,
  Check,
  ArrowLeft,
  Clock,
  Cpu,
  Hash,
  Calendar,
  ChevronDown,
  Columns,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSummaryStore } from '@/stores/summary.store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Summary, SummaryType } from '@/types/summary.types';
import { summariesApi } from '@/lib/api';

// ═══════════════════════════════════════════════════════
//  Summary Viewer
//  Full-page view for a single summary with metadata,
//  actions, and optional diff comparison.
// ═══════════════════════════════════════════════════════

// ── Type config ──────────────────────────────────────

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

// ── Helpers ──────────────────────────────────────────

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

function formatFullDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ── Props ────────────────────────────────────────────

interface SummaryViewerProps {
  summaryId: string;
}

// ═══════════════════════════════════════════════════════
//  Component
// ═══════════════════════════════════════════════════════

export function SummaryViewer({ summaryId }: SummaryViewerProps) {
  const router = useRouter();
  const {
    currentSummary,
    summaries,
    isLoading,
    fetchSummary,
    fetchSummaries,
    deleteSummary,
  } = useSummaryStore();

  // ── Local state ────────────────────────────────────
  const [copied, setCopied] = React.useState(false);
  const [showDelete, setShowDelete] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [compareMode, setCompareMode] = React.useState(false);
  const [compareSummary, setCompareSummary] = React.useState<Summary | null>(null);
  const [showMetaMobile, setShowMetaMobile] = React.useState(false);

  // ── Fetch summary ──────────────────────────────────
  React.useEffect(() => {
    fetchSummary(summaryId);
  }, [fetchSummary, summaryId]);

  // ── Fetch related summaries for comparison ─────────
  React.useEffect(() => {
    if (currentSummary?.documentId) {
      fetchSummaries({ documentId: currentSummary.documentId, limit: 20 });
    }
  }, [currentSummary?.documentId, fetchSummaries]);

  // ── Related summaries (same document, different id) ─
  const relatedSummaries = React.useMemo(
    () =>
      currentSummary
        ? summaries.filter(
            (s) =>
              s.documentId === currentSummary.documentId &&
              s.id !== currentSummary.id,
          )
        : [],
    [summaries, currentSummary],
  );

  // ── Handlers ───────────────────────────────────────

  const handleCopy = async () => {
    if (!currentSummary) return;
    await navigator.clipboard.writeText(currentSummary.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = async (format: 'txt' | 'md') => {
    if (!currentSummary) return;
    try {
      const blob = await summariesApi.export(currentSummary.id, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `summary-${currentSummary.id}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      const blob = new Blob([currentSummary.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `summary-${currentSummary.id}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleDelete = async () => {
    if (!currentSummary) return;
    setIsDeleting(true);
    try {
      await deleteSummary(currentSummary.id);
      router.push('/dashboard/summaries');
    } catch {
      // handled by store
    } finally {
      setIsDeleting(false);
    }
  };

  // ── Loading ────────────────────────────────────────
  if (isLoading || !currentSummary) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton variant="rect" className="h-8 w-24" />
          <Skeleton variant="rect" className="h-6 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <div className="space-y-4">
            <Skeleton variant="rect" className="h-6 w-full" />
            <Skeleton variant="rect" className="h-6 w-4/5" />
            <Skeleton variant="rect" className="h-6 w-full" />
            <Skeleton variant="rect" className="h-6 w-3/5" />
            <Skeleton variant="rect" className="h-6 w-full" />
          </div>
          <Skeleton variant="rect" className="h-64 w-full" />
        </div>
      </div>
    );
  }

  const typeConfig = SUMMARY_TYPE_CONFIG[currentSummary.type];
  const TypeIcon = typeConfig.icon;
  const genTimeSec = (currentSummary.generationTimeMs / 1000).toFixed(1);

  // ── Metadata card content ──────────────────────────

  const MetadataContent = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <TypeIcon className="h-4 w-4 text-muted-foreground" />
        <span className="text-muted-foreground">Type</span>
        <Badge className={cn('ml-auto border-0 text-[10px]', typeConfig.color)}>
          {typeConfig.label}
        </Badge>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Cpu className="h-4 w-4 text-muted-foreground" />
        <span className="text-muted-foreground">Model</span>
        <span className="ml-auto text-xs font-medium">
          {currentSummary.modelConfigId
            ? currentSummary.modelConfigId.slice(0, 8) + '...'
            : 'N/A'}
        </span>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Hash className="h-4 w-4 text-muted-foreground" />
        <span className="text-muted-foreground">Tokens</span>
        <span className="ml-auto text-xs font-medium">
          {currentSummary.tokensUsed.toLocaleString()}
        </span>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Clock className="h-4 w-4 text-muted-foreground" />
        <span className="text-muted-foreground">Generation</span>
        <span className="ml-auto text-xs font-medium">{genTimeSec}s</span>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        <span className="text-muted-foreground">Created</span>
        <span className="ml-auto text-xs font-medium">
          {new Date(currentSummary.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      </div>
    </div>
  );

  // ═════════════════════════════════════════════════════
  //  Render
  // ═════════════════════════════════════════════════════

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-5xl space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/dashboard/summaries')}
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            {currentSummary.document ? (
              <Link
                href={`/dashboard/documents`}
                className="text-sm font-medium text-primary hover:underline"
              >
                {currentSummary.document.originalName}
              </Link>
            ) : (
              <span className="text-sm font-medium text-muted-foreground">
                Unknown document
              </span>
            )}
            <Badge className={cn('border-0 text-[10px]', typeConfig.color)}>
              <TypeIcon className="mr-1 h-3 w-3" />
              {typeConfig.label}
            </Badge>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {formatFullDate(currentSummary.createdAt)}
        </p>
      </div>

      {/* Compare toggle */}
      {relatedSummaries.length > 0 && (
        <div className="flex items-center gap-3">
          <Button
            variant={compareMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setCompareMode(!compareMode);
              if (!compareMode && relatedSummaries.length > 0) {
                setCompareSummary(relatedSummaries[0]);
              } else {
                setCompareSummary(null);
              }
            }}
          >
            <Columns className="mr-1.5 h-4 w-4" />
            Compare
          </Button>

          {compareMode && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  {compareSummary
                    ? `${SUMMARY_TYPE_CONFIG[compareSummary.type].label} — ${new Date(compareSummary.createdAt).toLocaleDateString()}`
                    : 'Select summary'}
                  <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {relatedSummaries.map((s) => (
                  <DropdownMenuItem
                    key={s.id}
                    onClick={() => setCompareSummary(s)}
                  >
                    {SUMMARY_TYPE_CONFIG[s.type].label} —{' '}
                    {new Date(s.createdAt).toLocaleDateString()}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {/* Main content */}
      <div
        className={cn(
          'grid gap-6',
          compareMode ? 'lg:grid-cols-2' : 'lg:grid-cols-[1fr_280px]',
        )}
      >
        {/* Primary summary */}
        <Card>
          <CardContent className="py-6">
            {compareMode && (
              <p className="mb-3 text-xs font-medium text-muted-foreground uppercase">
                Current Summary
              </p>
            )}
            <div
              className="prose prose-sm dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{
                __html: renderMarkdown(currentSummary.content),
              }}
            />
          </CardContent>
        </Card>

        {/* Compare column OR metadata sidebar */}
        {compareMode && compareSummary ? (
          <Card>
            <CardContent className="py-6">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground uppercase">
                  Comparison
                </p>
                <Badge
                  className={cn(
                    'border-0 text-[10px]',
                    SUMMARY_TYPE_CONFIG[compareSummary.type].color,
                  )}
                >
                  {SUMMARY_TYPE_CONFIG[compareSummary.type].label}
                </Badge>
              </div>
              <div
                className="prose prose-sm dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdown(compareSummary.content),
                }}
              />
            </CardContent>
          </Card>
        ) : !compareMode ? (
          <>
            {/* Desktop sidebar */}
            <div className="hidden lg:block">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Metadata</CardTitle>
                </CardHeader>
                <CardContent>
                  <MetadataContent />
                </CardContent>
              </Card>
            </div>

            {/* Mobile collapsible */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setShowMetaMobile(!showMetaMobile)}
                className="flex w-full items-center justify-between rounded-lg border p-3 text-sm font-medium"
              >
                Metadata
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform',
                    showMetaMobile && 'rotate-180',
                  )}
                />
              </button>
              {showMetaMobile && (
                <Card className="mt-2">
                  <CardContent className="py-4">
                    <MetadataContent />
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        ) : null}
      </div>

      {/* Bottom action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="mr-1.5 h-4 w-4 text-emerald-500" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="mr-1.5 h-4 w-4" />
                Copy
              </>
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="mr-1.5 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => handleExport('txt')}>
                Export as TXT
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('md')}>
                Export as Markdown
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setShowDelete(true)}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Delete
          </Button>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/dashboard/summaries')}
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to History
        </Button>
      </div>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete Summary"
        message="Are you sure you want to delete this summary? This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </motion.div>
  );
}
