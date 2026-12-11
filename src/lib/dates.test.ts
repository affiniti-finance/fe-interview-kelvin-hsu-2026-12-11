import { describe, expect, it } from 'vitest';
import { isoToLocalInput, localInputToIso } from './dates';

describe('date input helpers', () => {
  it('round-trips a time to the minute', () => {
    const iso = '2026-06-07T15:14:00.000Z';
    expect(localInputToIso(isoToLocalInput(iso))).toBe(iso);
  });

  it('drops seconds (why the form keeps an untouched original date)', () => {
    expect(localInputToIso(isoToLocalInput('2026-06-07T15:14:42Z'))).toBe(
      '2026-06-07T15:14:00.000Z',
    );
  });

  it('returns an empty string for an empty or invalid value', () => {
    expect(localInputToIso('')).toBe('');
    expect(localInputToIso('nope')).toBe('');
  });
});
