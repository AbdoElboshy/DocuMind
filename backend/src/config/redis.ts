import Redis from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

// ═══════════════════════════════════════════════════════
//  Redis Client (ioredis)
//  Connection URL format: redis://:password@host:port
// ═══════════════════════════════════════════════════════

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number) {
    if (times > 10) {
      logger.error('❌ Redis max retries exceeded — giving up');
      return null; // stop retrying
    }
    const delay = Math.min(times * 200, 5000);
    logger.warn(`Redis reconnecting... attempt ${times}, delay ${delay}ms`);
    return delay;
  },
  reconnectOnError(err: Error) {
    const targetErrors = ['READONLY', 'ECONNRESET', 'ECONNREFUSED'];
    return targetErrors.some((e) => err.message.includes(e));
  },
  lazyConnect: true,
  enableReadyCheck: true,
});

// ── Event handlers ──────────────────────────────────

redis.on('connect', () => {
  logger.info('✅ Redis connected');
});

redis.on('ready', () => {
  logger.info('Redis ready to accept commands');
});

redis.on('error', (err: Error) => {
  logger.error(`❌ Redis error: ${err.message}`);
});

redis.on('close', () => {
  logger.warn('⚠️  Redis connection closed');
});

redis.on('reconnecting', (delay: number) => {
  logger.info(`Redis reconnecting in ${delay}ms`);
});

// ── Connect / Disconnect ────────────────────────────

/** Connect to Redis with error handling */
export async function connectRedis(): Promise<void> {
  try {
    /* If already connected/connecting (e.g. via rate-limit store), skip */
    if (redis.status === 'ready' || redis.status === 'connecting' || redis.status === 'connect') {
      logger.info('Redis already connected — skipping explicit connect');
      return;
    }
    await redis.connect();
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    /* Ignore "already connecting" errors */
    if (msg.includes('already')) {
      logger.info('Redis already connected — skipping');
      return;
    }
    logger.error(`Failed to connect to Redis: ${msg}`);
    throw error;
  }
}

/** Graceful disconnect */
export async function disconnectRedis(): Promise<void> {
  try {
    await redis.quit();
    logger.info('Redis disconnected');
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Error disconnecting Redis: ${msg}`);
  }
}
