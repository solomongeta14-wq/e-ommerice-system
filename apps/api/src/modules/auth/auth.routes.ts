import { Router } from 'express';
import {
  acceptAdminInvitationSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  idParamSchema,
  loginSchema,
  mfaCodeSchema,
  mfaDisableSchema,
  mfaLoginVerifySchema,
  PERMISSION_CODES,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  sellerApplicationSchema,
  verifyContactSchema,
} from '@ecommerce/shared';
import { authenticate, requirePermissions } from '../../middleware/auth.js';
import {
  authLoginLimiter,
  authRegisterLimiter,
  authResetLimiter,
  authVerificationLimiter,
} from '../../middleware/rateLimiters.js';
import { validateRequest } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as authController from './auth.controller.js';

export const authRouter = Router();

authRouter.get('/csrf', asyncHandler(authController.getCsrfToken));

authRouter.post(
  '/register',
  authRegisterLimiter,
  validateRequest({ body: registerSchema }),
  asyncHandler(authController.register),
);

authRouter.post(
  '/login',
  authLoginLimiter,
  validateRequest({ body: loginSchema }),
  asyncHandler(authController.login),
);

authRouter.post(
  '/mfa/verify-login',
  authLoginLimiter,
  validateRequest({ body: mfaLoginVerifySchema }),
  asyncHandler(authController.verifyMfaLogin),
);

authRouter.post('/refresh', asyncHandler(authController.refresh));
authRouter.post('/logout', authenticate, asyncHandler(authController.logout));
authRouter.post('/logout-all', authenticate, asyncHandler(authController.logoutAll));

authRouter.post(
  '/verify-contact',
  authVerificationLimiter,
  validateRequest({ body: verifyContactSchema }),
  asyncHandler(authController.verifyContact),
);

authRouter.post(
  '/resend-verification',
  authVerificationLimiter,
  validateRequest({ body: resendVerificationSchema }),
  asyncHandler(authController.resendVerification),
);

authRouter.post(
  '/forgot-password',
  authResetLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  asyncHandler(authController.forgotPassword),
);

authRouter.post(
  '/reset-password',
  authResetLimiter,
  validateRequest({ body: resetPasswordSchema }),
  asyncHandler(authController.resetPassword),
);

authRouter.post(
  '/invitations/accept',
  authRegisterLimiter,
  validateRequest({ body: acceptAdminInvitationSchema }),
  asyncHandler(authController.acceptAdminInvitation),
);

authRouter.get('/me', authenticate, asyncHandler(authController.getMe));

authRouter.post(
  '/change-password',
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  asyncHandler(authController.changePassword),
);

authRouter.get('/sessions', authenticate, asyncHandler(authController.listSessions));
authRouter.delete(
  '/sessions/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  asyncHandler(authController.revokeSession),
);

authRouter.post('/mfa/setup', authenticate, asyncHandler(authController.setupMfa));
authRouter.post(
  '/mfa/enable',
  authenticate,
  validateRequest({ body: mfaCodeSchema }),
  asyncHandler(authController.enableMfa),
);
authRouter.post(
  '/mfa/disable',
  authenticate,
  validateRequest({ body: mfaDisableSchema }),
  asyncHandler(authController.disableMfa),
);

authRouter.get(
  '/seller-application',
  authenticate,
  asyncHandler(authController.getMySellerApplication),
);

authRouter.post(
  '/seller-application',
  authenticate,
  requirePermissions(PERMISSION_CODES.CUSTOMER_SELLER_APPLY),
  validateRequest({ body: sellerApplicationSchema }),
  asyncHandler(authController.applyForSeller),
);
