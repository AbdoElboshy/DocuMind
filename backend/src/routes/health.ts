import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';
import { redis } from '../config/redis';
import { sendSuccess, sendError } from '../utils/response';

const router = Router();

interface HealthStatus {
  status: string;
  uptime: number;
  timestamp: string;
  services: {
    database: string;
    redis: string;
  };
}

/**
 * GET /health
 * System health check — verifies database and Redis connectivity.
 */
router.get('/health', async (_req: Request, res: Response): Promise<void> => {
  const services = { database: 'unknown', redis: 'unknown' };

  try {
    await prisma.$queryRaw`SELECT 1`;
    services.database = 'healthy';
  } catch {
    services.database = 'unhealthy';
  }

  try {
    const pong = await redis.ping();
    services.redis = pong === 'PONG' ? 'healthy' : 'unhealthy';
  } catch {
    services.redis = 'unhealthy';
  }

  const allHealthy = services.database === 'healthy' && services.redis === 'healthy';

  const healthData: HealthStatus = {
    status: allHealthy ? 'healthy' : 'degraded',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    services,
  };

  if (allHealthy) {
    sendSuccess({ res, data: healthData, message: 'All systems operational' });
  } else {
    sendError({
      res,
      message: 'System degraded',
      statusCode: 503,
      code: 'SERVICE_DEGRADED',
    });
  }
});

export default router;
