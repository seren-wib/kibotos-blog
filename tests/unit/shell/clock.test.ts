import { describe, expect, it } from 'vitest';
import { formatDate, formatTime } from '../../../src/shell/clock';

describe('clock', () => {
  it('FR-14, DR-10 formatDate is YYYY-MM-DD in the device time zone', () => {
    expect(formatDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(formatDate(new Date(2026, 10, 30, 0, 0))).toBe('2026-11-30');
  });

  it('FR-15 formatTime is HH:MM in the device time zone', () => {
    expect(formatTime(new Date(2026, 0, 5, 7, 3))).toBe('07:03');
    expect(formatTime(new Date(2026, 0, 5, 23, 59, 59))).toBe('23:59');
  });
});
