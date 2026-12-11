import { describe, expect, it } from 'vitest';
import { seedTransactions } from '../data/seed';
import { filterTransactions, NO_CRITERIA } from './filterTransactions';

const ids = (criteria: Partial<typeof NO_CRITERIA>) =>
  filterTransactions(seedTransactions, { ...NO_CRITERIA, ...criteria })
    .map((t) => t.id)
    .sort();

describe('filterTransactions', () => {
  it('returns everything with no criteria', () => {
    expect(filterTransactions(seedTransactions, NO_CRITERIA)).toHaveLength(25);
  });

  it('filters by status', () => {
    expect(ids({ status: 'pending' })).toEqual(['txn_1020', 'txn_1021', 'txn_1022']);
    expect(ids({ status: 'declined' })).toEqual(['txn_1019']);
  });

  it('filters by type', () => {
    expect(ids({ type: 'refund' })).toEqual(['txn_1005']);
    expect(ids({ type: 'fee' })).toEqual(['txn_1009']);
  });

  it('combines status and type with AND', () => {
    // Type alone includes posted, pending and declined purchases...
    expect(ids({ type: 'purchase' })).toEqual(
      expect.arrayContaining(['txn_1002', 'txn_1019', 'txn_1020']),
    );
    // ...adding a status narrows it to rows matching both.
    expect(ids({ type: 'purchase', status: 'pending' })).toEqual([
      'txn_1020',
      'txn_1021',
      'txn_1022',
    ]);
  });

  it('combines search, status and type with AND', () => {
    expect(ids({ query: 'amazon', status: 'posted', type: 'purchase' })).toEqual([
      'txn_1011',
    ]);
    expect(ids({ query: 'amazon', status: 'pending', type: 'purchase' })).toEqual([
      'txn_1021',
    ]);
  });

  it('trims the search and ignores case', () => {
    expect(ids({ query: '  NetFlix ' })).toEqual(['txn_1007']);
  });

  it('returns [] when nothing matches', () => {
    expect(ids({ query: 'amazon', type: 'refund' })).toEqual([]);
    expect(filterTransactions([], NO_CRITERIA)).toEqual([]);
  });
});
