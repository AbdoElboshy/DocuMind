import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AuthError } from './errors.js';

// ═══════════════════════════════════════════════════════
//  JWT Token Utilities
//  Access tokens  — short-lived, in httpOnly cookie
//  Refresh tokens — long-lived, in httpOnly cookie
// ═══════════════════════════════════════════════════════

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

interface DecodedToken extends TokenPayload {
  iat: number;
  exp: number;
}

/**
 * Generate a short-lived access token.
 */
export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRY as SignOptions['expiresIn'],
  });
}

/**
 * Generate a long-lived refresh token.
 */
export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRY as SignOptions['expiresIn'],
  });
}

/**
 * Verify and decode an access token.
 *
 * @throws AuthError with message distinguishing expired vs invalid.
 */
export function verifyAccessToken(token: string): DecodedToken {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET) as DecodedToken;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthError('Access token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthError('Invalid access token');
    }
    throw new AuthError('Token verification failed');
  }
}

/**
 * Verify and decode a refresh token.
 *
 * @throws AuthError with message distinguishing expired vs invalid.
 */
export function verifyRefreshToken(token: string): DecodedToken {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET) as DecodedToken;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthError('Refresh token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthError('Invalid refresh token');
    }
    throw new AuthError('Token verification failed');
  }
}
