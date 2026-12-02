import { Prisma, type UserStatus, type VerificationChannel } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

const USER_AUTH_INCLUDE = {
  userRoles: {
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  },
  sellerProfile: true,
} satisfies Prisma.UserInclude;

export type HydratedAuthUser = Prisma.UserGetPayload<{
  include: typeof USER_AUTH_INCLUDE;
}>;

export interface AuditEntryInput {
  actorUserId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  requestId?: string | null;
  ipAddress?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export class AuthRepository {
  public async getSecuritySettingBoolean(key: string, defaultValue: boolean): Promise<boolean> {
    const setting = await prisma.platformSetting.findUnique({ where: { key } });
    if (!setting) return defaultValue;
    return setting.value.toLowerCase() === 'true';
  }

  public async findAuthContextByUserAndSession(userId: string, sessionId: string) {
    const [user, session] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: USER_AUTH_INCLUDE,
      }),
      prisma.userSession.findUnique({
        where: { id: sessionId },
      }),
    ]);

    if (!user) return null;
    return { user, session };
  }

  public async findUserById(userId: string): Promise<HydratedAuthUser | null> {
    return prisma.user.findUnique({
      where: { id: userId },
      include: USER_AUTH_INCLUDE,
    });
  }

  public async findUserByIdentifier(identifier: {
    email?: string;
    phone?: string;
  }): Promise<HydratedAuthUser | null> {
    const orFilters: Prisma.UserWhereInput[] = [];
    if (identifier.email) orFilters.push({ email: identifier.email });
    if (identifier.phone) orFilters.push({ phone: identifier.phone });
    if (orFilters.length === 0) return null;

    return prisma.user.findFirst({
      where: { OR: orFilters },
      include: USER_AUTH_INCLUDE,
    });
  }

  public async createCustomerUser(input: {
    fullName: string;
    email?: string;
    phone?: string;
    passwordHash: string;
    verification?: {
      channel: VerificationChannel;
      target: string;
      tokenHash: string;
      expiresAt: Date;
    };
    audit: AuditEntryInput;
  }): Promise<HydratedAuthUser> {
    return prisma.$transaction(async (tx) => {
      const customerRole = await tx.role.findUnique({ where: { code: 'CUSTOMER' } });
      if (!customerRole) {
        throw new Error('Required CUSTOMER role is not seeded in the database.');
      }

      const created = await tx.user.create({
        data: {
          fullName: input.fullName,
          email: input.email ?? null,
          phone: input.phone ?? null,
          passwordHash: input.passwordHash,
          status: 'ACTIVE',
          customerProfile: {
            create: { preferredLocale: 'en' },
          },
          userRoles: {
            create: {
              roleId: customerRole.id,
            },
          },
          ...(input.verification
            ? {
                verifications: {
                  create: {
                    channel: input.verification.channel,
                    target: input.verification.target,
                    tokenHash: input.verification.tokenHash,
                    expiresAt: input.verification.expiresAt,
                  },
                },
              }
            : {}),
        },
        include: USER_AUTH_INCLUDE,
      });

      await tx.auditLog.create({
        data: {
          actorUserId: created.id,
          actorRole: 'CUSTOMER',
          action: input.audit.action,
          entityType: input.audit.entityType,
          entityId: created.id,
          requestId: input.audit.requestId ?? null,
          ipAddress: input.audit.ipAddress ?? null,
          metadata: input.audit.metadata,
        },
      });

      return created;
    });
  }

  public async createSessionAndTouchLogin(input: {
    userId: string;
    refreshTokenHash: string;
    tokenFamilyId: string;
    userAgent: string | null;
    ipAddress: string | null;
    expiresAt: Date;
  }) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.userSession.create({
        data: {
          userId: input.userId,
          refreshTokenHash: input.refreshTokenHash,
          tokenFamilyId: input.tokenFamilyId,
          userAgent: input.userAgent,
          ipAddress: input.ipAddress,
          expiresAt: input.expiresAt,
        },
      });

      await tx.user.update({
        where: { id: input.userId },
        data: { lastLoginAt: new Date() },
      });

      return session;
    });
  }

  public async findSessionByRefreshHash(refreshTokenHash: string) {
    return prisma.userSession.findUnique({
      where: { refreshTokenHash },
      include: {
        user: {
          include: USER_AUTH_INCLUDE,
        },
      },
    });
  }

  public async rotateSession(input: {
    oldSessionId: string;
    userId: string;
    tokenFamilyId: string;
    newRefreshTokenHash: string;
    userAgent: string | null;
    ipAddress: string | null;
    expiresAt: Date;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.userSession.update({
        where: { id: input.oldSessionId },
        data: {
          revokedAt: new Date(),
          revokedReason: 'ROTATED',
        },
      });

      return tx.userSession.create({
        data: {
          userId: input.userId,
          refreshTokenHash: input.newRefreshTokenHash,
          tokenFamilyId: input.tokenFamilyId,
          userAgent: input.userAgent,
          ipAddress: input.ipAddress,
          expiresAt: input.expiresAt,
        },
      });
    });
  }

  public async revokeSessionFamily(tokenFamilyId: string, reason: string): Promise<void> {
    await prisma.userSession.updateMany({
      where: { tokenFamilyId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  public async revokeSessionById(sessionId: string, userId: string, reason: string) {
    return prisma.userSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: reason },
    });
  }

  public async revokeAllUserSessions(userId: string, reason: string, exceptSessionId?: string) {
    return prisma.userSession.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
  }

  public async listUserActiveSessions(userId: string) {
    return prisma.userSession.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActiveAt: 'desc' },
    });
  }

  public async replaceVerificationToken(input: {
    userId: string;
    channel: VerificationChannel;
    target: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.contactVerificationToken.updateMany({
        where: { userId: input.userId, channel: input.channel, usedAt: null },
        data: { usedAt: new Date() },
      });

      await tx.contactVerificationToken.create({
        data: {
          userId: input.userId,
          channel: input.channel,
          target: input.target,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
      });
    });
  }

  public async consumeVerificationToken(input: {
    channel: VerificationChannel;
    tokenHash: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const record = await tx.contactVerificationToken.findUnique({
        where: { tokenHash: input.tokenHash },
      });
      if (!record || record.channel !== input.channel) {
        return { status: 'INVALID' as const };
      }
      if (record.usedAt) {
        return { status: 'USED' as const };
      }
      if (record.expiresAt.getTime() <= Date.now()) {
        return { status: 'EXPIRED' as const };
      }

      await tx.contactVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });

      const updatedUser = await tx.user.update({
        where: { id: record.userId },
        data:
          input.channel === 'EMAIL'
            ? { emailVerifiedAt: new Date(), status: 'ACTIVE' }
            : { phoneVerifiedAt: new Date(), status: 'ACTIVE' },
        include: USER_AUTH_INCLUDE,
      });

      return { status: 'VERIFIED' as const, user: updatedUser };
    });
  }

  public async createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    requestedIp: string | null;
  }): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: input.userId, usedAt: null },
        data: { usedAt: new Date() },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          requestedIp: input.requestedIp,
        },
      });
    });
  }

  public async consumePasswordResetToken(input: {
    tokenHash: string;
    newPasswordHash: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash: input.tokenHash },
      });
      if (!record) return { status: 'INVALID' as const };
      if (record.usedAt) return { status: 'USED' as const };
      if (record.expiresAt.getTime() <= Date.now()) return { status: 'EXPIRED' as const };

      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });

      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash: input.newPasswordHash,
          tokenVersion: { increment: 1 },
        },
      });

      await tx.userSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: 'PASSWORD_RESET' },
      });

      return { status: 'RESET' as const, userId: record.userId };
    });
  }

  public async updatePasswordAndRevokeOtherSessions(input: {
    userId: string;
    newPasswordHash: string;
    keepSessionId: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: input.userId },
        data: {
          passwordHash: input.newPasswordHash,
        },
      });

      await tx.userSession.updateMany({
        where: {
          userId: input.userId,
          revokedAt: null,
          id: { not: input.keepSessionId },
        },
        data: {
          revokedAt: new Date(),
          revokedReason: 'PASSWORD_CHANGED',
        },
      });

      return updated;
    });
  }

  public async saveMfaSecretDraft(userId: string, encryptedSecret: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { mfaSecretEncrypted: encryptedSecret },
    });
  }

  public async enableMfa(userId: string, hashedBackupCodes: string[]) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        mfaEnabled: true,
        mfaBackupCodesHash: hashedBackupCodes,
      },
      include: USER_AUTH_INCLUDE,
    });
  }

  public async updateMfaBackupCodes(userId: string, hashedBackupCodes: string[]) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        mfaBackupCodesHash: hashedBackupCodes,
      },
    });
  }

  public async disableMfa(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        mfaEnabled: false,
        mfaSecretEncrypted: null,
        mfaBackupCodesHash: Prisma.JsonNull,
      },
      include: USER_AUTH_INCLUDE,
    });
  }

  public async upsertSellerApplication(input: {
    userId: string;
    businessName: string;
    contactPhone: string;
    businessEmail?: string;
    businessDescription: string;
    taxId?: string;
  }) {
    return prisma.sellerProfile.upsert({
      where: { userId: input.userId },
      update: {
        businessName: input.businessName,
        contactPhone: input.contactPhone,
        businessEmail: input.businessEmail ?? null,
        businessDescription: input.businessDescription,
        taxId: input.taxId ?? null,
        status: 'PENDING',
        reviewNotes: null,
        reviewedAt: null,
        reviewedByUserId: null,
      },
      create: {
        userId: input.userId,
        businessName: input.businessName,
        contactPhone: input.contactPhone,
        businessEmail: input.businessEmail ?? null,
        businessDescription: input.businessDescription,
        taxId: input.taxId ?? null,
        status: 'PENDING',
      },
    });
  }

  public async findSellerApplicationByUserId(userId: string) {
    return prisma.sellerProfile.findUnique({ where: { userId } });
  }

  public async acceptAdminInvitation(input: {
    tokenHash: string;
    fullName: string;
    phone?: string;
    passwordHash: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const invitation = await tx.adminInvitation.findUnique({
        where: { tokenHash: input.tokenHash },
      });
      if (!invitation) return { status: 'INVALID' as const };
      if (invitation.status === 'REVOKED') return { status: 'REVOKED' as const };
      if (invitation.status === 'ACCEPTED' || invitation.acceptedAt) {
        return { status: 'USED' as const };
      }
      if (invitation.expiresAt.getTime() <= Date.now()) {
        return { status: 'EXPIRED' as const };
      }

      const existing = await tx.user.findUnique({ where: { email: invitation.email } });
      if (existing) {
        return { status: 'EMAIL_EXISTS' as const };
      }

      const role = await tx.role.findUnique({ where: { code: invitation.roleCode } });
      if (!role) {
        throw new Error(`Invited role ${invitation.roleCode} not found.`);
      }

      const createdUser = await tx.user.create({
        data: {
          fullName: input.fullName,
          email: invitation.email,
          phone: input.phone ?? null,
          passwordHash: input.passwordHash,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          userRoles: {
            create: {
              roleId: role.id,
              assignedByUserId: invitation.invitedByUserId,
            },
          },
        },
        include: USER_AUTH_INCLUDE,
      });

      await tx.adminInvitation.update({
        where: { id: invitation.id },
        data: {
          status: 'ACCEPTED',
          acceptedAt: new Date(),
          acceptedByUserId: createdUser.id,
        },
      });

      return { status: 'ACCEPTED' as const, user: createdUser, roleCode: invitation.roleCode };
    });
  }

  public async createAuditLog(entry: AuditEntryInput): Promise<void> {
    await prisma.auditLog.create({
      data: {
        actorUserId: entry.actorUserId ?? null,
        actorRole: entry.actorRole ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        requestId: entry.requestId ?? null,
        ipAddress: entry.ipAddress ?? null,
        metadata: entry.metadata,
      },
    });
  }

  public async updateUserStatus(userId: string, status: UserStatus) {
    return prisma.user.update({ where: { id: userId }, data: { status } });
  }
}

export const authRepository = new AuthRepository();
