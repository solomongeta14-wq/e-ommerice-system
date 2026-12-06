import type { Request, Response } from 'express';
import { HTTP_STATUS, type idParamSchema } from '@ecommerce/shared';
import type { z } from 'zod';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  AUTH_COOKIE_NAMES,
  clearAuthCookies,
  issueCsrfCookie,
  setAuthCookies,
} from '../../utils/cookies.js';
import { authService, type RequestMetadata } from './auth.service.js';

function getRequestMetadata(req: Request, res: Response): RequestMetadata {
  const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : 'unknown';
  const forwarded = req.header('x-forwarded-for');
  const ipAddress = forwarded
    ? (forwarded.split(',')[0]?.trim() ?? req.ip ?? null)
    : (req.ip ?? null);
  const userAgent = req.header('user-agent')?.slice(0, 250) ?? null;
  return { requestId, ipAddress, userAgent };
}

export async function getCsrfToken(_req: Request, res: Response): Promise<void> {
  const csrfToken = issueCsrfCookie(res);
  sendSuccess(res, { csrfToken }, HTTP_STATUS.OK);
}

export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.registerCustomer(req.body, getRequestMetadata(req, res));
  sendSuccess(res, result, HTTP_STATUS.CREATED);
}

export async function login(req: Request, res: Response): Promise<void> {
  const outcome = await authService.login(req.body, getRequestMetadata(req, res));
  if (outcome.tokens) {
    setAuthCookies(res, {
      accessToken: outcome.tokens.accessToken,
      refreshToken: outcome.tokens.refreshToken,
    });
  }
  sendSuccess(res, outcome.result, HTTP_STATUS.OK);
}

export async function verifyMfaLogin(req: Request, res: Response): Promise<void> {
  const tokens = await authService.verifyMfaLogin(req.body, getRequestMetadata(req, res));
  setAuthCookies(res, {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
  sendSuccess(res, { requiresMfa: false, user: tokens.user }, HTTP_STATUS.OK);
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
  const rawRefreshToken = cookies[AUTH_COOKIE_NAMES.REFRESH];
  const tokens = await authService.refreshSession(rawRefreshToken, getRequestMetadata(req, res));
  setAuthCookies(res, {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
  sendSuccess(res, { user: tokens.user }, HTTP_STATUS.OK);
}

export async function logout(req: Request, res: Response): Promise<void> {
  if (req.auth) {
    await authService.logout(req.auth.sessionId, req.auth.userId, getRequestMetadata(req, res));
  }
  clearAuthCookies(res);
  sendSuccess(res, { message: 'Signed out successfully.' }, HTTP_STATUS.OK);
}

export async function logoutAll(req: Request, res: Response): Promise<void> {
  if (req.auth) {
    await authService.logoutAll(req.auth.userId, getRequestMetadata(req, res));
  }
  clearAuthCookies(res);
  sendSuccess(res, { message: 'All active sessions have been revoked.' }, HTTP_STATUS.OK);
}

export async function verifyContact(req: Request, res: Response): Promise<void> {
  const user = await authService.verifyContact(req.body, getRequestMetadata(req, res));
  sendSuccess(res, { user, message: 'Contact verified successfully.' }, HTTP_STATUS.OK);
}

export async function resendVerification(req: Request, res: Response): Promise<void> {
  const result = await authService.resendVerification(req.body, getRequestMetadata(req, res));
  sendSuccess(res, result, HTTP_STATUS.OK);
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const result = await authService.forgotPassword(req.body, getRequestMetadata(req, res));
  sendSuccess(res, result, HTTP_STATUS.OK);
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  await authService.resetPassword(req.body, getRequestMetadata(req, res));
  clearAuthCookies(res);
  sendSuccess(
    res,
    { message: 'Password has been reset. Please sign in with your new password.' },
    HTTP_STATUS.OK,
  );
}

export async function getMe(req: Request, res: Response): Promise<void> {
  const user = await authService.getMe(req.auth!.userId);
  sendSuccess(res, { user }, HTTP_STATUS.OK);
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  await authService.changePassword(
    req.auth!.userId,
    req.auth!.sessionId,
    req.body,
    getRequestMetadata(req, res),
  );
  sendSuccess(
    res,
    { message: 'Password updated and other active sessions revoked.' },
    HTTP_STATUS.OK,
  );
}

export async function listSessions(req: Request, res: Response): Promise<void> {
  const sessions = await authService.listSessions(req.auth!.userId, req.auth!.sessionId);
  sendSuccess(res, { sessions }, HTTP_STATUS.OK);
}

export async function revokeSession(req: Request, res: Response): Promise<void> {
  const { id } = req.params as z.infer<typeof idParamSchema>;
  await authService.revokeOwnSession(req.auth!.userId, id, getRequestMetadata(req, res));
  sendSuccess(res, { message: 'Session revoked.' }, HTTP_STATUS.OK);
}

export async function setupMfa(req: Request, res: Response): Promise<void> {
  const setup = await authService.setupMfa(req.auth!.userId);
  sendSuccess(res, setup, HTTP_STATUS.OK);
}

export async function enableMfa(req: Request, res: Response): Promise<void> {
  const result = await authService.enableMfa(
    req.auth!.userId,
    req.body.code,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, result, HTTP_STATUS.OK);
}

export async function disableMfa(req: Request, res: Response): Promise<void> {
  const user = await authService.disableMfa(
    req.auth!.userId,
    req.body,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, { user }, HTTP_STATUS.OK);
}

export async function applyForSeller(req: Request, res: Response): Promise<void> {
  const application = await authService.applyForSeller(
    req.auth!.userId,
    req.body,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, { application }, HTTP_STATUS.CREATED);
}

export async function getMySellerApplication(req: Request, res: Response): Promise<void> {
  const application = await authService.getSellerApplication(req.auth!.userId);
  sendSuccess(res, { application }, HTTP_STATUS.OK);
}

export async function acceptAdminInvitation(req: Request, res: Response): Promise<void> {
  const tokens = await authService.acceptAdminInvitation(req.body, getRequestMetadata(req, res));
  setAuthCookies(res, {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
  sendSuccess(res, { user: tokens.user }, HTTP_STATUS.CREATED);
}
