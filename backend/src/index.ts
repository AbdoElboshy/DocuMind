// ═══════════════════════════════════════════════════════
//  Entry Point
//  Thin wrapper — all Express setup lives in server.ts.
// ═══════════════════════════════════════════════════════

import { startServer } from './server';
import { logger } from './utils/logger';

startServer().catch((error) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  logger.error(`Failed to start server: ${message}`);
  process.exit(1);
});
