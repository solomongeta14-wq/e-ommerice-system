import { z } from 'zod';
import { INVITABLE_STAFF_ROLES } from '../constants/roles.js';
import { paginationQuerySchema } from './common.js';

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Normalizes Ethiopian or international phone numbers into canonical E.164-like form.
 * Supports local 09XXXXXXXX / 07XXXXXXXX format as +2519XXXXXXXX / +2517XXXXXXXX.
 */
export function normalizePhone(value: string): string {
  const compact = value.replace(/[\s()-]/g, '');
  if (/^0[79]\d{8}$/.test(compact)) {
    return `+251${compact.slice(1)}`;
  }
  if (/^251[79]\d{8}$/.test(compact)) {
    return `+${compact}`;
  }
  return compact;
}

export const emailSchema = z
  .string()
  .trim()
  .email('Please provide a valid email address')
  .max(160, 'Email must not exceed 160 characters')
  .transform(normalizeEmail);

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine(
    (val) => /^\+[1-9]\d{7,14}$/.test(val),
    'Please provide a valid phone number (e.g., +251911223344 or 0911223344)',
  );

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/\d/, 'Password must include at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character');

const optionalEmailInput = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  emailSchema.optional(),
);

const optionalPhoneInput = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  phoneSchema.optional(),
);

/**
 * Public registration accepts customer details only; strict() rejects privilege escalation fields.
 */
export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(120, 'Full name must not exceed 120 characters'),
    email: optionalEmailInput,
    phone: optionalPhoneInput,
    password: strongPasswordSchema,
  })
  .strict()
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either an email address or a phone number is required',
    path: ['email'],
  });

export const loginSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .min(3, 'Email or phone number is required')
      .max(160, 'Identifier is too long'),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

export const mfaLoginVerifySchema = z
  .object({
    mfaChallengeToken: z.string().trim().min(10, 'MFA challenge token is required'),
    code: z
      .string()
      .trim()
      .min(6, 'Verification code must be at least 6 characters')
      .max(20, 'Verification code is too long'),
  })
  .strict();

export const verifyContactSchema = z
  .object({
    channel: z.enum(['EMAIL', 'PHONE']),
    token: z.string().trim().min(4, 'Verification token is required').max(128),
  })
  .strict();

export const resendVerificationSchema = z
  .object({
    channel: z.enum(['EMAIL', 'PHONE']),
    identifier: z.string().trim().min(3, 'Email or phone number is required').max(160),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    identifier: z.string().trim().min(3, 'Email or phone number is required').max(160),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, 'Reset token is invalid').max(256),
    newPassword: strongPasswordSchema,
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: strongPasswordSchema,
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must differ from current password',
    path: ['newPassword'],
  });

export const mfaCodeSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit authenticator code'),
  })
  .strict();

export const mfaDisableSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    code: z.string().trim().min(6, 'Authenticator or backup code is required').max(20),
  })
  .strict();

export const sellerApplicationSchema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(2, 'Business name must be at least 2 characters')
      .max(120, 'Business name must not exceed 120 characters'),
    contactPhone: phoneSchema,
    businessEmail: optionalEmailInput,
    businessDescription: z
      .string()
      .trim()
      .min(10, 'Describe your products and shop in at least 10 characters')
      .max(1000, 'Business description must not exceed 1000 characters'),
    taxId: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
      z.string().trim().max(64).optional(),
    ),
  })
  .strict();

export const reviewSellerApplicationSchema = z
  .object({
    decision: z.enum(['APPROVED', 'REJECTED']),
    reviewNotes: z.string().trim().max(500).optional(),
  })
  .strict();

export const createAdminInvitationSchema = z
  .object({
    email: emailSchema,
    roleCode: z.enum(INVITABLE_STAFF_ROLES),
    expiresInHours: z.coerce.number().int().min(1).max(168).default(48),
  })
  .strict();

export const acceptAdminInvitationSchema = z
  .object({
    token: z.string().trim().min(16, 'Invitation token is invalid').max(256),
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    phone: optionalPhoneInput,
    password: strongPasswordSchema,
  })
  .strict();

export const suspendUserSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(5, 'Please provide a suspension reason (at least 5 characters)')
      .max(500),
  })
  .strict();

export const reactivateUserSchema = z
  .object({
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']).optional(),
  role: z.string().trim().max(40).optional(),
});

export const adminSellerApplicationsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
});
