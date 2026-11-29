import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from '../content/fixture';

vi.mock('server-only', () => ({}));

import { getGlossary } from '../../../src/content/glossary';
import { getPosts } from '../../../src/content/posts';
import { getTree } from '../../../src/content/tree';
import { getShellData } from '../../../src/shell/data';

beforeAll(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

describe('getShellData', () => {
  it('FR-3 carries the locale and the category tree of that locale', async () => {
    for (const locale of ['kr', 'en'] as const) {
      const data = await getShellData(locale);
      expect(data.locale).toBe(locale);
      expect(data.tree).toEqual(await getTree(locale));
    }
  });

  it('FR-36, FR-37 latest is the first 50 posts by date, newest first, without bodies', async () => {
    const data = await getShellData('kr');
    const posts = await getPosts('kr');
    expect(data.totalPosts).toBe(posts.length);
    expect(data.latest.length).toBe(Math.min(50, posts.length));
    const dates = data.latest.map((p) => p.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(data.latest[0]).not.toHaveProperty('body');
  });

  it('FR-74 glossaryCounts are the term counts per letter', async () => {
    expect((await getShellData('kr')).glossaryCounts).toEqual((await getGlossary()).counts);
  });

  it('FR-92 feeds list the locale feed first, then one per tag', async () => {
    const kr = await getShellData('kr');
    expect(kr.feeds[0]).toEqual({ id: 'all', label: 'all', url: '/feed.xml', locale: 'kr' });
    const en = await getShellData('en');
    expect(en.feeds[0].url).toBe('/en/feed.xml');
    for (const f of kr.feeds.slice(1)) expect(f.url).toBe(`/tags/${f.tag}/feed.xml`);
  });
});
