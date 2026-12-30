import { Router } from 'express';
import { validate } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { createAuditMiddleware } from '../middleware/audit.middleware.js';
import { createRateLimiter } from '../middleware/rate-limit.middleware.js';
import {
  addModelSchema,
  updateModelSchema,
  setDefaultSchema,
  uuidParamSchema,
} from '../validators/model.validators.js';
import * as modelController from '../controllers/model.controller.js';

// ═══════════════════════════════════════════════════════
//  AI Model Routes — /api/v1/ai-models
// ═══════════════════════════════════════════════════════

const router = Router();

/* All model routes require authentication */
router.use(authenticate);

// ── Rate Limiters ───────────────────────────────────

const testModelLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  keyPrefix: 'rl:model:test:',
  message: 'Too many model test requests. Please wait a minute.',
});

// ── Routes ──────────────────────────────────────────

/* POST /ai-models — add a new model config */
router.post(
  '/',
  validate(addModelSchema),
  createAuditMiddleware('model_add', 'model'),
  modelController.addModel,
);

/* PUT /ai-models/:id — update a model config */
router.put(
  '/:id',
  validate(uuidParamSchema, 'params'),
  validate(updateModelSchema),
  createAuditMiddleware('model_update', 'model'),
  modelController.updateModel,
);

/* DELETE /ai-models/:id — remove a model config */
router.delete(
  '/:id',
  validate(uuidParamSchema, 'params'),
  createAuditMiddleware('model_delete', 'model'),
  modelController.removeModel,
);

/* GET /ai-models — list all model configs */
router.get(
  '/',
  modelController.getModels,
);

/* PATCH /ai-models/:id/default — set a model as default */
router.patch(
  '/:id/default',
  validate(uuidParamSchema, 'params'),
  validate(setDefaultSchema),
  modelController.setDefault,
);

/* POST /ai-models/:id/test — test model connection */
router.post(
  '/:id/test',
  validate(uuidParamSchema, 'params'),
  testModelLimiter,
  modelController.testModel,
);

export default router;
