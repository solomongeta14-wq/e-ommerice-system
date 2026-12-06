import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/contexts/AuthContext';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

describe('Auth pages: LoginPage and RegisterPage', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();

        if (url.includes('/auth/me')) {
          return {
            ok: false,
            status: 401,
            json: async () => ({
              success: false,
              error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
              meta: { requestId: 'req-1', timestamp: new Date().toISOString() },
            }),
          };
        }

        if (url.includes('/auth/csrf')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              data: { csrfToken: 'csrf-test-token' },
              meta: { requestId: 'req-2', timestamp: new Date().toISOString() },
            }),
          };
        }

        if (url.includes('/auth/login')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              data: {
                requiresMfa: true,
                mfaChallengeToken: 'mfa_challenge_token_value',
                methods: ['TOTP', 'BACKUP_CODE'],
                message: 'Enter authenticator code',
              },
              meta: { requestId: 'req-3', timestamp: new Date().toISOString() },
            }),
          };
        }

        if (url.includes('/auth/register')) {
          return {
            ok: true,
            status: 201,
            json: async () => ({
              success: true,
              data: {
                user: {
                  id: 'u1',
                  fullName: 'Tigist Haile',
                  email: 'tigist@example.com',
                  phone: '+251911223344',
                  status: 'ACTIVE',
                  emailVerifiedAt: null,
                  phoneVerifiedAt: null,
                  mfaEnabled: false,
                  mfaRequired: false,
                  roles: ['CUSTOMER'],
                  permissions: [],
                  lastLoginAt: null,
                  createdAt: new Date().toISOString(),
                  sellerApplication: null,
                },
                verificationRequired: true,
                message: 'Account created.',
                verificationPreview: {
                  channel: 'EMAIL',
                  target: 'tigist@example.com',
                  token: 'verify-preview-1234',
                  expiresAt: new Date().toISOString(),
                },
              },
              meta: { requestId: 'req-4', timestamp: new Date().toISOString() },
            }),
          };
        }

        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {},
            meta: { requestId: 'req-5', timestamp: new Date().toISOString() },
          }),
        };
      }),
    );
  });

  it('transitions LoginPage into two-factor verification step when MFA is required', async () => {
    render(
      <MemoryRouter initialEntries={['/auth/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/auth/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText(/Email or Phone Number/i), {
      target: { value: 'admin@ethiomarket.et' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'StrongPass!2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Two-Factor Verification/i })).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Authenticator or Backup Code/i)).toBeInTheDocument();
  });

  it('registers customer on RegisterPage and displays verification preview', async () => {
    render(
      <MemoryRouter initialEntries={['/auth/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/auth/register" element={<RegisterPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText(/Full Name/i), {
      target: { value: 'Tigist Haile' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'tigist@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number/i), {
      target: { value: '0911223344' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password!2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(screen.getByText(/Account created for Tigist Haile/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/verify-preview-1234/i)).toBeInTheDocument();
  });
});
