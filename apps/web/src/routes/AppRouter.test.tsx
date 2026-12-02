import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AppRouter } from './AppRouter';

describe('AppRouter route groups and 404 handling', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            status: 'ok',
            service: 'ecommerce-api',
            version: '1.0.0',
            environment: 'test',
            uptimeSeconds: 1,
            database: { status: 'up', latencyMs: 2 },
            settings: [],
            roles: [],
            modules: [],
          },
          meta: { requestId: 'test', timestamp: new Date().toISOString() },
        }),
      }),
    );
  });

  it('renders public storefront at root route', async () => {
    window.history.pushState({}, '', '/');
    render(<AppRouter />);

    expect(
      await screen.findByRole('heading', { name: /Multi-Vendor E-Commerce Platform/i }),
    ).toBeInTheDocument();
  });

  it('renders 404 page for unmatched public routes', async () => {
    window.history.pushState({}, '', '/unknown-page-xyz');
    render(<AppRouter />);

    expect(await screen.findByRole('heading', { name: /Page not found/i })).toBeInTheDocument();
  });

  it('renders seller portal route group', async () => {
    window.history.pushState({}, '', '/seller');
    render(<AppRouter />);

    expect(await screen.findByRole('heading', { name: /Seller Center/i })).toBeInTheDocument();
  });
});
