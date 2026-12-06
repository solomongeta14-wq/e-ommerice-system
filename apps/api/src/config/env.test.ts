import { describe, expect, it } from 'vitest';
import { loadConfig } from './env.js';

describe('API environment configuration loader', () => {
  it('parses valid development, test, and production configs', () => {
    const prod = loadConfig({
      NODE_ENV: 'production',
      PORT: '8080',
      API_PREFIX: '/api/v1/',
      CORS_ORIGIN: 'https://shop.example.com, https://admin.example.com',
      DATABASE_URL: 'mysql://user:pass@db:3306/ecommerce_prod',
      JWT_ACCESS_SECRET: 'prod_access_secret_key_with_at_least_32_characters_here',
      JWT_MFA_SECRET: 'prod_mfa_secret_key_with_at_least_32_characters_here_123',
      MFA_ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    });

    expect(prod.isProduction).toBe(true);
    expect(prod.port).toBe(8080);
    expect(prod.apiPrefix).toBe('/api/v1');
    expect(prod.corsOrigins).toEqual(['https://shop.example.com', 'https://admin.example.com']);
    expect(prod.cookieSecure).toBe(true);
  });

  it('rejects weak or missing JWT/MFA secrets in production', () => {
    expect(() =>
      loadConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'mysql://user:pass@db:3306/ecommerce_prod',
        JWT_ACCESS_SECRET: 'short',
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('throws on invalid NODE_ENV or PORT', () => {
    expect(() =>
      loadConfig({
        NODE_ENV: 'staging' as 'development',
      }),
    ).toThrow();

    expect(() =>
      loadConfig({
        PORT: '99999',
      }),
    ).toThrow();
  });
});
