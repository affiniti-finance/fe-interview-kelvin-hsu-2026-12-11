import type { Transaction } from '../types';

/** Current balance in cents: the sum of posted transactions. */
export function computeBalanceCents(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.status === 'posted')
    .reduce((sum, t) => sum + t.amountCents, 0);
}
