import { describe, expect, it } from 'vitest';
import { makeInput } from '../test/fixtures';
import { sortNewestFirst } from './sortTransactions';

const txn = (id: string, createdAt: string) => ({ id, ...makeInput({ createdAt }) });

describe('sortNewestFirst', () => {
  it('sorts by time, not by text, when timestamp formats differ', () => {
    const sorted = sortNewestFirst([
      txn('txn_1', '2026-06-01T10:00:00Z'),
      txn('txn_2', '2026-06-01T10:00:00.500Z'), // later, but sorts earlier as text
      txn('txn_3', '2026-06-01T12:00+02:00'), // 10:00Z, written differently
    ]);
    expect(sorted.map((t) => t.id)).toEqual(['txn_2', 'txn_3', 'txn_1']);
  });

  it('breaks ties by id, highest first, comparing numbers', () => {
    const at = '2026-06-01T00:00:00Z';
    const sorted = sortNewestFirst([txn('txn_999', at), txn('txn_1000', at)]);
    expect(sorted.map((t) => t.id)).toEqual(['txn_1000', 'txn_999']);
  });

  it('does not change the input array', () => {
    const input = [txn('txn_1', '2026-01-01T00:00:00Z'), txn('txn_2', '2026-02-01T00:00:00Z')];
    sortNewestFirst(input);
    expect(input.map((t) => t.id)).toEqual(['txn_1', 'txn_2']);
  });
});
