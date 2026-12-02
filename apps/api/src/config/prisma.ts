import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

declare global {
  var __ecommercePrisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__ecommercePrisma ??
  new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });

if (!env.isProduction) {
  globalThis.__ecommercePrisma = prisma;
}
