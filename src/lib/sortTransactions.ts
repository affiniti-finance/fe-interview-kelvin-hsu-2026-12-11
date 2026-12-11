import type { Transaction } from '../types';

/**
 * Newest first. Compares parsed times rather than strings, because
 * "…00Z" and "…00.000Z" are the same instant but sort differently as text.
 * Ties (same instant) fall back to the id, highest first.
 */
export function sortNewestFirst(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort(
    (a, b) =>
      Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
      b.id.localeCompare(a.id, 'en', { numeric: true }),
  );
}
