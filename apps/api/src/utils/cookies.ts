import type { CookieOptions, Response } from 'express';
import { env } from '../config/env.js';
import { generateOpaqueToken } from './crypto.js';

export const AUTH_COOKIE_NAMES = {
  ACCESS: 'ecom_access',
  REFRESH: 'ecom_refresh',
  CSRF: 'XSRF-TOKEN',
} as const;

function baseCookieOptions(): CookieOptions {
  return {
    sameSite: 'lax',
    secure: env.cookieSecure,
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
}

export function issueCsrfCookie(res: Response): string {
  const csrfToken = generateOpaqueToken(24);
  res.cookie(AUTH_COOKIE_NAMES.CSRF, csrfToken, {
    ...baseCookieOptions(),
    httpOnly: false,
    path: '/',
    maxAge: env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
  });
  return csrfToken;
}

export function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; refreshToken: string },
): string {
  res.cookie(AUTH_COOKIE_NAMES.ACCESS, tokens.accessToken, {
    ...baseCookieOptions(),
    httpOnly: true,
    path: '/',
    maxAge: env.accessTokenTtlMinutes * 60 * 1000,
  });

  res.cookie(AUTH_COOKIE_NAMES.REFRESH, tokens.refreshToken, {
    ...baseCookieOptions(),
    httpOnly: true,
    path: `${env.apiPrefix}/auth`,
    maxAge: env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
  });

  return issueCsrfCookie(res);
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAMES.ACCESS, {
    ...baseCookieOptions(),
    httpOnly: true,
    path: '/',
  });
  res.clearCookie(AUTH_COOKIE_NAMES.REFRESH, {
    ...baseCookieOptions(),
    httpOnly: true,
    path: `${env.apiPrefix}/auth`,
  });
  res.clearCookie(AUTH_COOKIE_NAMES.CSRF, {
    ...baseCookieOptions(),
    httpOnly: false,
    path: '/',
  });
}
