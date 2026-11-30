import { describe, expect, it } from 'vitest';
import { formatRange } from '../../../src/features/notices/time';

describe('formatRange', () => {
  it('FR-196 formats a same-day maintenance window in the device time zone', () => {
    expect(formatRange('2026-12-01T02:00+09:00', '2026-12-01T04:00+09:00', 'Asia/Seoul')).toBe(
      '2026-12-01 02:00 ~ 04:00',
    );
    expect(formatRange('2026-12-01T02:00+09:00', '2026-12-01T04:00+09:00', 'UTC')).toBe(
      '2026-11-30 17:00 ~ 19:00',
    );
  });

  it('FR-196 includes the end date when the range crosses midnight in the device time zone', () => {
    expect(formatRange('2026-12-01T23:00+09:00', '2026-12-02T01:00+09:00', 'Asia/Seoul')).toBe(
      '2026-12-01 23:00 ~ 2026-12-02 01:00',
    );
  });
});
