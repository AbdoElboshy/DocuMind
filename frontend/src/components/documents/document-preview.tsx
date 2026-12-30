'use client';

import * as React from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  FileText,
  FileImage,
  FileType,
  File,
  Sparkles,
  Brain,
  Download,
  Trash2,
  RotateCcw,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Document } from '@/types/document.types';
import { useDocumentStore } from '@/stores/document.store';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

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

function getStatusBadge(status: string) {
  switch (status) {
    case 'READY':
      return { variant: 'success' as const, label: 'Ready' };
    case 'PROCESSING':
    case 'UPLOADING':
      return { variant: 'warning' as const, label: status === 'PROCESSING' ? 'Processing' : 'Uploading' };
    case 'FAILED':
      return { variant: 'error' as const, label: 'Failed' };
    default:
      return { variant: 'secondary' as const, label: status };
  }
}

const TEXT_PREVIEW_LIMIT = 1000;

// ── Component ────────────────────────────────────────

export interface DocumentPreviewProps {
  document: Document | null;
  open: boolean;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DocumentPreview({
  document: doc,
  open,
  onClose,
  onDeleted,
}: DocumentPreviewProps) {
  const deleteDocument = useDocumentStore((s) => s.deleteDocument);
  const reprocessDocument = useDocumentStore((s) => s.reprocessDocument);

  const [showFullText, setShowFullText] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [isReprocessing, setIsReprocessing] = React.useState(false);

  // Reset state when document changes
  React.useEffect(() => {
    setShowFullText(false);
  }, [doc?.id]);

  if (!doc) return null;

  const fileInfo = getFileIcon(doc.mimeType);
  const statusInfo = getStatusBadge(doc.status);
  const textContent = doc.textContent ?? '';
  const isLongText = textContent.length > TEXT_PREVIEW_LIMIT;
  const displayText = showFullText
    ? textContent
    : textContent.slice(0, TEXT_PREVIEW_LIMIT);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteDocument(doc.id);
      toast({ title: 'Document deleted', variant: 'success' });
      setDeleteOpen(false);
      onDeleted?.();
      onClose();
    } catch {
      toast({ title: 'Failed to delete document', variant: 'destructive' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReprocess = async () => {
    setIsReprocessing(true);
    try {
      await reprocessDocument(doc.id);
      toast({ title: 'Reprocessing started', variant: 'success' });
    } catch {
      toast({ title: 'Failed to reprocess', variant: 'destructive' });
    } finally {
      setIsReprocessing(false);
    }
  };

  return (
    <>
      {/* ── Backdrop + Sheet ──────────────────── */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={onClose}
            />

            {/* Side sheet */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col border-l bg-background shadow-xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b px-6 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                      fileInfo.bg,
                    )}
                  >
                    <fileInfo.icon
                      className={cn('h-5 w-5', fileInfo.color)}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold">
                      {doc.originalName}
                    </h2>
                    <Badge variant={statusInfo.variant} className="mt-1">
                      {statusInfo.label}
                    </Badge>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={onClose}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                {/* ── Details grid ────────────── */}
                <div className="grid grid-cols-2 gap-4">
                  <DetailItem
                    label="Type"
                    value={doc.mimeType.split('/').pop()?.toUpperCase() ?? '—'}
                  />
                  <DetailItem label="Size" value={formatBytes(doc.fileSize)} />
                  <DetailItem
                    label="Pages"
                    value={doc.pageCount ? String(doc.pageCount) : '—'}
                  />
                  <DetailItem label="Status" value={statusInfo.label} />
                  <DetailItem
                    label="Uploaded"
                    value={format(new Date(doc.createdAt), 'PPp')}
                    className="col-span-2"
                  />
                </div>

                <Separator />

                {/* ── Error alert ─────────────── */}
                {doc.status === 'FAILED' && doc.errorMessage && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                      <div>
                        <p className="text-sm font-medium text-red-800 dark:text-red-300">
                          Processing failed
                        </p>
                        <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                          {doc.errorMessage}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3"
                          isLoading={isReprocessing}
                          onClick={handleReprocess}
                        >
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          Retry Processing
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Text preview ────────────── */}
                {textContent.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold">Extracted Text</h3>
                    <div className="max-h-80 overflow-y-auto rounded-lg border bg-muted/30 p-4">
                      <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-muted-foreground">
                        {displayText}
                        {!showFullText && isLongText && '…'}
                      </pre>
                    </div>
                    {isLongText && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowFullText(!showFullText)}
                      >
                        {showFullText ? (
                          <>
                            <ChevronUp className="mr-1.5 h-3.5 w-3.5" />
                            Show less
                          </>
                        ) : (
                          <>
                            <ChevronDown className="mr-1.5 h-3.5 w-3.5" />
                            Show more ({textContent.length.toLocaleString()} chars)
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                )}

                {textContent.length === 0 && doc.status === 'READY' && (
                  <p className="text-sm text-muted-foreground italic">
                    No extracted text available for this document.
                  </p>
                )}
              </div>

              {/* ── Action buttons ────────────── */}
              <div className="border-t px-6 py-4">
                <div className="flex flex-wrap gap-2">
                  <Link href={`/summaries?documentId=${doc.id}`} className="flex-1">
                    <Button
                      className="w-full"
                      disabled={doc.status !== 'READY'}
                    >
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate Summary
                    </Button>
                  </Link>
                  <Link href={`/quizzes?documentId=${doc.id}`} className="flex-1">
                    <Button
                      variant="outline"
                      className="w-full"
                      disabled={doc.status !== 'READY'}
                    >
                      <Brain className="mr-2 h-4 w-4" />
                      Generate Quiz
                    </Button>
                  </Link>
                </div>
                <div className="mt-2 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Delete confirm ────────────────────── */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete document"
        message="This will permanently delete the document and all associated summaries and quizzes. This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDelete}
      />
    </>
  );
}

// ── Detail item ──────────────────────────────────────

function DetailItem({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium">{value}</p>
    </div>
  );
}
