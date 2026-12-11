# Plan: filters, and create/edit/delete

| Stage | What |
| --- | --- |
| 1 | Shared foundation: make the visible list derived, not stored |
| 2 | Task 2: filter by status and type, alongside search |
| 3 | Task 3: create, edit and delete transactions |

All work goes on **one branch**, `feature/filters-and-crud`, created from
`search-clear-fix`. That branch already has Vitest, Testing Library, and the
balance and search fixes.

---

## How the work is done

The stages are done **one after another**, in order, by one person, with no
parallel agents: stages 2 and 3 both change `src/hooks/useTransactions.ts`
and `src/App.tsx`, so they can't safely be built at the same time.

Before each commit, `npm test` and `npm run typecheck` must pass. Nothing is
pushed or merged.

---

## Stage 1: shared foundation

### Why

Today `results`, the visible list, is a **snapshot**: the debounced search
calls `setResults(filtered copy)`, and nothing recomputes it when
`transactions` changes. That breaks both tickets:

- **Filters:** changing a filter has to re-run the search too, and the
  debounced callback only knows about the query.
- **Create/edit/delete:** after a change, `results` still holds the old copy,
  so the list falls out of step with the summary cards.

It is fixed once here, before either feature builds on it.

### Changes

1. Add `src/lib/filterTransactions.ts`:

   ```ts
   export interface TransactionCriteria {
     query: string;
   }
   export function filterTransactions(
     transactions: Transaction[],
     criteria: TransactionCriteria,
   ): Transaction[];
   ```

   It holds today's search rule: trimmed, case-insensitive substring match on
   `description`; an empty query matches everything.

2. Change `useTransactions` so `results` is **derived**, never stored:
   - `query` is what the input shows and updates on every keystroke.
   - `debouncedQuery` is updated through the existing `debounce` helper,
     250 ms after the last keystroke.
   - `results = useMemo(() => filterTransactions(transactions, { query: debouncedQuery }), [transactions, debouncedQuery])`.
   - Remove the `results` state and `setResults`.
   - The hook's return shape stays the same: `{ transactions, results, query, onSearch }`.

3. Add `src/lib/filterTransactions.test.ts` for the search rule. The existing
   search tests in `src/hooks/useTransactions.test.ts` must still pass
   unchanged.

4. Commit.

---

## Stage 2: filter by status and type

> Add the ability to filter transactions by **status** and **type**, working
> alongside the existing search.

### Behaviour

- Two dropdowns next to the search box: **Status** (All, Pending, Posted,
  Declined) and **Type** (All, Purchase, Refund, Transfer, Fee, Interest).
- **One choice per dropdown.** "All" is the default, so the page looks the
  same as today until a filter is used.
- Search, status and type combine with **AND**: a row is shown only if its
  description contains the search text, **and** its status matches, **and**
  its type matches. There is no "or" anywhere.
- Filters apply **immediately**. Only the search text stays debounced
  (250 ms).
- The "N shown" count reflects search and filters together.
- A **Clear** button appears when the search text or either filter is
  active. It resets all three.
- Empty state: "No transactions match your search or filters." instead of
  today's search-only message.
- Add a **Type** column to the table, so a type filter's effect can be seen
  in the list.
- The summary cards (balance, pending) stay based on **all** transactions,
  not the filtered view. The balance is a fact about the account, not about
  the current view.

### Files

`src/lib/filterTransactions.ts`, `src/lib/filterTransactions.test.ts`,
`src/components/FilterBar.tsx`, `src/components/FilterBar.test.tsx`,
`src/components/TransactionList.tsx`, `src/components/TransactionRow.tsx`,
and the filter styles in `src/styles.css`.

Also edits: `src/hooks/useTransactions.ts`, `src/App.tsx`,
`src/types.ts` (option lists).

### Implementation

1. **Filtering logic** (`src/lib/filterTransactions.ts`). Extend the
   criteria:

   ```ts
   export interface TransactionCriteria {
     query: string;
     status: TransactionStatus | 'all';
     type: TransactionType | 'all';
   }
   ```

   Keep it a pure function, the single place where the rules live. A row
   passes only if all three checks pass.

2. **Option lists** (`src/types.ts`). Export
   `TRANSACTION_STATUSES` and `TRANSACTION_TYPES` next to the union types, so
   the dropdowns and the tests don't each hard-code them. Make them
   `as const` arrays and derive the unions from them
   (`type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]`), so
   they can't drift apart. Stage 3 also reads these lists.

3. **State** (`src/hooks/useTransactions.ts`). Add, without disturbing the
   search code:
   - `status` and `type` state, both initially `'all'`;
   - `setStatus`, `setType` and `clearFilters()`; `clearFilters` also clears
     the search text, both `query` and `debouncedQuery`;
   - pass `status` and `type` into the `results` `useMemo` and its
     dependency list;
   - return them from the hook.

4. **UI** (`src/components/FilterBar.tsx`, new). Two labelled `<select>`
   elements, each with a visible `<label>`, plus the Clear button. Native
   selects are keyboard and screen-reader friendly with no extra work.
   Styles go in `src/styles.css`, following its existing naming
   (`filter-bar`, `filter-select`).

5. **Wiring** (`src/App.tsx`). Render `<FilterBar>` in the toolbar next to
   `<SearchBar>`. Leave `AccountSummary` receiving `transactions`. If the
   selected transaction is filtered out of the list, keep the detail panel
   open; it still shows correct data.

6. **Table** (`TransactionList.tsx`, `TransactionRow.tsx`). Add a **Type**
   column between Status and Date. Update the empty-state message.

### Tests

`src/lib/filterTransactions.test.ts`:

- All, all, empty query returns everything.
- Status `pending` returns only the 3 pending rows from the seed.
- Type `refund` returns only refunds.
- Status and type together return rows matching both. For example, type
  `purchase` alone includes posted, pending and declined purchases; adding
  status `pending` narrows it to the 3 pending purchases.
- Status, type and query together: posted, purchase, "amazon" returns
  exactly the posted Amazon purchase (`txn_1011`), not the pending one
  (`txn_1021`).
- No matches returns `[]`.

`src/hooks/useTransactions.test.ts` (extend):

- `setStatus` updates `results` without waiting for the debounce.
- Setting status back to `'all'` returns the full list.
- Search and a filter together: the results satisfy both.
- `clearFilters()` restores the full list and an empty query.

`src/components/FilterBar.test.tsx`:

- Choosing an option calls `setStatus` or `setType` with the right value.
- Clear is shown only when something is active, and calls `clearFilters`.

---

## Stage 3: create, edit and delete

> Add the ability to **create**, **edit**, and **delete** transactions. Keep
> the list, search, filters, and the account summary consistent as
> transactions are added, changed, and removed.

### Core idea: one source of truth

`transactions` in `useTransactions` is the only list in the app. Everything
else is derived from it on every render:

- the list and its count: `results`, from stage 1;
- the summary: `AccountSummary` computes from `transactions`;
- the detail panel: looked up by **id**, not held as a copied object.

So "keep everything consistent" comes down to one rule: **every change goes
through `setTransactions`, and nothing else keeps its own copy.**

### Where data lives

**In memory, in the browser only.** Changes live in React state; refreshing
the page reloads the seed from `GET /api/transactions` and discards them.
That is the intended behaviour. There are no new server endpoints.

Because nothing goes over the network, a change is applied immediately and
can't fail halfway, so there are no saving states or server errors to show.

### Files

`src/lib/validateTransaction.ts`, `src/lib/validateTransaction.test.ts`,
`src/lib/money.ts`, `src/lib/money.test.ts`,
`src/components/TransactionForm.tsx`,
`src/components/TransactionForm.test.tsx`,
`src/components/TransactionDetail.tsx`,
`src/components/TransactionDetail.test.tsx`, and the form styles in
`src/styles.css`.

Also edits: `src/hooks/useTransactions.ts`, `src/App.tsx`,
`src/types.ts` (`TransactionInput`).

### Implementation

1. **Types** (`src/types.ts`). Add `TransactionInput = Omit<Transaction,
   'id'>`. The app assigns `id`.

2. **Validation** (`src/lib/validateTransaction.ts`, new). A pure function
   used by the form, and by the hook as a last guard:
   - `description`: trimmed, 1 to 100 characters.
   - `amountCents`: a non-zero, safe **integer**.
   - `status`, `type`, `merchantCategory`: one of the allowed values, using
     the option lists from stage 2.
   - `currency`: `USD` only for now.
   - `createdAt`: a valid ISO 8601 date and time.
   - It returns either the cleaned input (trimmed, unknown fields dropped) or
     a field → message map, so the form can show errors next to each field.

3. **State** (`src/hooks/useTransactions.ts`). Add
   `createTransaction(input)`, `updateTransaction(id, input)` and
   `deleteTransaction(id)`. Each one updates the list with
   `setTransactions(prev => …)`:
   - create: assign the next id, insert, then re-sort newest first; return
     the new transaction so the app can select it;
   - update: replace by id, keeping the id, then re-sort, since the date may
     have changed;
   - delete: filter out by id.

   Ids come from a counter that starts after the highest seed id and **never
   goes down**, so deleting the newest transaction and creating another
   doesn't reuse its id. Create and update throw if the input fails
   validation.

4. **Money input** (`src/lib/money.ts`). Add
   `parseDollarsToCents(text: string): number | null`, and
   `centsToDollarsInput(cents)` for pre-filling the edit form.
   - **Never** `Math.round(parseFloat(x) * 100)`. Floating point turns some
     amounts into the wrong number of cents. Split on `.` and pad the cents
     part instead.
   - Accept `12`, `12.5`, `12.50`, `1,234.56`. Reject more than 2 decimal
     places, letters and empty input.
   - The form takes a positive amount plus a **Charge / Deposit** choice, and
     the sign is applied from that. A missed minus sign is exactly the kind
     of bug fixed in the balance.

5. **Form** (`src/components/TransactionForm.tsx`, new):
   - One component for both create and edit; edit pre-fills the fields.
   - Fields: description, amount and direction, status, type, category, and
     date and time (defaults to now on create).
   - Validate on submit and show messages next to the fields.
   - Shown in the right-hand panel, where `TransactionDetail` sits today.
     Escape cancels.

6. **Detail panel and App** (`TransactionDetail.tsx`, `App.tsx`):
   - Change `selected` from a `Transaction` object to `selectedId: string |
     null`, and look the transaction up from `transactions`. Today the panel
     keeps a copy, which would show old data after an edit.
   - Add a panel mode: `'view' | 'edit' | 'create'`.
   - Add **Edit** and **Delete** buttons to the detail panel. Delete asks
     for confirmation inline ("Delete this transaction? This can't be
     undone."), instead of `window.confirm`, which blocks the page and can't
     be tested.
   - After a delete, close the panel. After a create, select the new
     transaction.
   - Add a **New transaction** button in the header.
   - If a saved transaction doesn't match the current search or filters, it
     won't appear in the list. Show a short notice ("Saved. Hidden by your
     current search or filters.") so the user doesn't think it was lost.

7. **Summary.** No code change should be needed: `AccountSummary` already
   computes from `transactions`. The tests prove that it updates.

### Tests

`src/lib/money.test.ts`: `"12"` → 1200, `"12.5"` → 1250, `"0.29"` → 29
(a float trap), `"1,234.56"` → 123456; `"1.234"`, `"abc"` and `""` →
`null`. `centsToDollarsInput(-1250)` → `"12.50"`.

`src/lib/validateTransaction.test.ts`: a valid input passes; each rule fails
with a message for the right field.

`src/hooks/useTransactions.test.ts` (extend):

- Creating a posted transaction changes `transactions`, `results` and the
  balance from `computeBalanceCents`.
- Editing posted → pending moves the amount from the balance to the pending
  total.
- Deleting removes the transaction from `results` and the balance.
- Invalid input throws and leaves `transactions` unchanged.

`src/components/TransactionForm.test.tsx`:

- Submitting empty shows field errors and doesn't call `onSubmit`.
- Choosing "Charge" with $12.50 submits `amountCents: -1250`.
- Edit mode pre-fills the fields.

`src/components/TransactionDetail.test.tsx`:

- Delete asks for confirmation; Cancel doesn't delete; confirming does.

---

## Edge cases added after reviewing the tests

The tests above covered the main paths. These were missing, and several are
real bugs the plan as written would have shipped.

### Search and filters

| Edge case | Why it matters | Handling |
| --- | --- | --- |
| Clear clicked within 250 ms of typing | The pending debounce fires **after** Clear and puts the old search back while the box is empty | Add `cancel()` to `debounce`; Clear cancels the pending search |
| Filter changed while a search is still debouncing | Results must reflect the latest of both | Covered by deriving `results` from both values |
| Whitespace-only search (`"   "`) | Should match everything, not nothing | Trim the query; test it |
| Mixed case (`"NetFlix"`) | Search must stay case-insensitive | Test it |
| Search text with symbols (`"DOORDASH*"`, `"PG&E"`) | Would break if anyone switches to a regex | Test plain substring matching |
| Hook unmounts with a search pending | State update after unmount | Cancel the debounce on unmount |
| Empty list vs no matches | "No transactions match your search or filters" is wrong when the account has none, or they're still loading | Separate messages for loading, load error, no transactions, no matches |

### Create, edit and delete

| Edge case | Why it matters | Handling |
| --- | --- | --- |
| Delete the newest id, then create | "Highest id + 1" **reuses the deleted id** | A counter that never goes down |
| `amountCents` of `"100"` or `12.5` | Money stored as a string or a fraction of a cent | Validator rejects it |
| Input with an `id` or extra fields | Overwrites ids or stores junk | Update keeps the existing id; validator keeps only known fields |
| Edit without touching the date | Date inputs drop seconds, so the date silently changes | Keep the original `createdAt` if the field is unchanged |
| Edit a charge | The form must show a positive amount with "Charge" selected, and save it negative again | Round-trip test |
| Amount inputs: `0`, `-5`, `.5`, `12.`, `$12.50`, ` 12.50 `, `1,23`, huge values | Wrong cents, or a sign typed twice | `.5`, `12.`, `$`, spaces accepted; `-5`, `1,23` and values beyond safe integers rejected; `0` parses but the validator rejects it |
| Description of only spaces | Saved as blank | Trim, then require 1 to 100 characters |
| Invalid date such as `2026-13-45T00:00:00Z` | Bad record breaks sorting | Validator rejects it |
| Edited date mixes `…00Z` and `…00.000Z` formats | Sorting by string compare puts rows in the wrong order | Sort by parsed time, with id as a tie-breaker |
| Posted deposit edited to pending | Leaves the balance, but the pending card only counts charges | Test that the balance drops and the pending card doesn't change |
| Posted charge edited to declined | Must leave the balance | Test it |
| Deleting the open transaction, or the last one | Panel shows a missing record; empty list message | Close the panel; show "No transactions yet" |
| Initial load fails | Today this is an unhandled error and an empty list that looks like "no matches" | Show an error message |
| Form taller than a short window (found in the browser check) | The side panel is pinned while scrolling, so its Save button sat below the screen | Cap the panel at the window height and scroll inside it |

## Final check

1. Add one combined test in `src/hooks/useTransactions.test.ts`: with status
   filter `posted` active, creating a posted transaction shows it in
   `results`; editing it to `pending` hides it; the balance follows both
   changes.
2. `npm test` and `npm run typecheck` pass.
3. Manual check with `npm run dev`:
   - Each filter changes the list and the count; search and filters combine;
     Clear resets everything; the balance doesn't change when filtering.
   - Create, edit and delete each update the list, the count and both
     summary cards. The detail panel shows edited values immediately.
4. Everything is committed to `feature/filters-and-crud`, not pushed.

## Out of scope

- Saving filters in the URL.
- Filtering by category, amount or date.
- Saving changes anywhere: a page refresh goes back to the seed data, by
  design.
- Undo after a delete.
- Multi-currency.
- Authentication and permissions. A real version would need both, and
  server-side validation, before allowing anyone to edit money records.
