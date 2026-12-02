import { z } from 'zod';

/**
 * Standard pagination query validation enforcing bounded page sizes (1..100).
 */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/**
 * CUID/UUID-safe non-empty identifier route parameter validation.
 */
export const idParamSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, 'Identifier is required')
    .max(64, 'Identifier exceeds maximum length')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Identifier contains invalid characters'),
});

/**
 * Decimal-safe monetary string schema (up to 10 integer digits and 2 fractional digits).
 */
export const decimalMoneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, 'Amount must be a non-negative decimal with at most 2 decimals');

export const healthStatusSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  environment: z.enum(['development', 'test', 'production']),
  uptimeSeconds: z.number().nonnegative(),
  database: z.object({
    status: z.enum(['up', 'down']),
    latencyMs: z.number().nonnegative().nullable(),
  }),
});
