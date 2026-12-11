import { useState } from 'react';
import { AccountSummary } from './components/AccountSummary';
import { FilterBar } from './components/FilterBar';
import { SearchBar } from './components/SearchBar';
import { TransactionDetail } from './components/TransactionDetail';
import { TransactionForm } from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import { useTransactions } from './hooks/useTransactions';
import type { Transaction, TransactionInput } from './types';

/** What the right-hand panel shows. */
type Panel =
  | { mode: 'closed' }
  | { mode: 'view'; id: string }
  | { mode: 'edit'; id: string }
  | { mode: 'create' };

export default function App() {
  const txns = useTransactions();
  const { transactions, results, loadState } = txns;
  const [panel, setPanel] = useState<Panel>({ mode: 'closed' });
  const [notice, setNotice] = useState<string | null>(null);

  // Look the open transaction up by id, so the panel always shows the
  // current version and disappears if the transaction is deleted.
  const openId = panel.mode === 'view' || panel.mode === 'edit' ? panel.id : null;
  const open = openId
    ? (transactions.find((t) => t.id === openId) ?? null)
    : null;

  function afterSave(saved: Transaction, verb: string) {
    setPanel({ mode: 'view', id: saved.id });
    setNotice(
      txns.isVisible(saved)
        ? null
        : `${verb}. It’s hidden by your current search or filters.`,
    );
  }

  function handleCreate(input: TransactionInput) {
    afterSave(txns.createTransaction(input), 'Transaction added');
  }

  function handleUpdate(id: string, input: TransactionInput) {
    afterSave(txns.updateTransaction(id, input), 'Changes saved');
  }

  function handleDelete(id: string) {
    txns.deleteTransaction(id);
    setPanel({ mode: 'closed' });
    setNotice(null);
  }

  function handleClearFilters() {
    txns.clearFilters();
    setNotice(null);
  }

  const emptyMessage =
    loadState === 'loading'
      ? 'Loading transactions…'
      : loadState === 'error'
        ? 'Couldn’t load transactions. Refresh the page to try again.'
        : transactions.length === 0
          ? 'No transactions yet.'
          : 'No transactions match your search or filters.';

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Account Transactions</h1>
          <p className="account-meta">Account acct_8842 · USD</p>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            setPanel({ mode: 'create' });
            setNotice(null);
          }}
          disabled={loadState !== 'ready'}
        >
          New transaction
        </button>
      </header>

      <AccountSummary transactions={transactions} />

      <div className="toolbar">
        <SearchBar value={txns.query} onChange={txns.onSearch} />
        <FilterBar
          status={txns.status}
          onStatusChange={txns.setStatus}
          type={txns.type}
          onTypeChange={txns.setType}
          canClear={txns.hasActiveCriteria}
          onClear={handleClearFilters}
        />
        <span className="result-count" aria-live="polite">
          {results.length} shown
        </span>
      </div>

      {notice && (
        <p className="notice" role="status">
          {notice}
          <button
            type="button"
            className="notice-dismiss"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
          >
            ×
          </button>
        </p>
      )}

      <div className="content">
        <TransactionList
          transactions={results}
          selectedId={openId}
          onSelect={(t) => {
            setPanel({ mode: 'view', id: t.id });
            setNotice(null);
          }}
          emptyMessage={emptyMessage}
        />

        {panel.mode === 'create' && (
          <aside className="txn-detail" aria-label="New transaction">
            <div className="txn-detail-header">
              <h2>New transaction</h2>
            </div>
            <TransactionForm
              onSubmit={handleCreate}
              onCancel={() => setPanel({ mode: 'closed' })}
            />
          </aside>
        )}

        {panel.mode === 'edit' && open && (
          <aside className="txn-detail" aria-label="Edit transaction">
            <div className="txn-detail-header">
              <h2>Edit transaction</h2>
            </div>
            <TransactionForm
              key={open.id}
              initial={open}
              onSubmit={(input) => handleUpdate(open.id, input)}
              onCancel={() => setPanel({ mode: 'view', id: open.id })}
            />
          </aside>
        )}

        {panel.mode === 'view' && open && (
          <TransactionDetail
            key={open.id}
            transaction={open}
            onClose={() => setPanel({ mode: 'closed' })}
            onEdit={() => setPanel({ mode: 'edit', id: open.id })}
            onDelete={() => handleDelete(open.id)}
          />
        )}
      </div>
    </div>
  );
}
