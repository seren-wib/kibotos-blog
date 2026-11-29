import { describe, expect, it } from 'vitest';
import { filterPosts } from '../../../src/features/posts/filter';
import { meta } from './meta';

const posts = [
  meta({ slug: 'git-basics', date: '2026-11-20', level: 1, order: 0 }),
  meta({ slug: 'git-rebase', date: '2026-11-22', level: 2, order: 1 }),
  meta({ slug: 'shell-tips', category: 'linux', date: '2026-11-10', level: 2 }),
  meta({ slug: 'ch1-array', parent: 'cs-fundamentals', category: 'data-structures', date: '2026-11-05', study: true, order: 0 }),
  meta({ slug: 'ch2-list', parent: 'cs-fundamentals', category: 'data-structures', date: '2026-11-25', study: true, order: 1 }),
  meta({ slug: 'ch10-heap', parent: 'cs-fundamentals', category: 'data-structures', date: '2026-11-15', study: true, order: 2 }),
];
const slugs = (list: { slug: string }[]) => list.map((p) => p.slug);

describe('filterPosts', () => {
  it('FR-44 a parent keeps only the posts under it', () => {
    const out = filterPosts(posts, { parent: 'dev', level: 'all', sort: 'newest' });
    expect(out.every((p) => p.parent === 'dev')).toBe(true);
    expect(out).toHaveLength(3);
  });

  it('FR-44 a parent and a category keep only that category', () => {
    const out = filterPosts(posts, { parent: 'dev', category: 'git', level: 'all', sort: 'newest' });
    expect(slugs(out)).toEqual(['git-rebase', 'git-basics']);
  });

  it('FR-45 a level keeps only posts of that level', () => {
    const out = filterPosts(posts, { level: 2, sort: 'newest' });
    expect(out.every((p) => p.level === 2)).toBe(true);
    expect(out).toHaveLength(2);
  });

  it('FR-45 study keeps only study posts', () => {
    expect(slugs(filterPosts(posts, { level: 'study', sort: 'newest' }))).toEqual(['ch2-list', 'ch10-heap', 'ch1-array']);
  });

  it('FR-46 newest and oldest sort by date', () => {
    const newest = filterPosts(posts, { level: 'all', sort: 'newest' }).map((p) => p.date);
    expect(newest).toEqual([...newest].sort().reverse());
    const oldest = filterPosts(posts, { level: 'all', sort: 'oldest' }).map((p) => p.date);
    expect(oldest).toEqual([...oldest].sort());
  });

  it('FR-46 chapter order puts ch2 before ch10 inside a category', () => {
    const out = filterPosts(posts, { parent: 'cs-fundamentals', category: 'data-structures', level: 'all', sort: 'chapter' });
    expect(slugs(out)).toEqual(['ch1-array', 'ch2-list', 'ch10-heap']);
  });

  it('FR-46 chapter order without a category sorts newest first', () => {
    expect(filterPosts(posts, { parent: 'cs-fundamentals', level: 'all', sort: 'chapter' })).toEqual(
      filterPosts(posts, { parent: 'cs-fundamentals', level: 'all', sort: 'newest' }),
    );
  });

  it('FR-44 does not change the input array', () => {
    const copy = [...posts];
    filterPosts(posts, { level: 'all', sort: 'oldest' });
    expect(posts).toEqual(copy);
  });
});
