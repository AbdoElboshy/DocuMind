import { Router } from 'express';
import { validate } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { createAuditMiddleware } from '../middleware/audit.middleware.js';
import { singleFileUpload } from '../middleware/upload.middleware.js';
import {
  getDocumentsSchema,
  documentIdSchema,
} from '../validators/document.validators.js';
import * as documentController from '../controllers/document.controller.js';

// ═══════════════════════════════════════════════════════
//  Document Routes — /api/v1/documents
// ═══════════════════════════════════════════════════════

const router = Router();

/* All document routes require authentication */
router.use(authenticate);

/* POST /documents — upload a new document */
router.post(
  '/',
  singleFileUpload,
  documentController.upload,
);

/* GET /documents — list all documents (paginated + filtered) */
router.get(
  '/',
  validate(getDocumentsSchema, 'query'),
  documentController.getAll,
);

/* GET /documents/:id — get a single document */
router.get(
  '/:id',
  validate(documentIdSchema, 'params'),
  documentController.getOne,
);

/* DELETE /documents/:id — delete a document */
router.delete(
  '/:id',
  validate(documentIdSchema, 'params'),
  createAuditMiddleware('document_delete', 'document'),
  documentController.deleteOne,
);

/* POST /documents/:id/reprocess — reprocess a document */
router.post(
  '/:id/reprocess',
  validate(documentIdSchema, 'params'),
  documentController.reprocess,
);

export default router;
