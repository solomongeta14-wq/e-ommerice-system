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
  },
} as const;
