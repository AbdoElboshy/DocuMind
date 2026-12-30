import { Request, Response, NextFunction } from 'express';
import { generateSecureToken } from '../utils/encryption';
import { ForbiddenError } from '../utils/errors';

const CSRF_COOKIE = 'csrf-token';
const CSRF_HEADER = 'x-csrf-token';

/**
 * Set CSRF token cookie on GET requests (double-submit pattern).
 * Client reads the cookie and sends it back as a header on mutations.
 */
export function csrfSetToken(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' && !req.cookies[CSRF_COOKIE]) {
    const token = generateSecureToken(32);
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false, /* Client JS must read this */
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 1000, /* 1 hour */
      path: '/',
    });
  }
  next();
}

/**
 * Validate CSRF token on state-changing requests.
 * Compares cookie value against header value (double-submit).
 */
export function csrfValidate(req: Request, _res: Response, next: NextFunction): void {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];

  if (safeMethods.includes(req.method)) {
    next();
    return;
  }

  const cookieToken = req.cookies[CSRF_COOKIE] as string | undefined;
  const headerToken = req.headers[CSRF_HEADER] as string | undefined;

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    next(new ForbiddenError('Invalid CSRF token'));
    return;
  }

  next();
}
