import { Router } from 'express';
import { validate } from '../middleware/validate.middleware.js';
import { authenticateAdmin, requireAdmin, requireSuperAdmin } from '../middleware/auth.middleware.js';
import {
  createUserSchema,
  updateUserSchema,
  suspendUserSchema,
  resetUserPasswordSchema,
  smtpSettingsSchema,
} from '../validators/admin.validators.js';
import * as adminController from '../controllers/admin.controller.js';

// ═══════════════════════════════════════════════════════
//  Admin Routes — /api/v1/admin
//  All routes require: authenticateAdmin → requireAdmin
// ═══════════════════════════════════════════════════════

const router = Router();

/* Apply auth to all admin routes */
router.use(authenticateAdmin, requireAdmin);

// ── System Stats ─────────────────────────────────────

router.get('/stats', adminController.getStats);

// ── User Management ──────────────────────────────────

router.get('/users', adminController.listUsers);
router.post('/users', validate(createUserSchema), adminController.createUser);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id', validate(updateUserSchema), adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

router.post('/users/:id/suspend', validate(suspendUserSchema), adminController.suspendUser);
router.post('/users/:id/unsuspend', adminController.unsuspendUser);
router.post('/users/:id/reset-password', validate(resetUserPasswordSchema), adminController.resetUserPassword);

// ── SMTP Settings (super-admin only) ─────────────────

router.get('/smtp', adminController.getSmtpSettings);
router.post('/smtp', requireSuperAdmin, validate(smtpSettingsSchema), adminController.saveSmtpSettings);
router.post('/smtp/test', requireSuperAdmin, validate(smtpSettingsSchema), adminController.testSmtpConnection);

export default router;
