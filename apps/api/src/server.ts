import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { createApp } from './app.js';

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info('API server started', {
    port: env.port,
    environment: env.nodeEnv,
    apiPrefix: env.apiPrefix,
  });
});

async function shutdown(signal: string): Promise<void> {
  logger.info('Graceful shutdown initiated', { signal });
  server.close(async () => {
    await prisma.$disconnect();
    logger.info('API server and database connections closed');
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
