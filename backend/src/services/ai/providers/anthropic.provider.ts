import Anthropic from '@anthropic-ai/sdk';
import { BaseAIProvider, type AIRequest, type AIResponse } from '../base.provider';
import { AuthError, RateLimitError, AppError, ValidationError } from '../../../utils/errors';
import { logger } from '../../../utils/logger';
import { AI_DEFAULTS } from '../../../config/ai';

// ═══════════════════════════════════════════════════════
//  Anthropic Provider
//  Supports Claude 3.5 Sonnet, Claude 3 Opus, Claude 3 Haiku
// ═══════════════════════════════════════════════════════

export class AnthropicProvider extends BaseAIProvider {
  private readonly client: Anthropic;

  constructor(apiKey: string, modelName: string) {
    super(apiKey, modelName);
    this.client = new Anthropic({ apiKey });
  }

  get providerName(): string {
    return 'Anthropic';
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    const temperature = request.temperature ?? AI_DEFAULTS.DEFAULT_TEMPERATURE;
    const maxTokens = request.maxTokens ?? AI_DEFAULTS.DEFAULT_MAX_TOKENS;
    const topP = request.topP ?? AI_DEFAULTS.DEFAULT_TOP_P;

    const startTime = performance.now();

    try {
      /*
       * Anthropic's API separates the system prompt from the messages array.
       * System is a top-level parameter, not a message role.
       */
      const response = await this.client.messages.create({
        model: this.modelName,
        system: request.systemPrompt,
        messages: [
          { role: 'user', content: request.userPrompt },
        ],
        temperature,
        max_tokens: maxTokens,
        top_p: topP,
      });

      const endTime = performance.now();

      /* Extract text from content blocks */
      const textBlocks = response.content.filter(
        (block): block is Anthropic.TextBlock => block.type === 'text'
      );

      const content = textBlocks.map((b) => b.text).join('\n');

      if (!content) {
        throw new AppError('Anthropic returned an empty response', 502);
      }

      return {
        content,
        tokensUsed: {
          prompt: response.usage.input_tokens,
          completion: response.usage.output_tokens,
          total: response.usage.input_tokens + response.usage.output_tokens,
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
      /* Send a minimal request to verify the key */
      await this.client.messages.create({
        model: this.modelName,
        max_tokens: 5,
        messages: [{ role: 'user', content: 'Hi' }],
      });
      return true;
    } catch (error) {
      /* 401 = invalid key; anything else might be a different issue */
      if (error instanceof Anthropic.APIError && error.status === 401) {
        return false;
      }
      /* If we got a non-auth error, the key is probably valid */
      return true;
    }
  }

  /**
   * Map Anthropic SDK errors to application error classes.
   */
  private mapError(error: unknown): AppError {
    if (error instanceof AppError) return error;

    if (error instanceof Anthropic.APIError) {
      const message = error.message ?? 'Unknown Anthropic error';

      switch (error.status) {
        case 401:
          logger.warn('Anthropic: Invalid API key', { model: this.modelName });
          return new AuthError('Invalid Anthropic API key');

        case 403:
          logger.warn('Anthropic: Access denied', { model: this.modelName });
          return new AuthError('Anthropic API key does not have access to this model');

        case 429:
          logger.warn('Anthropic: Rate limit exceeded', { model: this.modelName });
          return new RateLimitError('Anthropic rate limit exceeded. Please try again later');

        case 400:
          logger.warn('Anthropic: Bad request', { model: this.modelName, message });
          return new ValidationError(`Anthropic request error: ${message}`);

        case 404:
          logger.warn('Anthropic: Model not found', { model: this.modelName });
          return new ValidationError(`Anthropic model "${this.modelName}" not found`);

        case 500:
        case 502:
        case 503:
          logger.error('Anthropic: Server error', { model: this.modelName, status: error.status });
          return new AppError('Anthropic is temporarily unavailable. Please try again later', 502);

        case 529:
          logger.warn('Anthropic: Overloaded', { model: this.modelName });
          return new AppError('Anthropic is currently overloaded. Please try again later', 503);

        default:
          logger.error('Anthropic: Unexpected error', { model: this.modelName, status: error.status, message });
          return new AppError(`Anthropic error: ${message}`, error.status ?? 500);
      }
    }

    if (error instanceof Error) {
      if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
        logger.error('Anthropic: Request timeout', { model: this.modelName });
        return new AppError('Anthropic request timed out. Please try again', 504);
      }
      logger.error('Anthropic: Unexpected error', { model: this.modelName, error: error.message });
      return new AppError(`Anthropic error: ${error.message}`, 500, false);
    }

    return new AppError('An unexpected error occurred with Anthropic', 500, false);
  }
}
