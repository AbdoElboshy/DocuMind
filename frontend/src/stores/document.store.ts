'use client';

// ═══════════════════════════════════════════════════════
//  Document Store (Zustand + Devtools)
//  Manages document list, upload with progress, delete,
//  reprocess, and single-document selection.
// ═══════════════════════════════════════════════════════

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { documentsApi } from '@/lib/api';
import type {
  Document,
  UploadProgress,
  GetDocumentsParams,
} from '@/types/document.types';
import type { ApiError } from '@/types/api.types';

// ── State shape ──────────────────────────────────────

interface DocumentState {
  documents: Document[];
  selectedDocument: Document | null;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  isUploading: boolean;
  uploadProgress: UploadProgress[];
  error: string | null;
}

interface DocumentActions {
  fetchDocuments: (filters?: GetDocumentsParams) => Promise<void>;
  uploadDocument: (file: File) => Promise<Document | undefined>;
  deleteDocument: (id: string) => Promise<void>;
  reprocessDocument: (id: string) => Promise<void>;
  selectDocument: (doc: Document | null) => void;
  clearSelection: () => void;
}

// ── Helpers ──────────────────────────────────────────

let uploadIdCounter = 0;
function nextUploadId(): string {
  return `upload-${Date.now()}-${++uploadIdCounter}`;
}

// ── Store ────────────────────────────────────────────

export const useDocumentStore = create<DocumentState & DocumentActions>()(
  devtools(
    (set, get) => ({
      // — initial state
      documents: [],
      selectedDocument: null,
      total: 0,
      page: 1,
      limit: 10,
      isLoading: false,
      isUploading: false,
      uploadProgress: [],
      error: null,

      // — actions

      fetchDocuments: async (filters) => {
        set({ isLoading: true, error: null }, false, 'documents/fetch:start');
        try {
          const res = await documentsApi.getAll(filters);
          set(
            {
              documents: res.data,
              total: res.meta.total,
              page: res.meta.page,
              limit: res.meta.limit,
              isLoading: false,
            },
            false,
            'documents/fetch:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'documents/fetch:error',
          );
        }
      },

      uploadDocument: async (file) => {
        const fileId = nextUploadId();
        const progress: UploadProgress = {
          fileId,
          fileName: file.name,
          progress: 0,
          status: 'uploading',
        };

        set(
          (s) => ({
            isUploading: true,
            uploadProgress: [...s.uploadProgress, progress],
          }),
          false,
          'documents/upload:start',
        );

        try {
          const res = await documentsApi.upload(file, (percent) => {
            set(
              (s) => ({
                uploadProgress: s.uploadProgress.map((p) =>
                  p.fileId === fileId ? { ...p, progress: percent } : p,
                ),
              }),
              false,
              'documents/upload:progress',
            );
          });

          const doc = res.data;

          set(
            (s) => ({
              documents: [doc, ...s.documents],
              total: s.total + 1,
              isUploading: s.uploadProgress.filter(
                (p) => p.fileId !== fileId && p.status === 'uploading',
              ).length > 0,
              uploadProgress: s.uploadProgress.map((p) =>
                p.fileId === fileId
                  ? { ...p, progress: 100, status: 'success' as const }
                  : p,
              ),
            }),
            false,
            'documents/upload:success',
          );

          // Auto-remove progress entry after 3 seconds
          setTimeout(() => {
            set(
              (s) => ({
                uploadProgress: s.uploadProgress.filter(
                  (p) => p.fileId !== fileId,
                ),
              }),
              false,
              'documents/upload:cleanup',
            );
          }, 3000);

          return doc;
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            (s) => ({
              isUploading: s.uploadProgress.filter(
                (p) => p.fileId !== fileId && p.status === 'uploading',
              ).length > 0,
              uploadProgress: s.uploadProgress.map((p) =>
                p.fileId === fileId
                  ? { ...p, status: 'error' as const, error: apiErr.message }
                  : p,
              ),
              error: apiErr.message,
            }),
            false,
            'documents/upload:error',
          );
          return undefined;
        }
      },

      deleteDocument: async (id) => {
        set({ isLoading: true, error: null }, false, 'documents/delete:start');
        try {
          await documentsApi.delete(id);
          set(
            (s) => ({
              documents: s.documents.filter((d) => d.id !== id),
              total: s.total - 1,
              isLoading: false,
              selectedDocument:
                s.selectedDocument?.id === id ? null : s.selectedDocument,
            }),
            false,
            'documents/delete:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { isLoading: false, error: apiErr.message },
            false,
            'documents/delete:error',
          );
          throw err;
        }
      },

      reprocessDocument: async (id) => {
        set({ error: null }, false, 'documents/reprocess:start');
        try {
          const res = await documentsApi.reprocess(id);
          const updated = res.data;
          set(
            (s) => ({
              documents: s.documents.map((d) =>
                d.id === id ? updated : d,
              ),
              selectedDocument:
                s.selectedDocument?.id === id ? updated : s.selectedDocument,
            }),
            false,
            'documents/reprocess:success',
          );
        } catch (err) {
          const apiErr = err as ApiError;
          set(
            { error: apiErr.message },
            false,
            'documents/reprocess:error',
          );
          throw err;
        }
      },

      selectDocument: (doc) => {
        set({ selectedDocument: doc }, false, 'documents/select');
      },

      clearSelection: () => {
        set({ selectedDocument: null }, false, 'documents/clearSelection');
      },
    }),
    { name: 'DocumentStore' },
  ),
);
