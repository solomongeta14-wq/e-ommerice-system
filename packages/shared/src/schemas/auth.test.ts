import { describe, expect, it } from 'vitest';
import {
  changePasswordSchema,
  normalizePhone,
  registerSchema,
  sellerApplicationSchema,
} from './auth.js';

describe('Auth shared schemas and phone normalization', () => {
  it('normalizes local Ethiopian phone numbers into E.164 format', () => {
    expect(normalizePhone('0911223344')).toBe('+251911223344');
    expect(normalizePhone('0712345678')).toBe('+251712345678');
    expect(normalizePhone('+251 911 223 344')).toBe('+251911223344');
  });

  it('rejects public registration attempts containing privilege escalation fields', () => {
    const result = registerSchema.safeParse({
      fullName: 'Abebe Bikila',
      email: 'abebe@example.com',
      password: 'Password123!',
      role: 'ADMIN',
    });

    expect(result.success).toBe(false);
  });

  it('requires at least email or phone and enforces password complexity on registration', () => {
    const missingContact = registerSchema.safeParse({
      fullName: 'Abebe Bikila',
      password: 'Password123!',
    });
    expect(missingContact.success).toBe(false);

    const weakPassword = registerSchema.safeParse({
      fullName: 'Abebe Bikila',
      email: 'abebe@example.com',
      password: 'weak',
    });
    expect(weakPassword.success).toBe(false);

    const valid = registerSchema.safeParse({
      fullName: 'Abebe Bikila',
      email: '  ABEBE@Example.COM ',
      phone: '0911223344',
      password: 'Password123!',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe('abebe@example.com');
      expect(valid.data.phone).toBe('+251911223344');
    }
  });

  it('prevents reusing the same password when changing passwords', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'Password123!',
      newPassword: 'Password123!',
    });
    expect(result.success).toBe(false);
  });

  it('validates seller application contact phone and description length', () => {
    const valid = sellerApplicationSchema.safeParse({
      businessName: 'Addis Tech Hub',
      contactPhone: '0911223344',
      businessEmail: 'sales@addistech.et',
      businessDescription: 'Authorized electronics and accessories vendor in Addis Ababa.',
    });
    expect(valid.success).toBe(true);
  });
});
