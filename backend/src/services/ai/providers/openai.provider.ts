import OpenAI from 'openai';
import { BaseAIProvider, type AIRequest, type AIResponse } from '../base.provider';
import { AuthError, RateLimitError, AppError, ValidationError } from '../../../utils/errors';
import { logger } from '../../../utils/logger';
import { AI_DEFAULTS } from '../../../config/ai';

// ═══════════════════════════════════════════════════════
//  OpenAI Provider
//  Supports GPT-4o, GPT-4-turbo, GPT-3.5-turbo
// ═══════════════════════════════════════════════════════

export class OpenAIProvider extends BaseAIProvider {
  private readonly client: OpenAI;

  constructor(apiKey: string, modelName: string) {
    super(apiKey, modelName);
    this.client = new OpenAI({ apiKey });
  }

  get providerName(): string {
    return 'OpenAI';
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
        throw new AppError('OpenAI returned an empty response', 502);
      }

      const usage = response.usage;

      return {
        content: choice.message.content,
        tokensUsed: {
          prompt: usage?.prompt_tokens ?? 0,
          completion: usage?.completion_tokens ?? 0,
          total: usage?.total_tokens ?? 0,
        },
        model: response.model,
        generationTimeMs: Math.round(endTime - startTime),
      };
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async validateApiKey(): Promise<boolean> {
    try {
      await this.client.models.list();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Map OpenAI SDK errors to application error classes.
   */
  private mapError(error: unknown): AppError {
    if (error instanceof AppError) return error;

    if (error instanceof OpenAI.APIError) {
      const message = error.message ?? 'Unknown OpenAI error';

      switch (error.status) {
        case 401:
          logger.warn('OpenAI: Invalid API key', { model: this.modelName });
          return new AuthError('Invalid OpenAI API key');

        case 403:
          logger.warn('OpenAI: Access denied', { model: this.modelName });
          return new AuthError('OpenAI API key does not have access to this model');

        case 429:
          logger.warn('OpenAI: Rate limit exceeded', { model: this.modelName });
          return new RateLimitError('OpenAI rate limit exceeded. Please try again later');

        case 400:
          logger.warn('OpenAI: Bad request', { model: this.modelName, message });
          return new ValidationError(`OpenAI request error: ${message}`);

        case 404:
          logger.warn('OpenAI: Model not found', { model: this.modelName });
          return new ValidationError(`OpenAI model "${this.modelName}" not found`);

        case 500:
        case 502:
        case 503:
          logger.error('OpenAI: Server error', { model: this.modelName, status: error.status });
          return new AppError('OpenAI is temporarily unavailable. Please try again later', 502);

        default:
          logger.error('OpenAI: Unexpected error', { model: this.modelName, status: error.status, message });
          return new AppError(`OpenAI error: ${message}`, error.status ?? 500);
      }
    }

    /* Network / timeout errors */
    if (error instanceof Error) {
      if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
        logger.error('OpenAI: Request timeout', { model: this.modelName });
        return new AppError('OpenAI request timed out. Please try again', 504);
      }
      logger.error('OpenAI: Unexpected error', { model: this.modelName, error: error.message });
      return new AppError(`OpenAI error: ${error.message}`, 500, false);
    }

    return new AppError('An unexpected error occurred with OpenAI', 500, false);
  }
}
