import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { getNeighbors, getPost, getPosts, toMeta } = await import('../../../src/content/posts');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

describe('getPosts', () => {
  it('FR-135 getPosts derives parent, category, slug and locale from the file path', async () => {
    const posts = await getPosts('kr');
    const post = posts.find((p) => p.slug === 'git-basics');
    expect(post).toMatchObject({
      locale: 'kr',
      parent: 'dev',
      category: 'git',
      slug: 'git-basics',
      path: '/kr/blog/dev/git/git-basics/',
    });
    const en = await getPosts('en');
    expect(en.every((p) => p.locale === 'en' && p.path.startsWith('/en/blog/'))).toBe(true);
    expect(en.find((p) => p.slug === 'shell-tips')).toBeUndefined();
  });

  it('DR-5 getPosts leaves out draft posts', async () => {
    const posts = await getPosts('kr');
    expect(posts.find((p) => p.slug === 'os-draft')).toBeUndefined();
    expect(posts).toHaveLength(8);
    const dates = posts.map((p) => p.date);
    expect(dates).toEqual([...dates].sort().reverse());
    // Same date: slug order.
    const sameDay = posts.filter((p) => p.date === '2026-11-10').map((p) => p.slug);
    expect(sameDay).toEqual(['git-rebase', 'shell-tips']);
  });
});

describe('toMeta', () => {
  it('FR-46, FR-50 toMeta orders a category by natural sort of file names', async () => {
    const posts = await getPosts('kr');
    const order = (slug: string) => toMeta(posts.find((p) => p.slug === slug)!).order;
    expect(order('ch1-array')).toBeLessThan(order('ch2-list'));
    expect(order('ch2-list')).toBeLessThan(order('ch10-heap'));
    const meta = toMeta(posts.find((p) => p.slug === 'git-basics')!);
    expect(meta).not.toHaveProperty('body');
    expect(meta).not.toHaveProperty('summary');
    expect(meta).toMatchObject({ hasTranslation: true, study: false, level: 1, lastmod: '2026-11-25' });
    expect(toMeta(posts.find((p) => p.slug === 'shell-tips')!)).toMatchObject({
      hasTranslation: false,
      level: null,
      lastmod: null,
    });
    expect(toMeta(posts.find((p) => p.slug === 'ch10-heap')!)).toMatchObject({ study: true, level: null });
  });
});

describe('getNeighbors', () => {
  it('FR-71 getNeighbors returns previous and next in chapter order', async () => {
    const first = (await getPost('kr', 'cs-fundamentals', 'data-structures', 'ch1-array'))!;
    const middle = (await getPost('kr', 'cs-fundamentals', 'data-structures', 'ch2-list'))!;
    expect((await getNeighbors(first)).prev).toBeNull();
    const { prev, next } = await getNeighbors(middle);
    expect(prev?.slug).toBe('ch1-array');
    expect(next?.slug).toBe('ch10-heap');
    expect(await getPost('kr', 'dev', 'git', 'missing')).toBeNull();
  });
});
