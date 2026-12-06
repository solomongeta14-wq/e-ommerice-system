import crypto from 'node:crypto';
import {
  ERROR_CODES,
  HTTP_STATUS,
  normalizeEmail,
  normalizePhone,
  type AuthSessionDto,
  type AuthUserDto,
  type LoginResultDto,
  type MfaEnableResultDto,
  type MfaSetupDto,
  type RegisterResultDto,
  type SellerApplicationSummaryDto,
  type UserRole,
  type VerificationChannel,
} from '@ecommerce/shared';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import {
  decryptSecret,
  encryptSecret,
  generateNumericCode,
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../../utils/crypto.js';
import {
  signAccessToken,
  signMfaChallengeToken,
  verifyMfaChallengeToken,
} from '../../utils/jwt.js';
import {
  buildOtpauthUrl,
  generateBackupCodes,
  generateTotpSecret,
  normalizeBackupCode,
  verifyTotpCode,
} from '../../utils/totp.js';
import { mapAuthUser, mapSellerApplication, mapSession } from './auth.mapper.js';
import { authRepository, type AuthRepository, type HydratedAuthUser } from './auth.repository.js';

export interface RequestMetadata {
  requestId: string;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface IssuedAuthTokens {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDto;
}

const DUMMY_BCRYPT_HASH = '$2b$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234';

function parseIdentifier(rawIdentifier: string): { email?: string; phone?: string } {
  const trimmed = rawIdentifier.trim();
  if (trimmed.includes('@')) {
    return { email: normalizeEmail(trimmed) };
  }
  return { phone: normalizePhone(trimmed) };
}

export class AuthService {
  constructor(private readonly repository: AuthRepository = authRepository) {}

  private async isRequireAdminMfaEnabled(): Promise<boolean> {
    return this.repository.getSecuritySettingBoolean('security.require_admin_mfa', true);
  }

  private async isRequireVerifiedContactEnabled(): Promise<boolean> {
    return this.repository.getSecuritySettingBoolean(
      'security.require_verified_contact_for_sensitive_actions',
      true,
    );
  }

  private async issueSessionTokens(
    user: HydratedAuthUser,
    meta: RequestMetadata,
    existingFamilyId?: string,
  ): Promise<IssuedAuthTokens> {
    const refreshToken = generateOpaqueToken(48);
    const refreshTokenHash = sha256Hex(refreshToken);
    const tokenFamilyId = existingFamilyId ?? crypto.randomUUID();
    const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);

    const session = await this.repository.createSessionAndTouchLogin({
      userId: user.id,
      refreshTokenHash,
      tokenFamilyId,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt,
    });

    const roles = user.userRoles.map((ur) => ur.role.code as UserRole);
    const accessToken = signAccessToken({
      userId: user.id,
      sessionId: session.id,
      tokenVersion: user.tokenVersion,
      roles,
    });

    const requireAdminMfa = await this.isRequireAdminMfaEnabled();
    return {
      accessToken,
      refreshToken,
      user: mapAuthUser(user, requireAdminMfa),
    };
  }

  public async registerCustomer(
    input: { fullName: string; email?: string; phone?: string; password: string },
    meta: RequestMetadata,
  ): Promise<RegisterResultDto> {
    const existing = await this.repository.findUserByIdentifier({
      email: input.email,
      phone: input.phone,
    });

    if (existing) {
      throw new AppError({
        statusCode: HTTP_STATUS.CONFLICT,
        code: ERROR_CODES.CONFLICT,
        message: 'An account with the provided contact details already exists.',
      });
    }

    const passwordHash = await hashPassword(input.password);
    const channel: VerificationChannel = input.email ? 'EMAIL' : 'PHONE';
    const target = input.email ?? input.phone ?? '';
    const rawVerificationToken =
      channel === 'EMAIL' ? generateOpaqueToken(24) : generateNumericCode(6);
    const verificationExpiresAt = new Date(
      Date.now() + env.verificationTokenTtlMinutes * 60 * 1000,
    );

    const user = await this.repository.createCustomerUser({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash,
      verification: {
        channel,
        target,
        tokenHash: sha256Hex(rawVerificationToken),
        expiresAt: verificationExpiresAt,
      },
      audit: {
        action: 'AUTH_REGISTER',
        entityType: 'User',
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
        metadata: { channel, hasEmail: Boolean(input.email), hasPhone: Boolean(input.phone) },
      },
    });

    const requireAdminMfa = await this.isRequireAdminMfaEnabled();
    const mappedUser = mapAuthUser(user, requireAdminMfa);

    logger.info('Customer account registered', {
      requestId: meta.requestId,
      userId: user.id,
      channel,
    });

    return {
      user: mappedUser,
      verificationRequired: true,
      message: 'Account created. Please verify your email or phone to unlock all actions.',
      ...(env.isProduction
        ? {}
        : {
            verificationPreview: {
              channel,
              target,
              token: rawVerificationToken,
              expiresAt: verificationExpiresAt.toISOString(),
            },
          }),
    };
  }

  public async login(
    input: { identifier: string; password: string },
    meta: RequestMetadata,
  ): Promise<{ result: LoginResultDto; tokens?: IssuedAuthTokens }> {
    const parsed = parseIdentifier(input.identifier);
    const user = await this.repository.findUserByIdentifier(parsed);

    if (!user) {
      await verifyPassword(input.password, DUMMY_BCRYPT_HASH);
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Invalid email/phone or password.',
      });
    }

    const passwordMatches = await verifyPassword(input.password, user.passwordHash);
    if (!passwordMatches) {
      await this.repository.createAuditLog({
        actorUserId: user.id,
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        requestId: meta.requestId,
        ipAddress: meta.ipAddress,
      });

      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Invalid email/phone or password.',
      });
    }

    if (user.status === 'SUSPENDED') {
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.ACCOUNT_SUSPENDED,
        message: 'Your account has been suspended. Please contact support.',
      });
    }

    if (user.mfaEnabled) {
      const mfaChallengeToken = signMfaChallengeToken(user.id);
      return {
        result: {
          requiresMfa: true,
          mfaChallengeToken,
          methods: ['TOTP', 'BACKUP_CODE'],
          message: 'Enter your 6-digit authenticator code or a backup recovery code.',
        },
      };
    }

    const tokens = await this.issueSessionTokens(user, meta);
    await this.repository.createAuditLog({
      actorUserId: user.id,
      actorRole: tokens.user.roles[0] ?? null,
      action: 'AUTH_LOGIN',
      entityType: 'User',
      entityId: user.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return {
      result: {
        requiresMfa: false,
        user: tokens.user,
      },
      tokens,
    };
  }

  public async verifyMfaLogin(
    input: { mfaChallengeToken: string; code: string },
    meta: RequestMetadata,
  ): Promise<IssuedAuthTokens> {
    const challenge = verifyMfaChallengeToken(input.mfaChallengeToken);
    const user = await this.repository.findUserById(challenge.sub);

    if (!user || !user.mfaEnabled || !user.mfaSecretEncrypted) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'Invalid MFA challenge state.',
      });
    }

    if (user.status === 'SUSPENDED') {
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.ACCOUNT_SUSPENDED,
        message: 'Your account has been suspended.',
      });
    }

    const secret = decryptSecret(user.mfaSecretEncrypted);
    const isTotpValid = verifyTotpCode(secret, input.code);

    let usedBackupCode = false;
    if (!isTotpValid) {
      const normalized = normalizeBackupCode(input.code);
      const codeHash = sha256Hex(normalized);
      const existingHashes = Array.isArray(user.mfaBackupCodesHash)
        ? (user.mfaBackupCodesHash as string[])
        : [];
      const matchIndex = existingHashes.indexOf(codeHash);

      if (matchIndex === -1) {
        throw new AppError({
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          code: ERROR_CODES.INVALID_MFA_CODE,
          message: 'Invalid authenticator or backup recovery code.',
        });
      }

      usedBackupCode = true;
      const remainingHashes = existingHashes.filter((_, idx) => idx !== matchIndex);
      await this.repository.updateMfaBackupCodes(user.id, remainingHashes);
    }

    const tokens = await this.issueSessionTokens(user, meta);
    await this.repository.createAuditLog({
      actorUserId: user.id,
      actorRole: tokens.user.roles[0] ?? null,
      action: 'AUTH_LOGIN_MFA',
      entityType: 'User',
      entityId: user.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      metadata: { usedBackupCode },
    });

    return tokens;
  }

  public async refreshSession(
    rawRefreshToken: string | undefined,
    meta: RequestMetadata,
  ): Promise<IssuedAuthTokens> {
    if (!rawRefreshToken) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Refresh token is missing.',
      });
    }

    const session = await this.repository.findSessionByRefreshHash(sha256Hex(rawRefreshToken));
    if (!session) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.SESSION_REVOKED,
        message: 'Session not found or expired.',
      });
    }

    if (session.revokedAt) {
      await this.repository.revokeSessionFamily(session.tokenFamilyId, 'REFRESH_REUSE_DETECTED');
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.SESSION_REVOKED,
        message: 'Session token reuse detected. All related sessions were revoked.',
      });
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.repository.revokeSessionById(session.id, session.userId, 'EXPIRED');
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'Session has expired. Please sign in again.',
      });
    }

    if (session.user.status === 'SUSPENDED') {
      await this.repository.revokeAllUserSessions(session.userId, 'ACCOUNT_SUSPENDED');
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.ACCOUNT_SUSPENDED,
        message: 'Your account has been suspended.',
      });
    }

    const newRefreshToken = generateOpaqueToken(48);
    const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);

    const newSession = await this.repository.rotateSession({
      oldSessionId: session.id,
      userId: session.userId,
      tokenFamilyId: session.tokenFamilyId,
      newRefreshTokenHash: sha256Hex(newRefreshToken),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt,
    });

    const roles = session.user.userRoles.map((ur) => ur.role.code as UserRole);
    const accessToken = signAccessToken({
      userId: session.userId,
      sessionId: newSession.id,
      tokenVersion: session.user.tokenVersion,
      roles,
    });

    const requireAdminMfa = await this.isRequireAdminMfaEnabled();
    return {
      accessToken,
      refreshToken: newRefreshToken,
      user: mapAuthUser(session.user, requireAdminMfa),
    };
  }

  public async logout(sessionId: string, userId: string, meta: RequestMetadata): Promise<void> {
    await this.repository.revokeSessionById(sessionId, userId, 'USER_LOGOUT');
    await this.repository.createAuditLog({
      actorUserId: userId,
      action: 'AUTH_LOGOUT',
      entityType: 'UserSession',
      entityId: sessionId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });
  }

  public async logoutAll(userId: string, meta: RequestMetadata): Promise<void> {
    await this.repository.revokeAllUserSessions(userId, 'USER_LOGOUT_ALL');
    await this.repository.createAuditLog({
      actorUserId: userId,
      action: 'AUTH_LOGOUT_ALL',
      entityType: 'User',
      entityId: userId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });
  }

  public async verifyContact(
    input: { channel: VerificationChannel; token: string },
    meta: RequestMetadata,
  ): Promise<AuthUserDto> {
    const result = await this.repository.consumeVerificationToken({
      channel: input.channel,
      tokenHash: sha256Hex(input.token),
    });

    if (result.status === 'INVALID' || result.status === 'USED') {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'Verification token is invalid or has already been used.',
      });
    }

    if (result.status === 'EXPIRED') {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'Verification token has expired. Please request a new one.',
      });
    }

    await this.repository.createAuditLog({
      actorUserId: result.user.id,
      action: 'AUTH_CONTACT_VERIFIED',
      entityType: 'User',
      entityId: result.user.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      metadata: { channel: input.channel },
    });

    const requireAdminMfa = await this.isRequireAdminMfaEnabled();
    return mapAuthUser(result.user, requireAdminMfa);
  }

  public async resendVerification(
    input: { channel: VerificationChannel; identifier: string },
    meta: RequestMetadata,
  ) {
    const parsed = parseIdentifier(input.identifier);
    const user = await this.repository.findUserByIdentifier(parsed);

    const genericMessage =
      'If a matching unverified account exists, a new verification code has been issued.';

    if (!user || user.status === 'SUSPENDED') {
      return { message: genericMessage };
    }

    const target = input.channel === 'EMAIL' ? user.email : user.phone;
    const alreadyVerified =
      input.channel === 'EMAIL' ? Boolean(user.emailVerifiedAt) : Boolean(user.phoneVerifiedAt);

    if (!target || alreadyVerified) {
      return { message: genericMessage };
    }

    const rawToken = input.channel === 'EMAIL' ? generateOpaqueToken(24) : generateNumericCode(6);
    const expiresAt = new Date(Date.now() + env.verificationTokenTtlMinutes * 60 * 1000);

    await this.repository.replaceVerificationToken({
      userId: user.id,
      channel: input.channel,
      target,
      tokenHash: sha256Hex(rawToken),
      expiresAt,
    });

    logger.info('Contact verification re-issued', {
      requestId: meta.requestId,
      userId: user.id,
      channel: input.channel,
    });

    return {
      message: genericMessage,
      ...(env.isProduction
        ? {}
        : {
            verificationPreview: {
              channel: input.channel,
              target,
              token: rawToken,
              expiresAt: expiresAt.toISOString(),
            },
          }),
    };
  }

  public async forgotPassword(input: { identifier: string }, meta: RequestMetadata) {
    const parsed = parseIdentifier(input.identifier);
    const user = await this.repository.findUserByIdentifier(parsed);

    const genericMessage =
      'If an account matches that contact, password reset instructions have been issued.';

    if (!user || user.status === 'SUSPENDED') {
      return { message: genericMessage };
    }

    const rawToken = generateOpaqueToken(32);
    const expiresAt = new Date(Date.now() + env.passwordResetTtlMinutes * 60 * 1000);

    await this.repository.createPasswordResetToken({
      userId: user.id,
      tokenHash: sha256Hex(rawToken),
      expiresAt,
      requestedIp: meta.ipAddress,
    });

    await this.repository.createAuditLog({
      actorUserId: user.id,
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      entityType: 'User',
      entityId: user.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return {
      message: genericMessage,
      ...(env.isProduction
        ? {}
        : {
            resetTokenPreview: rawToken,
            expiresAt: expiresAt.toISOString(),
          }),
    };
  }

  public async resetPassword(
    input: { token: string; newPassword: string },
    meta: RequestMetadata,
  ): Promise<void> {
    const newPasswordHash = await hashPassword(input.newPassword);
    const outcome = await this.repository.consumePasswordResetToken({
      tokenHash: sha256Hex(input.token),
      newPasswordHash,
    });

    if (outcome.status === 'INVALID' || outcome.status === 'USED') {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'Password reset token is invalid or has already been used.',
      });
    }

    if (outcome.status === 'EXPIRED') {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'Password reset token has expired.',
      });
    }

    await this.repository.createAuditLog({
      actorUserId: outcome.userId,
      action: 'AUTH_PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: outcome.userId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });
  }

  public async getMe(userId: string): Promise<AuthUserDto> {
    const user = await this.repository.findUserById(userId);
    if (!user) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'Authenticated user was not found.',
      });
    }
    const requireAdminMfa = await this.isRequireAdminMfaEnabled();
    return mapAuthUser(user, requireAdminMfa);
  }

  private async assertVerifiedContactIfRequired(user: HydratedAuthUser): Promise<void> {
    const required = await this.isRequireVerifiedContactEnabled();
    if (required && !user.emailVerifiedAt && !user.phoneVerifiedAt) {
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.VERIFICATION_REQUIRED,
        message: 'Please verify your email or phone number before performing this action.',
      });
    }
  }

  public async changePassword(
    userId: string,
    currentSessionId: string,
    input: { currentPassword: string; newPassword: string },
    meta: RequestMetadata,
  ): Promise<void> {
    const user = await this.repository.findUserById(userId);
    if (!user) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'User account not found.',
      });
    }

    await this.assertVerifiedContactIfRequired(user);

    const valid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Current password is incorrect.',
      });
    }

    const newPasswordHash = await hashPassword(input.newPassword);
    await this.repository.updatePasswordAndRevokeOtherSessions({
      userId,
      newPasswordHash,
      keepSessionId: currentSessionId,
    });

    await this.repository.createAuditLog({
      actorUserId: userId,
      action: 'AUTH_PASSWORD_CHANGED',
      entityType: 'User',
      entityId: userId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });
  }

  public async listSessions(userId: string, currentSessionId: string): Promise<AuthSessionDto[]> {
    const sessions = await this.repository.listUserActiveSessions(userId);
    return sessions.map((s) => mapSession(s, currentSessionId));
  }

  public async revokeOwnSession(
    userId: string,
    targetSessionId: string,
    meta: RequestMetadata,
  ): Promise<void> {
    const res = await this.repository.revokeSessionById(targetSessionId, userId, 'USER_REVOKED');
    if (res.count === 0) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'Active session not found.',
      });
    }

    await this.repository.createAuditLog({
      actorUserId: userId,
      action: 'AUTH_SESSION_REVOKED',
      entityType: 'UserSession',
      entityId: targetSessionId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });
  }

  public async setupMfa(userId: string): Promise<MfaSetupDto> {
    const user = await this.repository.findUserById(userId);
    if (!user) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'User account not found.',
      });
    }

    const secret = generateTotpSecret();
    const encrypted = encryptSecret(secret);
    await this.repository.saveMfaSecretDraft(userId, encrypted);

    const issuer = 'EthioMarket';
    const accountName = user.email ?? user.phone ?? user.id;

    return {
      secret,
      otpauthUrl: buildOtpauthUrl(issuer, accountName, secret),
      issuer,
      accountName,
    };
  }

  public async enableMfa(
    userId: string,
    code: string,
    meta: RequestMetadata,
  ): Promise<MfaEnableResultDto> {
    const user = await this.repository.findUserById(userId);
    if (!user || !user.mfaSecretEncrypted) {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.BAD_REQUEST,
        message: 'Please initiate MFA setup before verifying a code.',
      });
    }

    const secret = decryptSecret(user.mfaSecretEncrypted);
    if (!verifyTotpCode(secret, code)) {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.INVALID_MFA_CODE,
        message: 'The 6-digit authenticator code is invalid or expired.',
      });
    }

    const { plainCodes, hashedCodes } = generateBackupCodes(8);
    await this.repository.enableMfa(userId, hashedCodes);

    await this.repository.createAuditLog({
      actorUserId: userId,
      action: 'AUTH_MFA_ENABLED',
      entityType: 'User',
      entityId: userId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return {
      enabled: true,
      backupCodes: plainCodes,
    };
  }

  public async disableMfa(
    userId: string,
    input: { currentPassword: string; code: string },
    meta: RequestMetadata,
  ): Promise<AuthUserDto> {
    const user = await this.repository.findUserById(userId);
    if (!user || !user.mfaEnabled || !user.mfaSecretEncrypted) {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.BAD_REQUEST,
        message: 'MFA is not currently enabled on this account.',
      });
    }

    const roles = user.userRoles.map((ur) => ur.role.code as UserRole);
    const requireAdminMfa = await this.isRequireAdminMfaEnabled();
    if (requireAdminMfa && (roles.includes('ADMIN') || roles.includes('SUPER_ADMIN'))) {
      throw new AppError({
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.FORBIDDEN,
        message:
          'Platform security policy requires MFA to remain enabled for administrator accounts.',
      });
    }

    const passwordValid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!passwordValid) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Current password is incorrect.',
      });
    }

    const secret = decryptSecret(user.mfaSecretEncrypted);
    if (!verifyTotpCode(secret, input.code)) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_MFA_CODE,
        message: 'Invalid authenticator code.',
      });
    }

    const updated = await this.repository.disableMfa(userId);
    await this.repository.createAuditLog({
      actorUserId: userId,
      action: 'AUTH_MFA_DISABLED',
      entityType: 'User',
      entityId: userId,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return mapAuthUser(updated, requireAdminMfa);
  }

  public async applyForSeller(
    userId: string,
    input: {
      businessName: string;
      contactPhone: string;
      businessEmail?: string;
      businessDescription: string;
      taxId?: string;
    },
    meta: RequestMetadata,
  ): Promise<SellerApplicationSummaryDto> {
    const user = await this.repository.findUserById(userId);
    if (!user) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.NOT_FOUND,
        message: 'User account not found.',
      });
    }

    await this.assertVerifiedContactIfRequired(user);

    if (user.sellerProfile?.status === 'APPROVED') {
      throw new AppError({
        statusCode: HTTP_STATUS.CONFLICT,
        code: ERROR_CODES.CONFLICT,
        message: 'Your seller application has already been approved.',
      });
    }

    const profile = await this.repository.upsertSellerApplication({
      userId,
      ...input,
    });

    await this.repository.createAuditLog({
      actorUserId: userId,
      action: 'SELLER_APPLICATION_SUBMITTED',
      entityType: 'SellerProfile',
      entityId: profile.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      metadata: { businessName: input.businessName },
    });

    const mapped = mapSellerApplication(profile);
    if (!mapped) {
      throw new Error('Failed to serialize seller application.');
    }
    return mapped;
  }

  public async getSellerApplication(userId: string): Promise<SellerApplicationSummaryDto | null> {
    const profile = await this.repository.findSellerApplicationByUserId(userId);
    return mapSellerApplication(profile);
  }

  public async acceptAdminInvitation(
    input: { token: string; fullName: string; phone?: string; password: string },
    meta: RequestMetadata,
  ): Promise<IssuedAuthTokens> {
    const passwordHash = await hashPassword(input.password);
    const outcome = await this.repository.acceptAdminInvitation({
      tokenHash: sha256Hex(input.token),
      fullName: input.fullName,
      phone: input.phone,
      passwordHash,
    });

    if (outcome.status === 'INVALID' || outcome.status === 'REVOKED' || outcome.status === 'USED') {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'Invitation token is invalid, revoked, or already accepted.',
      });
    }

    if (outcome.status === 'EXPIRED') {
      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'Invitation token has expired. Ask a Super Administrator for a new invitation.',
      });
    }

    if (outcome.status === 'EMAIL_EXISTS') {
      throw new AppError({
        statusCode: HTTP_STATUS.CONFLICT,
        code: ERROR_CODES.CONFLICT,
        message: 'An account with this email address already exists.',
      });
    }

    await this.repository.createAuditLog({
      actorUserId: outcome.user.id,
      actorRole: outcome.roleCode,
      action: 'ADMIN_INVITATION_ACCEPTED',
      entityType: 'User',
      entityId: outcome.user.id,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
      metadata: { roleCode: outcome.roleCode },
    });

    return this.issueSessionTokens(outcome.user, meta);
  }
}

export const authService = new AuthService();
