import type { HealthStatusPayload } from '@ecommerce/shared';
import { env } from '../../config/env.js';
import { healthRepository, type HealthRepository } from './health.repository.js';

export class HealthService {
  constructor(private readonly repository: HealthRepository = healthRepository) {}

  public async getHealthStatus(): Promise<HealthStatusPayload> {
    const db = await this.repository.pingDatabase();

    return {
      status: db.connected ? 'ok' : 'degraded',
      service: env.serviceName,
      version: env.appVersion,
      environment: env.nodeEnv,
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      database: {
        status: db.connected ? 'up' : 'down',
        latencyMs: db.latencyMs,
      },
    };
  }
}

export const healthService = new HealthService();
