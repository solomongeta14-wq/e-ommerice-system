import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES, HTTP_STATUS, type FieldErrorDetail } from '@ecommerce/shared';
import type { ZodTypeAny } from 'zod';
import { AppError } from './errorHandler.js';

export interface ValidationSchemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: FieldErrorDetail[] = [];

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({ field: `body.${issue.path.join('.')}`, message: issue.message });
        }
      } else {
        req.body = result.data;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({ field: `params.${issue.path.join('.')}`, message: issue.message });
        }
      } else {
        req.params = result.data as Request['params'];
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({ field: `query.${issue.path.join('.')}`, message: issue.message });
        }
      } else {
        req.query = result.data as Request['query'];
      }
    }

    if (details.length > 0) {
      next(
        new AppError({
          statusCode: HTTP_STATUS.BAD_REQUEST,
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'One or more request fields failed validation.',
          details,
        }),
      );
      return;
    }

    next();
  };
}
