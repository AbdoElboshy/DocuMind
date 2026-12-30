import { Response } from 'express';

interface SuccessResponseOptions<T> {
  res: Response;
  data?: T;
  message?: string;
  statusCode?: number;
  meta?: Record<string, unknown>;
}

interface ErrorResponseOptions {
  res: Response;
  message: string;
  statusCode?: number;
  code?: string;
  errors?: Record<string, string[]>;
}

/**
 * Send a standardized success response.
 */
export function sendSuccess<T>({
  res,
  data,
  message = 'Success',
  statusCode = 200,
  meta,
}: SuccessResponseOptions<T>): void {
  res.status(statusCode).json({
    success: true,
    message,
    data: data ?? null,
    ...(meta && { meta }),
  });
}

/**
 * Send a standardized error response.
 */
export function sendError({
  res,
  message,
  statusCode = 500,
  code = 'INTERNAL_ERROR',
  errors,
}: ErrorResponseOptions): void {
  res.status(statusCode).json({
    success: false,
    message,
    code,
    ...(errors && { errors }),
  });
}
