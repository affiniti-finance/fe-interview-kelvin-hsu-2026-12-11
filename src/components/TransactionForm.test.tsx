// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Transaction } from '../types';
import { TransactionForm } from './TransactionForm';

const NETFLIX: Transaction = {
  id: 'txn_1007',
  description: 'NETFLIX.COM',
  amountCents: -1599,
  currency: 'USD',
  status: 'posted',
  type: 'purchase',
  merchantCategory: 'entertainment',
  createdAt: '2026-06-01T03:00:42Z', // has seconds on purpose
};

function setup(initial?: Transaction) {
  const onSubmit = vi.fn();
  const onCancel = vi.fn();
  render(<TransactionForm initial={initial} onSubmit={onSubmit} onCancel={onCancel} />);
  return { onSubmit, onCancel };
}

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: /add transaction|save changes/i }));

describe('TransactionForm: create', () => {
  it('shows field errors and does not submit when empty', () => {
    const { onSubmit } = setup();
    submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a description.')).toBeTruthy();
    expect(screen.getByText('Enter an amount like 12.50.')).toBeTruthy();
    expect(field('Description').getAttribute('aria-invalid')).toBe('true');
  });

  it('submits a charge as negative cents', () => {
    const { onSubmit } = setup();
    type('Description', '  Corner store  ');
    type('Amount (USD)', '12.50');
    submit();
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Corner store', amountCents: -1250 }),
    );
  });

  it('submits a deposit as positive cents', () => {
    const { onSubmit } = setup();
    type('Description', 'Refund');
    type('Amount (USD)', '0.29');
    fireEvent.click(screen.getByRole('radio', { name: 'Deposit' }));
    submit();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 29 }));
  });

  it.each([
    ['-5', 'Enter an amount like 12.50.'],
    ['1.234', 'Enter an amount like 12.50.'],
    ['0', 'The amount can’t be zero.'],
  ])('rejects the amount %j', (amount, message) => {
    const { onSubmit } = setup();
    type('Description', 'Test');
    type('Amount (USD)', amount);
    submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(message)).toBeTruthy();
  });

  it('rejects a cleared date', () => {
    const { onSubmit } = setup();
    type('Description', 'Test');
    type('Amount (USD)', '5');
    type('Date and time', '');
    submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a valid date and time.')).toBeTruthy();
  });

  it('cancels on Escape', () => {
    const { onCancel } = setup();
    fireEvent.keyDown(field('Description'), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe('TransactionForm: edit', () => {
  it('pre-fills a charge as a positive amount with Charge selected', () => {
    setup(NETFLIX);
    expect(field('Description').value).toBe('NETFLIX.COM');
    expect(field('Amount (USD)').value).toBe('15.99');
    expect((screen.getByRole('radio', { name: 'Charge' }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Category') as HTMLSelectElement).value).toBe('entertainment');
  });

  it('saves unchanged fields exactly, including the date’s seconds', () => {
    const { onSubmit } = setup(NETFLIX);
    submit();
    const { id: _id, ...unchanged } = NETFLIX;
    expect(onSubmit).toHaveBeenCalledWith(unchanged);
  });

  it('uses the new date when it is changed', () => {
    const { onSubmit } = setup(NETFLIX);
    type('Date and time', '2026-06-09T08:30');
    submit();
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ createdAt: new Date('2026-06-09T08:30').toISOString() }),
    );
  });

  it('can flip a charge to a deposit', () => {
    const { onSubmit } = setup(NETFLIX);
    fireEvent.click(screen.getByRole('radio', { name: 'Deposit' }));
    submit();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 1599 }));
  });
});
