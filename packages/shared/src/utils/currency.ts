/**
 * Decimal-safe ETB money helpers using integer minor units (santim = 1/100 ETB)
 * to prevent floating-point rounding drift in order and payment calculations.
 */
export const DEFAULT_CURRENCY = 'ETB' as const;

/**
 * Parses a decimal string (e.g. "1250.50") into integer minor units (125050).
 */
export function parseDecimalToMinorUnits(amount: string): number {
  const trimmed = amount.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(trimmed)) {
    throw new Error(`Invalid monetary decimal format: "${amount}"`);
  }

  const isNegative = trimmed.startsWith('-');
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;
  const [wholePart = '0', fracPart = ''] = unsigned.split('.');
  const paddedFrac = fracPart.padEnd(2, '0');
  const minor = Number(wholePart) * 100 + Number(paddedFrac);

  if (!Number.isSafeInteger(minor)) {
    throw new Error(`Monetary amount exceeds safe integer precision: "${amount}"`);
  }

  return isNegative ? -minor : minor;
}

/**
 * Converts integer minor units (e.g. 125050) back to a canonical 2-decimal string ("1250.50").
 */
export function minorUnitsToDecimalString(minorUnits: number): string {
  if (!Number.isSafeInteger(minorUnits)) {
    throw new Error(`Minor units must be a safe integer, received: ${minorUnits}`);
  }
  const sign = minorUnits < 0 ? '-' : '';
  const abs = Math.abs(minorUnits);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}

/**
 * Formats integer minor units or a decimal string for display in ETB.
 */
export function formatEtb(
  value: number | string,
  options: { fromMinorUnits?: boolean; locale?: string } = {},
): string {
  const { fromMinorUnits = false, locale = 'en-ET' } = options;
  const minor =
    typeof value === 'string'
      ? parseDecimalToMinorUnits(value)
      : fromMinorUnits
        ? value
        : parseDecimalToMinorUnits(value.toFixed(2));

  const major = minor / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: DEFAULT_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major);
}
