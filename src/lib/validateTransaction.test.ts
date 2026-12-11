import { describe, expect, it } from 'vitest';
import { makeInput } from '../test/fixtures';
import { validateTransaction } from './validateTransaction';

const errorsFor = (overrides: Record<string, unknown>) => {
  const result = validateTransaction({ ...makeInput(), ...overrides });
  return result.ok ? {} : result.errors;
};

describe('validateTransaction', () => {
  it('accepts a valid transaction', () => {
    expect(validateTransaction(makeInput())).toEqual({ ok: true, value: makeInput() });
  });

  it('trims the description and drops unknown fields, including id', () => {
    const result = validateTransaction({
      ...makeInput({ description: '  Coffee  ' }),
      id: 'txn_1',
      extra: true,
    });
    expect(result).toEqual({ ok: true, value: makeInput({ description: 'Coffee' }) });
  });

  it.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['not a string', 42],
    ['over 100 characters', 'x'.repeat(101)],
  ])('rejects a description that is %s', (_, description) => {
    expect(errorsFor({ description })).toHaveProperty('description');
  });

  it('accepts a description of exactly 100 characters', () => {
    expect(errorsFor({ description: 'x'.repeat(100) })).toEqual({});
  });

  it.each([
    ['zero', 0],
    ['a fraction of a cent', 12.5],
    ['a string', '100'],
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['beyond safe integers', 2 ** 53],
  ])('rejects an amount that is %s', (_, amountCents) => {
    expect(errorsFor({ amountCents })).toHaveProperty('amountCents');
  });

  it.each([
    ['status', 'settled'],
    ['type', 'gift'],
    ['merchantCategory', 'pets'],
    ['currency', 'EUR'],
  ])('rejects an unknown %s', (field, value) => {
    expect(errorsFor({ [field]: value })).toHaveProperty(field);
  });

  it.each([
    'not a date',
    '2026-13-01T00:00:00Z', // month 13
    '2026-02-30T00:00:00Z', // Feb 30 (Date.parse would roll it to March)
    '2026-06-10', // no time
    '2026-06-10T12:00:00', // no zone: ambiguous
    'June 10, 2026',
  ])('rejects the date %j', (createdAt) => {
    expect(errorsFor({ createdAt })).toHaveProperty('createdAt');
  });

  it.each(['2026-06-10T12:00:00Z', '2026-06-10T12:00:00.000Z', '2026-06-10T12:00+02:00'])(
    'accepts the date %j',
    (createdAt) => {
      expect(errorsFor({ createdAt })).toEqual({});
    },
  );

  it.each([null, undefined, 'text', [], 42])('rejects %j as a whole', (input) => {
    expect(validateTransaction(input).ok).toBe(false);
  });

  it('reports every failing field at once', () => {
    expect(Object.keys(errorsFor({ description: '', amountCents: 0, status: 'x' })).sort()).toEqual(
      ['amountCents', 'description', 'status'],
    );
  });
});
