'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  Search,
  FileText,
  FileImage,
  FileType,
  File,
  LayoutGrid,
  List,
  MoreVertical,
  Sparkles,
  Brain,
  RotateCcw,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Upload,
  CheckSquare,
  Square,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Document, DocumentStatus, GetDocumentsParams } from '@/types/document.types';
import { useDocumentStore } from '@/stores/document.store';
import { toast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SimpleTooltip } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ── Helpers ──────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function getFileIcon(mimeType: string) {
  if (mimeType === 'application/pdf')
    return { icon: FileText, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-950' };
  if (mimeType.startsWith('image/'))
    return { icon: FileImage, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-950' };
  if (mimeType.includes('wordprocessingml') || mimeType.includes('presentationml'))
    return { icon: FileType, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950' };
  return { icon: File, color: 'text-gray-500', bg: 'bg-gray-50 dark:bg-gray-900' };
}

function getStatusBadge(status: DocumentStatus) {
  switch (status) {
    case 'READY':
      return { variant: 'success' as const, label: 'Ready' };
    case 'PROCESSING':
    case 'UPLOADING':
      return { variant: 'warning' as const, label: status === 'PROCESSING' ? 'Processing' : 'Uploading' };
    case 'FAILED':
      return { variant: 'error' as const, label: 'Failed' };
  }
}

// ── Types ────────────────────────────────────────────

type ViewMode = 'grid' | 'list';

export interface DocumentListProps {
  documents: Document[];
  total: number;
  isLoading: boolean;
  filters: GetDocumentsParams;
  page: number;
  totalPages: number;
  onFiltersChange: (
    updater:
      | Partial<GetDocumentsParams>
      | ((prev: GetDocumentsParams) => GetDocumentsParams),
  ) => void;
  onPageChange: (page: number) => void;
  onSelectDocument: (doc: Document) => void;
  onUploadClick: () => void;
  refetch: () => void;
}

// ── Main Component ───────────────────────────────────

export function DocumentList({
  documents,
  total,
  isLoading,
  filters,
  page,
  totalPages,
  onFiltersChange,
  onPageChange,
  onSelectDocument,
  onUploadClick,
  refetch,
}: DocumentListProps) {
  const deleteDocument = useDocumentStore((s) => s.deleteDocument);
  const reprocessDocument = useDocumentStore((s) => s.reprocessDocument);

  const [viewMode, setViewMode] = React.useState<ViewMode>('grid');
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = React.useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  // Clear selections when documents change
  React.useEffect(() => {
    setSelected(new Set());
  }, [documents]);

  // Handlers
  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === documents.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(documents.map((d) => d.id)));
    }
  };

  const handleDelete = async (id: string) => {
    setIsDeleting(true);
    try {
      await deleteDocument(id);
      toast({ title: 'Document deleted', variant: 'success' });
      setDeleteTarget(null);
    } catch {
      toast({ title: 'Failed to delete document', variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    setIsDeleting(true);
    try {
      await Promise.all(Array.from(selected).map((id) => deleteDocument(id)));
      toast({
        title: `${selected.size} document${selected.size > 1 ? 's' : ''} deleted`,
        variant: 'success',
      });
      setSelected(new Set());
      setBulkDeleteOpen(false);
    } catch {
      toast({ title: 'Failed to delete some documents', variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReprocess = async (id: string) => {
    try {
      await reprocessDocument(id);
      toast({ title: 'Document reprocessing started', variant: 'success' });
    } catch {
      toast({ title: 'Failed to reprocess document', variant: 'destructive' });
    }
  };

  const limit = filters.limit ?? 12;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  // ── Loading skeleton ────────────────────────

  if (isLoading && documents.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3">
          <Skeleton variant="rect" className="h-10 flex-1" />
          <Skeleton variant="rect" className="h-10 w-32" />
          <Skeleton variant="rect" className="h-10 w-32" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} variant="rect" className="h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Toolbar ──────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Input
            placeholder="Search documents…"
            value={filters.search ?? ''}
            onChange={(e) => onFiltersChange({ search: e.target.value })}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        {/* Filter by status */}
        <Select
          value={filters.status ?? 'all'}
          onValueChange={(v) =>
            onFiltersChange({
              status: v === 'all' ? undefined : (v as DocumentStatus),
            })
          }
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="READY">Ready</SelectItem>
            <SelectItem value="PROCESSING">Processing</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
          </SelectContent>
        </Select>

        {/* Sort */}
        <Select
          value={`${filters.sortBy ?? 'createdAt'}-${filters.sortOrder ?? 'desc'}`}
          onValueChange={(v) => {
            const [sortBy, sortOrder] = v.split('-') as [
              GetDocumentsParams['sortBy'],
              GetDocumentsParams['sortOrder'],
            ];
            onFiltersChange({ sortBy, sortOrder });
          }}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt-desc">Newest first</SelectItem>
            <SelectItem value="createdAt-asc">Oldest first</SelectItem>
            <SelectItem value="originalName-asc">Name A–Z</SelectItem>
            <SelectItem value="originalName-desc">Name Z–A</SelectItem>
            <SelectItem value="fileSize-desc">Largest first</SelectItem>
            <SelectItem value="fileSize-asc">Smallest first</SelectItem>
          </SelectContent>
        </Select>

        {/* View toggle */}
        <div className="flex rounded-lg border">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="icon"
            className="h-9 w-9 rounded-r-none"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="icon"
            className="h-9 w-9 rounded-l-none"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* ── Bulk action bar ──────────────────── */}
      {selected.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-2"
        >
          <Button variant="ghost" size="sm" onClick={toggleSelectAll}>
            {selected.size === documents.length ? (
              <CheckSquare className="mr-1.5 h-4 w-4" />
            ) : (
              <Square className="mr-1.5 h-4 w-4" />
            )}
            {selected.size} selected
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setBulkDeleteOpen(true)}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Delete Selected
          </Button>
        </motion.div>
      )}

      {/* ── Empty state ──────────────────────── */}
      {documents.length === 0 && !isLoading ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No documents yet"
          description="Upload your first document to get started."
          action={
            <Button onClick={onUploadClick}>
              <Upload className="mr-2 h-4 w-4" />
              Upload Document
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        /* ── Grid view ─────────────────────── */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {documents.map((doc, i) => {
            const fileInfo = getFileIcon(doc.mimeType);
            const statusInfo = getStatusBadge(doc.status);
            const isSelected = selected.has(doc.id);

            return (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
              >
                <Card
                  hover
                  className={cn(
                    'group relative cursor-pointer p-4 transition-all',
                    isSelected && 'ring-2 ring-primary',
                  )}
                  onClick={() => onSelectDocument(doc)}
                >
                  {/* Checkbox */}
                  <button
                    type="button"
                    className="absolute left-3 top-3 z-10 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(doc.id);
                    }}
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4 text-primary" />
                    ) : (
                      <Square className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>

                  {/* Three-dot menu */}
                  <div className="absolute right-3 top-3 z-10">
                    <DocumentMenu
                      doc={doc}
                      onDelete={() => setDeleteTarget(doc.id)}
                      onReprocess={() => handleReprocess(doc.id)}
                    />
                  </div>

                  {/* Icon */}
                  <div
                    className={cn(
                      'mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl',
                      fileInfo.bg,
                    )}
                  >
                    <fileInfo.icon className={cn('h-7 w-7', fileInfo.color)} />
                  </div>

                  {/* Name */}
                  <SimpleTooltip content={doc.originalName}>
                    <p className="truncate text-center text-sm font-medium">
                      {doc.originalName}
                    </p>
                  </SimpleTooltip>

                  {/* Meta row */}
                  <div className="mt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <span>{formatBytes(doc.fileSize)}</span>
                    <span>·</span>
                    <span>
                      {formatDistanceToNow(new Date(doc.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>

                  {/* Status */}
                  <div className="mt-3 flex justify-center">
                    <Badge
                      variant={statusInfo.variant}
                      className={cn(
                        doc.status === 'PROCESSING' && 'animate-pulse',
                      )}
                    >
                      {statusInfo.label}
                    </Badge>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* ── List view ─────────────────────── */
        <div className="rounded-lg border">
          {/* Header row */}
          <div className="hidden items-center gap-4 border-b bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground sm:flex">
            <div className="w-6" />
            <div className="flex-1">Name</div>
            <div className="w-20 text-center">Type</div>
            <div className="w-20 text-right">Size</div>
            <div className="w-16 text-center">Pages</div>
            <div className="w-24 text-center">Status</div>
            <div className="w-28 text-right">Date</div>
            <div className="w-8" />
          </div>

          {documents.map((doc) => {
            const fileInfo = getFileIcon(doc.mimeType);
            const statusInfo = getStatusBadge(doc.status);
            const isSelected = selected.has(doc.id);

            return (
              <div
                key={doc.id}
                className={cn(
                  'group flex items-center gap-4 border-b px-4 py-3 transition-colors last:border-0 hover:bg-muted/30 cursor-pointer',
                  isSelected && 'bg-primary/5',
                )}
                onClick={() => onSelectDocument(doc)}
              >
                {/* Checkbox */}
                <button
                  type="button"
                  className="shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSelect(doc.id);
                  }}
                >
                  {isSelected ? (
                    <CheckSquare className="h-4 w-4 text-primary" />
                  ) : (
                    <Square className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}
                </button>

                {/* Name + icon */}
                <div className="flex flex-1 items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                      fileInfo.bg,
                    )}
                  >
                    <fileInfo.icon
                      className={cn('h-4 w-4', fileInfo.color)}
                    />
                  </div>
                  <SimpleTooltip content={doc.originalName}>
                    <p className="truncate text-sm font-medium">
                      {doc.originalName}
                    </p>
                  </SimpleTooltip>
                </div>

                {/* MIME */}
                <div className="hidden w-20 text-center text-xs text-muted-foreground sm:block">
                  {doc.mimeType.split('/').pop()?.toUpperCase().slice(0, 10)}
                </div>

                {/* Size */}
                <div className="hidden w-20 text-right text-xs text-muted-foreground sm:block">
                  {formatBytes(doc.fileSize)}
                </div>

                {/* Pages */}
                <div className="hidden w-16 text-center text-xs text-muted-foreground sm:block">
                  {doc.pageCount || '—'}
                </div>

                {/* Status */}
                <div className="w-24 flex justify-center">
                  <Badge
                    variant={statusInfo.variant}
                    className={cn(
                      'text-[10px]',
                      doc.status === 'PROCESSING' && 'animate-pulse',
                    )}
                  >
                    {statusInfo.label}
                  </Badge>
                </div>

                {/* Date */}
                <div className="hidden w-28 text-right text-xs text-muted-foreground sm:block">
                  {formatDistanceToNow(new Date(doc.createdAt), {
                    addSuffix: true,
                  })}
                </div>

                {/* Menu */}
                <div
                  className="shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DocumentMenu
                    doc={doc}
                    onDelete={() => setDeleteTarget(doc.id)}
                    onReprocess={() => handleReprocess(doc.id)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Pagination ───────────────────────── */}
      {total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Showing {start}–{end} of {total}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Previous</span>
            </Button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => {
                // Show first, last, current ± 1
                return (
                  p === 1 ||
                  p === totalPages ||
                  Math.abs(p - page) <= 1
                );
              })
              .reduce<(number | 'ellipsis')[]>((acc, p, i, arr) => {
                if (i > 0 && p - (arr[i - 1] as number) > 1) {
                  acc.push('ellipsis');
                }
                acc.push(p);
                return acc;
              }, [])
              .map((item, i) =>
                item === 'ellipsis' ? (
                  <span
                    key={`e-${i}`}
                    className="px-1.5 text-sm text-muted-foreground"
                  >
                    …
                  </span>
                ) : (
                  <Button
                    key={item}
                    variant={item === page ? 'default' : 'outline'}
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => onPageChange(item)}
                  >
                    {item}
                  </Button>
                ),
              )}

            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ── Delete confirm dialogs ───────────── */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete document"
        message="This will permanently delete the document and all associated summaries and quizzes. This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={() => { if (deleteTarget) return handleDelete(deleteTarget); }}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selected.size} document${selected.size > 1 ? 's' : ''}`}
        message="This will permanently delete the selected documents and all associated data. This action cannot be undone."
        confirmLabel="Delete All"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}

// ── Document row menu ────────────────────────────────

function DocumentMenu({
  doc,
  onDelete,
  onReprocess,
}: {
  doc: Document;
  onDelete: () => void;
  onReprocess: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          icon={<Sparkles className="h-4 w-4" />}
          disabled={doc.status !== 'READY'}
        >
          <Link href={`/summaries?documentId=${doc.id}`}>Generate Summary</Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={<Brain className="h-4 w-4" />}
          disabled={doc.status !== 'READY'}
        >
          <Link href={`/quizzes?documentId=${doc.id}`}>Generate Quiz</Link>
        </DropdownMenuItem>
        {doc.status === 'FAILED' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={onReprocess}
            >
              Reprocess
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          icon={<Download className="h-4 w-4" />}
        >
          Download
        </DropdownMenuItem>
        <DropdownMenuItem
          destructive
          icon={<Trash2 className="h-4 w-4" />}
          onClick={onDelete}
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
