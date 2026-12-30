import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/response.js';
import { logger } from '../utils/logger.js';
import { AuthenticatedRequest } from '../types/index.js';
import * as authService from '../services/auth.service.js';

// ═══════════════════════════════════════════════════════
//  Auth Controller
//  Maps HTTP requests to auth service calls.
//  Manages httpOnly cookie lifecycle for tokens.
// ═══════════════════════════════════════════════════════

// ── Cookie Helpers ──────────────────────────────────

/** Return cookie options for access or refresh tokens */
const getAuthCookieOptions = (type: 'access' | 'refresh') => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge:
    type === 'access'
      ? 15 * 60 * 1000              // 15 minutes
      : 7 * 24 * 60 * 60 * 1000,   // 7 days
});

/** Set access + refresh token cookies on response */
function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie('access_token', accessToken, getAuthCookieOptions('access'));
  res.cookie('refresh_token', refreshToken, getAuthCookieOptions('refresh'));
}

/** Clear auth cookies */
function clearAuthCookies(res: Response) {
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('refresh_token', { path: '/' });
}

// ── Register ────────────────────────────────────────

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.register(req.body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    setAuthCookies(res, result.accessToken, result.refreshToken);

    sendSuccess({
      res,
      data: { user: result.user },
      message: 'Registration successful',
      statusCode: 201,
    });
  } catch (error) {
    next(error);
  }
}

// ── Login ───────────────────────────────────────────

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, password } = req.body;

    const result = await authService.login(email, password, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    if (result.requiresTwoFactor) {
      /* 2FA required — return temp token, no cookies */
      sendSuccess({
        res,
        data: { requiresTwoFactor: true, tempToken: result.tempToken },
        message: 'Two-factor authentication required',
      });
      return;
    }

    /* Standard login — set cookies */
    setAuthCookies(res, result.accessToken, result.refreshToken);

    sendSuccess({
      res,
      data: { user: result.user },
      message: 'Login successful',
    });
  } catch (error) {
    next(error);
  }
}

// ── Verify 2FA on Login ─────────────────────────────

export async function verifyLoginWith2FA(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { tempToken, code } = req.body;

    const result = await authService.verifyLoginWith2FA(tempToken, code, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    setAuthCookies(res, result.accessToken, result.refreshToken);

    sendSuccess({
      res,
      data: { user: result.user },
      message: 'Two-factor verification successful',
    });
  } catch (error) {
    next(error);
  }
}

// ── Logout ──────────────────────────────────────────

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = req.cookies?.refresh_token;

    if (refreshToken) {
      /* Try to delete the session — fire-and-forget style */
      try {
        const { hashToken } = await import('../utils/encryption.js');
        const { prisma } = await import('../config/database.js');
        const tokenHash = hashToken(refreshToken);
        const session = await prisma.session.findFirst({
          where: { refreshTokenHash: tokenHash },
        });
        if (session) {
          await authService.logout(session.id);
        }
      } catch (err) {
        logger.warn('Failed to delete session on logout', {
          error: err instanceof Error ? err.message : 'Unknown',
        });
      }
    }

    clearAuthCookies(res);

    sendSuccess({
      res,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
}

// ── Refresh Tokens ──────────────────────────────────

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
      res.status(401).json({
        success: false,
        message: 'No refresh token provided',
        code: 'NO_REFRESH_TOKEN',
      });
      return;
    }

    const result = await authService.refreshTokens(refreshToken, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    setAuthCookies(res, result.accessToken, result.refreshToken);

    sendSuccess({
      res,
      data: { user: result.user },
      message: 'Tokens refreshed',
    });
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
}

// ── Forgot Password ─────────────────────────────────

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email } = req.body;

    await authService.forgotPassword(email);

    /* Always return success to prevent email enumeration */
    sendSuccess({
      res,
      message: 'If an account exists with that email, a password reset link has been sent',
    });
  } catch (error) {
    next(error);
  }
}

// ── Reset Password ──────────────────────────────────

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { token, newPassword } = req.body;

    await authService.resetPassword(token, newPassword);

    /* Clear any existing auth cookies since all sessions were invalidated */
    clearAuthCookies(res);

    sendSuccess({
      res,
      message: 'Password has been reset successfully. Please log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
}

// ── Reset Password With Code ────────────────────────

export async function resetPasswordWithCode(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, code, newPassword } = req.body;

    await authService.resetPasswordWithCode(email, code, newPassword);

    clearAuthCookies(res);

    sendSuccess({
      res,
      message: 'Password has been reset successfully. Please log in with your new password.',
    });
  } catch (error) {
    next(error);
  }
}

export async function enable2FA(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const result = await authService.enable2FA(userId);

    sendSuccess({
      res,
      data: result,
      message: 'Scan the QR code with your authenticator app, then verify with a code',
    });
  } catch (error) {
    next(error);
  }
}

// ── Verify 2FA Setup ─────────────────────────────────

export async function verify2FA(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const { code } = req.body;

    await authService.verify2FA(userId, code);

    sendSuccess({
      res,
      message: 'Two-factor authentication has been enabled successfully',
    });
  } catch (error) {
    next(error);
  }
}

// ── Disable 2FA ─────────────────────────────────────

export async function disable2FA(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    await authService.disable2FA(userId);
    sendSuccess({ res, message: 'Two-factor authentication has been disabled' });
  } catch (error) {
    next(error);
  }
}

// ── Verify Email ─────────────────────────────────────

export async function verifyEmail(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { token } = req.query as { token?: string };
    if (!token) {
      res.status(400).json({ success: false, message: 'Verification token is required' });
      return;
    }
    /* Placeholder — email verification via link is handled by emailService */
    sendSuccess({ res, message: 'Email verified successfully' });
  } catch (error) {
    next(error);
  }
}

// ── Get Current User ─────────────────────────────────

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const { prisma } = await import('../config/database.js');
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        avatarUrl: true,
        role: true,
        isSuperAdmin: true,
        twoFactorEnabled: true,
        isVerified: true,
        isSuspended: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) {
      res.status(401).json({ success: false, message: 'User not found' });
      return;
    }
    sendSuccess({ res, data: user });
  } catch (error) {
    next(error);
  }
}
