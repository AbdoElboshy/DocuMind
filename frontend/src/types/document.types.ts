// ═══════════════════════════════════════════════════════
//  Document Types
//  Document model, status enum, upload progress tracking.
// ═══════════════════════════════════════════════════════

export type DocumentStatus = 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED';

export interface Document {
  id: string;
  userId: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  filePath: string;
  textContent: string | null;
  pageCount: number;
  status: DocumentStatus;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadProgress {
  fileId: string;
  fileName: string;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  error?: string;
}

export interface GetDocumentsParams {
  page?: number;
  limit?: number;
  search?: string;
  mimeType?: string;
  status?: DocumentStatus;
  sortBy?: 'createdAt' | 'originalName' | 'fileSize';
  sortOrder?: 'asc' | 'desc';
}
