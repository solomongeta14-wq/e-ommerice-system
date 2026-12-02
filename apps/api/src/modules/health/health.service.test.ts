import { describe, expect, it, vi } from 'vitest';
import { HealthService } from './health.service.js';
import type { HealthRepository } from './health.repository.js';

describe('HealthService', () => {
  it('returns ok status when database ping succeeds', async () => {
    const repo = {
      pingDatabase: vi.fn().mockResolvedValue({ connected: true, latencyMs: 4 }),
    } as unknown as HealthRepository;

    const service = new HealthService(repo);
    const result = await service.getHealthStatus();

    expect(result.status).toBe('ok');
    expect(result.database).toEqual({ status: 'up', latencyMs: 4 });
  });

  it('returns degraded status without leaking secrets when database is down', async () => {
    const repo = {
      pingDatabase: vi.fn().mockResolvedValue({ connected: false, latencyMs: null }),
    } as unknown as HealthRepository;

    const service = new HealthService(repo);
    const result = await service.getHealthStatus();

    expect(result.status).toBe('degraded');
    expect(result.database).toEqual({ status: 'down', latencyMs: null });
  });
});
