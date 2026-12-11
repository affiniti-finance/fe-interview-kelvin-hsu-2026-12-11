import { useId } from 'react';
import type { StatusFilter, TypeFilter } from '../lib/filterTransactions';
import { capitalize } from '../lib/labels';
import { TRANSACTION_STATUSES, TRANSACTION_TYPES } from '../types';

interface FilterBarProps {
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  type: TypeFilter;
  onTypeChange: (type: TypeFilter) => void;
  /** Show the Clear button (search or a filter is set). */
  canClear: boolean;
  onClear: () => void;
}

export function FilterBar({
  status,
  onStatusChange,
  type,
  onTypeChange,
  canClear,
  onClear,
}: FilterBarProps) {
  const statusId = useId();
  const typeId = useId();

  return (
    <div className="filter-bar">
      <label className="filter-field" htmlFor={statusId}>
        <span className="filter-label">Status</span>
        <select
          id={statusId}
          className="filter-select"
          value={status}
          onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
        >
          <option value="all">All</option>
          {TRANSACTION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {capitalize(s)}
            </option>
          ))}
        </select>
      </label>
      <label className="filter-field" htmlFor={typeId}>
        <span className="filter-label">Type</span>
        <select
          id={typeId}
          className="filter-select"
          value={type}
          onChange={(e) => onTypeChange(e.target.value as TypeFilter)}
        >
          <option value="all">All</option>
          {TRANSACTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {capitalize(t)}
            </option>
          ))}
        </select>
      </label>
      {canClear && (
        <button type="button" className="secondary-button" onClick={onClear}>
          Clear
        </button>
      )}
    </div>
  );
}
