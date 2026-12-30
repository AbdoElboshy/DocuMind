import { Router } from 'express';
import healthRouter from './health';
import authRouter from './auth.routes.js';
import userRouter from './user.routes.js';
import modelRouter from './model.routes.js';
import documentRouter from './document.routes.js';
import summaryRouter from './summary.routes.js';
import quizRouter from './quiz.routes.js';
import analyticsRouter from './analytics.routes.js';
import adminRouter from './admin.routes.js';

// ═══════════════════════════════════════════════════════
//  Route Aggregator
//  All API routes are mounted here, then the combined
//  router is mounted at /api/v1 in server.ts.
// ═══════════════════════════════════════════════════════

const router = Router();

/* ─── Health ──────────────────────────────────────────── */
router.use(healthRouter);

/* ─── Auth ────────────────────────────────────────────── */
router.use('/auth', authRouter);

/* ─── Users ───────────────────────────────────────────── */
router.use('/users', userRouter);

/* ─── Documents ───────────────────────────────────────── */
router.use('/documents', documentRouter);

/* ─── Summaries ───────────────────────────────────────── */
router.use('/summaries', summaryRouter);

/* ─── Quizzes ─────────────────────────────────────────── */
router.use('/quizzes', quizRouter);

/* ─── AI Models ───────────────────────────────────────── */
router.use('/ai-models', modelRouter);

/* ─── Analytics ───────────────────────────────────────── */
router.use('/analytics', analyticsRouter);

/* ─── Admin ───────────────────────────────────────────── */
router.use('/admin', adminRouter);

export default router;
