import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UserRole } from '@ecommerce/shared';
import { createApp } from '../../app.js';
import { signAccessToken } from '../../utils/jwt.js';
import { authRepository, type HydratedAuthUser } from '../auth/auth.repository.js';
import { adminAuthRepository } from './adminAuth.repository.js';

function makeRoleUser(roleCode: UserRole, permissions: string[]): HydratedAuthUser {
  const now = new Date();
  const userId = `user_${roleCode.toLowerCase()}`;
  return {
    id: userId,
    fullName: `${roleCode} User`,
    email: `${roleCode.toLowerCase()}@example.com`,
    phone: null,
    passwordHash: 'hash',
    status: 'ACTIVE',
    suspensionReason: null,
    suspendedAt: null,
    suspendedByUserId: null,
    emailVerifiedAt: now,
    phoneVerifiedAt: null,
    mfaEnabled: true,
    mfaSecretEncrypted: null,
    mfaBackupCodesHash: null,
    tokenVersion: 1,
    lastLoginAt: now,
    createdAt: now,
    updatedAt: now,
    sellerProfile: null,
    userRoles: [
      {
        userId,
        roleId: `role_${roleCode}`,
        assignedByUserId: null,
        assignedAt: now,
        role: {
          id: `role_${roleCode}`,
          code: roleCode,
          name: roleCode,
          description: roleCode,
          isSystem: true,
          createdAt: now,
          updatedAt: now,
          permissions: permissions.map((code, idx) => ({
            roleId: `role_${roleCode}`,
            permissionId: `perm_${idx}`,
            grantedAt: now,
            permission: {
              id: `perm_${idx}`,
              code,
              module: 'auth',
              description: code,
              createdAt: now,
            },
          })),
        },
      },
    ],
  };
}

function mockAuthenticatedUser(user: HydratedAuthUser) {
  vi.spyOn(authRepository, 'findAuthContextByUserAndSession').mockResolvedValueOnce({
    user,
    session: {
      id: 'sess_admin_1',
      userId: user.id,
      refreshTokenHash: 'h',
      tokenFamilyId: 'fam_admin',
      userAgent: null,
      ipAddress: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      lastActiveAt: new Date(),
      revokedAt: null,
      revokedReason: null,
      createdAt: new Date(),
    },
  });

  return signAccessToken({
    userId: user.id,
    sessionId: 'sess_admin_1',
    tokenVersion: user.tokenVersion,
    roles: user.userRoles.map((ur) => ur.role.code as UserRole),
  });
}

describe('Module 02 /api/v1/admin RBAC governance routes', () => {
  const app = createApp();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated requests to /api/v1/admin/users with 401', async () => {
    const res = await request(app).get('/api/v1/admin/users');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('denies CUSTOMER access to /api/v1/admin/users with 403 FORBIDDEN', async () => {
    const customer = makeRoleUser('CUSTOMER', ['customer.profile.manage']);
    const token = mockAuthenticatedUser(customer);

    const res = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows SUPPORT_AGENT to list users but forbids suspending users', async () => {
    const support = makeRoleUser('SUPPORT_AGENT', ['admin.users.read', 'support.ticket.manage']);
    const token = mockAuthenticatedUser(support);

    vi.spyOn(adminAuthRepository, 'listUsers').mockResolvedValueOnce({ items: [], total: 0 });

    const listRes = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);

    const token2 = mockAuthenticatedUser(support);
    const suspendRes = await request(app)
      .post('/api/v1/admin/users/user_target/suspend')
      .set('Authorization', `Bearer ${token2}`)
      .send({ reason: 'Fraudulent activity' });
    expect(suspendRes.status).toBe(403);
    expect(suspendRes.body.error.code).toBe('FORBIDDEN');
  });

  it('allows ADMIN to approve seller applications but forbids invitations (SUPER_ADMIN only)', async () => {
    const admin = makeRoleUser('ADMIN', [
      'admin.users.read',
      'admin.users.manage',
      'admin.sellers.review',
    ]);
    const token = mockAuthenticatedUser(admin);

    vi.spyOn(adminAuthRepository, 'findSellerApplicationById').mockResolvedValueOnce({
      id: 'app_1',
      userId: 'user_cust_1',
      businessName: 'Sheger Goods',
      contactPhone: '+251911000111',
      businessEmail: 'sheger@example.com',
      businessDescription: 'Quality local goods.',
      taxId: null,
      status: 'PENDING',
      reviewedByUserId: null,
      reviewNotes: null,
      reviewedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      user: {
        id: 'user_cust_1',
        fullName: 'Abebe',
        email: 'abebe@example.com',
        phone: '+251911000111',
      },
    });
    vi.spyOn(adminAuthRepository, 'reviewSellerApplication').mockResolvedValueOnce({
      id: 'app_1',
      userId: 'user_cust_1',
      businessName: 'Sheger Goods',
      contactPhone: '+251911000111',
      businessEmail: 'sheger@example.com',
      businessDescription: 'Quality local goods.',
      taxId: null,
      status: 'APPROVED',
      reviewedByUserId: admin.id,
      reviewNotes: 'KYC verified',
      reviewedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      user: {
        id: 'user_cust_1',
        fullName: 'Abebe',
        email: 'abebe@example.com',
        phone: '+251911000111',
      },
    });

    const approveRes = await request(app)
      .post('/api/v1/admin/seller-applications/app_1/review')
      .set('Authorization', `Bearer ${token}`)
      .send({ decision: 'APPROVED', reviewNotes: 'KYC verified' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.application.status).toBe('APPROVED');

    const token2 = mockAuthenticatedUser(admin);
    const inviteRes = await request(app)
      .post('/api/v1/admin/invitations')
      .set('Authorization', `Bearer ${token2}`)
      .send({ email: 'newadmin@example.com', roleCode: 'ADMIN', expiresInHours: 48 });

    expect(inviteRes.status).toBe(403);
    expect(inviteRes.body.error.code).toBe('FORBIDDEN');
  });

  it('allows SUPER_ADMIN to create controlled staff invitations', async () => {
    const superAdmin = makeRoleUser('SUPER_ADMIN', [
      'admin.users.read',
      'admin.users.manage',
      'admin.sellers.review',
      'admin.invitations.manage',
    ]);
    const token = mockAuthenticatedUser(superAdmin);

    vi.spyOn(adminAuthRepository, 'createAdminInvitation').mockResolvedValueOnce({
      id: 'inv_1',
      email: 'ops@example.com',
      roleCode: 'ADMIN',
      tokenHash: 'hash',
      status: 'PENDING',
      invitedByUserId: superAdmin.id,
      acceptedByUserId: null,
      expiresAt: new Date(Date.now() + 48 * 3600_000),
      acceptedAt: null,
      revokedAt: null,
      createdAt: new Date(),
      invitedBy: { email: superAdmin.email },
    });

    const res = await request(app)
      .post('/api/v1/admin/invitations')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'ops@example.com', roleCode: 'ADMIN', expiresInHours: 48 });

    expect(res.status).toBe(201);
    expect(res.body.data.invitation.email).toBe('ops@example.com');
    expect(res.body.data.invitation.roleCode).toBe('ADMIN');
    expect(typeof res.body.data.invitation.inviteTokenPreview).toBe('string');
  });
});
