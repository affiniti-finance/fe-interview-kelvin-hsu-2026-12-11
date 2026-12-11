// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { seedTransactions } from '../data/seed';
import { computeBalanceCents, computePendingAuthCents } from '../lib/balance';
import {
  makeInput,
  SEED_BALANCE_CENTS,
  SEED_PENDING_AUTH_CENTS,
  stubTransactionsApi,
} from '../test/fixtures';
import { SEARCH_DEBOUNCE_MS, useTransactions } from './useTransactions';

const ALL = seedTransactions.length;

beforeEach(() => {
  stubTransactionsApi();
});

async function renderLoaded() {
  const hook = renderHook(() => useTransactions());
  await waitFor(() => expect(hook.result.current.loadState).toBe('ready'));
  expect(hook.result.current.results).toHaveLength(ALL);
  return hook;
}
type Hook = Awaited<ReturnType<typeof renderLoaded>>;

/** Type one character at a time, the way a person does. */
function type(hook: Hook, text: string) {
  for (let i = 1; i <= text.length; i++) {
    act(() => hook.result.current.onSearch(text.slice(0, i)));
  }
}

const descriptions = (hook: Hook) =>
  hook.result.current.results.map((t) => t.description);
const balance = (hook: Hook) => computeBalanceCents(hook.result.current.transactions);
const pendingAuth = (hook: Hook) =>
  computePendingAuthCents(hook.result.current.transactions);
const byId = (hook: Hook, id: string) =>
  hook.result.current.transactions.find((t) => t.id === id);

describe('loading', () => {
  it('reports an error when the request fails', async () => {
    stubTransactionsApi({ fail: true });
    const hook = renderHook(() => useTransactions());
    await waitFor(() => expect(hook.result.current.loadState).toBe('error'));
    expect(hook.result.current.transactions).toEqual([]);
  });
});

describe('search', () => {
  it('filters by the text currently in the box', async () => {
    const hook = await renderLoaded();
    // Pasting "netflix" is a single change event.
    act(() => hook.result.current.onSearch('netflix'));
    await waitFor(() => expect(descriptions(hook)).toEqual(['NETFLIX.COM']));
  });

  it('shows the full list again after the search box is cleared', async () => {
    const hook = await renderLoaded();
    type(hook, 'starbucks');
    await waitFor(() => expect(hook.result.current.results).toHaveLength(1));
    act(() => hook.result.current.onSearch(''));
    await waitFor(() => expect(hook.result.current.results).toHaveLength(ALL));
  });

  it('ignores case', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.onSearch('NetFlix'));
    await waitFor(() => expect(descriptions(hook)).toEqual(['NETFLIX.COM']));
  });

  it('treats a search of only spaces as no search', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.onSearch('star'));
    await waitFor(() => expect(hook.result.current.results).toHaveLength(1));
    act(() => hook.result.current.onSearch('   '));
    await waitFor(() => expect(hook.result.current.results).toHaveLength(ALL));
  });

  it('matches symbols literally', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.onSearch('DOORDASH*'));
    await waitFor(() => expect(descriptions(hook)).toEqual(['DOORDASH*RAMEN NAGI']));
    act(() => hook.result.current.onSearch('pg&e'));
    await waitFor(() => expect(descriptions(hook)).toEqual(['PG&E UTILITY PAYMENT']));
  });
});

describe('status and type filters', () => {
  it('applies a status filter immediately, without the search delay', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.setStatus('pending'));
    // No waitFor: this must hold on the very next render.
    expect(hook.result.current.results.map((t) => t.id).sort()).toEqual([
      'txn_1020',
      'txn_1021',
      'txn_1022',
    ]);
  });

  it('returns the full list when the filter goes back to All', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.setType('refund'));
    expect(hook.result.current.results).toHaveLength(1);
    act(() => hook.result.current.setType('all'));
    expect(hook.result.current.results).toHaveLength(ALL);
  });

  it('combines search, status and type with AND', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.onSearch('amazon'));
    act(() => hook.result.current.setType('purchase'));
    act(() => hook.result.current.setStatus('pending'));
    await waitFor(() =>
      expect(hook.result.current.results.map((t) => t.id)).toEqual(['txn_1021']),
    );
  });

  it('uses the latest filter when it changes while a search is still waiting', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.onSearch('amazon'));
    act(() => hook.result.current.setStatus('posted')); // before the search lands
    await waitFor(() =>
      expect(hook.result.current.results.map((t) => t.id)).toEqual(['txn_1011']),
    );
  });

  it('clearFilters resets search, status and type', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.onSearch('amazon'));
    act(() => hook.result.current.setStatus('pending'));
    act(() => hook.result.current.setType('purchase'));
    await waitFor(() => expect(hook.result.current.results).toHaveLength(1));
    expect(hook.result.current.hasActiveCriteria).toBe(true);

    act(() => hook.result.current.clearFilters());

    expect(hook.result.current.query).toBe('');
    expect(hook.result.current.status).toBe('all');
    expect(hook.result.current.type).toBe('all');
    expect(hook.result.current.hasActiveCriteria).toBe(false);
    expect(hook.result.current.results).toHaveLength(ALL);
  });

  it('clearFilters cancels a search that is still waiting to apply', async () => {
    const hook = await renderLoaded();
    type(hook, 'star');
    act(() => hook.result.current.clearFilters()); // within the debounce window

    // Wait past the debounce: the old search must not come back.
    await act(() => new Promise((r) => setTimeout(r, SEARCH_DEBOUNCE_MS + 100)));
    expect(hook.result.current.query).toBe('');
    expect(hook.result.current.results).toHaveLength(ALL);
  });
});

describe('create', () => {
  it('adds a posted transaction to the list, results and balance', async () => {
    const hook = await renderLoaded();
    let id = '';
    act(() => {
      id = hook.result.current.createTransaction(makeInput({ amountCents: -2500 })).id;
    });
    expect(id).toBe('txn_1026');
    expect(hook.result.current.transactions).toHaveLength(ALL + 1);
    expect(hook.result.current.results.map((t) => t.id)).toContain(id);
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS - 2500);
  });

  it('inserts in date order, newest first', async () => {
    const hook = await renderLoaded();
    act(() => {
      hook.result.current.createTransaction(
        makeInput({ createdAt: '2026-05-31T15:00:00Z' }),
      );
    });
    const dates = hook.result.current.transactions.map((t) => Date.parse(t.createdAt));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it('adds a pending charge to pending authorizations, not the balance', async () => {
    const hook = await renderLoaded();
    act(() => {
      hook.result.current.createTransaction(
        makeInput({ status: 'pending', amountCents: -999 }),
      );
    });
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS);
    expect(pendingAuth(hook)).toBe(SEED_PENDING_AUTH_CENTS + 999);
  });

  it('keeps a transaction hidden by the current search out of results', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.onSearch('netflix'));
    await waitFor(() => expect(hook.result.current.results).toHaveLength(1));

    let created = hook.result.current.transactions[0];
    act(() => {
      created = hook.result.current.createTransaction(makeInput({ description: 'Gym' }));
    });
    expect(hook.result.current.transactions).toHaveLength(ALL + 1);
    expect(hook.result.current.results).toHaveLength(1);
    expect(hook.result.current.isVisible(created)).toBe(false);
  });

  it('throws on invalid input and changes nothing', async () => {
    const hook = await renderLoaded();
    expect(() =>
      hook.result.current.createTransaction(makeInput({ amountCents: 0 })),
    ).toThrow(/zero/);
    expect(hook.result.current.transactions).toHaveLength(ALL);

    // The rejected attempt didn't use up an id.
    let id = '';
    act(() => {
      id = hook.result.current.createTransaction(makeInput()).id;
    });
    expect(id).toBe('txn_1026');
  });

  it('never reuses the id of a deleted transaction', async () => {
    const hook = await renderLoaded();
    act(() => {
      hook.result.current.createTransaction(makeInput()); // txn_1026
    });
    act(() => hook.result.current.deleteTransaction('txn_1026'));
    let id = '';
    act(() => {
      id = hook.result.current.createTransaction(makeInput()).id;
    });
    expect(id).toBe('txn_1027');
  });
});

describe('update', () => {
  const NETFLIX = 'txn_1007'; // posted, -1599
  const ZELLE = 'txn_1024'; // posted, +12000

  it('keeps the id and moves the row when the date changes', async () => {
    const hook = await renderLoaded();
    act(() => {
      hook.result.current.updateTransaction(
        NETFLIX,
        makeInput({ description: 'NETFLIX.COM', createdAt: '2026-06-09T00:00:00Z' }),
      );
    });
    expect(hook.result.current.transactions[0].id).toBe(NETFLIX);
    expect(hook.result.current.transactions).toHaveLength(ALL);
  });

  it('updates the balance when the amount changes', async () => {
    const hook = await renderLoaded();
    const before = byId(hook, NETFLIX)!;
    act(() => {
      hook.result.current.updateTransaction(NETFLIX, { ...before, amountCents: -2599 });
    });
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS - 1000);
  });

  it('posted charge → pending moves it from the balance to pending', async () => {
    const hook = await renderLoaded();
    const before = byId(hook, NETFLIX)!;
    act(() => {
      hook.result.current.updateTransaction(NETFLIX, { ...before, status: 'pending' });
    });
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS + 1599);
    expect(pendingAuth(hook)).toBe(SEED_PENDING_AUTH_CENTS + 1599);
  });

  it('posted deposit → pending leaves the balance but not pending charges', async () => {
    const hook = await renderLoaded();
    const before = byId(hook, ZELLE)!;
    act(() => {
      hook.result.current.updateTransaction(ZELLE, { ...before, status: 'pending' });
    });
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS - 12000);
    expect(pendingAuth(hook)).toBe(SEED_PENDING_AUTH_CENTS);
  });

  it('posted charge → declined leaves the balance', async () => {
    const hook = await renderLoaded();
    const before = byId(hook, NETFLIX)!;
    act(() => {
      hook.result.current.updateTransaction(NETFLIX, { ...before, status: 'declined' });
    });
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS + 1599);
  });

  it('ignores an id smuggled into the input', async () => {
    const hook = await renderLoaded();
    const before = byId(hook, NETFLIX)!;
    act(() => {
      hook.result.current.updateTransaction(NETFLIX, {
        ...before,
        id: 'txn_9999',
      } as never);
    });
    expect(byId(hook, NETFLIX)).toBeDefined();
    expect(byId(hook, 'txn_9999')).toBeUndefined();
  });

  it('throws on invalid input and changes nothing', async () => {
    const hook = await renderLoaded();
    const before = byId(hook, NETFLIX)!;
    expect(() =>
      hook.result.current.updateTransaction(NETFLIX, { ...before, description: '  ' }),
    ).toThrow(/description/);
    expect(byId(hook, NETFLIX)).toEqual(before);
  });
});

describe('delete', () => {
  it('removes the transaction from the list, results and balance', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.deleteTransaction('txn_1001')); // payroll +320000
    expect(hook.result.current.results.map((t) => t.id)).not.toContain('txn_1001');
    expect(hook.result.current.transactions).toHaveLength(ALL - 1);
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS - 320000);
  });

  it('can delete every transaction', async () => {
    const hook = await renderLoaded();
    act(() => {
      for (const t of seedTransactions) hook.result.current.deleteTransaction(t.id);
    });
    expect(hook.result.current.transactions).toEqual([]);
    expect(balance(hook)).toBe(0);
  });
});

describe('changes with filters active', () => {
  it('shows and hides a transaction as it starts and stops matching', async () => {
    const hook = await renderLoaded();
    act(() => hook.result.current.setStatus('posted'));

    let id = '';
    act(() => {
      id = hook.result.current.createTransaction(makeInput({ amountCents: -500 })).id;
    });
    expect(hook.result.current.results.map((t) => t.id)).toContain(id);
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS - 500);

    act(() => {
      hook.result.current.updateTransaction(
        id,
        makeInput({ amountCents: -500, status: 'pending' }),
      );
    });
    expect(hook.result.current.results.map((t) => t.id)).not.toContain(id);
    expect(balance(hook)).toBe(SEED_BALANCE_CENTS);
    expect(pendingAuth(hook)).toBe(SEED_PENDING_AUTH_CENTS + 500);
  });
});
