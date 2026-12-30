import { AIProvider } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { decrypt } from '../../utils/encryption.js';
import { logger } from '../../utils/logger.js';
import {
  AppError,
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from '../../utils/errors.js';
import {
  getModelsForProvider,
  OPENAI_MODELS,
  ANTHROPIC_MODELS,
  GOOGLE_MODELS,
} from '../../config/ai.js';
import { BaseAIProvider, type AIRequest, type AIResponse } from './base.provider.js';
import { OpenAIProvider } from './providers/openai.provider.js';
import { AnthropicProvider } from './providers/anthropic.provider.js';
import { GoogleProvider } from './providers/google.provider.js';
import { CustomProvider } from './providers/custom.provider.js';

// ═══════════════════════════════════════════════════════
//  AI Model Manager — Core Orchestrator
//  Decrypts keys, instantiates providers, tracks usage.
// ═══════════════════════════════════════════════════════

/**
 * Minimal shape expected by `getProvider` and `testConnection`.
 * Matches the relevant fields of Prisma's AIModelConfig.
 */
interface ModelConfigLike {
  provider: AIProvider;
  modelName: string;
  baseUrl?: string | null;
  encryptedApiKey: string;
  apiKeyIv: string;
  apiKeyAuthTag: string;
}

/**
 * Input for `testConnection` — uses raw (unencrypted) key.
 */
interface TestConnectionInput {
  provider: AIProvider;
  apiKey: string;
  modelName: string;
  baseUrl?: string | null;
}

/**
 * Result of `testConnection`.
 */
export interface TestConnectionResult {
  success: boolean;
  message: string;
  responseTimeMs: number;
}

// ── Provider Instantiation ──────────────────────────

/**
 * Decrypt the stored API key and return the appropriate provider instance.
 */
export function getProvider(modelConfig: ModelConfigLike): BaseAIProvider {
  const apiKey = decrypt(
    modelConfig.encryptedApiKey,
    undefined, // uses ENCRYPTION_KEY from env
    modelConfig.apiKeyIv,
    modelConfig.apiKeyAuthTag,
  );

  return createProviderInstance(
    modelConfig.provider,
    apiKey,
    modelConfig.modelName,
    modelConfig.baseUrl ?? undefined,
  );
}

/**
 * Low-level factory — creates a provider from raw values.
 */
function createProviderInstance(
  provider: AIProvider,
  apiKey: string,
  modelName: string,
  baseUrl?: string,
): BaseAIProvider {
  switch (provider) {
    case 'OPENAI':
      return new OpenAIProvider(apiKey, modelName);

    case 'ANTHROPIC':
      return new AnthropicProvider(apiKey, modelName);

    case 'GOOGLE':
      return new GoogleProvider(apiKey, modelName);

    case 'CUSTOM':
      return new CustomProvider(apiKey, modelName, baseUrl);

    default: {
      const exhaustive: never = provider;
      throw new ValidationError(`Unsupported AI provider: ${exhaustive}`);
    }
  }
}

// ── Generation ──────────────────────────────────────

/**
 * End-to-end generation flow:
 * 1. Load & validate model config from DB
 * 2. Decrypt key & instantiate provider
 * 3. Call provider.generate()
 * 4. Update usage stats (lastUsedAt, totalRequests)
 * 5. Return response
 */
export async function generate(
  userId: string,
  modelConfigId: string,
  request: AIRequest,
): Promise<AIResponse> {
  /* ① Load model config */
  const modelConfig = await prisma.aIModelConfig.findUnique({
    where: { id: modelConfigId },
  });

  if (!modelConfig) {
    throw new NotFoundError('AI model configuration not found');
  }

  /* ② Ownership check */
  if (modelConfig.userId !== userId) {
    throw new ForbiddenError('You do not have access to this AI model configuration');
  }

  /* ③ Active check */
  if (!modelConfig.isActive) {
    throw new ValidationError('This AI model configuration is currently disabled');
  }

  /* ④ Instantiate provider & generate */
  const provider = getProvider(modelConfig);

  let response: AIResponse;
  try {
    response = await provider.generate({
      ...request,
      temperature: request.temperature ?? modelConfig.temperature,
      maxTokens: request.maxTokens ?? modelConfig.maxTokens,
      topP: request.topP ?? modelConfig.topP,
    });
  } catch (error) {
    /* Re-throw AppError subclasses as-is; wrap unexpected errors */
    if (error instanceof AppError) throw error;

    const message =
      error instanceof Error ? error.message : 'Unknown generation error';
    logger.error('AI generation failed', {
      userId,
      modelConfigId,
      provider: modelConfig.provider,
      model: modelConfig.modelName,
      error: message,
    });
    throw new AppError(
      `AI generation failed: ${message}. Please try again or use a different model.`,
      502,
    );
  }

  /* ⑤ Update usage stats (fire-and-forget) */
  prisma.aIModelConfig
    .update({
      where: { id: modelConfigId },
      data: {
        lastUsedAt: new Date(),
        totalRequests: { increment: 1 },
      },
    })
    .catch((err) => {
      logger.warn('Failed to update model usage stats', {
        modelConfigId,
        error: err instanceof Error ? err.message : 'Unknown',
      });
    });

  logger.info('AI generation completed', {
    userId,
    modelConfigId,
    provider: modelConfig.provider,
    model: response.model,
    tokensUsed: response.tokensUsed.total,
    timeMs: response.generationTimeMs,
  });

  return response;
}

// ── Test Connection ─────────────────────────────────

/**
 * Test an API key + provider combo without saving anything.
 * Used by the frontend when a user adds or edits a model config.
 */
export async function testConnection(
  input: TestConnectionInput,
): Promise<TestConnectionResult> {
  const startTime = performance.now();

  try {
    const provider = createProviderInstance(
      input.provider,
      input.apiKey,
      input.modelName,
      input.baseUrl ?? undefined,
    );

    const isValid = await provider.validateApiKey();
    const elapsed = Math.round(performance.now() - startTime);

    if (isValid) {
      return {
        success: true,
        message: `Successfully connected to ${provider.providerName} (${input.modelName})`,
        responseTimeMs: elapsed,
      };
    }

    return {
      success: false,
      message: `Invalid API key for ${provider.providerName}. Please check your credentials.`,
      responseTimeMs: elapsed,
    };
  } catch (error) {
    const elapsed = Math.round(performance.now() - startTime);
    const message =
      error instanceof AppError
        ? error.message
        : error instanceof Error
          ? error.message
          : 'Connection test failed';

    return {
      success: false,
      message,
      responseTimeMs: elapsed,
    };
  }
}

// ── Available Models ────────────────────────────────

/**
 * Return the list of known model names for a given provider.
 * For CUSTOM provider, returns an empty array (user supplies their own).
 */
export function getAvailableModels(provider: AIProvider): string[] {
  if (provider === 'CUSTOM') return [];

  return getModelsForProvider(provider).map((m) => m.modelName);
}
