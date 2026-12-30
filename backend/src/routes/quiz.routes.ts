import { Router } from 'express';
import { validate } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { createRateLimiter } from '../middleware/rate-limit.middleware.js';
import {
  generateQuizSchema,
  submitAttemptSchema,
  getQuizzesSchema,
  quizIdSchema,
} from '../validators/quiz.validators.js';
import * as quizController from '../controllers/quiz.controller.js';

// ═══════════════════════════════════════════════════════
//  Quiz Routes — /api/v1/quizzes
// ═══════════════════════════════════════════════════════

const router = Router();

/* All quiz routes require authentication */
router.use(authenticate);

// ── Rate Limiters ───────────────────────────────────

const generateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  keyPrefix: 'rl:quiz:gen:',
  message: 'Too many quiz generation requests. Please try again later.',
});

// ── Routes ──────────────────────────────────────────

/* POST /quizzes/generate — generate a new quiz */
router.post(
  '/generate',
  generateLimiter,
  validate(generateQuizSchema),
  quizController.generate,
);

/* GET /quizzes — list all quizzes (paginated) */
router.get(
  '/',
  validate(getQuizzesSchema, 'query'),
  quizController.getAll,
);

/* GET /quizzes/:id — get quiz (play mode, no answers) */
router.get(
  '/:id',
  validate(quizIdSchema, 'params'),
  quizController.getOne,
);

/* GET /quizzes/:id/answers — get quiz with answers (review mode) */
router.get(
  '/:id/answers',
  validate(quizIdSchema, 'params'),
  quizController.getWithAnswers,
);

/* POST /quizzes/:id/attempt — submit a quiz attempt */
router.post(
  '/:id/attempt',
  validate(quizIdSchema, 'params'),
  validate(submitAttemptSchema),
  quizController.submitAttempt,
);

/* GET /quizzes/:id/attempts — get all attempts for a quiz */
router.get(
  '/:id/attempts',
  validate(quizIdSchema, 'params'),
  quizController.getAttempts,
);

/* DELETE /quizzes/:id — delete a quiz */
router.delete(
  '/:id',
  validate(quizIdSchema, 'params'),
  quizController.deleteOne,
);

export default router;
