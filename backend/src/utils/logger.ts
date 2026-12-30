import winston from 'winston';
import path from 'path';
import { AsyncLocalStorage } from 'async_hooks';
import { env } from '../config/env';

// ═══════════════════════════════════════════════════════
//  Correlation ID (AsyncLocalStorage)
//  Attach a request ID to every log within a request.
// ═══════════════════════════════════════════════════════

interface RequestContext {
  requestId: string;
}

export const asyncLocalStorage = new AsyncLocalStorage<RequestContext>();

// ═══════════════════════════════════════════════════════
//  Formats
// ═══════════════════════════════════════════════════════

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

/** Inject requestId from AsyncLocalStorage into every log entry */
const correlationId = winston.format((info) => {
  const store = asyncLocalStorage.getStore();
  if (store?.requestId) {
    info.requestId = store.requestId;
  }
  return info;
});

/** Colorized, human-readable format for dev console */
const devFormat = printf(({ level, message, timestamp: ts, stack, requestId: rid, ...meta }) => {
  const idStr = rid ? ` [${rid}]` : '';
  const metaStr = Object.keys(meta).length > 1 ? ` ${JSON.stringify(meta)}` : '';
  const stackStr = stack ? `\n${stack}` : '';
  return `${ts} [${level}]${idStr} ${message}${metaStr}${stackStr}`;
});

// ═══════════════════════════════════════════════════════
//  Logger
// ═══════════════════════════════════════════════════════

const logsDir = path.resolve(__dirname, '../../logs');

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  defaultMeta: { service: 'documind-api' },
  format: combine(
    correlationId(),
    timestamp(),
    errors({ stack: true })
  ),
  transports: [
    // ── Console ─────────────────────────────────────
    new winston.transports.Console({
      format: env.isDev
        ? combine(
            colorize(),
            timestamp({ format: 'HH:mm:ss' }),
            correlationId(),
            errors({ stack: true }),
            devFormat
          )
        : combine(timestamp(), correlationId(), errors({ stack: true }), json()),
    }),

    // ── File: errors only ───────────────────────────
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: combine(timestamp(), correlationId(), errors({ stack: true }), json()),
      maxsize: 5 * 1024 * 1024, // 5 MB
      maxFiles: 5,
    }),

    // ── File: all levels ────────────────────────────
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      format: combine(timestamp(), correlationId(), errors({ stack: true }), json()),
      maxsize: 10 * 1024 * 1024, // 10 MB
      maxFiles: 5,
    }),
  ],
});
