import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

/* Load .env from the backend root regardless of CWD */
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// ═══════════════════════════════════════════════════════
//  Zod schema — validates every env var at startup
// ═══════════════════════════════════════════════════════

const envSchema = z.object({
  // ── Application ───────────────────────────────────
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_PREFIX: z.string().default('/api/v1'),
  APP_URL: z.string().url().default('http://localhost:4000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),

  // ── Database ──────────────────────────────────────
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // ── Redis ─────────────────────────────────────────
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),

  // ── JWT ───────────────────────────────────────────
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // ── Encryption ────────────────────────────────────
  ENCRYPTION_KEY: z.string().length(64, 'ENCRYPTION_KEY must be 64 hex chars (32 bytes)'),

  // ── File Upload ───────────────────────────────────
  MAX_FILE_SIZE_MB: z.coerce.number().int().positive().default(50),
  UPLOAD_DIR: z.string().default('./uploads'),

  // ── CORS ──────────────────────────────────────────
  CORS_ORIGINS: z.string().default('http://localhost:3000'),

  // ── Rate Limiting ─────────────────────────────────
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(10),

  // ── Logging ───────────────────────────────────────
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
});

// ═══════════════════════════════════════════════════════
//  Parse & export
// ═══════════════════════════════════════════════════════

type EnvSchema = z.infer<typeof envSchema>;

let parsed: EnvSchema;

try {
  parsed = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    const issues = error.issues.map(
      (i) => `  ✗ ${i.path.join('.')}: ${i.message}`
    );
    console.error(
      '\n❌ Environment validation failed:\n' + issues.join('\n') + '\n'
    );
    process.exit(1);
  }
  throw error;
}

/**
 * Typed, validated environment configuration.
 * Includes computed convenience properties.
 */
export const env = {
  ...parsed,

  /** Parsed CORS origins array */
  get corsOrigins(): string[] {
    return parsed.CORS_ORIGINS.split(',').map((o) => o.trim());
  },

  /** Max file size in bytes */
  get MAX_FILE_SIZE_BYTES(): number {
    return parsed.MAX_FILE_SIZE_MB * 1024 * 1024;
  },

  /** Whether we're in development */
  get isDev(): boolean {
    return parsed.NODE_ENV === 'development';
  },

  /** Whether we're in production */
  get isProd(): boolean {
    return parsed.NODE_ENV === 'production';
  },

  /** Whether we're in test */
  get isTest(): boolean {
    return parsed.NODE_ENV === 'test';
  },
} as const;
