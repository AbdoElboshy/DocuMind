'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloudUpload,
  File,
  FileText,
  FileImage,
  FileType,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/document.store';
import { toast } from '@/hooks/use-toast';
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE } from '@/lib/constants';
import { Progress } from '@/components/ui/progress';

// ── Helpers ──────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function getFileIcon(mimeType: string) {
  if (mimeType === 'application/pdf') return FileText;
  if (mimeType.startsWith('image/')) return FileImage;
  if (mimeType.includes('wordprocessingml') || mimeType.includes('presentationml'))
    return FileType;
  return File;
}

const ACCEPTED_EXTENSIONS = '.pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.webp';

const ACCEPTED_LABEL = 'PDF, DOCX, PPTX, TXT, PNG, JPG, WebP';

// ── Component ────────────────────────────────────────

export interface UploadZoneProps {
  onUploadComplete?: () => void;
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const uploadDocument = useDocumentStore((s) => s.uploadDocument);
  const uploadProgress = useDocumentStore((s) => s.uploadProgress);
  const isUploading = useDocumentStore((s) => s.isUploading);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);

  // Validate and start uploading files
  const handleFiles = React.useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      const valid: File[] = [];

      for (const file of files) {
        // Type check
        if (
          !ACCEPTED_FILE_TYPES.includes(
            file.type as (typeof ACCEPTED_FILE_TYPES)[number],
          )
        ) {
          toast({
            title: 'Invalid file type',
            description: `"${file.name}" is not a supported file type.`,
            variant: 'destructive',
          });
          continue;
        }

        // Size check
        if (file.size > MAX_FILE_SIZE) {
          toast({
            title: 'File too large',
            description: `"${file.name}" exceeds the ${formatBytes(MAX_FILE_SIZE)} limit.`,
            variant: 'destructive',
          });
          continue;
        }

        valid.push(file);
      }

      if (valid.length === 0) return;

      // Upload all valid files concurrently
      const results = await Promise.allSettled(
        valid.map((f) => uploadDocument(f)),
      );

      const successCount = results.filter(
        (r) => r.status === 'fulfilled' && r.value,
      ).length;

      if (successCount > 0) {
        toast({
          title: 'Upload complete',
          description: `${successCount} file${successCount > 1 ? 's' : ''} uploaded successfully.`,
          variant: 'success',
        });
        onUploadComplete?.();
      }
    },
    [uploadDocument, onUploadComplete],
  );

  // Drag handlers
  const handleDragOver = React.useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isDragOver) setIsDragOver(true);
    },
    [isDragOver],
  );

  const handleDragLeave = React.useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
    },
    [],
  );

  const handleDrop = React.useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles],
  );

  const handleInputChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFiles(e.target.files);
        // Reset so the same file can be re-selected
        e.target.value = '';
      }
    },
    [handleFiles],
  );

  const hasActiveUploads = uploadProgress.length > 0;

  return (
    <div className="space-y-4">
      {/* ── Drop zone ──────────────────────────── */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed py-12 transition-colors',
          isDragOver
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-muted-foreground/50',
        )}
      >
        <motion.div
          animate={{ y: isDragOver ? -4 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        >
          <CloudUpload
            className={cn(
              'h-10 w-10 transition-colors',
              isDragOver ? 'text-primary' : 'text-muted-foreground',
            )}
          />
        </motion.div>

        <p className="mt-4 text-sm font-medium">
          {isDragOver ? (
            <span className="text-primary">Drop files here</span>
          ) : (
            <>Drag & drop files here or click to browse</>
          )}
        </p>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {ACCEPTED_LABEL} — Max {formatBytes(MAX_FILE_SIZE)}
        </p>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS}
          onChange={handleInputChange}
          className="hidden"
          aria-label="Upload files"
        />
      </div>

      {/* ── Upload progress list ───────────────── */}
      <AnimatePresence>
        {hasActiveUploads && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2 overflow-hidden"
          >
            {uploadProgress.map((p) => {
              const Icon = getFileIcon('');
              return (
                <motion.div
                  key={p.fileId}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  className="flex items-center gap-3 rounded-lg border bg-card p-3"
                >
                  <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="truncate text-sm font-medium">
                      {p.fileName}
                    </p>
                    {p.status === 'uploading' && (
                      <Progress
                        value={p.progress}
                        className="h-1.5"
                        colorVariant="primary"
                      />
                    )}
                  </div>

                  <div className="shrink-0">
                    {p.status === 'uploading' && (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    )}
                    {p.status === 'success' && (
                      <CheckCircle className="h-4 w-4 text-emerald-500" />
                    )}
                    {p.status === 'error' && (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
