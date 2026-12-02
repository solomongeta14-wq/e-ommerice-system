import type { Response } from 'express';
import type { ApiSuccessResponse, PaginationMeta } from '@ecommerce/shared';

export function buildPaginationMeta(
  page: number,
  limit: number,
  totalItems: number,
): PaginationMeta {
  return {
    page,
    limit,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / limit)),
  };
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  pagination?: PaginationMeta,
): Response<ApiSuccessResponse<T>> {
  const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : 'unknown';

  const body: ApiSuccessResponse<T> = {
    success: true,
    data,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
      ...(pagination ? { pagination } : {}),
    },
  };

  return res.status(statusCode).json(body);
}
