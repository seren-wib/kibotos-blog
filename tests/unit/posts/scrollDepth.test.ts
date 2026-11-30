import { describe, expect, it } from 'vitest';
import { reachedDepth } from '../../../src/features/post/scrollDepth';

describe('reachedDepth', () => {
  it('FR-271 reachedDepth is true at 90 percent and for a body that does not scroll', () => {
    // 90% of a 200px body with a 100px viewport is scrollTop 80. One pixel short is half-plus, still under.
    expect(reachedDepth(80, 100, 200, 0.9)).toBe(true);
    expect(reachedDepth(79, 100, 200, 0.9)).toBe(false);
    // The viewport bottom sits at half the body.
    expect(reachedDepth(0, 100, 200, 0.9)).toBe(false);
    expect(reachedDepth(0, 100, 100, 0.9)).toBe(true);
    expect(reachedDepth(0, 120, 80, 0.9)).toBe(true);
  });
});
