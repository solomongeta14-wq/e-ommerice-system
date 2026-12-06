import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from '../docs/openapi.js';
import { adminAuthRouter } from '../modules/adminAuth/adminAuth.routes.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { foundationRouter } from '../modules/foundation/foundation.routes.js';
import { healthRouter } from '../modules/health/health.routes.js';

export const v1Router = Router();

v1Router.use('/health', healthRouter);
v1Router.use('/foundation', foundationRouter);
v1Router.use('/auth', authRouter);
v1Router.use('/admin', adminAuthRouter);

v1Router.get('/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

v1Router.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
