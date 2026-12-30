// ═══════════════════════════════════════════════════════
//  Base AI Provider
//  All provider implementations extend this class.
// ═══════════════════════════════════════════════════════

/**
 * Input for an AI generation request.
 */
export interface AIRequest {
  /** System-level instruction (role, tone, format) */
  systemPrompt: string;
  /** User-level content (document text, questions, etc.) */
  userPrompt: string;
  /** Sampling temperature (0.0–2.0) */
  temperature?: number;
  /** Maximum tokens to generate */
  maxTokens?: number;
  /** Nucleus sampling threshold (0.0–1.0) */
  topP?: number;
}

/**
 * Output from an AI generation request.
 */
export interface AIResponse {
  /** Generated text content */
  content: string;
  /** Token usage breakdown */
  tokensUsed: {
    prompt: number;
    completion: number;
    total: number;
  };
  /** Model identifier used for the generation */
  model: string;
  /** Wall-clock time for the API call in milliseconds */
  generationTimeMs: number;
}

/**
 * Abstract base class for AI providers.
 * Each concrete provider wraps a specific SDK (OpenAI, Anthropic, etc.).
 */
export abstract class BaseAIProvider {
  protected readonly apiKey: string;
  protected readonly modelName: string;
  protected readonly baseUrl?: string;

  constructor(apiKey: string, modelName: string, baseUrl?: string) {
    this.apiKey = apiKey;
    this.modelName = modelName;
    this.baseUrl = baseUrl;
  }

  /**
   * Generate a completion from the AI model.
   */
  abstract generate(request: AIRequest): Promise<AIResponse>;

  /**
   * Validate the API key by making a lightweight request.
   * Returns true if the key is valid, false otherwise.
   */
  abstract validateApiKey(): Promise<boolean>;

  /**
   * Human-readable provider name (e.g. 'OpenAI', 'Anthropic').
   */
  abstract get providerName(): string;
}
