import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError, ValidationError } from '../utils/errors';
import { sendError } from '../utils/response';
import { logger } from '../utils/logger';
import { env } from '../config/env';

// ═══════════════════════════════════════════════════════
//  Global Error Handler
//  Catches ALL errors and returns structured JSON.
//  Never leaks stack traces in production.
// ═══════════════════════════════════════════════════════

/**
 * Map Prisma client known-request errors to HTTP status codes.
 */
function handlePrismaError(
  error: Prisma.PrismaClientKnownRequestError
): { statusCode: number; message: string; code: string } {
  switch (error.code) {
    /* Unique constraint violation */
    case 'P2002': {
      const target = (error.meta?.target as string[])?.join(', ') ?? 'field';
      return {
        statusCode: 409,
        message: `A record with this ${target} already exists`,
        code: 'CONFLICT',
      };
    }

    /* Record not found (update/delete) */
    case 'P2025':
      return {
        statusCode: 404,
        message: 'Record not found',
        code: 'NOT_FOUND',
      };

    /* Foreign key constraint failure */
    case 'P2003': {
      const field = (error.meta?.field_name as string) ?? 'relation';
      return {
        statusCode: 400,
        message: `Related ${field} does not exist`,
        code: 'FOREIGN_KEY_ERROR',
      };
    }

    /* Record required but not found */
    case 'P2001':
      return {
        statusCode: 404,
        message: 'Referenced record does not exist',
        code: 'NOT_FOUND',
      };

    default:
      return {
        statusCode: 500,
        message: 'A database error occurred',
        code: 'DATABASE_ERROR',
      };
  }
}

/**
 * Format Zod validation errors into per-field arrays.
 */
function handleZodError(error: ZodError): {
  statusCode: number;
  message: string;
  code: string;
  errors: Record<string, string[]>;
} {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const path = issue.path.join('.') || '_root';
    if (!fieldErrors[path]) {
      fieldErrors[path] = [];
    }
    fieldErrors[path].push(issue.message);
  }

  return {
    statusCode: 400,
    message: 'Validation failed',
    code: 'VALIDATION_ERROR',
    errors: fieldErrors,
  };
}

/**
 * Global error handler — must be registered LAST in Express middleware stack.
 */
export function globalErrorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const correlationId = req.headers['x-request-id'] as string | undefined;

  /* ── Application errors (operational) ────────────── */
  if (err instanceof AppError) {
    if (!err.isOperational) {
      logger.error('Non-operational AppError', {
        message: err.message,
        statusCode: err.statusCode,
        stack: err.stack,
        requestId: correlationId,
        path: req.path,
      });
    }

    sendError({
      res,
      message: err.message,
      statusCode: err.statusCode,
      code: err.statusCode === 400 ? 'VALIDATION_ERROR' : undefined,
      errors:
        err instanceof ValidationError ? err.fieldErrors : undefined,
    });
    return;
  }

  /* ── Prisma known-request errors ─────────────────── */
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = handlePrismaError(err);

    logger.warn('Prisma error', {
      code: err.code,
      meta: err.meta,
      requestId: correlationId,
      path: req.path,
    });

    sendError({
      res,
      message: mapped.message,
      statusCode: mapped.statusCode,
      code: mapped.code,
    });
    return;
  }

  /* ── Zod validation errors (escaped from middleware) ─ */
  if (err instanceof ZodError) {
    const mapped = handleZodError(err);

    sendError({
      res,
      message: mapped.message,
      statusCode: mapped.statusCode,
      code: mapped.code,
      errors: mapped.errors,
    });
    return;
  }

  /* ── CORS errors ─────────────────────────────────── */
  if (err.message.startsWith('CORS:')) {
    sendError({
      res,
      message: err.message,
      statusCode: 403,
      code: 'CORS_ERROR',
    });
    return;
  }

  /* ── Unknown / unexpected errors ─────────────────── */
  logger.error('Unhandled error', {
    message: err.message,
    stack: err.stack,
    requestId: correlationId,
    method: req.method,
    path: req.path,
    ip: req.ip,
  });

  sendError({
    res,
    message: env.isProd ? 'Internal server error' : err.message,
    statusCode: 500,
    code: 'INTERNAL_ERROR',
  });
}
