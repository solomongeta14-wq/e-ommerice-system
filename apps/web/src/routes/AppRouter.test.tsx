import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUserDto } from '@ecommerce/shared';
import { AuthProvider } from '@/contexts/AuthContext';
import { AppRouter } from './AppRouter';

function mockFetchForUser(user: AuthUserDto | null) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url.includes('/auth/me')) {
        if (!user) {
          return {
            ok: false,
            status: 401,
            json: async () => ({
              success: false,
              error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
              meta: { requestId: 'test', timestamp: new Date().toISOString() },
            }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: { user },
            meta: { requestId: 'test', timestamp: new Date().toISOString() },
          }),
        };
      }

      if (url.includes('/auth/refresh')) {
        return {
          ok: false,
          status: 401,
          json: async () => ({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'No refresh token' },
            meta: { requestId: 'test', timestamp: new Date().toISOString() },
          }),
        };
      }

      return {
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
      };
    }),
  );
}

const SAMPLE_SELLER: AuthUserDto = {
  id: 'user_seller_1',
  fullName: 'Selamawit Bekele',
  email: 'selam@example.com',
  phone: '+251911223344',
  status: 'ACTIVE',
  emailVerifiedAt: new Date().toISOString(),
  phoneVerifiedAt: null,
  mfaEnabled: false,
  mfaRequired: false,
  roles: ['SELLER'],
  permissions: ['seller.shop.manage'],
  lastLoginAt: null,
  createdAt: new Date().toISOString(),
  sellerApplication: null,
};

const SAMPLE_CUSTOMER: AuthUserDto = {
  ...SAMPLE_SELLER,
  id: 'user_cust_1',
  fullName: 'Abebe Bikila',
  roles: ['CUSTOMER'],
  permissions: ['customer.profile.manage', 'customer.seller.apply'],
};

describe('AppRouter route groups, RBAC guards, and auth routes', () => {
  beforeEach(() => {
    mockFetchForUser(null);
  });

  it('renders public storefront at root route', async () => {
    window.history.pushState({}, '', '/');
    render(
      <AuthProvider>
        <AppRouter />
      </AuthProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Multi-Vendor E-Commerce Platform/i }),
    ).toBeInTheDocument();
  });

  it('renders 404 page for unmatched public routes', async () => {
    window.history.pushState({}, '', '/unknown-page-xyz');
    render(
      <AuthProvider>
        <AppRouter />
      </AuthProvider>,
    );

    expect(await screen.findByRole('heading', { name: /Page not found/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors on /seller to /auth/login', async () => {
    window.history.pushState({}, '', '/seller');
    render(
      <AuthProvider>
        <AppRouter />
      </AuthProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Sign in to EthioMarket/i }),
    ).toBeInTheDocument();
  });

  it('denies CUSTOMER access to /admin with Access Denied (403)', async () => {
    mockFetchForUser(SAMPLE_CUSTOMER);
    window.history.pushState({}, '', '/admin');
    render(
      <AuthProvider>
        <AppRouter />
      </AuthProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Access Denied \(403\)/i }),
    ).toBeInTheDocument();
  });

  it('allows authenticated SELLER into /seller portal', async () => {
    mockFetchForUser(SAMPLE_SELLER);
    window.history.pushState({}, '', '/seller');
    render(
      <AuthProvider>
        <AppRouter />
      </AuthProvider>,
    );

    expect(await screen.findByRole('heading', { name: /Seller Center/i })).toBeInTheDocument();
  });

  it('renders customer registration route /auth/register', async () => {
    window.history.pushState({}, '', '/auth/register');
    render(
      <AuthProvider>
        <AppRouter />
      </AuthProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Create Customer Account/i }),
    ).toBeInTheDocument();
  });
});
