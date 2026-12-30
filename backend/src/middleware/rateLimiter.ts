import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { sendError } from '../utils/response';
import { Request, Response } from 'express';

/**
 * General API rate limiter — applies to all routes.
 * Uses in-memory store (swap to Redis store in production).
 */
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later', code: 'TOO_MANY_REQUESTS' },
  handler: (_req: Request, res: Response) => {
    sendError({
      res,
      message: 'Too many requests, please try again later',
      statusCode: 429,
      code: 'TOO_MANY_REQUESTS',
    });
  },
  keyGenerator: (req: Request) => {
    return req.ip ?? req.socket.remoteAddress ?? 'unknown';
  },
});

/**
 * Stricter rate limiter for authentication routes.
 * Prevents brute-force attacks on login/register.
 */
export const authLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    sendError({
      res,
      message: 'Too many authentication attempts, please try again later',
      statusCode: 429,
      code: 'AUTH_RATE_LIMITED',
    });
  },
  keyGenerator: (req: Request) => {
    return req.ip ?? req.socket.remoteAddress ?? 'unknown';
  },
});
