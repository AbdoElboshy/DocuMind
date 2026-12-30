import { AIProvider } from '@prisma/client';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import {
  NotFoundError,
  ForbiddenError,
  ValidationError,
} from '../utils/errors.js';
import { encrypt, decrypt } from '../utils/encryption.js';
import * as modelManager from './ai/model-manager.js';
import type { TestConnectionResult } from './ai/model-manager.js';

// ═══════════════════════════════════════════════════════
//  Model Config Service
//  Add, update, remove, list, default, test AI models.
// ═══════════════════════════════════════════════════════

// ── Types ───────────────────────────────────────────

export interface AddModelInput {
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

export interface UpdateModelInput {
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

// ── Helpers ─────────────────────────────────────────

/** Mask an API key: show provider prefix + last 4 chars */
function maskApiKey(encryptedKey: string, iv: string, authTag: string): string {
  try {
    const raw = decrypt(encryptedKey, undefined, iv, authTag);
    if (raw.length <= 8) return '****';
    const prefix = raw.slice(0, raw.indexOf('-') + 1) || '';
    const suffix = raw.slice(-4);
    return `${prefix}...${suffix}`;
  } catch {
    return '****';
  }
}

/** Return a config with the API key masked */
function withMaskedKey<T extends {
  encryptedApiKey: string;
  apiKeyIv: string;
  apiKeyAuthTag: string;
}>(config: T) {
  const masked = maskApiKey(config.encryptedApiKey, config.apiKeyIv, config.apiKeyAuthTag);
  const { encryptedApiKey, apiKeyIv, apiKeyAuthTag, ...rest } = config;
  return { ...rest, apiKeyMasked: masked };
}

// ── Add Model ───────────────────────────────────────

export async function addModel(userId: string, input: AddModelInput) {
  /* Encrypt the API key */
  const { encrypted, iv, authTag } = encrypt(input.apiKey);

  /* Check if this is the user's first model */
  const existingCount = await prisma.aIModelConfig.count({ where: { userId } });
  const isFirst = existingCount === 0;

  const config = await prisma.aIModelConfig.create({
    data: {
      userId,
      provider: input.provider,
      modelName: input.modelName,
      displayName: input.displayName,
      encryptedApiKey: encrypted,
      apiKeyIv: iv,
      apiKeyAuthTag: authTag,
      baseUrl: input.baseUrl ?? null,
      temperature: input.temperature ?? 0.7,
      maxTokens: input.maxTokens ?? 4096,
      topP: input.topP ?? 1.0,
      customSystemPrompt: input.customSystemPrompt ?? null,
      /* If first model, set as default for everything */
      isDefault: isFirst,
      isDefaultForSummary: isFirst,
      isDefaultForQuiz: isFirst,
    },
  });

  logger.info('AI model config added', {
    userId,
    configId: config.id,
    provider: input.provider,
    model: input.modelName,
    isFirst,
  });

  return withMaskedKey(config);
}

// ── Update Model ────────────────────────────────────

export async function updateModel(
  userId: string,
  modelId: string,
  updates: UpdateModelInput,
) {
  const config = await prisma.aIModelConfig.findUnique({
    where: { id: modelId },
  });

  if (!config) throw new NotFoundError('AI model configuration not found');
  if (config.userId !== userId) throw new ForbiddenError('You do not have access to this model');

  /* Build update data */
  const data: Record<string, unknown> = {};

  if (updates.displayName !== undefined) data.displayName = updates.displayName;
  if (updates.baseUrl !== undefined) data.baseUrl = updates.baseUrl;
  if (updates.temperature !== undefined) data.temperature = updates.temperature;
  if (updates.maxTokens !== undefined) data.maxTokens = updates.maxTokens;
  if (updates.topP !== undefined) data.topP = updates.topP;
  if (updates.customSystemPrompt !== undefined) data.customSystemPrompt = updates.customSystemPrompt;
  if (updates.isActive !== undefined) data.isActive = updates.isActive;

  /* If API key changed, re-encrypt */
  if (updates.apiKey) {
    const { encrypted, iv, authTag } = encrypt(updates.apiKey);
    data.encryptedApiKey = encrypted;
    data.apiKeyIv = iv;
    data.apiKeyAuthTag = authTag;
  }

  const updated = await prisma.aIModelConfig.update({
    where: { id: modelId },
    data,
  });

  logger.info('AI model config updated', { userId, configId: modelId });

  return withMaskedKey(updated);
}

// ── Remove Model ────────────────────────────────────

export async function removeModel(userId: string, modelId: string) {
  const config = await prisma.aIModelConfig.findUnique({
    where: { id: modelId },
  });

  if (!config) throw new NotFoundError('AI model configuration not found');
  if (config.userId !== userId) throw new ForbiddenError('You do not have access to this model');

  const warnings: string[] = [];

  if (config.isDefault) {
    warnings.push('This was your default model. Please set a new default.');
  }
  if (config.isDefaultForSummary) {
    warnings.push('This was your default model for summaries.');
  }
  if (config.isDefaultForQuiz) {
    warnings.push('This was your default model for quizzes.');
  }

  await prisma.aIModelConfig.delete({ where: { id: modelId } });

  logger.info('AI model config removed', { userId, configId: modelId });

  return {
    success: true,
    message: 'Model configuration deleted',
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

// ── Get All Models ──────────────────────────────────

export async function getModels(userId: string) {
  const configs = await prisma.aIModelConfig.findMany({
    where: { userId },
    orderBy: [
      { isDefault: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  return configs.map(withMaskedKey);
}

// ── Set Default ─────────────────────────────────────

export async function setDefault(
  userId: string,
  modelId: string,
  type: DefaultType,
) {
  const config = await prisma.aIModelConfig.findUnique({
    where: { id: modelId },
  });

  if (!config) throw new NotFoundError('AI model configuration not found');
  if (config.userId !== userId) throw new ForbiddenError('You do not have access to this model');

  if (!config.isActive) {
    throw new ValidationError('Cannot set an inactive model as default. Enable it first.');
  }

  /* Unset previous defaults of the same type(s) */
  if (type === 'summary' || type === 'both') {
    await prisma.aIModelConfig.updateMany({
      where: { userId, isDefaultForSummary: true },
      data: { isDefaultForSummary: false },
    });
  }

  if (type === 'quiz' || type === 'both') {
    await prisma.aIModelConfig.updateMany({
      where: { userId, isDefaultForQuiz: true },
      data: { isDefaultForQuiz: false },
    });
  }

  if (type === 'both') {
    await prisma.aIModelConfig.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  }

  /* Set new default */
  const updated = await prisma.aIModelConfig.update({
    where: { id: modelId },
    data: {
      ...(type === 'summary' && { isDefaultForSummary: true }),
      ...(type === 'quiz' && { isDefaultForQuiz: true }),
      ...(type === 'both' && {
        isDefault: true,
        isDefaultForSummary: true,
        isDefaultForQuiz: true,
      }),
    },
  });

  logger.info('Default model updated', { userId, configId: modelId, type });

  return withMaskedKey(updated);
}

// ── Test Model ──────────────────────────────────────

export async function testModel(userId: string, modelId: string): Promise<TestConnectionResult> {
  const config = await prisma.aIModelConfig.findUnique({
    where: { id: modelId },
  });

  if (!config) throw new NotFoundError('AI model configuration not found');
  if (config.userId !== userId) throw new ForbiddenError('You do not have access to this model');

  /* Decrypt the key and test via model manager */
  const apiKey = decrypt(
    config.encryptedApiKey,
    undefined,
    config.apiKeyIv,
    config.apiKeyAuthTag,
  );

  const result = await modelManager.testConnection({
    provider: config.provider,
    apiKey,
    modelName: config.modelName,
    baseUrl: config.baseUrl,
  });

  logger.info('Model connection tested', {
    userId,
    configId: modelId,
    success: result.success,
    timeMs: result.responseTimeMs,
  });

  return result;
}
