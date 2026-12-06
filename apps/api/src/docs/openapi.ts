import { env } from '../config/env.js';

export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Multi-Vendor E-Commerce System API',
    version: env.appVersion,
    description:
      'Versioned REST API (/api/v1) for the Multi-Vendor E-Commerce marketplace. Module 01 provides foundation health checks, public platform configuration, module registry, and OpenAPI documentation.',
  },
  servers: [
    {
      url: `http://localhost:${env.port}${env.apiPrefix}`,
      description: 'Local development API v1',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service and MySQL database connectivity verification' },
    {
      name: 'Foundation',
      description: 'Public platform settings, module registry, and role metadata',
    },
    {
      name: 'Auth',
      description: 'Registration, sign-in, MFA, verification, password reset, and sessions',
    },
    {
      name: 'AdminGovernance',
      description: 'User suspension, session revocation, seller approvals, and admin invitations',
    },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Verify API and MySQL database connectivity',
        responses: {
          '200': {
            description: 'API and MySQL database are healthy',
          },
          '503': {
            description: 'Database connectivity check failed',
          },
        },
      },
    },
    '/foundation/overview': {
      get: {
        tags: ['Foundation'],
        summary: 'Fetch public platform settings, active module registry, and role definitions',
        responses: {
          '200': {
            description: 'Foundation overview retrieved successfully',
          },
        },
      },
    },
    '/foundation/modules': {
      get: {
        tags: ['Foundation'],
        summary: 'List paginated marketplace module roadmap entries',
        parameters: [
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          '200': {
            description: 'Paginated module list returned',
          },
          '400': {
            description: 'Invalid pagination query parameters',
          },
        },
      },
    },
    '/auth/csrf': {
      get: { tags: ['Auth'], summary: 'Issue double-submit CSRF cookie token' },
    },
    '/auth/register': {
      post: { tags: ['Auth'], summary: 'Register customer account with email or phone' },
    },
    '/auth/login': {
      post: { tags: ['Auth'], summary: 'Authenticate user and issue HttpOnly session cookies' },
    },
    '/auth/mfa/verify-login': {
      post: { tags: ['Auth'], summary: 'Complete TOTP or backup-code MFA login challenge' },
    },
    '/auth/refresh': {
      post: { tags: ['Auth'], summary: 'Rotate refresh token and issue fresh access cookie' },
    },
    '/auth/logout': {
      post: { tags: ['Auth'], summary: 'Revoke current session and clear cookies' },
    },
    '/auth/forgot-password': {
      post: { tags: ['Auth'], summary: 'Request single-use password reset token' },
    },
    '/auth/reset-password': {
      post: { tags: ['Auth'], summary: 'Reset password and revoke all active sessions' },
    },
    '/auth/verify-contact': {
      post: { tags: ['Auth'], summary: 'Verify email or phone contact token' },
    },
    '/auth/resend-verification': {
      post: { tags: ['Auth'], summary: 'Re-issue email or phone verification token' },
    },
    '/auth/me': {
      get: { tags: ['Auth'], summary: 'Get authenticated user profile, roles, and permissions' },
    },
    '/auth/change-password': {
      post: { tags: ['Auth'], summary: 'Change password and revoke other active sessions' },
    },
    '/auth/sessions': {
      get: { tags: ['Auth'], summary: 'List active sessions for current user' },
    },
    '/auth/mfa/setup': {
      post: { tags: ['Auth'], summary: 'Generate TOTP secret and otpauth URI' },
    },
    '/auth/mfa/enable': {
      post: { tags: ['Auth'], summary: 'Verify TOTP code and enable MFA with backup codes' },
    },
    '/auth/seller-application': {
      post: { tags: ['Auth'], summary: 'Submit seller onboarding application' },
    },
    '/auth/invitations/accept': {
      post: { tags: ['Auth'], summary: 'Accept controlled admin/staff invitation' },
    },
    '/admin/users': {
      get: { tags: ['AdminGovernance'], summary: 'List marketplace users and session counts' },
    },
    '/admin/users/{id}/suspend': {
      post: { tags: ['AdminGovernance'], summary: 'Suspend account and revoke all sessions' },
    },
    '/admin/users/{id}/reactivate': {
      post: { tags: ['AdminGovernance'], summary: 'Reactivate suspended user account' },
    },
    '/admin/seller-applications/{id}/review': {
      post: { tags: ['AdminGovernance'], summary: 'Approve or reject seller onboarding' },
    },
    '/admin/invitations': {
      post: { tags: ['AdminGovernance'], summary: 'Create controlled admin/staff invitation' },
    },
  },
} as const;
