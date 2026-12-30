import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';

// ═══════════════════════════════════════════════════════
//  Audit Logging Middleware Factory
//  Records user actions to the AuditLog table.
//  Non-blocking — fires after the response is sent.
// ═══════════════════════════════════════════════════════

/**
 * Create middleware that logs an action to the AuditLog table
 * after the response has been sent (fire-and-forget).
 *
 * @param action   — A verb describing the action (e.g. 'USER_LOGIN', 'DOCUMENT_UPLOAD')
 * @param resource — The resource type (e.g. 'user', 'document', 'quiz')
 *
 * @example
 *   router.post('/documents', authenticate, createAuditMiddleware('DOCUMENT_UPLOAD', 'document'), handler);
 */
export function createAuditMiddleware(action: string, resource: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    /* Listen for the 'finish' event — fires after the response is fully sent */
    res.on('finish', () => {
      const userId = (req as { userId?: string }).userId;
      const idParam = req.params['id'] ?? req.params['documentId'] ?? req.params['quizId'];
      const resourceId = Array.isArray(idParam) ? idParam[0] : (idParam ?? undefined);
      const ipAddress = req.ip ?? req.socket.remoteAddress ?? 'unknown';
      const rawAgent = req.headers['user-agent'];
      const userAgent = Array.isArray(rawAgent) ? rawAgent[0] : rawAgent ?? 'unknown';

      /* Fire-and-forget — do NOT await */
      prisma.auditLog
        .create({
          data: {
            userId: userId ?? null,
            action,
            resource,
            resourceId: resourceId ?? null,
            ipAddress,
            userAgent,
            details: {
              method: req.method,
              path: req.originalUrl,
              statusCode: res.statusCode,
              ...(Object.keys(req.body ?? {}).length > 0 && {
                bodyKeys: Object.keys(req.body),
              }),
            },
          },
        })
        .catch((err) => {
          logger.error('Failed to write audit log', {
            action,
            resource,
            resourceId,
            error: err instanceof Error ? err.message : 'Unknown error',
          });
        });
    });

    next();
  };
}
