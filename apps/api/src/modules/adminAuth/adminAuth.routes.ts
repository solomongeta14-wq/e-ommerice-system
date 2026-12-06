import { Router } from 'express';
import {
  adminSellerApplicationsQuerySchema,
  adminUsersQuerySchema,
  createAdminInvitationSchema,
  idParamSchema,
  paginationQuerySchema,
  PERMISSION_CODES,
  reactivateUserSchema,
  reviewSellerApplicationSchema,
  suspendUserSchema,
} from '@ecommerce/shared';
import { authenticate, requirePermissions, requireRoles } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as adminAuthController from './adminAuth.controller.js';

export const adminAuthRouter = Router();

adminAuthRouter.use(authenticate);

adminAuthRouter.get(
  '/users',
  requireRoles('ADMIN', 'SUPER_ADMIN', 'SUPPORT_AGENT'),
  requirePermissions(PERMISSION_CODES.ADMIN_USERS_READ),
  validateRequest({ query: adminUsersQuerySchema }),
  asyncHandler(adminAuthController.listUsers),
);

adminAuthRouter.post(
  '/users/:id/suspend',
  requireRoles('ADMIN', 'SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_USERS_MANAGE),
  validateRequest({ params: idParamSchema, body: suspendUserSchema }),
  asyncHandler(adminAuthController.suspendUser),
);

adminAuthRouter.post(
  '/users/:id/reactivate',
  requireRoles('ADMIN', 'SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_USERS_MANAGE),
  validateRequest({ params: idParamSchema, body: reactivateUserSchema }),
  asyncHandler(adminAuthController.reactivateUser),
);

adminAuthRouter.post(
  '/users/:id/revoke-sessions',
  requireRoles('ADMIN', 'SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_USERS_MANAGE),
  validateRequest({ params: idParamSchema }),
  asyncHandler(adminAuthController.revokeUserSessions),
);

adminAuthRouter.get(
  '/seller-applications',
  requireRoles('ADMIN', 'SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_SELLERS_REVIEW),
  validateRequest({ query: adminSellerApplicationsQuerySchema }),
  asyncHandler(adminAuthController.listSellerApplications),
);

adminAuthRouter.post(
  '/seller-applications/:id/review',
  requireRoles('ADMIN', 'SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_SELLERS_REVIEW),
  validateRequest({ params: idParamSchema, body: reviewSellerApplicationSchema }),
  asyncHandler(adminAuthController.reviewSellerApplication),
);

adminAuthRouter.get(
  '/invitations',
  requireRoles('SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_INVITATIONS_MANAGE),
  validateRequest({ query: paginationQuerySchema }),
  asyncHandler(adminAuthController.listAdminInvitations),
);

adminAuthRouter.post(
  '/invitations',
  requireRoles('SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_INVITATIONS_MANAGE),
  validateRequest({ body: createAdminInvitationSchema }),
  asyncHandler(adminAuthController.createAdminInvitation),
);

adminAuthRouter.post(
  '/invitations/:id/revoke',
  requireRoles('SUPER_ADMIN'),
  requirePermissions(PERMISSION_CODES.ADMIN_INVITATIONS_MANAGE),
  validateRequest({ params: idParamSchema }),
  asyncHandler(adminAuthController.revokeAdminInvitation),
);
