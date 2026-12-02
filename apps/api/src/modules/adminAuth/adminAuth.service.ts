import {
  ERROR_CODES,
  HTTP_STATUS,
  type AdminInvitationDto,
  type AdminSellerApplicationDto,
  type AdminUserSummaryDto,
  type InvitableStaffRole,
  type UserRole,
} from '@ecommerce/shared';
import { env } from '../../config/env.js';
import type { AuthenticatedContext } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { generateOpaqueToken, sha256Hex } from '../../utils/crypto.js';
import type { RequestMetadata } from '../auth/auth.service.js';
import { adminAuthRepository, type AdminAuthRepository } from './adminAuth.repository.js';

function mapAdminUser(
  user: Awaited<ReturnType<AdminAuthRepository['listUsers']>>['items'][number],
): AdminUserSummaryDto {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    status: user.status,
    suspensionReason: user.suspensionReason,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    phoneVerifiedAt: user.phoneVerifiedAt ? user.phoneVerifiedAt.toISOString() : null,
    mfaEnabled: user.mfaEnabled,
    roles: user.userRoles.map((ur) => ur.role.code as UserRole),
    activeSessionsCount: user._count.sessions,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

function mapAdminSellerApplication(
  app: Awaited<ReturnType<AdminAuthRepository['listSellerApplications']>>['items'][number],
): AdminSellerApplicationDto {
  return {
    id: app.id,
    userId: app.userId,
    applicantName: app.user.fullName,
    applicantEmail: app.user.email,
    applicantPhone: app.user.phone,
    businessName: app.businessName,
    contactPhone: app.contactPhone,
    businessEmail: app.businessEmail,
    businessDescription: app.businessDescription,
    taxId: app.taxId,
    status: app.status,
    reviewNotes: app.reviewNotes,
    reviewedAt: app.reviewedAt ? app.reviewedAt.toISOString() : null,
    createdAt: app.createdAt.toISOString(),
  };
}

function mapAdminInvitation(
  inv: Awaited<ReturnType<AdminAuthRepository['listAdminInvitations']>>['items'][number],
  inviteTokenPreview?: string,
): AdminInvitationDto {
  const isExpired = inv.status === 'PENDING' && inv.expiresAt.getTime() <= Date.now();
  return {
    id: inv.id,
    email: inv.email,
    roleCode: inv.roleCode as InvitableStaffRole,
    status: isExpired ? 'EXPIRED' : inv.status,
    invitedByEmail: inv.invitedBy?.email ?? null,
    expiresAt: inv.expiresAt.toISOString(),
    acceptedAt: inv.acceptedAt ? inv.acceptedAt.toISOString() : null,
    revokedAt: inv.revokedAt ? inv.revokedAt.toISOString() : null,
    createdAt: inv.createdAt.toISOString(),
    ...(inviteTokenPreview ? { inviteTokenPreview } : {}),
  };
}

export class AdminAuthService {
  constructor(private readonly repository: AdminAuthRepository = adminAuthRepository) {}

  public async listUsers(query: {
    page: number;
    limit: number;
    search?: string;
    status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
    role?: string;
  }) {
    const result = await this.repository.listUsers(query);
    return {
      items: result.items.map(mapAdminUser),
      total: result.total,
    };
  }

  public async suspendUser(
    actor: AuthenticatedContext,
    targetUserId: string,
    reason: string,
    meta: RequestMetadata,
  ): Promise<AdminUserSummaryDto> {
    if (actor.userId === targetUserId) {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.BAD_REQUEST,
        message: 'Administrators cannot suspend their own account.',
      });
    }

    const target = await this.repository.findUserWithRoles(targetUserId);
    if (!target) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'Target user not found.',
      });
    }

    const targetRoles = target.userRoles.map((ur) => ur.role.code as UserRole);
    if (targetRoles.includes('SUPER_ADMIN') && !actor.roles.includes('SUPER_ADMIN')) {
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.FORBIDDEN,
        message: 'Only a Super Administrator can suspend another Super Administrator.',
      });
    }

    const updated = await this.repository.suspendUserAndRevokeSessions({
      targetUserId,
      actorUserId: actor.userId,
      actorRole: actor.roles[0] ?? 'ADMIN',
      reason,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return mapAdminUser(updated);
  }

  public async reactivateUser(
    actor: AuthenticatedContext,
    targetUserId: string,
    note: string | undefined,
    meta: RequestMetadata,
  ): Promise<AdminUserSummaryDto> {
    const target = await this.repository.findUserWithRoles(targetUserId);
    if (!target) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'Target user not found.',
      });
    }

    const updated = await this.repository.reactivateUser({
      targetUserId,
      actorUserId: actor.userId,
      actorRole: actor.roles[0] ?? 'ADMIN',
      note,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return mapAdminUser(updated);
  }

  public async revokeUserSessions(
    actor: AuthenticatedContext,
    targetUserId: string,
    meta: RequestMetadata,
  ): Promise<{ revokedCount: number }> {
    const target = await this.repository.findUserWithRoles(targetUserId);
    if (!target) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'Target user not found.',
      });
    }

    const revokedCount = await this.repository.revokeAllSessionsForUser({
      targetUserId,
      actorUserId: actor.userId,
      actorRole: actor.roles[0] ?? 'ADMIN',
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return { revokedCount };
  }

  public async listSellerApplications(query: {
    page: number;
    limit: number;
    status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  }) {
    const result = await this.repository.listSellerApplications(query);
    return {
      items: result.items.map(mapAdminSellerApplication),
      total: result.total,
    };
  }

  public async reviewSellerApplication(
    actor: AuthenticatedContext,
    applicationId: string,
    input: { decision: 'APPROVED' | 'REJECTED'; reviewNotes?: string },
    meta: RequestMetadata,
  ): Promise<AdminSellerApplicationDto> {
    const existing = await this.repository.findSellerApplicationById(applicationId);
    if (!existing) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'Seller application not found.',
      });
    }

    const updated = await this.repository.reviewSellerApplication({
      applicationId,
      userId: existing.userId,
      decision: input.decision,
      reviewNotes: input.reviewNotes,
      reviewerUserId: actor.userId,
      actorRole: actor.roles[0] ?? 'ADMIN',
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return mapAdminSellerApplication(updated);
  }

  public async createAdminInvitation(
    actor: AuthenticatedContext,
    input: { email: string; roleCode: InvitableStaffRole; expiresInHours: number },
    meta: RequestMetadata,
  ): Promise<AdminInvitationDto> {
    if (input.roleCode === 'SUPER_ADMIN' && !actor.roles.includes('SUPER_ADMIN')) {
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.FORBIDDEN,
        message: 'Only a Super Administrator can invite another Super Administrator.',
      });
    }

    const rawToken = generateOpaqueToken(32);
    const expiresAt = new Date(Date.now() + input.expiresInHours * 60 * 60 * 1000);

    const invitation = await this.repository.createAdminInvitation({
      email: input.email,
      roleCode: input.roleCode,
      tokenHash: sha256Hex(rawToken),
      expiresAt,
      invitedByUserId: actor.userId,
      actorRole: actor.roles[0] ?? 'SUPER_ADMIN',
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return mapAdminInvitation(invitation, env.isProduction ? undefined : rawToken);
  }

  public async listAdminInvitations(page: number, limit: number) {
    const result = await this.repository.listAdminInvitations(page, limit);
    return {
      items: result.items.map((inv) => mapAdminInvitation(inv)),
      total: result.total,
    };
  }

  public async revokeAdminInvitation(
    actor: AuthenticatedContext,
    invitationId: string,
    meta: RequestMetadata,
  ): Promise<AdminInvitationDto> {
    const updated = await this.repository.revokeAdminInvitation({
      invitationId,
      actorUserId: actor.userId,
      actorRole: actor.roles[0] ?? 'SUPER_ADMIN',
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    if (!updated) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'Admin invitation not found.',
      });
    }

    return mapAdminInvitation(updated);
  }
}

export const adminAuthService = new AdminAuthService();
