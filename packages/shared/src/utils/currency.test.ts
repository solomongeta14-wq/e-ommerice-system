import { describe, expect, it } from 'vitest';
import {
  formatEtb,
  minorUnitsToDecimalString,
  parseDecimalToMinorUnits,
} from './currency.js';

describe('ETB decimal-safe currency helpers', () => {
  it('parses decimal strings to minor units without floating-point drift', () => {
    expect(parseDecimalToMinorUnits('0')).toBe(0);
    expect(parseDecimalToMinorUnits('19.99')).toBe(1999);
    expect(parseDecimalToMinorUnits('1250.5')).toBe(125050);
    expect(parseDecimalToMinorUnits('0.1')).toBe(10);
    expect(parseDecimalToMinorUnits('0.2')).toBe(20);
    expect(
      minorUnitsToDecimalString(parseDecimalToMinorUnits('0.1') + parseDecimalToMinorUnits('0.2')),
    ).toBe('0.30');
  });

  it('rejects invalid monetary formats', () => {
    expect(() => parseDecimalToMinorUnits('12.345')).toThrow();
    expect(() => parseDecimalToMinorUnits('abc')).toThrow();
  });

  it('formats ETB amounts cleanly', () => {
    const formatted = formatEtb('1499.50');
    expect(formatted).toContain('1,499.50');
    expect(formatted).toMatch(/ETB|Br/);
  });
});
