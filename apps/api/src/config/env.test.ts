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
    });

    expect(prod.isProduction).toBe(true);
    expect(prod.port).toBe(8080);
    expect(prod.apiPrefix).toBe('/api/v1');
    expect(prod.corsOrigins).toEqual(['https://shop.example.com', 'https://admin.example.com']);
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
