import type { InvitableStaffRole, UserRole } from '../constants/roles.js';

export type UserAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';

export type VerificationChannel = 'EMAIL' | 'PHONE';

export type SellerApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';

export interface SellerApplicationSummaryDto {
  id: string;
  businessName: string;
  contactPhone: string;
  businessEmail: string | null;
  businessDescription: string;
  taxId: string | null;
  status: SellerApplicationStatus;
  reviewNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AuthUserDto {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  status: UserAccountStatus;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  mfaEnabled: boolean;
  mfaRequired: boolean;
  roles: UserRole[];
  permissions: string[];
  lastLoginAt: string | null;
  createdAt: string;
  sellerApplication: SellerApplicationSummaryDto | null;
}

export interface AuthSessionDto {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface VerificationPreviewDto {
  channel: VerificationChannel;
  target: string;
  token: string;
  expiresAt: string;
}

export interface RegisterResultDto {
  user: AuthUserDto;
  verificationRequired: boolean;
  message: string;
  verificationPreview?: VerificationPreviewDto;
}

export type LoginResultDto =
  | {
      requiresMfa: false;
      user: AuthUserDto;
    }
  | {
      requiresMfa: true;
      mfaChallengeToken: string;
      methods: Array<'TOTP' | 'BACKUP_CODE'>;
      message: string;
    };

export interface MfaSetupDto {
  secret: string;
  otpauthUrl: string;
  issuer: string;
  accountName: string;
}

export interface MfaEnableResultDto {
  enabled: boolean;
  backupCodes: string[];
}

export interface AdminUserSummaryDto {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  status: UserAccountStatus;
  suspensionReason: string | null;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  mfaEnabled: boolean;
  roles: UserRole[];
  activeSessionsCount: number;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminSellerApplicationDto {
  id: string;
  userId: string;
  applicantName: string;
  applicantEmail: string | null;
  applicantPhone: string | null;
  businessName: string;
  contactPhone: string;
  businessEmail: string | null;
  businessDescription: string;
  taxId: string | null;
  status: SellerApplicationStatus;
  reviewNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AdminInvitationDto {
  id: string;
  email: string;
  roleCode: InvitableStaffRole;
  status: InvitationStatus;
  invitedByEmail: string | null;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  inviteTokenPreview?: string;
}
