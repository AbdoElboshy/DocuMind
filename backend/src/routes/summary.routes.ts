import { Router } from 'express';
import { validate } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { createRateLimiter } from '../middleware/rate-limit.middleware.js';
import {
  generateSummarySchema,
  getSummariesSchema,
  summaryIdSchema,
  exportFormatSchema,
} from '../validators/summary.validators.js';
import * as summaryController from '../controllers/summary.controller.js';

// ═══════════════════════════════════════════════════════
//  Summary Routes — /api/v1/summaries
// ═══════════════════════════════════════════════════════

const router = Router();

/* All summary routes require authentication */
router.use(authenticate);

// ── Rate Limiters ───────────────────────────────────

const generateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  keyPrefix: 'rl:summary:gen:',
  message: 'Too many summary generation requests. Please try again later.',
});

// ── Routes ──────────────────────────────────────────

/* POST /summaries/generate — generate a new summary */
router.post(
  '/generate',
  generateLimiter,
  validate(generateSummarySchema),
  summaryController.generate,
);

/* GET /summaries — list all summaries (paginated) */
router.get(
  '/',
  validate(getSummariesSchema, 'query'),
  summaryController.getAll,
);

/* GET /summaries/:id — get a single summary */
router.get(
  '/:id',
  validate(summaryIdSchema, 'params'),
  summaryController.getOne,
);

/* GET /summaries/:id/export — export summary as file */
router.get(
  '/:id/export',
  validate(summaryIdSchema, 'params'),
  validate(exportFormatSchema, 'query'),
  summaryController.exportOne,
);

/* DELETE /summaries/:id — delete a summary */
router.delete(
  '/:id',
  validate(summaryIdSchema, 'params'),
  summaryController.deleteOne,
);

export default router;
