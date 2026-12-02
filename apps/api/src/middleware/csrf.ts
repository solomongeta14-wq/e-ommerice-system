import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES, HTTP_STATUS } from '@ecommerce/shared';
import { AppError } from './errorHandler.js';
import { AUTH_COOKIE_NAMES } from '../utils/cookies.js';
import { timingSafeEqualStrings } from '../utils/crypto.js';

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Enforces double-submit CSRF protection on state-changing requests
 * whenever cookie-based authentication credentials are present.
 */
export function csrfProtectionMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_HTTP_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
  const hasAuthCookies = Boolean(
    cookies[AUTH_COOKIE_NAMES.ACCESS] || cookies[AUTH_COOKIE_NAMES.REFRESH],
  );

  if (!hasAuthCookies) {
    next();
    return;
  }

  const csrfCookie = cookies[AUTH_COOKIE_NAMES.CSRF];
  const csrfHeader = req.header('x-xsrf-token');

  if (!csrfCookie || !csrfHeader || !timingSafeEqualStrings(csrfCookie, csrfHeader)) {
    next(
      new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.CSRF_INVALID,
        message: 'CSRF token missing or invalid.',
      }),
    );
    return;
  }

  next();
}
