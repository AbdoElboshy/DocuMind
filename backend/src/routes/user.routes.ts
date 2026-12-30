import { Router } from 'express';
import { validate } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { createAuditMiddleware } from '../middleware/audit.middleware.js';
import {
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/user.validators.js';
import * as userController from '../controllers/user.controller.js';

// ═══════════════════════════════════════════════════════
//  User Routes — /api/v1/users
// ═══════════════════════════════════════════════════════

const router = Router();

/* All user routes require authentication */
router.use(authenticate);

/* GET /users/profile */
router.get(
  '/profile',
  userController.getProfile,
);

/* PUT /users/profile */
router.put(
  '/profile',
  validate(updateProfileSchema),
  userController.updateProfile,
);

/* PUT /users/password */
router.put(
  '/password',
  validate(changePasswordSchema),
  createAuditMiddleware('password_change', 'user'),
  userController.changePassword,
);

/* DELETE /users/account */
router.delete(
  '/account',
  createAuditMiddleware('account_delete', 'user'),
  userController.deleteAccount,
);

export default router;
