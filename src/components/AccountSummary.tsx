import { computeBalanceCents, computePendingAuthCents } from '../lib/balance';
import { formatCents } from '../lib/money';
import type { Transaction } from '../types';

interface AccountSummaryProps {
  transactions: Transaction[];
}

export function AccountSummary({ transactions }: AccountSummaryProps) {
  const balanceCents = computeBalanceCents(transactions);
  const pendingAuthCents = computePendingAuthCents(transactions);

  return (
    <section className="account-summary" aria-label="Account summary">
      <div className="summary-card">
        <span className="summary-label">Current balance</span>
        <span className="summary-value" data-testid="balance">
          {formatCents(balanceCents)}
        </span>
      </div>
      <div className="summary-card">
        <span className="summary-label">Pending authorizations</span>
        <span className="summary-value" data-testid="pending-auth">
          {formatCents(pendingAuthCents)}
        </span>
      </div>
    </section>
  );
}
