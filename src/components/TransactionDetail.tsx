import { useState } from 'react';
import { formatCents } from '../lib/money';
import type { Transaction } from '../types';

interface TransactionDetailProps {
  transaction: Transaction;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function TransactionDetail({
  transaction,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <aside className="txn-detail" aria-label="Transaction detail">
      <div className="txn-detail-header">
        <h2>Transaction detail</h2>
        <button type="button" className="close-button" onClick={onClose}>
          Close
        </button>
      </div>

      <dl className="txn-detail-grid">
        <dt>Description</dt>
        <dd>{transaction.description}</dd>

        <dt>Amount</dt>
        <dd>{formatCents(transaction.amountCents, transaction.currency)}</dd>

        <dt>Status</dt>
        <dd>{transaction.status}</dd>

        <dt>Type</dt>
        <dd>{transaction.type}</dd>

        <dt>Category</dt>
        <dd>{transaction.merchantCategory}</dd>

        <dt>Currency</dt>
        <dd>{transaction.currency}</dd>

        <dt>Date</dt>
        <dd>{formatDateTime(transaction.createdAt)}</dd>

        <dt>ID</dt>
        <dd className="txn-detail-id">{transaction.id}</dd>
      </dl>

      {confirmingDelete ? (
        <div className="confirm-delete" role="alertdialog" aria-label="Confirm delete">
          <p>Delete this transaction? This can’t be undone.</p>
          <div className="form-actions">
            <button type="button" className="danger-button" onClick={onDelete}>
              Delete
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setConfirmingDelete(false)}
              autoFocus
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="form-actions detail-actions">
          <button type="button" className="secondary-button" onClick={onEdit}>
            Edit
          </button>
          <button
            type="button"
            className="danger-link"
            onClick={() => setConfirmingDelete(true)}
          >
            Delete
          </button>
        </div>
      )}
    </aside>
  );
}
