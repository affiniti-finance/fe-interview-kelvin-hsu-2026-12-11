import type { Transaction } from '../types';

/** Current balance in cents: the sum of posted transactions. */
export function computeBalanceCents(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.status === 'posted')
    .reduce((sum, t) => sum + t.amountCents, 0);
}

/** Pending authorizations in cents: pending charges, shown as a positive total. */
export function computePendingAuthCents(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.status === 'pending' && t.amountCents < 0)
    .reduce((sum, t) => sum + Math.abs(t.amountCents), 0);
}
