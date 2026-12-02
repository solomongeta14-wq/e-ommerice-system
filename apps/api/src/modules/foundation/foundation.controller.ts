import type { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS, paginationQuerySchema } from '@ecommerce/shared';
import { buildPaginationMeta, sendSuccess } from '../../utils/apiResponse.js';
import { foundationService } from './foundation.service.js';

export async function getFoundationOverview(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const overview = await foundationService.getOverview();
    sendSuccess(res, overview, HTTP_STATUS.OK);
  } catch (error) {
    next(error);
  }
}

export async function listFoundationModules(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { page, limit } = paginationQuerySchema.parse(req.query);
    const { items, total } = await foundationService.listModules(page, limit);
    sendSuccess(res, items, HTTP_STATUS.OK, buildPaginationMeta(page, limit, total));
  } catch (error) {
    next(error);
  }
}
