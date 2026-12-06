import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { hashPassword, sha256Hex, encryptSecret } from '../../utils/crypto.js';
import { signAccessToken, signMfaChallengeToken } from '../../utils/jwt.js';
import { generateTotpCode, generateTotpSecret } from '../../utils/totp.js';
import { authRepository, type HydratedAuthUser } from './auth.repository.js';

function makeHydratedUser(overrides: Partial<HydratedAuthUser> = {}): HydratedAuthUser {
  const now = new Date();
  return {
    id: 'user_cust_1',
    fullName: 'Abebe Bikila',
    email: 'abebe@example.com',
    phone: '+251911223344',
    passwordHash: '$2b$04$placeholderhash',
    status: 'ACTIVE',
    suspensionReason: null,
    suspendedAt: null,
    suspendedByUserId: null,
    emailVerifiedAt: now,
    phoneVerifiedAt: null,
    mfaEnabled: false,
    mfaSecretEncrypted: null,
    mfaBackupCodesHash: null,
    tokenVersion: 1,
    lastLoginAt: now,
    createdAt: now,
    updatedAt: now,
    sellerProfile: null,
    userRoles: [
      {
        userId: 'user_cust_1',
        roleId: 'role_cust',
        assignedByUserId: null,
        assignedAt: now,
        role: {
          id: 'role_cust',
          code: 'CUSTOMER',
          name: 'Customer',
          description: 'Customer role',
          isSystem: true,
          createdAt: now,
          updatedAt: now,
          permissions: [
            {
              roleId: 'role_cust',
              permissionId: 'perm_profile',
              grantedAt: now,
              permission: {
                id: 'perm_profile',
                code: 'customer.profile.manage',
                module: 'auth',
                description: 'Manage profile',
                createdAt: now,
              },
            },
            {
              roleId: 'role_cust',
              permissionId: 'perm_seller_apply',
              grantedAt: now,
              permission: {
                id: 'perm_seller_apply',
                code: 'customer.seller.apply',
                module: 'auth',
                description: 'Apply for seller',
                createdAt: now,
              },
            },
          ],
        },
      },
    ],
    ...overrides,
  };
}

describe('Module 02 /api/v1/auth routes', () => {
  const app = createApp();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('issues double-submit CSRF cookie on GET /api/v1/auth/csrf', async () => {
    const res = await request(app).get('/api/v1/auth/csrf');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.csrfToken).toBe('string');
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('XSRF-TOKEN='))).toBe(true);
  });

  it('rejects privilege escalation fields on POST /api/v1/auth/register', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Attacker',
      email: 'attacker@example.com',
      password: 'Password!2026',
      role: 'ADMIN',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('registers customer account and returns verification preview in test mode', async () => {
    const user = makeHydratedUser({ emailVerifiedAt: null });
    vi.spyOn(authRepository, 'findUserByIdentifier').mockResolvedValueOnce(null);
    vi.spyOn(authRepository, 'createCustomerUser').mockResolvedValueOnce(user);
    vi.spyOn(authRepository, 'getSecuritySettingBoolean').mockResolvedValue(true);

    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Abebe Bikila',
      email: 'abebe@example.com',
      phone: '0911223344',
      password: 'Password!2026',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.roles).toEqual(['CUSTOMER']);
    expect(res.body.data.verificationRequired).toBe(true);
    expect(res.body.data.verificationPreview.token).toBeTruthy();
  });

  it('authenticates credentials and sets HttpOnly cookies on POST /api/v1/auth/login', async () => {
    const passwordHash = await hashPassword('Password!2026');
    const user = makeHydratedUser({ passwordHash });

    vi.spyOn(authRepository, 'findUserByIdentifier').mockResolvedValueOnce(user);
    vi.spyOn(authRepository, 'createSessionAndTouchLogin').mockResolvedValueOnce({
      id: 'sess_1',
      userId: user.id,
      refreshTokenHash: 'hash',
      tokenFamilyId: 'fam_1',
      userAgent: null,
      ipAddress: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      lastActiveAt: new Date(),
      revokedAt: null,
      revokedReason: null,
      createdAt: new Date(),
    });
    vi.spyOn(authRepository, 'getSecuritySettingBoolean').mockResolvedValue(true);
    vi.spyOn(authRepository, 'createAuditLog').mockResolvedValueOnce();

    const res = await request(app).post('/api/v1/auth/login').send({
      identifier: 'abebe@example.com',
      password: 'Password!2026',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.requiresMfa).toBe(false);
    expect(res.body.data.user.email).toBe('abebe@example.com');
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('ecom_access=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('ecom_refresh=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('XSRF-TOKEN='))).toBe(true);
  });

  it('requires MFA challenge when mfaEnabled is true and completes via /mfa/verify-login', async () => {
    const passwordHash = await hashPassword('Password!2026');
    const secret = generateTotpSecret();
    const user = makeHydratedUser({
      passwordHash,
      mfaEnabled: true,
      mfaSecretEncrypted: encryptSecret(secret),
      mfaBackupCodesHash: [sha256Hex('ABCD1234')],
    });

    vi.spyOn(authRepository, 'findUserByIdentifier').mockResolvedValueOnce(user);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      identifier: 'abebe@example.com',
      password: 'Password!2026',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.requiresMfa).toBe(true);
    expect(typeof loginRes.body.data.mfaChallengeToken).toBe('string');

    vi.spyOn(authRepository, 'findUserById').mockResolvedValueOnce(user);
    vi.spyOn(authRepository, 'createSessionAndTouchLogin').mockResolvedValueOnce({
      id: 'sess_mfa_1',
      userId: user.id,
      refreshTokenHash: 'hash',
      tokenFamilyId: 'fam_2',
      userAgent: null,
      ipAddress: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      lastActiveAt: new Date(),
      revokedAt: null,
      revokedReason: null,
      createdAt: new Date(),
    });
    vi.spyOn(authRepository, 'getSecuritySettingBoolean').mockResolvedValue(true);
    vi.spyOn(authRepository, 'createAuditLog').mockResolvedValueOnce();

    const mfaRes = await request(app)
      .post('/api/v1/auth/mfa/verify-login')
      .send({
        mfaChallengeToken: signMfaChallengeToken(user.id),
        code: generateTotpCode(secret),
      });

    expect(mfaRes.status).toBe(200);
    expect(mfaRes.body.data.requiresMfa).toBe(false);
    expect(mfaRes.body.data.user.id).toBe(user.id);
  });

  it('enforces CSRF protection when auth cookies are sent without X-XSRF-TOKEN', async () => {
    const token = signAccessToken({
      userId: 'user_cust_1',
      sessionId: 'sess_1',
      tokenVersion: 1,
      roles: ['CUSTOMER'],
    });

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [`ecom_access=${token}`, 'XSRF-TOKEN=valid_csrf'])
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_INVALID');
  });

  it('detects refresh token reuse and revokes token family', async () => {
    const user = makeHydratedUser();
    vi.spyOn(authRepository, 'findSessionByRefreshHash').mockResolvedValueOnce({
      id: 'sess_old',
      userId: user.id,
      refreshTokenHash: sha256Hex('reused_refresh_token'),
      tokenFamilyId: 'fam_compromised',
      userAgent: null,
      ipAddress: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      lastActiveAt: new Date(),
      revokedAt: new Date(),
      revokedReason: 'ROTATED',
      createdAt: new Date(),
      user,
    });
    const revokeFamilySpy = vi.spyOn(authRepository, 'revokeSessionFamily').mockResolvedValueOnce();

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', ['ecom_refresh=reused_refresh_token', 'XSRF-TOKEN=csrf123'])
      .set('X-XSRF-TOKEN', 'csrf123');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_REVOKED');
    expect(revokeFamilySpy).toHaveBeenCalledWith('fam_compromised', 'REFRESH_REUSE_DETECTED');
  });

  it('allows verified customer to submit seller application', async () => {
    const user = makeHydratedUser();
    const token = signAccessToken({
      userId: user.id,
      sessionId: 'sess_1',
      tokenVersion: 1,
      roles: ['CUSTOMER'],
    });

    vi.spyOn(authRepository, 'findAuthContextByUserAndSession').mockResolvedValueOnce({
      user,
      session: {
        id: 'sess_1',
        userId: user.id,
        refreshTokenHash: 'h',
        tokenFamilyId: 'fam',
        userAgent: null,
        ipAddress: null,
        expiresAt: new Date(Date.now() + 86_400_000),
        lastActiveAt: new Date(),
        revokedAt: null,
        revokedReason: null,
        createdAt: new Date(),
      },
    });
    vi.spyOn(authRepository, 'findUserById').mockResolvedValueOnce(user);
    vi.spyOn(authRepository, 'getSecuritySettingBoolean').mockResolvedValue(true);
    vi.spyOn(authRepository, 'upsertSellerApplication').mockResolvedValueOnce({
      id: 'seller_app_1',
      userId: user.id,
      businessName: 'Addis Craft Studio',
      contactPhone: '+251911223344',
      businessEmail: 'shop@example.com',
      businessDescription: 'Handmade leather goods and Ethiopian coffee.',
      taxId: 'TIN-12345',
      status: 'PENDING',
      reviewedByUserId: null,
      reviewNotes: null,
      reviewedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.spyOn(authRepository, 'createAuditLog').mockResolvedValueOnce();

    const res = await request(app)
      .post('/api/v1/auth/seller-application')
      .set('Cookie', [`ecom_access=${token}`, 'XSRF-TOKEN=csrf123'])
      .set('X-XSRF-TOKEN', 'csrf123')
      .send({
        businessName: 'Addis Craft Studio',
        contactPhone: '0911223344',
        businessEmail: 'shop@example.com',
        businessDescription: 'Handmade leather goods and Ethiopian coffee.',
        taxId: 'TIN-12345',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.application.status).toBe('PENDING');
    expect(res.body.data.application.contactPhone).toBe('+251911223344');
  });

  it('blocks suspended users from starting new authenticated sessions', async () => {
    const passwordHash = await hashPassword('Password!2026');
    const suspendedUser = makeHydratedUser({
      passwordHash,
      status: 'SUSPENDED',
      suspensionReason: 'Policy violation',
    });

    vi.spyOn(authRepository, 'findUserByIdentifier').mockResolvedValueOnce(suspendedUser);

    const res = await request(app).post('/api/v1/auth/login').send({
      identifier: 'abebe@example.com',
      password: 'Password!2026',
    });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('rejects expired JWTs and expired backing database sessions on /api/v1/auth/me', async () => {
    const expiredJwt = jwt.sign(
      {
        sub: 'user_cust_1',
        sid: 'sess_1',
        tv: 1,
        roles: ['CUSTOMER'],
        purpose: 'access',
      },
      env.jwtAccessSecret,
      { expiresIn: -10, issuer: env.serviceName },
    );

    const expiredJwtRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredJwt}`);

    expect(expiredJwtRes.status).toBe(401);
    expect(expiredJwtRes.body.error.code).toBe('TOKEN_EXPIRED');

    const user = makeHydratedUser();
    const validJwt = signAccessToken({
      userId: user.id,
      sessionId: 'sess_expired_db',
      tokenVersion: 1,
      roles: ['CUSTOMER'],
    });

    vi.spyOn(authRepository, 'findAuthContextByUserAndSession').mockResolvedValueOnce({
      user,
      session: {
        id: 'sess_expired_db',
        userId: user.id,
        refreshTokenHash: 'h',
        tokenFamilyId: 'fam',
        userAgent: null,
        ipAddress: null,
        expiresAt: new Date(Date.now() - 60_000),
        lastActiveAt: new Date(),
        revokedAt: null,
        revokedReason: null,
        createdAt: new Date(),
      },
    });

    const expiredSessionRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${validJwt}`);

    expect(expiredSessionRes.status).toBe(401);
    expect(expiredSessionRes.body.error.code).toBe('SESSION_REVOKED');
  });

  it('returns generic forgot-password response and rejects invalid/expired reset tokens', async () => {
    vi.spyOn(authRepository, 'findUserByIdentifier').mockResolvedValueOnce(null);

    const unknownForgotRes = await request(app).post('/api/v1/auth/forgot-password').send({
      identifier: 'nonexistent@example.com',
    });

    expect(unknownForgotRes.status).toBe(200);
    expect(unknownForgotRes.body.data.message).toContain('If an account matches');
    expect(unknownForgotRes.body.data.resetTokenPreview).toBeUndefined();

    vi.spyOn(authRepository, 'consumePasswordResetToken').mockResolvedValueOnce({
      status: 'USED',
    });
    const usedResetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: 'used_reset_token_value_123456',
      newPassword: 'NewStrongPass!2026',
    });
    expect(usedResetRes.status).toBe(400);
    expect(usedResetRes.body.error.code).toBe('INVALID_TOKEN');

    vi.spyOn(authRepository, 'consumePasswordResetToken').mockResolvedValueOnce({
      status: 'EXPIRED',
    });
    const expiredResetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: 'expired_reset_token_value_123',
      newPassword: 'NewStrongPass!2026',
    });
    expect(expiredResetRes.status).toBe(400);
    expect(expiredResetRes.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('enforces rate limiting on password recovery endpoint after exceeding max attempts', async () => {
    vi.spyOn(authRepository, 'findUserByIdentifier').mockResolvedValue(null);

    let lastStatus = 200;
    let lastCode = '';
    for (let attempt = 0; attempt <= env.authRateLimitMax; attempt++) {
      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({
          identifier: `nobody${attempt}@example.com`,
        });
      lastStatus = res.status;
      lastCode = res.body?.error?.code ?? '';
      if (lastStatus === 429) {
        break;
      }
    }

    expect(lastStatus).toBe(429);
    expect(lastCode).toBe('RATE_LIMIT_EXCEEDED');
  });
});
