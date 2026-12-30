import rateLimit, { type Options } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { Request, Response } from 'express';
import { redis } from '../config/redis';
import { sendError } from '../utils/response';

// ═══════════════════════════════════════════════════════
//  Redis-Backed Rate Limiter Factory
//  Creates configurable rate limiters that share state
//  across instances via Redis.
// ═══════════════════════════════════════════════════════

interface RateLimiterOptions {
  /** Time window in milliseconds */
  windowMs: number;
  /** Maximum requests per window */
  max: number;
  /** Redis key prefix (default: 'rl:') */
  keyPrefix?: string;
  /** Custom message (default: generic 429 message) */
  message?: string;
}

/**
 * Create a Redis-backed rate limiter middleware.
 *
 * @example
 *   const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 100 });
 *   const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, keyPrefix: 'rl:auth:' });
 */
export function createRateLimiter({
  windowMs,
  max,
  keyPrefix = 'rl:',
  message = 'Too many requests, please try again later',
}: RateLimiterOptions) {
  return rateLimit({
    windowMs,
    max,

    /* Standard rate-limit headers (RateLimit-*) */
    standardHeaders: true,
    /* Disable legacy X-RateLimit-* headers */
    legacyHeaders: false,

    /* Redis store for shared state across processes/instances */
    store: new RedisStore({
      // Using ioredis sendCommand
      sendCommand: (...args: string[]) =>
        redis.call(args[0], ...args.slice(1)) as any,
      prefix: keyPrefix,
    }),

    /* Identify clients by IP */
    keyGenerator: (req: Request): string => {
      return req.ip ?? req.socket.remoteAddress ?? 'unknown';
    },

    /* Custom 429 response handler */
    handler: (_req: Request, res: Response) => {
      const retryAfterSeconds = Math.ceil(windowMs / 1000);

      res.setHeader('Retry-After', retryAfterSeconds.toString());
      res.setHeader('X-RateLimit-Limit', max.toString());
      res.setHeader('X-RateLimit-Remaining', '0');

      sendError({
        res,
        message,
        statusCode: 429,
        code: 'TOO_MANY_REQUESTS',
      });
    },

    /* Skip rate limiting in test environment */
    skip: () => process.env.NODE_ENV === 'test',
  });
}
