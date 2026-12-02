import type { Prisma, SellerApplicationStatus, UserStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export class AdminAuthRepository {
  public async listUsers(params: {
    page: number;
    limit: number;
    search?: string;
    status?: UserStatus;
    role?: string;
  }) {
    const skip = (params.page - 1) * params.limit;
    const where: Prisma.UserWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { fullName: { contains: params.search } },
              { email: { contains: params.search } },
              { phone: { contains: params.search } },
            ],
          }
        : {}),
      ...(params.role
        ? {
            userRoles: {
              some: {
                role: { code: params.role },
              },
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          userRoles: { include: { role: true } },
          _count: {
            select: {
              sessions: {
                where: { revokedAt: null, expiresAt: { gt: new Date() } },
              },
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  }

  public async findUserWithRoles(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: { include: { role: true } },
        _count: {
          select: {
            sessions: {
              where: { revokedAt: null, expiresAt: { gt: new Date() } },
            },
          },
        },
      },
    });
  }

  public async suspendUserAndRevokeSessions(input: {
    targetUserId: string;
    actorUserId: string;
    actorRole: string;
    reason: string;
    requestId: string;
    ipAddress: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: input.targetUserId },
        data: {
          status: 'SUSPENDED',
          suspensionReason: input.reason,
          suspendedAt: new Date(),
          suspendedByUserId: input.actorUserId,
          tokenVersion: { increment: 1 },
        },
        include: {
          userRoles: { include: { role: true } },
          _count: {
            select: {
              sessions: {
                where: { revokedAt: null, expiresAt: { gt: new Date() } },
              },
            },
          },
        },
      });

      await tx.userSession.updateMany({
        where: { userId: input.targetUserId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: 'ADMIN_USER_SUSPENDED' },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: input.actorUserId,
          actorRole: input.actorRole,
          action: 'ADMIN_USER_SUSPENDED',
          entityType: 'User',
          entityId: input.targetUserId,
          requestId: input.requestId,
          ipAddress: input.ipAddress,
          metadata: { reason: input.reason },
        },
      });

      return updated;
    });
  }

  public async reactivateUser(input: {
    targetUserId: string;
    actorUserId: string;
    actorRole: string;
    note?: string;
    requestId: string;
    ipAddress: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: input.targetUserId },
        data: {
          status: 'ACTIVE',
          suspensionReason: null,
          suspendedAt: null,
          suspendedByUserId: null,
        },
        include: {
          userRoles: { include: { role: true } },
          _count: {
            select: {
              sessions: {
                where: { revokedAt: null, expiresAt: { gt: new Date() } },
              },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: input.actorUserId,
          actorRole: input.actorRole,
          action: 'ADMIN_USER_REACTIVATED',
          entityType: 'User',
          entityId: input.targetUserId,
          requestId: input.requestId,
          ipAddress: input.ipAddress,
          metadata: input.note ? { note: input.note } : undefined,
        },
      });

      return updated;
    });
  }

  public async revokeAllSessionsForUser(input: {
    targetUserId: string;
    actorUserId: string;
    actorRole: string;
    requestId: string;
    ipAddress: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: input.targetUserId },
        data: { tokenVersion: { increment: 1 } },
      });

      const revoked = await tx.userSession.updateMany({
        where: { userId: input.targetUserId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: 'ADMIN_FORCE_REVOKED' },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: input.actorUserId,
          actorRole: input.actorRole,
          action: 'ADMIN_SESSIONS_REVOKED',
          entityType: 'User',
          entityId: input.targetUserId,
          requestId: input.requestId,
          ipAddress: input.ipAddress,
          metadata: { revokedCount: revoked.count },
        },
      });

      return revoked.count;
    });
  }

  public async listSellerApplications(params: {
    page: number;
    limit: number;
    status?: SellerApplicationStatus;
  }) {
    const skip = (params.page - 1) * params.limit;
    const where: Prisma.SellerProfileWhereInput = params.status ? { status: params.status } : {};

    const [items, total] = await Promise.all([
      prisma.sellerProfile.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
            },
          },
        },
      }),
      prisma.sellerProfile.count({ where }),
    ]);

    return { items, total };
  }

  public async findSellerApplicationById(applicationId: string) {
    return prisma.sellerProfile.findUnique({
      where: { id: applicationId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
      },
    });
  }

  public async reviewSellerApplication(input: {
    applicationId: string;
    userId: string;
    decision: 'APPROVED' | 'REJECTED';
    reviewNotes?: string;
    reviewerUserId: string;
    actorRole: string;
    requestId: string;
    ipAddress: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.sellerProfile.update({
        where: { id: input.applicationId },
        data: {
          status: input.decision,
          reviewNotes: input.reviewNotes ?? null,
          reviewedByUserId: input.reviewerUserId,
          reviewedAt: new Date(),
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      if (input.decision === 'APPROVED') {
        const sellerRole = await tx.role.findUnique({ where: { code: 'SELLER' } });
        if (!sellerRole) {
          throw new Error('SELLER role is not seeded.');
        }

        await tx.userRole.upsert({
          where: {
            userId_roleId: {
              userId: input.userId,
              roleId: sellerRole.id,
            },
          },
          update: {},
          create: {
            userId: input.userId,
            roleId: sellerRole.id,
            assignedByUserId: input.reviewerUserId,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorUserId: input.reviewerUserId,
          actorRole: input.actorRole,
          action:
            input.decision === 'APPROVED'
              ? 'ADMIN_SELLER_APPROVED'
              : 'ADMIN_SELLER_REJECTED',
          entityType: 'SellerProfile',
          entityId: input.applicationId,
          requestId: input.requestId,
          ipAddress: input.ipAddress,
          metadata: {
            applicantUserId: input.userId,
            reviewNotes: input.reviewNotes ?? null,
          },
        },
      });

      return updated;
    });
  }

  public async createAdminInvitation(input: {
    email: string;
    roleCode: string;
    tokenHash: string;
    expiresAt: Date;
    invitedByUserId: string;
    actorRole: string;
    requestId: string;
    ipAddress: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.adminInvitation.updateMany({
        where: { email: input.email, status: 'PENDING' },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });

      const invitation = await tx.adminInvitation.create({
        data: {
          email: input.email,
          roleCode: input.roleCode,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          invitedByUserId: input.invitedByUserId,
        },
        include: {
          invitedBy: { select: { email: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: input.invitedByUserId,
          actorRole: input.actorRole,
          action: 'ADMIN_INVITATION_CREATED',
          entityType: 'AdminInvitation',
          entityId: invitation.id,
          requestId: input.requestId,
          ipAddress: input.ipAddress,
          metadata: { email: input.email, roleCode: input.roleCode },
        },
      });

      return invitation;
    });
  }

  public async listAdminInvitations(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.adminInvitation.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          invitedBy: { select: { email: true } },
        },
      }),
      prisma.adminInvitation.count(),
    ]);
    return { items, total };
  }

  public async revokeAdminInvitation(input: {
    invitationId: string;
    actorUserId: string;
    actorRole: string;
    requestId: string;
    ipAddress: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.adminInvitation.findUnique({
        where: { id: input.invitationId },
      });
      if (!existing) return null;

      const updated = await tx.adminInvitation.update({
        where: { id: input.invitationId },
        data: { status: 'REVOKED', revokedAt: new Date() },
        include: { invitedBy: { select: { email: true } } },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: input.actorUserId,
          actorRole: input.actorRole,
          action: 'ADMIN_INVITATION_REVOKED',
          entityType: 'AdminInvitation',
          entityId: input.invitationId,
          requestId: input.requestId,
          ipAddress: input.ipAddress,
        },
      });

      return updated;
    });
  }
}

export const adminAuthRepository = new AdminAuthRepository();
