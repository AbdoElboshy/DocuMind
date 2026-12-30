import OpenAI from 'openai';
import { BaseAIProvider, type AIRequest, type AIResponse } from '../base.provider';
import { AuthError, RateLimitError, AppError, ValidationError } from '../../../utils/errors';
import { logger } from '../../../utils/logger';
import { AI_DEFAULTS } from '../../../config/ai';

// ═══════════════════════════════════════════════════════
//  Custom / Self-Hosted Provider
//  Uses the OpenAI SDK with a custom baseURL.
//  Compatible with: Ollama, LocalAI, vLLM, LM Studio,
//  text-generation-webui, and any OpenAI-compatible API.
// ═══════════════════════════════════════════════════════

/** Default timeout for self-hosted models (may be slower) */
const DEFAULT_TIMEOUT_MS = 120_000; // 2 minutes

export class CustomProvider extends BaseAIProvider {
  private readonly client: OpenAI;

  constructor(apiKey: string, modelName: string, baseUrl?: string) {
    super(apiKey, modelName, baseUrl);

    if (!baseUrl) {
      throw new ValidationError('Custom provider requires a base URL');
    }

    this.client = new OpenAI({
      apiKey: apiKey || 'not-needed', // Some local models don't require a key
      baseURL: baseUrl,
      timeout: DEFAULT_TIMEOUT_MS,
    });
  }

  get providerName(): string {
    return 'Custom';
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    const temperature = request.temperature ?? AI_DEFAULTS.DEFAULT_TEMPERATURE;
    const maxTokens = request.maxTokens ?? AI_DEFAULTS.DEFAULT_MAX_TOKENS;
    const topP = request.topP ?? AI_DEFAULTS.DEFAULT_TOP_P;

    const startTime = performance.now();

    try {
      const response = await this.client.chat.completions.create({
        model: this.modelName,
        messages: [
          { role: 'system', content: request.systemPrompt },
          { role: 'user', content: request.userPrompt },
        ],
        temperature,
        max_tokens: maxTokens,
        top_p: topP,
      });

      const endTime = performance.now();
      const choice = response.choices[0];

      if (!choice?.message?.content) {
        throw new AppError('Custom model returned an empty response', 502);
      }

      const usage = response.usage;

      return {
        content: choice.message.content,
        tokensUsed: {
          prompt: usage?.prompt_tokens ?? 0,
          completion: usage?.completion_tokens ?? 0,
          total: usage?.total_tokens ?? 0,
        },
        model: response.model ?? this.modelName,
        generationTimeMs: Math.round(endTime - startTime),
      };
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async validateApiKey(): Promise<boolean> {
    try {
      /* Try listing models — most OpenAI-compatible APIs support this */
      await this.client.models.list();
      return true;
    } catch {
      /*
       * If /models fails, try a minimal completion as fallback.
       * Some self-hosted APIs don't implement the models endpoint.
       */
      try {
        await this.client.chat.completions.create({
          model: this.modelName,
          max_tokens: 5,
          messages: [{ role: 'user', content: 'Hi' }],
        });
        return true;
      } catch {
        return false;
      }
    }
  }

  /**
   * Map errors to application error classes.
   */
  private mapError(error: unknown): AppError {
    if (error instanceof AppError) return error;

    if (error instanceof OpenAI.APIError) {
      const message = error.message ?? 'Unknown custom provider error';

      switch (error.status) {
        case 401:
          logger.warn('Custom: Invalid API key', { model: this.modelName, baseUrl: this.baseUrl });
          return new AuthError('Invalid API key for custom provider');

        case 429:
          logger.warn('Custom: Rate limit exceeded', { model: this.modelName });
          return new RateLimitError('Custom provider rate limit exceeded');

        case 400:
          logger.warn('Custom: Bad request', { model: this.modelName, message });
          return new ValidationError(`Custom provider error: ${message}`);

        case 404:
          logger.warn('Custom: Model not found', { model: this.modelName, baseUrl: this.baseUrl });
          return new ValidationError(`Model "${this.modelName}" not found on custom provider`);

        default:
          logger.error('Custom: Provider error', { model: this.modelName, status: error.status, message });
          return new AppError(`Custom provider error: ${message}`, error.status ?? 500);
      }
    }

    if (error instanceof Error) {
      /* Connection refused — server not running */
      if (error.message.includes('ECONNREFUSED')) {
        logger.error('Custom: Connection refused', { model: this.modelName, baseUrl: this.baseUrl });
        return new AppError(
          `Cannot connect to custom provider at ${this.baseUrl}. Is the server running?`,
          502
        );
      }

      /* Timeout */
      if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
        logger.error('Custom: Request timeout', { model: this.modelName, baseUrl: this.baseUrl });
        return new AppError(
          'Custom provider request timed out. The model may be loading or the server is slow',
          504
        );
      }

      /* DNS resolution failure */
      if (error.message.includes('ENOTFOUND')) {
        logger.error('Custom: Host not found', { model: this.modelName, baseUrl: this.baseUrl });
        return new AppError(`Cannot resolve host for custom provider at ${this.baseUrl}`, 502);
      }

      logger.error('Custom: Unexpected error', { model: this.modelName, error: error.message });
      return new AppError(`Custom provider error: ${error.message}`, 500, false);
    }

    return new AppError('An unexpected error occurred with custom provider', 500, false);
  }
}
