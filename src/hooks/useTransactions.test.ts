// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedTransactions } from '../data/seed';
import { useTransactions } from './useTransactions';

/** Feed the hook the seed data instead of calling the real API. */
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ json: async () => seedTransactions })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function renderLoaded() {
  const hook = renderHook(() => useTransactions());
  await waitFor(() =>
    expect(hook.result.current.results).toHaveLength(seedTransactions.length),
  );
  return hook;
}

/** Type one character at a time, the way a person does. */
function type(hook: Awaited<ReturnType<typeof renderLoaded>>, text: string) {
  for (let i = 1; i <= text.length; i++) {
    act(() => hook.result.current.onSearch(text.slice(0, i)));
  }
}

describe('useTransactions search', () => {
  it('filters by the text currently in the box', async () => {
    const hook = await renderLoaded();

    // Pasting "netflix" is a single change event.
    act(() => hook.result.current.onSearch('netflix'));

    await waitFor(() => {
      expect(hook.result.current.results.map((t) => t.description)).toEqual([
        'NETFLIX.COM',
      ]);
    });
  });

  it('shows the full list again after the search box is cleared', async () => {
    const hook = await renderLoaded();

    type(hook, 'starbucks');
    await waitFor(() =>
      expect(hook.result.current.results).toHaveLength(1),
    );

    // Clear the box.
    act(() => hook.result.current.onSearch(''));

    await waitFor(() =>
      expect(hook.result.current.results).toHaveLength(seedTransactions.length),
    );
  });
});
