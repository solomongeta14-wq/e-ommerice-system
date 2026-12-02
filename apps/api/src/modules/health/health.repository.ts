import { prisma } from '../../config/prisma.js';

export interface DatabasePingResult {
  connected: boolean;
  latencyMs: number | null;
}

export class HealthRepository {
  public async pingDatabase(): Promise<DatabasePingResult> {
    const start = process.hrtime.bigint();
    try {
      await prisma.$queryRaw`SELECT 1`;
      const latencyMs = Math.round(Number(process.hrtime.bigint() - start) / 1_000_000);
      return { connected: true, latencyMs };
    } catch {
      return { connected: false, latencyMs: null };
    }
  }
}

export const healthRepository = new HealthRepository();
