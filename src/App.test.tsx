// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { stubTransactionsApi } from './test/fixtures';

beforeEach(() => {
  stubTransactionsApi();
});

async function renderApp() {
  render(<App />);
  await screen.findByText('NETFLIX.COM');
}

const balance = () => screen.getByTestId('balance').textContent;
const count = () => screen.getByText(/\d+ shown/).textContent;

describe('App', () => {
  it('shows a loading message, then the list', async () => {
    render(<App />);
    expect(screen.getByText('Loading transactions…')).toBeTruthy();
    await screen.findByText('NETFLIX.COM');
    expect(count()).toBe('25 shown');
    expect(balance()).toBe('$642.39');
  });

  it('shows an error when loading fails', async () => {
    stubTransactionsApi({ fail: true });
    render(<App />);
    await screen.findByText(/Couldn’t load transactions/);
  });

  it('creates a transaction through the form and updates everything', async () => {
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'New transaction' }));
    const form = screen.getByRole('form', { name: 'New transaction' });
    fireEvent.change(within(form).getByLabelText('Description'), {
      target: { value: 'Corner store' },
    });
    fireEvent.change(within(form).getByLabelText('Amount (USD)'), {
      target: { value: '42.39' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Add transaction' }));

    expect(balance()).toBe('$600.00');
    expect(count()).toBe('26 shown');
    // The new transaction is open in the detail panel.
    const detail = screen.getByRole('complementary', { name: 'Transaction detail' });
    expect(within(detail).getByText('Corner store')).toBeTruthy();
  });

  it('shows edits in the detail panel straight away', async () => {
    await renderApp();
    fireEvent.click(screen.getByText('NETFLIX.COM'));
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Netflix Premium' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    const detail = screen.getByRole('complementary', { name: 'Transaction detail' });
    expect(within(detail).getByText('Netflix Premium')).toBeTruthy();
    expect(screen.queryByText('NETFLIX.COM')).toBeNull();
  });

  it('deletes the open transaction and closes the panel', async () => {
    await renderApp();
    fireEvent.click(screen.getByText('ACH Transfer — Payroll'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(
      screen.getByRole('alertdialog').querySelector('.danger-button') as HTMLElement,
    );

    expect(screen.queryByText('ACH Transfer — Payroll')).toBeNull();
    expect(screen.queryByRole('complementary', { name: 'Transaction detail' })).toBeNull();
    expect(balance()).toBe('-$2,557.61');
    expect(count()).toBe('24 shown');
  });

  it('says when a saved transaction is hidden by the filters', async () => {
    await renderApp();
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'pending' } });
    fireEvent.click(screen.getByRole('button', { name: 'New transaction' }));
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Posted thing' } });
    fireEvent.change(screen.getByLabelText('Amount (USD)'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add transaction' }));

    expect(screen.getByRole('status').textContent).toMatch(/hidden by your current search or filters/);
    expect(count()).toBe('3 shown');

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(count()).toBe('26 shown');
  });

  it('says when no rows match the search and filters', async () => {
    await renderApp();
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'interest' } });
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'pending' } });
    expect(screen.getByText('No transactions match your search or filters.')).toBeTruthy();
  });

  it('says when the account has no transactions at all', async () => {
    stubTransactionsApi({ data: [] });
    render(<App />);
    await screen.findByText('No transactions yet.');
  });
});
