import { describe, expect, it } from 'vitest';
import {
  decryptSecret,
  encryptSecret,
  generateNumericCode,
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  timingSafeEqualStrings,
  verifyPassword,
} from './crypto.js';
import {
  signAccessToken,
  signMfaChallengeToken,
  verifyAccessToken,
  verifyMfaChallengeToken,
} from './jwt.js';
import {
  buildOtpauthUrl,
  generateBackupCodes,
  generateTotpCode,
  generateTotpSecret,
  normalizeBackupCode,
  verifyTotpCode,
} from './totp.js';

describe('Auth cryptographic, JWT, and TOTP utilities', () => {
  it('hashes and verifies passwords with bcrypt', async () => {
    const hash = await hashPassword('StrongPass!2026');
    expect(hash).not.toBe('StrongPass!2026');
    expect(await verifyPassword('StrongPass!2026', hash)).toBe(true);
    expect(await verifyPassword('WrongPass!2026', hash)).toBe(false);
  });

  it('encrypts and decrypts MFA secrets with AES-256-GCM', () => {
    const secret = generateTotpSecret();
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it('generates and verifies RFC 6238 TOTP codes and backup recovery codes', () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const code = generateTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, 1, now)).toBe(true);
    expect(verifyTotpCode(secret, '000000', 0, now + 90_000)).toBe(false);

    const url = buildOtpauthUrl('EthioMarket', 'user@example.com', secret);
    expect(url).toContain('otpauth://totp/EthioMarket:user%40example.com');
    expect(url).toContain(`secret=${secret}`);

    const { plainCodes, hashedCodes } = generateBackupCodes(4);
    expect(plainCodes).toHaveLength(4);
    expect(hashedCodes).toHaveLength(4);
    expect(sha256Hex(normalizeBackupCode(plainCodes[0]!))).toBe(hashedCodes[0]);
  });

  it('signs and verifies access and MFA challenge JWTs', () => {
    const access = signAccessToken({
      userId: 'user_1',
      sessionId: 'sess_1',
      tokenVersion: 2,
      roles: ['CUSTOMER'],
    });
    const decodedAccess = verifyAccessToken(access);
    expect(decodedAccess.sub).toBe('user_1');
    expect(decodedAccess.sid).toBe('sess_1');
    expect(decodedAccess.tv).toBe(2);
    expect(decodedAccess.roles).toEqual(['CUSTOMER']);

    const challenge = signMfaChallengeToken('user_1');
    const decodedChallenge = verifyMfaChallengeToken(challenge);
    expect(decodedChallenge.sub).toBe('user_1');
    expect(decodedChallenge.purpose).toBe('mfa_challenge');
  });

  it('produces deterministic SHA-256 hex, safe equality, numeric codes, and opaque tokens', () => {
    expect(sha256Hex('abc')).toHaveLength(64);
    expect(timingSafeEqualStrings('token123', 'token123')).toBe(true);
    expect(timingSafeEqualStrings('token123', 'token124')).toBe(false);
    expect(timingSafeEqualStrings('short', 'longer')).toBe(false);
    expect(generateNumericCode(6)).toMatch(/^\d{6}$/);
    expect(generateOpaqueToken(16).length).toBeGreaterThanOrEqual(20);
  });
});
