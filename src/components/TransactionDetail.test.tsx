// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeInput } from '../test/fixtures';
import { TransactionDetail } from './TransactionDetail';

function setup() {
  const props = { onClose: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
  render(<TransactionDetail transaction={{ id: 'txn_1', ...makeInput() }} {...props} />);
  return props;
}

describe('TransactionDetail', () => {
  it('asks before deleting, and Cancel deletes nothing', () => {
    const props = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(props.onDelete).not.toHaveBeenCalled();
    expect(screen.getByText(/can’t be undone/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onDelete).not.toHaveBeenCalled();
    expect(screen.queryByText(/can’t be undone/)).toBeNull();
  });

  it('deletes after confirming', () => {
    const props = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(
      screen.getByRole('alertdialog').querySelector('.danger-button') as HTMLElement,
    );
    expect(props.onDelete).toHaveBeenCalledOnce();
  });

  it('Edit calls onEdit', () => {
    const props = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(props.onEdit).toHaveBeenCalledOnce();
  });
});
