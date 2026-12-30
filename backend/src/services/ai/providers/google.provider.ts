import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import type { GenerativeModel } from '@google/generative-ai';
import { BaseAIProvider, type AIRequest, type AIResponse } from '../base.provider';
import { AuthError, RateLimitError, AppError, ValidationError } from '../../../utils/errors';
import { logger } from '../../../utils/logger';
import { AI_DEFAULTS } from '../../../config/ai';

// ═══════════════════════════════════════════════════════
//  Google GenAI Provider
//  Supports Gemini 1.5 Pro, Gemini 1.5 Flash
// ═══════════════════════════════════════════════════════

/**
 * Safety settings — set to BLOCK_NONE for document processing.
 * We're summarising / quizzing user-uploaded documents, not generating
 * harmful content, so we don't want safety filters blocking legitimate text.
 */
const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

export class GoogleProvider extends BaseAIProvider {
  private readonly genAI: GoogleGenerativeAI;
  private readonly model: GenerativeModel;

  constructor(apiKey: string, modelName: string) {
    super(apiKey, modelName);
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: modelName,
      safetySettings: SAFETY_SETTINGS,
    });
  }

  get providerName(): string {
    return 'Google';
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    const temperature = request.temperature ?? AI_DEFAULTS.DEFAULT_TEMPERATURE;
    const maxTokens = request.maxTokens ?? AI_DEFAULTS.DEFAULT_MAX_TOKENS;
    const topP = request.topP ?? AI_DEFAULTS.DEFAULT_TOP_P;

    const startTime = performance.now();

    try {
      const result = await this.model.generateContent({
        contents: [
          {
            role: 'user',
            parts: [
              { text: `${request.systemPrompt}\n\n${request.userPrompt}` },
            ],
          },
        ],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
          topP,
        },
      });

      const endTime = performance.now();
      const response = result.response;
      const content = response.text();

      if (!content) {
        throw new AppError('Google AI returned an empty response', 502);
      }

      /* Google GenAI provides usage metadata when available */
      const usage = response.usageMetadata;

      return {
        content,
        tokensUsed: {
          prompt: usage?.promptTokenCount ?? 0,
          completion: usage?.candidatesTokenCount ?? 0,
          total: usage?.totalTokenCount ?? 0,
        },
        model: this.modelName,
        generationTimeMs: Math.round(endTime - startTime),
      };
    } catch (error) {
      throw this.mapError(error);
    }
  }

  async validateApiKey(): Promise<boolean> {
    try {
      await this.model.generateContent({
        contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
        generationConfig: { maxOutputTokens: 5 },
      });
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('API_KEY_INVALID')) {
        return false;
      }
      /* Non-auth errors = key is probably valid */
      return true;
    }
  }

  /**
   * Map Google GenAI errors to application error classes.
   */
  private mapError(error: unknown): AppError {
    if (error instanceof AppError) return error;

    if (error instanceof Error) {
      const message = error.message;

      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        logger.warn('Google AI: Invalid API key', { model: this.modelName });
        return new AuthError('Invalid Google AI API key');
      }

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        logger.warn('Google AI: Rate limit exceeded', { model: this.modelName });
        return new RateLimitError('Google AI rate limit exceeded. Please try again later');
      }

      if (message.includes('NOT_FOUND') || message.includes('is not found')) {
        logger.warn('Google AI: Model not found', { model: this.modelName });
        return new ValidationError(`Google AI model "${this.modelName}" not found`);
      }

      if (message.includes('INVALID_ARGUMENT')) {
        logger.warn('Google AI: Invalid argument', { model: this.modelName, message });
        return new ValidationError(`Google AI request error: ${message}`);
      }

      if (message.includes('SAFETY')) {
        logger.warn('Google AI: Content blocked by safety filters', { model: this.modelName });
        return new AppError('Google AI blocked this content due to safety filters', 422);
      }

      if (message.includes('UNAVAILABLE') || message.includes('INTERNAL')) {
        logger.error('Google AI: Server error', { model: this.modelName, message });
        return new AppError('Google AI is temporarily unavailable. Please try again later', 502);
      }

      if (message.includes('timeout') || message.includes('ETIMEDOUT')) {
        logger.error('Google AI: Request timeout', { model: this.modelName });
        return new AppError('Google AI request timed out. Please try again', 504);
      }

      logger.error('Google AI: Unexpected error', { model: this.modelName, error: message });
      return new AppError(`Google AI error: ${message}`, 500, false);
    }

    return new AppError('An unexpected error occurred with Google AI', 500, false);
  }
}
