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
import * as authController from './auth.controller.js';

export const authRouter = Router();

authRouter.get('/csrf', authController.getCsrfToken);

authRouter.post(
  '/register',
  authRegisterLimiter,
  validateRequest({ body: registerSchema }),
  authController.register,
);

authRouter.post(
  '/login',
  authLoginLimiter,
  validateRequest({ body: loginSchema }),
  authController.login,
);

authRouter.post(
  '/mfa/verify-login',
  authLoginLimiter,
  validateRequest({ body: mfaLoginVerifySchema }),
  authController.verifyMfaLogin,
);

authRouter.post('/refresh', authController.refresh);
authRouter.post('/logout', authenticate, authController.logout);
authRouter.post('/logout-all', authenticate, authController.logoutAll);

authRouter.post(
  '/verify-contact',
  authVerificationLimiter,
  validateRequest({ body: verifyContactSchema }),
  authController.verifyContact,
);

authRouter.post(
  '/resend-verification',
  authVerificationLimiter,
  validateRequest({ body: resendVerificationSchema }),
  authController.resendVerification,
);

authRouter.post(
  '/forgot-password',
  authResetLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  authController.forgotPassword,
);

authRouter.post(
  '/reset-password',
  authResetLimiter,
  validateRequest({ body: resetPasswordSchema }),
  authController.resetPassword,
);

authRouter.post(
  '/invitations/accept',
  authRegisterLimiter,
  validateRequest({ body: acceptAdminInvitationSchema }),
  authController.acceptAdminInvitation,
);

authRouter.get('/me', authenticate, authController.getMe);

authRouter.post(
  '/change-password',
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  authController.changePassword,
);

authRouter.get('/sessions', authenticate, authController.listSessions);
authRouter.delete(
  '/sessions/:id',
  authenticate,
  validateRequest({ params: idParamSchema }),
  authController.revokeSession,
);

authRouter.post('/mfa/setup', authenticate, authController.setupMfa);
authRouter.post(
  '/mfa/enable',
  authenticate,
  validateRequest({ body: mfaCodeSchema }),
  authController.enableMfa,
);
authRouter.post(
  '/mfa/disable',
  authenticate,
  validateRequest({ body: mfaDisableSchema }),
  authController.disableMfa,
);

authRouter.get(
  '/seller-application',
  authenticate,
  authController.getMySellerApplication,
);

authRouter.post(
  '/seller-application',
  authenticate,
  requirePermissions(PERMISSION_CODES.CUSTOMER_SELLER_APPLY),
  validateRequest({ body: sellerApplicationSchema }),
  authController.applyForSeller,
);
