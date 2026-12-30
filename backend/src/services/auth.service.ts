import jwt from 'jsonwebtoken';
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import {
  AuthError,
  ConflictError,
  ValidationError,
  NotFoundError,
} from '../utils/errors.js';
import { hashPassword, verifyPassword, validatePasswordStrength } from '../utils/password.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  type TokenPayload,
} from '../utils/tokens.js';
import { hashToken } from '../utils/encryption.js';
import * as emailService from './email.service.js';

// ═══════════════════════════════════════════════════════
//  Auth Service
//  Register, login, 2FA, logout, refresh, password reset.
// ═══════════════════════════════════════════════════════

// ── Types ───────────────────────────────────────────

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

// ── Helpers ─────────────────────────────────────────

/** Strip sensitive fields before returning user to client */
function sanitizeUser(user: Record<string, unknown>) {
  const { passwordHash, twoFactorSecret, ...safe } = user;
  return safe;
}

/** Create a session and return token pair */
async function createSessionAndTokens(
  userId: string,
  email: string,
  role: string,
  meta: SessionMeta = {},
): Promise<AuthTokens> {
  const payload: TokenPayload = { userId, email, role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  /* Parse expiry from env (e.g. "7d" → ms) */
  const expiresAt = new Date(
    Date.now() + parseExpiry(env.JWT_REFRESH_EXPIRY),
  );

  await prisma.session.create({
    data: {
      userId,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ipAddress ?? null,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}

/** Convert human-readable expiry ("7d", "15m", "1h") to ms */
function parseExpiry(expiry: string): number {
  const match = expiry.match(/^(\d+)\s*(s|m|h|d)$/i);
  if (!match) return 7 * 24 * 60 * 60 * 1000; // default 7d
  const value = parseInt(match[1], 10);
  switch (match[2].toLowerCase()) {
    case 's': return value * 1000;
    case 'm': return value * 60 * 1000;
    case 'h': return value * 60 * 60 * 1000;
    case 'd': return value * 24 * 60 * 60 * 1000;
    default:  return 7 * 24 * 60 * 60 * 1000;
  }
}

// ── Register ────────────────────────────────────────

export async function register(input: RegisterInput, meta: SessionMeta = {}) {
  const { email, password, firstName, lastName } = input;

  /* Validate password strength */
  const strength = validatePasswordStrength(password);
  if (!strength.isValid) {
    throw new ValidationError('Password does not meet requirements', {
      password: strength.errors,
    });
  }

  /* Check unique email */
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  /* Create user */
  const passwordHashValue = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash: passwordHashValue,
      firstName,
      lastName,
    },
  });

  /* Generate tokens + session */
  const tokens = await createSessionAndTokens(
    user.id,
    user.email,
    user.role,
    meta,
  );

  logger.info('User registered', { userId: user.id, email: user.email });

  return {
    user: sanitizeUser(user as unknown as Record<string, unknown>),
    ...tokens,
  };
}

// ── Login ───────────────────────────────────────────

export async function login(
  email: string,
  password: string,
  meta: SessionMeta = {},
) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user || !user.isActive) {
    throw new AuthError('Invalid credentials');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AuthError('Invalid credentials');
  }

  /* If 2FA enabled, return a short-lived temp token instead of full auth */
  if (user.twoFactorEnabled) {
    const tempToken = jwt.sign(
      { userId: user.id, purpose: '2fa-verify' },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '5m' },
    );

    return { requiresTwoFactor: true as const, tempToken };
  }

  /* Standard login — generate tokens */
  const tokens = await createSessionAndTokens(
    user.id,
    user.email,
    user.role,
    meta,
  );

  logger.info('User logged in', { userId: user.id });

  return {
    requiresTwoFactor: false as const,
    user: sanitizeUser(user as unknown as Record<string, unknown>),
    ...tokens,
  };
}

// ── Verify 2FA on Login ─────────────────────────────

export async function verifyLoginWith2FA(
  tempToken: string,
  code: string,
  meta: SessionMeta = {},
) {
  /* Decode temp token */
  let decoded: { userId: string; purpose: string };
  try {
    decoded = jwt.verify(tempToken, env.JWT_ACCESS_SECRET) as typeof decoded;
  } catch {
    throw new AuthError('Two-factor verification expired. Please log in again.');
  }

  if (decoded.purpose !== '2fa-verify') {
    throw new AuthError('Invalid two-factor token');
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user || !user.twoFactorSecret) {
    throw new AuthError('Two-factor authentication is not configured');
  }

  /* Verify TOTP code */
  const totp = new OTPAuth.TOTP({
    issuer: 'DocuMind AI',
    label: user.email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(user.twoFactorSecret),
  });

  const delta = totp.validate({ token: code, window: 1 });
  if (delta === null) {
    throw new AuthError('Invalid two-factor code');
  }

  /* Generate real tokens */
  const tokens = await createSessionAndTokens(
    user.id,
    user.email,
    user.role,
    meta,
  );

  logger.info('User completed 2FA login', { userId: user.id });

  return {
    user: sanitizeUser(user as unknown as Record<string, unknown>),
    ...tokens,
  };
}

// ── Logout ──────────────────────────────────────────

export async function logout(sessionId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { id: sessionId } });
  logger.info('Session ended', { sessionId });
}

// ── Refresh Tokens ──────────────────────────────────

export async function refreshTokens(
  refreshToken: string,
  meta: SessionMeta = {},
) {
  /* Verify the refresh token JWT */
  const decoded = verifyRefreshToken(refreshToken);
  const tokenHash = hashToken(refreshToken);

  /* Find the session */
  const session = await prisma.session.findFirst({
    where: { refreshTokenHash: tokenHash },
  });

  if (!session) {
    throw new AuthError('Session not found. Please log in again.');
  }

  /* Check expiry */
  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: session.id } });
    throw new AuthError('Session has expired. Please log in again.');
  }

  /* Token rotation — delete old session */
  await prisma.session.delete({ where: { id: session.id } });

  /* Create new session with fresh tokens */
  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user || !user.isActive) {
    throw new AuthError('Account is deactivated');
  }

  const tokens = await createSessionAndTokens(
    user.id,
    user.email,
    user.role,
    meta,
  );

  return {
    user: sanitizeUser(user as unknown as Record<string, unknown>),
    ...tokens,
  };
}

// ── Forgot Password ─────────────────────────────────

export async function forgotPassword(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  /* Silently succeed if user not found — don't reveal account existence */
  if (!user) return;

  /* Save a 6-digit verification code and send it via email */
  const code = await emailService.saveCode(user.id, 'PASSWORD_RESET');

  await emailService.sendPasswordResetCode(user.email, user.firstName, code);

  logger.info('Password reset code sent', { userId: user.id, email: user.email });
}

// ── Reset Password ──────────────────────────────────

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<void> {
  /* Verify token */
  let decoded: { userId: string; purpose: string };
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as typeof decoded;
  } catch {
    throw new AuthError('Password reset link has expired or is invalid');
  }

  if (decoded.purpose !== 'password-reset') {
    throw new AuthError('Invalid password reset token');
  }

  /* Validate strength */
  const strength = validatePasswordStrength(newPassword);
  if (!strength.isValid) {
    throw new ValidationError('Password does not meet requirements', {
      password: strength.errors,
    });
  }

  /* Hash and update */
  const passwordHashValue = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: decoded.userId },
    data: { passwordHash: passwordHashValue },
  });

  /* Invalidate ALL sessions for security */
  await prisma.session.deleteMany({ where: { userId: decoded.userId } });

  logger.info('Password reset completed', { userId: decoded.userId });
}

// ── Disable 2FA ─────────────────────────────────────

export async function disable2FA(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  if (!user.twoFactorEnabled) {
    throw new ValidationError('Two-factor authentication is not enabled');
  }

  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: false, twoFactorSecret: null },
  });

  logger.info('2FA disabled', { userId });
}

// ── Reset Password With Code ────────────────────────

export async function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user) {
    /* Don't reveal if user exists */
    throw new AuthError('Invalid or expired reset code');
  }

  /* Find the matching unused, unexpired code */
  const vc = await prisma.verificationCode.findFirst({
    where: {
      userId: user.id,
      code,
      type: 'PASSWORD_RESET',
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!vc) {
    throw new AuthError('Invalid or expired reset code');
  }

  /* Mark as used */
  await prisma.verificationCode.update({
    where: { id: vc.id },
    data: { usedAt: new Date() },
  });

  /* Validate password strength */
  const strength = validatePasswordStrength(newPassword);
  if (!strength.isValid) {
    throw new ValidationError('Password does not meet requirements', {
      password: strength.errors,
    });
  }

  const passwordHashValue = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: passwordHashValue },
  });

  /* Invalidate all sessions for security */
  await prisma.session.deleteMany({ where: { userId: user.id } });

  logger.info('Password reset via code completed', { userId: user.id });
}

export async function enable2FA(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  if (user.twoFactorEnabled) {
    throw new ValidationError('Two-factor authentication is already enabled');
  }

  /* Generate TOTP secret */
  const secret = new OTPAuth.Secret({ size: 20 });

  const totp = new OTPAuth.TOTP({
    issuer: 'DocuMind AI',
    label: user.email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret,
  });

  /* Save secret (not yet enabled — requires verify step) */
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorSecret: secret.base32 },
  });

  /* Generate QR code */
  const otpauthUrl = totp.toString();
  const qrCodeUrl = await QRCode.toDataURL(otpauthUrl);

  logger.info('2FA setup initiated', { userId });

  return {
    secret: secret.base32,
    qrCodeUrl,
    otpauthUrl,
  };
}

// ── Verify 2FA (Step 2 — complete setup) ────────────

export async function verify2FA(userId: string, code: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  if (!user.twoFactorSecret) {
    throw new ValidationError('Two-factor setup has not been initiated. Call enable2FA first.');
  }

  const totp = new OTPAuth.TOTP({
    issuer: 'DocuMind AI',
    label: user.email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(user.twoFactorSecret),
  });

  const delta = totp.validate({ token: code, window: 1 });
  if (delta === null) {
    throw new AuthError('Invalid verification code. Please try again.');
  }

  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: true },
  });

  logger.info('2FA enabled successfully', { userId });
}
