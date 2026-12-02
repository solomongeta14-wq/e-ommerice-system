import { describe, expect, it } from 'vitest';
import { decimalMoneySchema, idParamSchema, paginationQuerySchema } from './common.js';

describe('shared validation schemas', () => {
  it('applies defaults and upper bounds on pagination queries', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(paginationQuerySchema.parse({ page: '3', limit: '50' })).toEqual({ page: 3, limit: 50 });
    expect(() => paginationQuerySchema.parse({ page: 0, limit: 20 })).toThrow();
    expect(() => paginationQuerySchema.parse({ page: 1, limit: 200 })).toThrow();
  });

  it('validates identifier parameters safely', () => {
    expect(idParamSchema.parse({ id: 'usr_01ABC' })).toEqual({ id: 'usr_01ABC' });
    expect(() => idParamSchema.parse({ id: '' })).toThrow();
    expect(() => idParamSchema.parse({ id: '../etc/passwd' })).toThrow();
  });

  it('validates decimal money strings with at most 2 decimals', () => {
    expect(decimalMoneySchema.parse('250.00')).toBe('250.00');
    expect(() => decimalMoneySchema.parse('-10.00')).toThrow();
    expect(() => decimalMoneySchema.parse('10.999')).toThrow();
  });
});
