import { describe, expect, it } from 'vitest';
import { localDate } from './date';

describe('localDate', () => {
  it('keeps the local day near midnight instead of converting to UTC', () => {
    const date = new Date(2026, 0, 1, 23, 59);
    expect(localDate(date)).toBe('2026-01-01');
    expect(localDate(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
  });
});
