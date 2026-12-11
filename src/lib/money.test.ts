import { describe, expect, it } from 'vitest';
import { centsToDollarsInput, formatCents, parseDollarsToCents } from './money';

describe('parseDollarsToCents', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12.50', 1250],
    ['0.29', 29], // 0.29 * 100 is 28.999999999999996 in floating point
    ['1.15', 115], // 1.15 * 100 is 114.99999999999999
    ['1,234.56', 123456],
    ['1,234,567', 123456700],
    ['.5', 50],
    ['12.', 1200],
    ['$12.50', 1250],
    ['  12.50  ', 1250],
    ['0', 0], // parses; the validator rejects a zero amount
  ])('%j → %i cents', (text, cents) => {
    expect(parseDollarsToCents(text)).toBe(cents);
  });

  it.each([
    '',
    '   ',
    '.',
    '$',
    'abc',
    '12abc',
    '-5', // the sign comes from Charge / Deposit
    '1.234',
    '1,23',
    '12,34.56',
    '1.2.3',
    '99999999999999999', // too large to be exact
  ])('%j → null', (text) => {
    expect(parseDollarsToCents(text)).toBeNull();
  });
});

describe('centsToDollarsInput', () => {
  it.each([
    [-1250, '12.50'],
    [1250, '12.50'],
    [5, '0.05'],
    [-123456, '1234.56'],
  ])('%i → %j', (cents, text) => {
    expect(centsToDollarsInput(cents)).toBe(text);
  });

  it('round-trips with parseDollarsToCents', () => {
    for (const cents of [1, 29, 115, 1599, 320000]) {
      expect(parseDollarsToCents(centsToDollarsInput(cents))).toBe(cents);
    }
  });
});

describe('formatCents', () => {
  it('formats signed cents as USD', () => {
    expect(formatCents(-8742)).toBe('-$87.42');
    expect(formatCents(320000)).toBe('$3,200.00');
  });
});
