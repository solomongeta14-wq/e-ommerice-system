import dotenv from 'dotenv';
import { z } from 'zod';
import type { EnvironmentMode } from '@ecommerce/shared';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z
    .string()
    .trim()
    .startsWith('/')
    .default('/api/v1'),
  SERVICE_NAME: z.string().trim().min(1).default('ecommerce-api'),
  APP_VERSION: z.string().trim().min(1).default('1.0.0'),
  CORS_ORIGIN: z.string().trim().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, 'DATABASE_URL must be configured')
    .default('mysql://root:root@localhost:3306/ecommerce_dev'),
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
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  databaseUrl: string;
  isProduction: boolean;
}

export function loadConfig(rawEnv: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;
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
    logLevel: data.LOG_LEVEL,
    databaseUrl: data.DATABASE_URL,
    isProduction: data.NODE_ENV === 'production',
  };
}

export const env = loadConfig();
