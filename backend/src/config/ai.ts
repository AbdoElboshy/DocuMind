import { AIProvider } from '@prisma/client';

// ═══════════════════════════════════════════════════════
//  AI Provider Default Settings
//  Used when creating new AIModelConfig records and
//  as fallback values for generation requests.
// ═══════════════════════════════════════════════════════

export interface AIModelDefaults {
  provider: AIProvider;
  modelName: string;
  displayName: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  contextWindow: number;
}

// ── OpenAI Models ───────────────────────────────────

export const OPENAI_MODELS: AIModelDefaults[] = [
  {
    provider: 'OPENAI',
    modelName: 'gpt-4o',
    displayName: 'GPT-4o',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 128000,
  },
  {
    provider: 'OPENAI',
    modelName: 'gpt-4o-mini',
    displayName: 'GPT-4o Mini',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 128000,
  },
  {
    provider: 'OPENAI',
    modelName: 'gpt-4-turbo',
    displayName: 'GPT-4 Turbo',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 128000,
  },
  {
    provider: 'OPENAI',
    modelName: 'gpt-3.5-turbo',
    displayName: 'GPT-3.5 Turbo',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 16385,
  },
];

// ── Anthropic Models ────────────────────────────────

export const ANTHROPIC_MODELS: AIModelDefaults[] = [
  {
    provider: 'ANTHROPIC',
    modelName: 'claude-3-5-sonnet-20241022',
    displayName: 'Claude 3.5 Sonnet',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 200000,
  },
  {
    provider: 'ANTHROPIC',
    modelName: 'claude-3-opus-20240229',
    displayName: 'Claude 3 Opus',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 200000,
  },
  {
    provider: 'ANTHROPIC',
    modelName: 'claude-3-haiku-20240307',
    displayName: 'Claude 3 Haiku',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 200000,
  },
];

// ── Google Models ───────────────────────────────────

export const GOOGLE_MODELS: AIModelDefaults[] = [
  {
    provider: 'GOOGLE',
    modelName: 'gemini-1.5-pro',
    displayName: 'Gemini 1.5 Pro',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 1048576,
  },
  {
    provider: 'GOOGLE',
    modelName: 'gemini-1.5-flash',
    displayName: 'Gemini 1.5 Flash',
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    contextWindow: 1048576,
  },
];

// ── All Models ──────────────────────────────────────

export const ALL_MODELS: AIModelDefaults[] = [
  ...OPENAI_MODELS,
  ...ANTHROPIC_MODELS,
  ...GOOGLE_MODELS,
];

// ── Lookup helpers ──────────────────────────────────

/** Get all known models for a given provider */
export function getModelsForProvider(provider: AIProvider): AIModelDefaults[] {
  return ALL_MODELS.filter((m) => m.provider === provider);
}

/** Get defaults for a specific model name */
export function getModelDefaults(
  modelName: string
): AIModelDefaults | undefined {
  return ALL_MODELS.find((m) => m.modelName === modelName);
}

// ── Generation constraints ──────────────────────────

export const AI_DEFAULTS = {
  /** Min/max temperature range */
  TEMPERATURE_MIN: 0.0,
  TEMPERATURE_MAX: 2.0,

  /** Min/max tokens per request */
  MAX_TOKENS_MIN: 100,
  MAX_TOKENS_MAX: 32768,

  /** topP range */
  TOP_P_MIN: 0.0,
  TOP_P_MAX: 1.0,

  /** Default generation settings */
  DEFAULT_TEMPERATURE: 0.7,
  DEFAULT_MAX_TOKENS: 4096,
  DEFAULT_TOP_P: 1.0,

  /** Supported providers list */
  SUPPORTED_PROVIDERS: ['OPENAI', 'ANTHROPIC', 'GOOGLE', 'CUSTOM'] as const,
} as const;
