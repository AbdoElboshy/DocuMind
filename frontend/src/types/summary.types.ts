// ═══════════════════════════════════════════════════════
//  Summary Types
//  Summary model, type enum, generation request.
// ═══════════════════════════════════════════════════════

export type SummaryType = 'BRIEF' | 'DETAILED' | 'BULLET_POINTS' | 'EXECUTIVE' | 'CUSTOM';

export interface Summary {
  id: string;
  userId: string;
  documentId: string;
  modelConfigId: string | null;
  type: SummaryType;
  content: string;
  customPrompt: string | null;
  tokensUsed: number;
  generationTimeMs: number;
  createdAt: string;
  document?: {
    id: string;
    originalName: string;
    mimeType: string;
  };
}

export interface GenerateSummaryRequest {
  documentId: string;
  modelConfigId: string;
  type: SummaryType;
  customPrompt?: string;
}

export interface GetSummariesParams {
  page?: number;
  limit?: number;
  documentId?: string;
  type?: SummaryType;
}

export type ExportFormat = 'txt' | 'md';
