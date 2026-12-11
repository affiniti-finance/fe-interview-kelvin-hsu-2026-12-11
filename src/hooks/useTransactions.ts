import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { debounce } from '../lib/debounce';
import {
  filterTransactions,
  matchesCriteria,
  type StatusFilter,
  type TransactionCriteria,
  type TypeFilter,
} from '../lib/filterTransactions';
import { sortNewestFirst } from '../lib/sortTransactions';
import { validateTransaction } from '../lib/validateTransaction';
import type { Transaction, TransactionInput } from '../types';

export const SEARCH_DEBOUNCE_MS = 250;

export type LoadState = 'loading' | 'ready' | 'error';

export interface UseTransactions {
  /** The full account, unfiltered. Feeds the summary cards. */
  transactions: Transaction[];
  /** The rows that match the current search and filters. */
  results: Transaction[];
  loadState: LoadState;

  /** Current value of the search box (updates on every keystroke). */
  query: string;
  onSearch: (value: string) => void;
  status: StatusFilter;
  setStatus: (status: StatusFilter) => void;
  type: TypeFilter;
  setType: (type: TypeFilter) => void;
  /** True if the search box or either filter is set. */
  hasActiveCriteria: boolean;
  /** Reset search and filters, including any search still debouncing. */
  clearFilters: () => void;
  /** Whether a transaction would show under the criteria applied to `results`. */
  isVisible: (transaction: Transaction) => boolean;

  /** Add a transaction; returns it with its new id. Throws on invalid input. */
  createTransaction: (input: TransactionInput) => Transaction;
  /** Replace a transaction's fields, keeping its id. Throws on invalid input. */
  updateTransaction: (id: string, input: TransactionInput) => Transaction;
  deleteTransaction: (id: string) => void;
}

function idNumber(id: string): number {
  const n = Number(id.replace(/^txn_/, ''));
  return Number.isSafeInteger(n) ? n : 0;
}

function validOrThrow(input: TransactionInput): TransactionInput {
  const result = validateTransaction(input);
  if (!result.ok) {
    throw new Error(
      `Invalid transaction: ${Object.values(result.errors).join(' ')}`,
    );
  }
  return result.value;
}

/**
 * Owns the account's transactions, the search and filters, and changes to
 * the list.
 *
 * `transactions` is the single source of truth. `results` is derived from it
 * on every render, so the list, count and summary can never disagree.
 * Changes live only in memory: a page refresh reloads the seed data.
 */
export function useTransactions(): UseTransactions {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [type, setType] = useState<TypeFilter>('all');
  // Next id to hand out. Only ever increases, so deleted ids aren't reused.
  const nextId = useRef(1);

  useEffect(() => {
    let active = true;
    fetch('/api/transactions')
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json() as Promise<Transaction[]>;
      })
      .then((data) => {
        if (!active) return;
        nextId.current = Math.max(0, ...data.map((t) => idNumber(t.id))) + 1;
        setTransactions(sortNewestFirst(data));
        setLoadState('ready');
      })
      .catch(() => {
        if (active) setLoadState('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const debouncedSetQuery = useMemo(
    () => debounce(setDebouncedQuery, SEARCH_DEBOUNCE_MS),
    [],
  );
  useEffect(() => () => debouncedSetQuery.cancel(), [debouncedSetQuery]);

  const onSearch = useCallback(
    (value: string) => {
      setQuery(value);
      debouncedSetQuery(value);
    },
    [debouncedSetQuery],
  );

  const clearFilters = useCallback(() => {
    // Without this, a search typed just before clicking Clear would land
    // after the reset and filter an empty search box.
    debouncedSetQuery.cancel();
    setQuery('');
    setDebouncedQuery('');
    setStatus('all');
    setType('all');
  }, [debouncedSetQuery]);

  const criteria: TransactionCriteria = useMemo(
    () => ({ query: debouncedQuery, status, type }),
    [debouncedQuery, status, type],
  );

  const results = useMemo(
    () => filterTransactions(transactions, criteria),
    [transactions, criteria],
  );

  const isVisible = useCallback(
    (transaction: Transaction) => matchesCriteria(transaction, criteria),
    [criteria],
  );

  const createTransaction = useCallback((input: TransactionInput) => {
    const valid = validOrThrow(input); // before taking an id
    const created: Transaction = { id: `txn_${nextId.current++}`, ...valid };
    setTransactions((prev) => sortNewestFirst([...prev, created]));
    return created;
  }, []);

  const updateTransaction = useCallback(
    (id: string, input: TransactionInput) => {
      const updated: Transaction = { ...validOrThrow(input), id };
      setTransactions((prev) =>
        sortNewestFirst(prev.map((t) => (t.id === id ? updated : t))),
      );
      return updated;
    },
    [],
  );

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return {
    transactions,
    results,
    loadState,
    query,
    onSearch,
    status,
    setStatus,
    type,
    setType,
    hasActiveCriteria: query !== '' || status !== 'all' || type !== 'all',
    clearFilters,
    isVisible,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  };
}
