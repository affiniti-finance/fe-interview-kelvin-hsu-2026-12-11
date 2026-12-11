import { useId, useState, type FormEvent } from 'react';
import { isoToLocalInput, localInputToIso } from '../lib/dates';
import { capitalize } from '../lib/labels';
import { centsToDollarsInput, parseDollarsToCents } from '../lib/money';
import {
  validateTransaction,
  type FieldErrors,
} from '../lib/validateTransaction';
import {
  MERCHANT_CATEGORIES,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  type MerchantCategory,
  type Transaction,
  type TransactionInput,
  type TransactionStatus,
  type TransactionType,
} from '../types';

type Direction = 'charge' | 'deposit';

interface TransactionFormProps {
  /** The transaction being edited; omit to create a new one. */
  initial?: Transaction;
  onSubmit: (input: TransactionInput) => void;
  onCancel: () => void;
}

export function TransactionForm({
  initial,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const ids = useId();
  const id = (field: string) => `${ids}-${field}`;

  // Computed once: the date the field starts with, to spot "not changed".
  const [initialLocalDate] = useState(() =>
    isoToLocalInput(initial?.createdAt ?? new Date().toISOString()),
  );
  const [description, setDescription] = useState(initial?.description ?? '');
  const [amount, setAmount] = useState(
    initial ? centsToDollarsInput(initial.amountCents) : '',
  );
  const [direction, setDirection] = useState<Direction>(
    initial && initial.amountCents > 0 ? 'deposit' : 'charge',
  );
  const [status, setStatus] = useState<TransactionStatus>(
    initial?.status ?? 'posted',
  );
  const [type, setType] = useState<TransactionType>(
    initial?.type ?? 'purchase',
  );
  const [category, setCategory] = useState<MerchantCategory>(
    initial?.merchantCategory ?? 'shopping',
  );
  const [localDate, setLocalDate] = useState(initialLocalDate);
  const [errors, setErrors] = useState<FieldErrors>({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cents = parseDollarsToCents(amount);
    const result = validateTransaction({
      description,
      amountCents: cents === null ? NaN : direction === 'charge' ? -cents : cents,
      currency: initial?.currency ?? 'USD',
      status,
      type,
      merchantCategory: category,
      // The date field drops seconds; keep the exact original if untouched.
      createdAt:
        initial && localDate === initialLocalDate
          ? initial.createdAt
          : localInputToIso(localDate),
    } satisfies TransactionInput);

    const nextErrors: FieldErrors = result.ok ? {} : { ...result.errors };
    if (cents === null) {
      nextErrors.amountCents = 'Enter an amount like 12.50.';
    }
    if (Object.keys(nextErrors).length > 0 || !result.ok) {
      setErrors(nextErrors);
      return;
    }
    onSubmit(result.value);
  }

  const fieldError = (field: keyof FieldErrors) =>
    errors[field] ? (
      <span className="field-error" id={id(`${field}-error`)} role="alert">
        {errors[field]}
      </span>
    ) : null;
  const describedBy = (field: keyof FieldErrors) =>
    errors[field] ? id(`${field}-error`) : undefined;

  return (
    <form
      className="txn-form"
      aria-label={initial ? 'Edit transaction' : 'New transaction'}
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
      }}
      noValidate
    >
      <div className="form-field">
        <label htmlFor={id('description')}>Description</label>
        <input
          id={id('description')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={!!errors.description}
          aria-describedby={describedBy('description')}
          autoFocus
        />
        {fieldError('description')}
      </div>

      <fieldset className="form-field">
        <legend>Direction</legend>
        <div className="segmented">
          {(['charge', 'deposit'] as const).map((d) => (
            <label key={d}>
              <input
                type="radio"
                name={id('direction')}
                value={d}
                checked={direction === d}
                onChange={() => setDirection(d)}
              />
              {capitalize(d)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-field">
        <label htmlFor={id('amount')}>Amount (USD)</label>
        <input
          id={id('amount')}
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-invalid={!!errors.amountCents}
          aria-describedby={describedBy('amountCents')}
        />
        {fieldError('amountCents')}
      </div>

      <div className="form-field">
        <label htmlFor={id('status')}>Status</label>
        <select
          id={id('status')}
          value={status}
          onChange={(e) => setStatus(e.target.value as TransactionStatus)}
        >
          {TRANSACTION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {capitalize(s)}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor={id('type')}>Type</label>
        <select
          id={id('type')}
          value={type}
          onChange={(e) => setType(e.target.value as TransactionType)}
        >
          {TRANSACTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {capitalize(t)}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor={id('category')}>Category</label>
        <select
          id={id('category')}
          value={category}
          onChange={(e) => setCategory(e.target.value as MerchantCategory)}
        >
          {MERCHANT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {capitalize(c)}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor={id('date')}>Date and time</label>
        <input
          id={id('date')}
          type="datetime-local"
          value={localDate}
          onChange={(e) => setLocalDate(e.target.value)}
          aria-invalid={!!errors.createdAt}
          aria-describedby={describedBy('createdAt')}
        />
        {fieldError('createdAt')}
      </div>

      <div className="form-actions">
        <button type="submit" className="primary-button">
          {initial ? 'Save changes' : 'Add transaction'}
        </button>
        <button type="button" className="secondary-button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
