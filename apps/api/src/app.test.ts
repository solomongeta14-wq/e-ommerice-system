import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import { healthRepository } from './modules/health/health.repository.js';
import { foundationRepository } from './modules/foundation/foundation.repository.js';

describe('API v1 foundation endpoints', () => {
  const app = createApp();

  it('echoes or generates X-Request-Id and serves OpenAPI spec', async () => {
    const res = await request(app)
      .get('/api/v1/openapi.json')
      .set('X-Request-Id', 'req-test-1234');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBe('req-test-1234');
    expect(res.body.openapi).toBe('3.1.0');
    expect(res.body.paths['/health']).toBeDefined();
  });

  it('returns 200 on /api/v1/health when database ping succeeds', async () => {
    const spy = vi
      .spyOn(healthRepository, 'pingDatabase')
      .mockResolvedValueOnce({ connected: true, latencyMs: 2 });

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database.status).toBe('up');
    expect(JSON.stringify(res.body)).not.toContain('mysql://');
    spy.mockRestore();
  });

  it('returns 503 on /api/v1/health when database is unreachable', async () => {
    const spy = vi
      .spyOn(healthRepository, 'pingDatabase')
      .mockResolvedValueOnce({ connected: false, latencyMs: null });

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('DATABASE_UNAVAILABLE');
    spy.mockRestore();
  });

  it('validates pagination query bounds on /api/v1/foundation/modules', async () => {
    const res = await request(app).get('/api/v1/foundation/modules?page=0&limit=500');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns paginated modules on /api/v1/foundation/modules', async () => {
    const spy = vi.spyOn(foundationRepository, 'listModules').mockResolvedValueOnce({
      items: [
        {
          moduleNumber: '01',
          slug: 'project-foundation',
          name: 'Project Foundation and Architecture',
          routePrefix: '/api/v1/health',
          status: 'ACTIVE',
          version: '1.0.0',
        },
      ],
      total: 1,
    });

    const res = await request(app).get('/api/v1/foundation/modules?page=1&limit=10');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 1,
      totalPages: 1,
    });
    spy.mockRestore();
  });

  it('returns structured 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.stack).toBeUndefined();
  });
});
