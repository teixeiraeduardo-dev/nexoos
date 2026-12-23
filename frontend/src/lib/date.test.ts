import { describe, expect, it } from 'vitest';
import { formatDay, localDate } from './date';

describe('localDate', () => {
  it('keeps the local day near midnight instead of converting to UTC', () => {
    const date = new Date(2026, 0, 1, 23, 59);
    expect(localDate(date)).toBe('2026-01-01');
    expect(localDate(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
  });
});

describe('formatDay', () => {
  it('usa o calendário local e mostra o ano somente quando difere do atual', () => {
    const today = new Date(2026, 11, 18);
    expect(formatDay('2026-12-01', today)).toBe('1 de dez.');
    expect(formatDay('2027-03-18', today)).toBe('18 de mar. de 2027');
    expect(formatDay('sem data', today)).toBe('sem data');
  });
});
