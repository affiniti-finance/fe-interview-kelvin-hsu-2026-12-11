// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilterBar } from './FilterBar';

function setup(canClear = false) {
  const props = {
    status: 'all' as const,
    onStatusChange: vi.fn(),
    type: 'all' as const,
    onTypeChange: vi.fn(),
    canClear,
    onClear: vi.fn(),
  };
  render(<FilterBar {...props} />);
  return props;
}

describe('FilterBar', () => {
  it('offers All plus every status and type', () => {
    setup();
    const options = (name: string) =>
      Array.from(
        (screen.getByLabelText(name) as HTMLSelectElement).options,
        (o) => o.value,
      );
    expect(options('Status')).toEqual(['all', 'pending', 'posted', 'declined']);
    expect(options('Type')).toEqual([
      'all',
      'purchase',
      'refund',
      'transfer',
      'fee',
      'interest',
    ]);
  });

  it('reports the chosen status and type', () => {
    const props = setup();
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'pending' } });
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'refund' } });
    expect(props.onStatusChange).toHaveBeenCalledWith('pending');
    expect(props.onTypeChange).toHaveBeenCalledWith('refund');
  });

  it('shows Clear only when something is active', () => {
    setup(false);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('calls onClear', () => {
    const props = setup(true);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(props.onClear).toHaveBeenCalledOnce();
  });
});
