import dotenv from 'dotenv';
import { z } from 'zod';
import type { EnvironmentMode } from '@ecommerce/shared';

dotenv.config();

const DEV_JWT_ACCESS_FALLBACK = 'dev_only_jwt_access_secret_replace_in_production_32c';
const DEV_JWT_MFA_FALLBACK = 'dev_only_jwt_mfa_secret_replace_in_production_32chars';
const DEV_MFA_KEY_FALLBACK = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z.string().trim().startsWith('/').default('/api/v1'),
  SERVICE_NAME: z.string().trim().min(1).default('ecommerce-api'),
  APP_VERSION: z.string().trim().min(1).default('1.0.0'),
  CORS_ORIGIN: z.string().trim().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, 'DATABASE_URL must be configured')
    .default('mysql://root:root@localhost:3306/ecommerce_dev'),
  JWT_ACCESS_SECRET: z.string().trim().optional(),
  JWT_MFA_SECRET: z.string().trim().optional(),
  MFA_ENCRYPTION_KEY: z.string().trim().optional(),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().min(5).max(120).default(30),
  VERIFICATION_TOKEN_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(60),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).optional(),
  COOKIE_DOMAIN: z.string().trim().optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
});

export interface AppConfig {
  nodeEnv: EnvironmentMode;
  port: number;
  apiPrefix: string;
  serviceName: string;
  appVersion: string;
  corsOrigins: string[];
  rateLimitWindowMs: number;
  rateLimitMax: number;
  authRateLimitWindowMs: number;
  authRateLimitMax: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  databaseUrl: string;
  jwtAccessSecret: string;
  jwtMfaSecret: string;
  mfaEncryptionKeyHex: string;
  accessTokenTtlMinutes: number;
  refreshTokenTtlDays: number;
  passwordResetTtlMinutes: number;
  verificationTokenTtlMinutes: number;
  bcryptRounds: number;
  cookieDomain?: string;
  cookieSecure: boolean;
  isProduction: boolean;
}

export function loadConfig(rawEnv: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;
  const isProduction = data.NODE_ENV === 'production';

  const jwtAccessSecret = data.JWT_ACCESS_SECRET || (isProduction ? '' : DEV_JWT_ACCESS_FALLBACK);
  const jwtMfaSecret = data.JWT_MFA_SECRET || (isProduction ? '' : DEV_JWT_MFA_FALLBACK);
  const mfaEncryptionKeyHex = data.MFA_ENCRYPTION_KEY || (isProduction ? '' : DEV_MFA_KEY_FALLBACK);

  if (isProduction) {
    if (jwtAccessSecret.length < 32 || jwtAccessSecret.includes('change_me')) {
      throw new Error(
        'Invalid environment configuration: JWT_ACCESS_SECRET must be >= 32 chars in production',
      );
    }
    if (jwtMfaSecret.length < 32 || jwtMfaSecret.includes('change_me')) {
      throw new Error(
        'Invalid environment configuration: JWT_MFA_SECRET must be >= 32 chars in production',
      );
    }
    if (!/^[0-9a-fA-F]{64}$/.test(mfaEncryptionKeyHex)) {
      throw new Error(
        'Invalid environment configuration: MFA_ENCRYPTION_KEY must be a 64-char hex string in production',
      );
    }
  }

  const defaultBcryptRounds = data.NODE_ENV === 'test' ? 4 : 12;

  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    apiPrefix: data.API_PREFIX.replace(/\/+$/, ''),
    serviceName: data.SERVICE_NAME,
    appVersion: data.APP_VERSION,
    corsOrigins: data.CORS_ORIGIN.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    rateLimitWindowMs: data.RATE_LIMIT_WINDOW_MS,
    rateLimitMax: data.RATE_LIMIT_MAX,
    authRateLimitWindowMs: data.AUTH_RATE_LIMIT_WINDOW_MS,
    authRateLimitMax: data.AUTH_RATE_LIMIT_MAX,
    logLevel: data.LOG_LEVEL,
    databaseUrl: data.DATABASE_URL,
    jwtAccessSecret,
    jwtMfaSecret,
    mfaEncryptionKeyHex,
    accessTokenTtlMinutes: data.ACCESS_TOKEN_TTL_MINUTES,
    refreshTokenTtlDays: data.REFRESH_TOKEN_TTL_DAYS,
    passwordResetTtlMinutes: data.PASSWORD_RESET_TTL_MINUTES,
    verificationTokenTtlMinutes: data.VERIFICATION_TOKEN_TTL_MINUTES,
    bcryptRounds: data.BCRYPT_ROUNDS ?? defaultBcryptRounds,
    cookieDomain: data.COOKIE_DOMAIN || undefined,
    cookieSecure: data.COOKIE_SECURE ? data.COOKIE_SECURE === 'true' : isProduction,
    isProduction,
  };
}

export const env = loadConfig();
