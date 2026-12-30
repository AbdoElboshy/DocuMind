import { PrismaClient } from '@prisma/client';
import { env } from './env';
import { logger } from '../utils/logger';

// ═══════════════════════════════════════════════════════
//  Prisma Client Singleton
// ═══════════════════════════════════════════════════════

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.isDev
      ? [
          { emit: 'event', level: 'query' },
          { emit: 'stdout', level: 'info' },
          { emit: 'stdout', level: 'warn' },
          { emit: 'stdout', level: 'error' },
        ]
      : [{ emit: 'stdout', level: 'error' }],
  });

/* Log queries in development — Prisma logs directly to stdout when emit: 'stdout' */
/* The $on event listener is only needed with emit: 'event' (see Prisma docs) */

/* Prevent multiple instances in dev (hot-reload) */
if (!env.isProd) {
  globalForPrisma.prisma = prisma;
}

// ═══════════════════════════════════════════════════════
//  Connect / Disconnect
// ═══════════════════════════════════════════════════════

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

/** Connect to MySQL with retry logic */
export async function connectDatabase(): Promise<void> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await prisma.$connect();
      logger.info('✅ Database connected');
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      logger.warn(
        `Database connection attempt ${attempt}/${MAX_RETRIES} failed: ${msg}`
      );

      if (attempt === MAX_RETRIES) {
        logger.error('❌ Failed to connect to database after max retries');
        throw error;
      }

      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    }
  }
}

/** Graceful disconnect */
export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    logger.info('Database disconnected');
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Error disconnecting database: ${msg}`);
  }
}
