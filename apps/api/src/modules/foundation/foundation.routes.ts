import { Router } from 'express';
import { paginationQuerySchema } from '@ecommerce/shared';
import { validateRequest } from '../../middleware/validate.js';
import { getFoundationOverview, listFoundationModules } from './foundation.controller.js';

export const foundationRouter = Router();

foundationRouter.get('/overview', getFoundationOverview);
foundationRouter.get(
  '/modules',
  validateRequest({ query: paginationQuerySchema }),
  listFoundationModules,
);
