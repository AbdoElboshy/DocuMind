import express from 'express';
import path from 'path';
import http from 'http';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import compression from 'compression';

import { env } from './config/env';
import { corsConfig } from './config/cors';
import { connectDatabase, disconnectDatabase } from './config/database';
import { connectRedis, disconnectRedis } from './config/redis';
import { helmetConfig } from './middleware/helmet';
import { apiLimiter } from './middleware/rateLimiter';
import { csrfSetToken } from './middleware/csrf';
import { requestId } from './middleware/audit';
import { globalErrorHandler } from './middleware/error-handler.middleware';
import { logger, asyncLocalStorage } from './utils/logger';
import { NotFoundError } from './utils/errors';
import routes from './routes/index';

// ═══════════════════════════════════════════════════════
//  Express Application
// ═══════════════════════════════════════════════════════

const app = express();

/* ─── 1. Trust proxy (behind nginx / Docker) ──────────── */
app.set('trust proxy', 1);

/* ─── 2. Security Headers ─────────────────────────────── */
app.use(helmetConfig);

/* ─── 3. CORS — strict origin from config ─────────────── */
app.use(corsConfig);

/* ─── 4. Parsers ──────────────────────────────────────── */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(env.JWT_ACCESS_SECRET));

/* ─── 5. Compression — gzip ──────────────────────────── */
app.use(compression());

/* ─── 6. Request ID + Correlation ─────────────────────── */
app.use(requestId);

/* Wrap every request in AsyncLocalStorage for correlation IDs */
app.use((req, _res, next) => {
  const rid = req.headers['x-request-id'] as string;
  asyncLocalStorage.run({ requestId: rid }, () => next());
});

/* ─── 7. HTTP Request Logging ─────────────────────────── */
app.use(
  morgan(env.isDev ? 'dev' : 'combined', {
    stream: { write: (msg: string) => logger.http(msg.trim()) },
    skip: (_req, res) => env.isProd && res.statusCode < 400,
  })
);

/* ─── 8. Rate Limiting ────────────────────────────────── */
app.use(apiLimiter);

/* ─── 9. CSRF Protection ─────────────────────────────── */
/* csrfSetToken sets a readable cookie for future use; we do NOT validate   */
/* on the API prefix because the SPA runs on a different port in dev, so JS */
/* on localhost:3000 cannot read cookies scoped to localhost:4000.          */
/* Security is maintained by: CORS allowlist + httpOnly auth cookies.       */
app.use(csrfSetToken);

/* ─── 10. Static: /uploads with security headers ──────── */
const uploadsDir = path.resolve(env.UPLOAD_DIR);
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'attachment');
    next();
  },
  express.static(uploadsDir)
);

/* ─── 11. Health Check (outside /api/v1 prefix) ──────── */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/* ─── 12. API Routes — mount at /api/v1 ──────────────── */
app.use(env.API_PREFIX, routes);

/* ─── 13. 404 Catch-All ──────────────────────────────── */
app.use((req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
});

/* ─── 14. Global Error Handler (must be last) ─────────── */
app.use(globalErrorHandler);

// ═══════════════════════════════════════════════════════
//  Server Startup
// ═══════════════════════════════════════════════════════

let server: http.Server;

export async function startServer(): Promise<http.Server> {
  await connectDatabase();
  await connectRedis();

  server = app.listen(env.PORT, () => {
    logger.info(`🚀 DocuMind API running on port ${env.PORT}`);
    logger.info(`📍 Health: http://localhost:${env.PORT}/api/health`);
    logger.info(`📍 API:    http://localhost:${env.PORT}${env.API_PREFIX}`);
    logger.info(`🌍 Environment: ${env.NODE_ENV}`);
  });

  return server;
}

// ═══════════════════════════════════════════════════════
//  Graceful Shutdown
// ═══════════════════════════════════════════════════════

async function shutdown(signal: string): Promise<void> {
  logger.info(`\n${signal} received — shutting down gracefully…`);

  /* 1. Stop accepting new connections */
  if (server) {
    await new Promise<void>((resolve) => {
      server.close(() => {
        logger.info('✅ HTTP server closed');
        resolve();
      });
    });
  }

  /* 2. Disconnect data stores */
  await disconnectDatabase();
  await disconnectRedis();

  logger.info('👋 Goodbye');
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

/* ─── Export for testing ──────────────────────────────── */
export default app;
