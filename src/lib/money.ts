/**
 * Money formatting helpers.
 *
 * Values are stored and computed everywhere as signed integer cents. We only
 * convert to a floating-point dollar amount at the very last moment, for
 * display, inside these helpers.
 */

/**
 * Format signed integer cents as a localized currency string.
 *
 * @example formatCents(-8742)  // "-$87.42"
 * @example formatCents(320000) // "$3,200.00"
 */
export function formatCents(amountCents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amountCents / 100);
}

/**
 * Parse a dollar amount typed by a person into non-negative integer cents,
 * without floating-point maths (0.29 * 100 is 28.999999999999996).
 *
 * Accepts "12", "12.5", "12.50", ".5", "12.", "1,234.56", "$12.50", and
 * surrounding spaces. Returns null for anything else, including a minus
 * sign (the sign comes from the Charge / Deposit choice), more than two
 * decimal places, badly placed commas, and amounts too large to be exact.
 *
 * @example parseDollarsToCents('0.29') // 29
 */
export function parseDollarsToCents(text: string): number | null {
  const match = /^\$?(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d{0,2}))?$/.exec(
    text.trim(),
  );
  if (!match) return null;
  const [, whole, fraction] = match;
  if (whole === undefined && !fraction) return null; // "", "." or "$"
  const cents =
    Number((whole ?? '0').replace(/,/g, '')) * 100 +
    Number((fraction ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

/**
 * Format cents as a plain dollar amount for a form field, dropping the sign.
 *
 * @example centsToDollarsInput(-1250) // "12.50"
 */
export function centsToDollarsInput(amountCents: number): string {
  const abs = Math.abs(amountCents);
  return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
