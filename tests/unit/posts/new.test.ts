import { describe, expect, it } from 'vitest';
import { isNew } from '../../../src/features/posts/new';

describe('isNew', () => {
  it('FR-147 returns true only when post date matches today (YYYY-MM-DD)', () => {
    expect(isNew('2026-11-30', '2026-11-30')).toBe(true);
    expect(isNew('2026-11-29', '2026-11-30')).toBe(false);
    expect(isNew('2026-12-01', '2026-11-30')).toBe(false);
    expect(isNew('', '2026-11-30')).toBe(false);
    expect(isNew('2026-11-30', '')).toBe(false);
  });
});
