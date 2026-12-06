import jwt from 'jsonwebtoken';
import { ERROR_CODES, HTTP_STATUS, type UserRole } from '@ecommerce/shared';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  tv: number;
  roles: UserRole[];
  purpose: 'access';
}

export interface MfaChallengePayload {
  sub: string;
  purpose: 'mfa_challenge';
}

export function signAccessToken(input: {
  userId: string;
  sessionId: string;
  tokenVersion: number;
  roles: UserRole[];
}): string {
  const payload: AccessTokenPayload = {
    sub: input.userId,
    sid: input.sessionId,
    tv: input.tokenVersion,
    roles: input.roles,
    purpose: 'access',
  };

  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: `${env.accessTokenTtlMinutes}m`,
    issuer: env.serviceName,
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret, {
      issuer: env.serviceName,
    }) as Partial<AccessTokenPayload>;

    if (
      !decoded ||
      decoded.purpose !== 'access' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.sid !== 'string' ||
      typeof decoded.tv !== 'number'
    ) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'Authentication token is invalid.',
      });
    }

    return decoded as AccessTokenPayload;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'Session access token has expired.',
      });
    }
    throw new AppError({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.INVALID_TOKEN,
      message: 'Authentication token is invalid.',
    });
  }
}

export function signMfaChallengeToken(userId: string): string {
  const payload: MfaChallengePayload = {
    sub: userId,
    purpose: 'mfa_challenge',
  };

  return jwt.sign(payload, env.jwtMfaSecret, {
    expiresIn: '5m',
    issuer: env.serviceName,
  });
}

export function verifyMfaChallengeToken(token: string): MfaChallengePayload {
  try {
    const decoded = jwt.verify(token, env.jwtMfaSecret, {
      issuer: env.serviceName,
    }) as Partial<MfaChallengePayload>;

    if (!decoded || decoded.purpose !== 'mfa_challenge' || typeof decoded.sub !== 'string') {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'MFA challenge token is invalid.',
      });
    }

    return decoded as MfaChallengePayload;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'MFA challenge has expired. Please sign in again.',
      });
    }
    throw new AppError({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.INVALID_TOKEN,
      message: 'MFA challenge token is invalid.',
    });
  }
}
