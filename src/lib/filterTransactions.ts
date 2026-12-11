import type { Transaction, TransactionStatus, TransactionType } from '../types';

export type StatusFilter = TransactionStatus | 'all';
export type TypeFilter = TransactionType | 'all';

export interface TransactionCriteria {
  /** Case-insensitive substring of the description. Blank matches everything. */
  query: string;
  status: StatusFilter;
  type: TypeFilter;
}

export const NO_CRITERIA: TransactionCriteria = {
  query: '',
  status: 'all',
  type: 'all',
};

/** True if the transaction passes every criterion (search AND status AND type). */
export function matchesCriteria(
  transaction: Transaction,
  { query, status, type }: TransactionCriteria,
): boolean {
  if (status !== 'all' && transaction.status !== status) return false;
  if (type !== 'all' && transaction.type !== type) return false;
  const term = query.trim().toLowerCase();
  return term === '' || transaction.description.toLowerCase().includes(term);
}

export function filterTransactions(
  transactions: Transaction[],
  criteria: TransactionCriteria,
): Transaction[] {
  return transactions.filter((t) => matchesCriteria(t, criteria));
}
