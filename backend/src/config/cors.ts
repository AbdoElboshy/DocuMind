import cors from 'cors';
import { env } from './env';

/**
 * CORS configuration with strict origin whitelist.
 * No wildcards allowed in production.
 */
export const corsConfig = cors({
  origin: (origin, callback) => {
    const allowedOrigins = env.corsOrigins;

    /* Allow requests with no origin (server-to-server, curl, health checks) */
    if (!origin) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin ${origin} not allowed`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-ID'],
  exposedHeaders: ['X-Request-ID'],
  maxAge: 600,
});
