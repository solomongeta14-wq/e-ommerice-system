import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { ERROR_CODES, HTTP_STATUS } from '@ecommerce/shared';
import { env } from '../config/env.js';

export function createAuthRateLimiter(options?: {
  windowMs?: number;
  max?: number;
  message?: string;
}): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options?.windowMs ?? env.authRateLimitWindowMs,
    max: options?.max ?? env.authRateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : 'unknown';
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        error: {
          code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
          message:
            options?.message ?? 'Too many authentication attempts. Please try again later.',
        },
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      });
    },
  });
}

export const authLoginLimiter = createAuthRateLimiter({
  message: 'Too many sign-in attempts. Please wait before trying again.',
});

export const authRegisterLimiter = createAuthRateLimiter({
  message: 'Too many registration attempts. Please try again later.',
});

export const authResetLimiter = createAuthRateLimiter({
  message: 'Too many password recovery attempts. Please try again later.',
});

export const authVerificationLimiter = createAuthRateLimiter({
  message: 'Too many verification attempts. Please try again later.',
});
