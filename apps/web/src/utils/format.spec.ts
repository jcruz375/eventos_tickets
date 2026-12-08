import { describe, expect, it } from 'vitest';
import { formatCurrencyCents, fromDatetimeLocalValue, toDatetimeLocalValue } from './format';

describe('format utils', () => {
  it('formats cents to BRL currency', () => {
    const formatted = formatCurrencyCents(15050);
    expect(formatted).toContain('150,50');
  });

  it('converts between ISO and datetime-local strings', () => {
    const iso = '2026-07-01T15:30:00.000Z';
    const local = toDatetimeLocalValue(iso);
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(fromDatetimeLocalValue(local)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });
});
