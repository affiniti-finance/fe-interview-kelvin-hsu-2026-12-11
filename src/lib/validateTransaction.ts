import {
  MERCHANT_CATEGORIES,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  type TransactionInput,
} from '../types';

export type FieldErrors = Partial<Record<keyof TransactionInput, string>>;

export type ValidationResult =
  | { ok: true; value: TransactionInput }
  | { ok: false; errors: FieldErrors };

export const MAX_DESCRIPTION_LENGTH = 100;

const ISO_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

function isOneOf<T extends string>(
  options: readonly T[],
  value: unknown,
): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

/** True for a real date and time, e.g. rejects month 13 or Feb 30. */
function isValidIsoDateTime(value: string): boolean {
  if (!ISO_DATE_TIME.test(value) || Number.isNaN(Date.parse(value))) {
    return false;
  }
  // Date.parse rolls "2026-02-30" over to March 2; compare the date part back.
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  return (
    probe.getUTCFullYear() === y &&
    probe.getUTCMonth() === m - 1 &&
    probe.getUTCDate() === d
  );
}

/**
 * Check untrusted input and return a clean `TransactionInput`: description
 * trimmed, unknown fields (including any `id`) dropped.
 */
export function validateTransaction(input: unknown): ValidationResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, errors: { description: 'Invalid transaction.' } };
  }
  const raw = input as Record<string, unknown>;
  const errors: FieldErrors = {};

  const description =
    typeof raw.description === 'string' ? raw.description.trim() : '';
  if (description === '') {
    errors.description = 'Enter a description.';
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep the description to ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
  }

  const { amountCents } = raw;
  if (typeof amountCents !== 'number' || !Number.isSafeInteger(amountCents)) {
    errors.amountCents = 'Enter an amount in whole cents.';
  } else if (amountCents === 0) {
    errors.amountCents = 'The amount can’t be zero.';
  }

  if (raw.currency !== 'USD') {
    errors.currency = 'Only USD is supported.';
  }
  if (!isOneOf(TRANSACTION_STATUSES, raw.status)) {
    errors.status = 'Choose a status.';
  }
  if (!isOneOf(TRANSACTION_TYPES, raw.type)) {
    errors.type = 'Choose a type.';
  }
  if (!isOneOf(MERCHANT_CATEGORIES, raw.merchantCategory)) {
    errors.merchantCategory = 'Choose a category.';
  }
  if (typeof raw.createdAt !== 'string' || !isValidIsoDateTime(raw.createdAt)) {
    errors.createdAt = 'Enter a valid date and time.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      description,
      amountCents: amountCents as number,
      currency: 'USD',
      status: raw.status as TransactionInput['status'],
      type: raw.type as TransactionInput['type'],
      merchantCategory: raw.merchantCategory as TransactionInput['merchantCategory'],
      createdAt: raw.createdAt as string,
    },
  };
}
