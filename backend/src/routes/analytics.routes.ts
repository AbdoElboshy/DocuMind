import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import * as analyticsController from '../controllers/analytics.controller.js';

// ═══════════════════════════════════════════════════════
//  Analytics Routes — /api/v1/analytics
// ═══════════════════════════════════════════════════════

const router = Router();

/* All analytics routes require authentication */
router.use(authenticate);

/* GET /analytics/usage — document, summary, quiz totals + token consumption */
router.get('/usage', analyticsController.getUsageStats);

/* GET /analytics/quiz-performance — scores, trends, per-difficulty breakdown */
router.get('/quiz-performance', analyticsController.getQuizPerformance);

/* GET /analytics/model-usage — requests + tokens per AI model */
router.get('/model-usage', analyticsController.getModelUsage);

export default router;
