import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { verifyAccessToken } from '../utils/tokens.js';
import { AuthError } from '../utils/errors.js';
import { sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';
import { AuthenticatedRequest } from '../types/index.js';
import { prisma } from '../config/database.js';

// ═══════════════════════════════════════════════════════
//  Authentication Middleware
//  Reads access_token from httpOnly cookie, verifies JWT,
//  and attaches user data to the request object.
// ═══════════════════════════════════════════════════════

const ACCESS_TOKEN_COOKIE = 'access_token';

/**
 * Require a valid access token.
 *
 * - Extracts JWT from the `access_token` httpOnly cookie.
 * - On success, attaches `userId`, `userEmail`, `userRole` to req.
 * - On expired token, returns 401 with code `TOKEN_EXPIRED`.
 * - On missing/invalid token, returns 401 with code `UNAUTHORIZED`.
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;

  if (!token) {
    sendError({
      res,
      message: 'Authentication required',
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
    return;
  }

  try {
    const payload = verifyAccessToken(token);

    /* Attach user data to request using safe type assertion */
    const authedReq = req as AuthenticatedRequest;
    authedReq.userId = payload.userId;
    authedReq.userEmail = payload.email;
    authedReq.userRole = payload.role as UserRole;

    next();
  } catch (error) {
    if (error instanceof AuthError && error.message.includes('expired')) {
      sendError({
        res,
        message: 'Access token has expired',
        statusCode: 401,
        code: 'TOKEN_EXPIRED',
      });
      return;
    }

    logger.warn('Authentication failed', {
      ip: req.ip,
      path: req.path,
      error: error instanceof Error ? error.message : 'Unknown',
    });

    sendError({
      res,
      message: 'Invalid authentication token',
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  }
}

/**
 * Authenticate and also check if user is a super-admin.
 * Fetches the isSuperAdmin flag from DB and attaches it to the request.
 * Used for admin routes where we need both role + super-admin flag.
 */
export async function authenticateAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;

  if (!token) {
    sendError({ res, message: 'Authentication required', statusCode: 401, code: 'UNAUTHORIZED' });
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const authedReq = req as AuthenticatedRequest;
    authedReq.userId = payload.userId;
    authedReq.userEmail = payload.email;
    authedReq.userRole = payload.role as UserRole;

    /* Fetch super-admin flag from DB */
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { isSuperAdmin: true, role: true },
    });

    if (!user) {
      sendError({ res, message: 'User not found', statusCode: 401, code: 'UNAUTHORIZED' });
      return;
    }

    authedReq.isSuperAdmin = user.isSuperAdmin;
    next();
  } catch (error) {
    if (error instanceof AuthError && error.message.includes('expired')) {
      sendError({ res, message: 'Access token has expired', statusCode: 401, code: 'TOKEN_EXPIRED' });
      return;
    }
    sendError({ res, message: 'Invalid authentication token', statusCode: 401, code: 'UNAUTHORIZED' });
  }
}

/**
 * Require the authenticated user to have the ADMIN role.
 * Must be used AFTER `authenticate` or `authenticateAdmin` middleware.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authedReq = req as AuthenticatedRequest;

  if (authedReq.userRole !== 'ADMIN') {
    sendError({
      res,
      message: 'Administrator access required',
      statusCode: 403,
      code: 'FORBIDDEN',
    });
    return;
  }

  next();
}

/**
 * Require the authenticated user to be a super-admin.
 * Must be used AFTER `authenticateAdmin` + `requireAdmin` middleware.
 */
export function requireSuperAdmin(req: Request, res: Response, next: NextFunction): void {
  const authedReq = req as AuthenticatedRequest;

  if (!authedReq.isSuperAdmin) {
    sendError({
      res,
      message: 'Super-administrator access required',
      statusCode: 403,
      code: 'FORBIDDEN',
    });
    return;
  }

  next();
}
