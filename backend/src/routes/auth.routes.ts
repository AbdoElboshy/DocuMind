import { Router } from 'express';
import { validate } from '../middleware/validate.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { createRateLimiter } from '../middleware/rate-limit.middleware.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verify2FASchema,
  verify2FALoginSchema,
  resetPasswordWithCodeSchema,
} from '../validators/auth.validators.js';
import * as authController from '../controllers/auth.controller.js';

// ═══════════════════════════════════════════════════════
//  Auth Routes — /api/v1/auth
// ═══════════════════════════════════════════════════════

const router = Router();

// ── Rate Limiters ───────────────────────────────────

const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  keyPrefix: 'rl:auth:register:',
  message: 'Too many registration attempts. Please try again in 15 minutes.',
});

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'rl:auth:login:',
  message: 'Too many login attempts. Please try again in 15 minutes.',
});

const refreshLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  keyPrefix: 'rl:auth:refresh:',
  message: 'Too many token refresh attempts. Please try again later.',
});

const forgotPasswordLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 3,
  keyPrefix: 'rl:auth:forgot:',
  message: 'Too many password reset requests. Please try again in 15 minutes.',
});

const resetPasswordLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 3,
  keyPrefix: 'rl:auth:reset:',
  message: 'Too many password reset attempts. Please try again in 15 minutes.',
});

// ── Routes ──────────────────────────────────────────

/* POST /auth/register */
router.post(
  '/register',
  registerLimiter,
  validate(registerSchema),
  authController.register,
);

/* POST /auth/login */
router.post(
  '/login',
  loginLimiter,
  validate(loginSchema),
  authController.login,
);

/* POST /auth/logout — requires authentication */
router.post(
  '/logout',
  authenticate,
  authController.logout,
);

/* POST /auth/refresh — read refresh_token from cookie */
router.post(
  '/refresh',
  refreshLimiter,
  authController.refresh,
);

/* GET /auth/me — get current user */
router.get(
  '/me',
  authenticate,
  authController.getMe,
);

/* POST /auth/forgot-password */
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword,
);

/* POST /auth/reset-password (token-based, legacy) */
router.post(
  '/reset-password',
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword,
);

/* POST /auth/reset-password-with-code (6-digit code) */
router.post(
  '/reset-password-with-code',
  resetPasswordLimiter,
  validate(resetPasswordWithCodeSchema),
  authController.resetPasswordWithCode,
);

/* POST /auth/2fa/enable — requires authentication */
router.post(
  '/2fa/enable',
  authenticate,
  authController.enable2FA,
);

/* POST /auth/2fa/verify — complete 2FA setup */
router.post(
  '/2fa/verify',
  authenticate,
  validate(verify2FASchema),
  authController.verify2FA,
);

/* POST /auth/2fa/disable — disable 2FA */
router.post(
  '/2fa/disable',
  authenticate,
  authController.disable2FA,
);

/* POST /auth/2fa/verify-login — verify 2FA during login flow */
router.post(
  '/2fa/verify-login',
  loginLimiter,
  validate(verify2FALoginSchema),
  authController.verifyLoginWith2FA,
);

/* GET /auth/verify-email?token=... */
router.get(
  '/verify-email',
  authController.verifyEmail,
);

export default router;
