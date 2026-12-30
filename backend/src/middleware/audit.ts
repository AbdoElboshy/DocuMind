import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

/**
 * Attach a unique request ID to every request for tracing.
 */
export function requestId(req: Request, res: Response, next: NextFunction): void {
  const id = (req.headers['x-request-id'] as string) ?? uuidv4();
  req.headers['x-request-id'] = id;
  res.setHeader('X-Request-ID', id);
  next();
}

/**
 * Log audit events for security-sensitive actions.
 * Tracks auth events, model config changes, data exports, deletions.
 */
export function auditLog(action: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const userId = (req as unknown as Record<string, unknown>).userId as string | undefined;
    const requestIdHeader = req.headers['x-request-id'] as string;

    logger.info('AUDIT', {
      action,
      userId: userId ?? 'anonymous',
      ip: req.ip,
      method: req.method,
      path: req.path,
      requestId: requestIdHeader,
      userAgent: req.headers['user-agent'],
      timestamp: new Date().toISOString(),
    });

    next();
  };
}
