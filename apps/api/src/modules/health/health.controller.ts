import type { Request, Response } from 'express';
import { ERROR_CODES, HTTP_STATUS } from '@ecommerce/shared';
import { sendSuccess } from '../../utils/apiResponse.js';
import { healthService } from './health.service.js';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const payload = await healthService.getHealthStatus();

  if (payload.database.status === 'down') {
    const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : 'unknown';
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
      success: false,
      error: {
        code: ERROR_CODES.DATABASE_UNAVAILABLE,
        message: 'Database connectivity check failed.',
      },
      data: payload,
      meta: {
        requestId,
        timestamp: new Date().toISOString(),
      },
    });
    return;
  }

  sendSuccess(res, payload, HTTP_STATUS.OK);
}
