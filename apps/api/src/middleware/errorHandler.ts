import type { NextFunction, Request, Response } from 'express';
import {
  ERROR_CODES,
  HTTP_STATUS,
  type ApiErrorResponse,
  type ErrorCode,
  type FieldErrorDetail,
} from '@ecommerce/shared';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export interface AppErrorOptions {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: FieldErrorDetail[];
  isOperational?: boolean;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: FieldErrorDetail[];
  public readonly isOperational: boolean;

  constructor(options: AppErrorOptions) {
    super(options.message);
    this.name = 'AppError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
    this.isOperational = options.isOperational ?? true;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError({
      statusCode: HTTP_STATUS.NOT_FOUND,
      code: ERROR_CODES.NOT_FOUND,
      message: `Route ${req.method} ${req.originalUrl} was not found.`,
    }),
  );
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : 'unknown';

  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const code = isAppError ? err.code : ERROR_CODES.INTERNAL_SERVER_ERROR;
  const message = isAppError
    ? err.message
    : env.isProduction
      ? 'An unexpected internal server error occurred.'
      : err instanceof Error
        ? err.message
        : 'An unexpected error occurred.';

  logger.error('Request failed', {
    requestId,
    method: req.method,
    path: req.originalUrl,
    statusCode,
    code,
    errorName: err instanceof Error ? err.name : 'UnknownError',
    ...(env.isProduction ? {} : { stack: err instanceof Error ? err.stack : undefined }),
  });

  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(isAppError && err.details ? { details: err.details } : {}),
    },
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
    },
  };

  res.status(statusCode).json(payload);
}
