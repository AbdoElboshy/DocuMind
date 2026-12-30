// ═══════════════════════════════════════════════════════
//  AI Model Config Types
//  Model config, provider enum, add/update requests.
// ═══════════════════════════════════════════════════════

export type AIProvider = 'OPENAI' | 'ANTHROPIC' | 'GOOGLE' | 'CUSTOM';

export interface AIModelConfig {
  id: string;
  userId: string;
  provider: AIProvider;
  modelName: string;
  displayName: string;
  apiKeyMasked: string;
  baseUrl: string | null;
  isDefault: boolean;
  isDefaultForSummary: boolean;
  isDefaultForQuiz: boolean;
  temperature: number;
  maxTokens: number;
  topP: number;
  customSystemPrompt: string | null;
  isActive: boolean;
  lastUsedAt: string | null;
  totalRequests: number;
  createdAt: string;
  updatedAt: string;
}

export interface AddModelRequest {
  provider: AIProvider;
  modelName: string;
  displayName: string;
  apiKey: string;
  baseUrl?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  customSystemPrompt?: string;
}

export interface UpdateModelRequest {
  displayName?: string;
  apiKey?: string;
  baseUrl?: string | null;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  customSystemPrompt?: string | null;
  isActive?: boolean;
}

export type DefaultType = 'summary' | 'quiz' | 'both';

export interface SetDefaultRequest {
  type: DefaultType;
}

export interface TestModelResult {
  success: boolean;
  responseTimeMs: number;
  message?: string;
}
