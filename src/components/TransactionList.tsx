import { TransactionRow } from './TransactionRow';
import type { Transaction } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
  selectedId: string | null;
  onSelect: (transaction: Transaction) => void;
  /** Shown instead of the table when `transactions` is empty. */
  emptyMessage: string;
}

export function TransactionList({
  transactions,
  selectedId,
  onSelect,
  emptyMessage,
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <p className="empty-state">{emptyMessage}</p>
    );
  }

  return (
    <table className="txn-table">
      <thead>
        <tr>
          <th>Description</th>
          <th>Status</th>
          <th>Type</th>
          <th>Date</th>
          <th className="txn-amount">Amount</th>
        </tr>
      </thead>
      <tbody>
        {transactions.map((transaction) => (
          <TransactionRow
            key={transaction.id}
            transaction={transaction}
            isSelected={transaction.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </tbody>
    </table>
  );
}
