import { describe, expect, it } from 'vitest';
import { seedTransactions } from '../data/seed';
import type { Transaction } from '../types';
import { computeBalanceCents } from './balance';

function txn(amountCents: number, status: Transaction['status'] = 'posted'): Transaction {
  return {
    id: `txn_${amountCents}_${status}`,
    description: 'test',
    amountCents,
    currency: 'USD',
    status,
    type: 'purchase',
    merchantCategory: 'shopping',
    createdAt: '2026-06-01T00:00:00Z',
  };
}

describe('computeBalanceCents', () => {
  it('returns 64,239 cents ($642.39) for the seed account', () => {
    expect(computeBalanceCents(seedTransactions)).toBe(64239);
  });

  it('subtracts charges and adds deposits', () => {
    expect(computeBalanceCents([txn(10000), txn(-2500)])).toBe(7500);
  });

  it('ignores pending and declined transactions', () => {
    expect(
      computeBalanceCents([txn(10000), txn(-2500, 'pending'), txn(-9999, 'declined')]),
    ).toBe(10000);
  });

  it('returns 0 for an empty list', () => {
    expect(computeBalanceCents([])).toBe(0);
  });
});
