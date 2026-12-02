import type {
  AuthSessionDto,
  AuthUserDto,
  SellerApplicationSummaryDto,
  UserRole,
} from '@ecommerce/shared';
import type { HydratedAuthUser } from './auth.repository.js';

export function mapSellerApplication(
  profile: HydratedAuthUser['sellerProfile'],
): SellerApplicationSummaryDto | null {
  if (!profile) return null;
  return {
    id: profile.id,
    businessName: profile.businessName,
    contactPhone: profile.contactPhone,
    businessEmail: profile.businessEmail,
    businessDescription: profile.businessDescription,
    taxId: profile.taxId,
    status: profile.status,
    reviewNotes: profile.reviewNotes,
    reviewedAt: profile.reviewedAt ? profile.reviewedAt.toISOString() : null,
    createdAt: profile.createdAt.toISOString(),
  };
}

export function mapAuthUser(user: HydratedAuthUser, requireAdminMfa = false): AuthUserDto {
  const roles = user.userRoles.map((ur) => ur.role.code as UserRole);
  const permissions = new Set<string>();
  for (const ur of user.userRoles) {
    for (const rp of ur.role.permissions) {
      permissions.add(rp.permission.code);
    }
  }

  const isPrivilegedAdmin = roles.includes('ADMIN') || roles.includes('SUPER_ADMIN');

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    phoneVerifiedAt: user.phoneVerifiedAt ? user.phoneVerifiedAt.toISOString() : null,
    mfaEnabled: user.mfaEnabled,
    mfaRequired: requireAdminMfa && isPrivilegedAdmin,
    roles,
    permissions: Array.from(permissions),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    sellerApplication: mapSellerApplication(user.sellerProfile),
  };
}

export function mapSession(
  session: {
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: Date;
    lastActiveAt: Date;
    expiresAt: Date;
  },
  currentSessionId: string,
): AuthSessionDto {
  return {
    id: session.id,
    userAgent: session.userAgent,
    ipAddress: session.ipAddress,
    createdAt: session.createdAt.toISOString(),
    lastActiveAt: session.lastActiveAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    isCurrent: session.id === currentSessionId,
  };
}
