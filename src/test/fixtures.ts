import { vi } from 'vitest';
import { seedTransactions } from '../data/seed';
import type { Transaction, TransactionInput } from '../types';

/** Make `fetch('/api/transactions')` return the seed data (or fail). */
export function stubTransactionsApi(
  options: { fail?: boolean; data?: Transaction[] } = {},
) {
  const fetchMock = vi.fn(async () =>
    options.fail
      ? { ok: false, status: 500, json: async () => ({}) }
      : { ok: true, status: 200, json: async () => structuredClone(options.data ?? seedTransactions) },
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function makeInput(overrides: Partial<TransactionInput> = {}): TransactionInput {
  return {
    description: 'Test charge',
    amountCents: -1000,
    currency: 'USD',
    status: 'posted',
    type: 'purchase',
    merchantCategory: 'shopping',
    createdAt: '2026-06-10T12:00:00Z',
    ...overrides,
  };
}

/** Seed figures, for checking the summary moves by the right amount. */
export const SEED_BALANCE_CENTS = 64239;
export const SEED_PENDING_AUTH_CENTS = 7484;
