import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES, HTTP_STATUS, type UserRole } from '@ecommerce/shared';
import { AppError } from './errorHandler.js';
import { authRepository } from '../modules/auth/auth.repository.js';
import { AUTH_COOKIE_NAMES } from '../utils/cookies.js';
import { verifyAccessToken } from '../utils/jwt.js';

export interface AuthenticatedContext {
  userId: string;
  sessionId: string;
  roles: UserRole[];
  permissions: string[];
  emailVerifiedAt: Date | null;
  phoneVerifiedAt: Date | null;
  mfaEnabled: boolean;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthenticatedContext;
  }
}

function extractAccessToken(req: Request): string | null {
  const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
  if (cookies[AUTH_COOKIE_NAMES.ACCESS]) {
    return cookies[AUTH_COOKIE_NAMES.ACCESS] ?? null;
  }

  const authHeader = req.header('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim() || null;
  }

  return null;
}

/**
 * Verifies the short-lived JWT, ensures the backing DB session is active,
 * and validates live account status and tokenVersion against MySQL.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Authentication is required to access this resource.',
      });
    }

    const payload = verifyAccessToken(token);
    const authRecord = await authRepository.findAuthContextByUserAndSession(
      payload.sub,
      payload.sid,
    );

    if (!authRecord || !authRecord.session) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.SESSION_REVOKED,
        message: 'Session is invalid or has been revoked.',
      });
    }

    if (authRecord.session.revokedAt || authRecord.session.expiresAt.getTime() <= Date.now()) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.SESSION_REVOKED,
        message: 'Session has expired or was revoked.',
      });
    }

    if (authRecord.user.status === 'SUSPENDED') {
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.ACCOUNT_SUSPENDED,
        message: 'This account has been suspended.',
      });
    }

    if (authRecord.user.tokenVersion !== payload.tv) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.SESSION_REVOKED,
        message: 'Session credentials are no longer valid. Please sign in again.',
      });
    }

    const roles = authRecord.user.userRoles.map((ur) => ur.role.code as UserRole);
    const permissionSet = new Set<string>();
    for (const ur of authRecord.user.userRoles) {
      for (const rp of ur.role.permissions) {
        permissionSet.add(rp.permission.code);
      }
    }

    req.auth = {
      userId: authRecord.user.id,
      sessionId: authRecord.session.id,
      roles,
      permissions: Array.from(permissionSet),
      emailVerifiedAt: authRecord.user.emailVerifiedAt,
      phoneVerifiedAt: authRecord.user.phoneVerifiedAt,
      mfaEnabled: authRecord.user.mfaEnabled,
      status: authRecord.user.status,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(
        new AppError({
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'Authentication is required.',
        }),
      );
      return;
    }

    const hasRole = req.auth.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      next(
        new AppError({
          statusCode: HTTP_STATUS.FORBIDDEN,
          code: ERROR_CODES.FORBIDDEN,
          message: 'You do not have the required role to perform this action.',
        }),
      );
      return;
    }

    next();
  };
}

export function requirePermissions(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(
        new AppError({
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'Authentication is required.',
        }),
      );
      return;
    }

    const hasAll = requiredPermissions.every((perm) => req.auth?.permissions.includes(perm));
    if (!hasAll) {
      next(
        new AppError({
          statusCode: HTTP_STATUS.FORBIDDEN,
          code: ERROR_CODES.FORBIDDEN,
          message: 'Insufficient permissions for this operation.',
        }),
      );
      return;
    }

    next();
  };
}
