import { describe, expect, it } from 'vitest';
import { giscusTerm } from '../../../src/features/post/giscus';

describe('giscusTerm', () => {
  it('FR-72 is the post address without the leading slash, the word the old pathname mapping made', () => {
    expect(giscusTerm('/kr/blog/dev/git/git-basics/')).toBe('kr/blog/dev/git/git-basics/');
    expect(giscusTerm('/en/blog/cs-fundamentals/data-structures/ch10-heap/')).toBe('en/blog/cs-fundamentals/data-structures/ch10-heap/');
  });
});
