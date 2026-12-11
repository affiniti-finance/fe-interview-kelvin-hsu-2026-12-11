export const TRANSACTION_STATUSES = ['pending', 'posted', 'declined'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const TRANSACTION_TYPES = [
  'purchase',
  'refund',
  'transfer',
  'fee',
  'interest',
] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const MERCHANT_CATEGORIES = [
  'groceries',
  'travel',
  'dining',
  'payroll',
  'utilities',
  'entertainment',
  'shopping',
  'health',
  'transfer',
  'income',
  'fees',
] as const;
export type MerchantCategory = (typeof MERCHANT_CATEGORIES)[number];

export interface Transaction {
  /** Stable identifier, e.g. "txn_1001". */
  id: string;
  /** Merchant or transfer label shown in the list. */
  description: string;
  /** Signed integer cents. Negative = debit/charge, positive = credit/deposit. */
  amountCents: number;
  /** ISO 4217 currency code. All seed rows are USD, but the field is modeled. */
  currency: string;
  status: TransactionStatus;
  type: TransactionType;
  merchantCategory: MerchantCategory;
  /** ISO 8601 timestamp. */
  createdAt: string;
}

/** What a client sends to create or replace a transaction. The server assigns `id`. */
export type TransactionInput = Omit<Transaction, 'id'>;
