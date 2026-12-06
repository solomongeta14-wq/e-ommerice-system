import type { Request, Response } from 'express';
import {
  HTTP_STATUS,
  type adminSellerApplicationsQuerySchema,
  type adminUsersQuerySchema,
  type idParamSchema,
  type paginationQuerySchema,
} from '@ecommerce/shared';
import type { z } from 'zod';
import { buildPaginationMeta, sendSuccess } from '../../utils/apiResponse.js';
import type { RequestMetadata } from '../auth/auth.service.js';
import { adminAuthService } from './adminAuth.service.js';

function getRequestMetadata(req: Request, res: Response): RequestMetadata {
  const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : 'unknown';
  const forwarded = req.header('x-forwarded-for');
  const ipAddress = forwarded
    ? (forwarded.split(',')[0]?.trim() ?? req.ip ?? null)
    : (req.ip ?? null);
  const userAgent = req.header('user-agent')?.slice(0, 250) ?? null;
  return { requestId, ipAddress, userAgent };
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as z.infer<typeof adminUsersQuerySchema>;
  const result = await adminAuthService.listUsers(query);
  sendSuccess(
    res,
    result.items,
    HTTP_STATUS.OK,
    buildPaginationMeta(query.page, query.limit, result.total),
  );
}

export async function suspendUser(req: Request, res: Response): Promise<void> {
  const { id } = req.params as z.infer<typeof idParamSchema>;
  const user = await adminAuthService.suspendUser(
    req.auth!,
    id,
    req.body.reason,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, { user }, HTTP_STATUS.OK);
}

export async function reactivateUser(req: Request, res: Response): Promise<void> {
  const { id } = req.params as z.infer<typeof idParamSchema>;
  const user = await adminAuthService.reactivateUser(
    req.auth!,
    id,
    req.body.note,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, { user }, HTTP_STATUS.OK);
}

export async function revokeUserSessions(req: Request, res: Response): Promise<void> {
  const { id } = req.params as z.infer<typeof idParamSchema>;
  const result = await adminAuthService.revokeUserSessions(
    req.auth!,
    id,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, result, HTTP_STATUS.OK);
}

export async function listSellerApplications(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as z.infer<typeof adminSellerApplicationsQuerySchema>;
  const result = await adminAuthService.listSellerApplications(query);
  sendSuccess(
    res,
    result.items,
    HTTP_STATUS.OK,
    buildPaginationMeta(query.page, query.limit, result.total),
  );
}

export async function reviewSellerApplication(req: Request, res: Response): Promise<void> {
  const { id } = req.params as z.infer<typeof idParamSchema>;
  const application = await adminAuthService.reviewSellerApplication(
    req.auth!,
    id,
    req.body,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, { application }, HTTP_STATUS.OK);
}

export async function createAdminInvitation(req: Request, res: Response): Promise<void> {
  const invitation = await adminAuthService.createAdminInvitation(
    req.auth!,
    req.body,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, { invitation }, HTTP_STATUS.CREATED);
}

export async function listAdminInvitations(req: Request, res: Response): Promise<void> {
  const { page, limit } = req.query as unknown as z.infer<typeof paginationQuerySchema>;
  const result = await adminAuthService.listAdminInvitations(page, limit);
  sendSuccess(res, result.items, HTTP_STATUS.OK, buildPaginationMeta(page, limit, result.total));
}

export async function revokeAdminInvitation(req: Request, res: Response): Promise<void> {
  const { id } = req.params as z.infer<typeof idParamSchema>;
  const invitation = await adminAuthService.revokeAdminInvitation(
    req.auth!,
    id,
    getRequestMetadata(req, res),
  );
  sendSuccess(res, { invitation }, HTTP_STATUS.OK);
}
