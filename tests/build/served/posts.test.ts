import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { field, get, html, neighbor } from './fetch';

// STP 3.3. Post addresses and the server HTML of a post window, read without JavaScript.
const posts = (locale: string): { path: string }[] => JSON.parse(readFileSync(`public/data/${locale}/posts.json`, 'utf8'));

describe('post addresses', () => {
  it('FR-117 every fixture post address is 200', async () => {
    const paths = [...posts('kr'), ...posts('en')].map((p) => p.path);
    expect(paths).toHaveLength(15);
    for (const path of paths) expect((await get(path)).status, path).toBe(200);
  });

  it('FR-117 a draft post and an unknown slug are 404', async () => {
    expect((await get('/kr/blog/cs-fundamentals/os/os-draft/')).status).toBe(404);
    expect((await get('/kr/blog/dev/git/no-such-post/')).status).toBe(404);
  });

  it('FR-119, NFR-19 post HTML holds the title and the last paragraph without JavaScript', async () => {
    const page = await html('/kr/blog/dev/git/git-basics/');
    expect(field(page, 'title')).toBe('Git 기초');
    expect(page).toContain('본문에만 있는 낱말 zebrafish.');
    expect(page).toContain('알림 상자.');
  });

  it('FR-121, FR-122, FR-167 post HTML holds the canonical, the alternates and BlogPosting JSON-LD', async () => {
    const page = await html('/kr/blog/dev/git/git-rebase/');
    expect(page).toContain('<link rel="canonical" href="https://kibotos.dev/kr/blog/dev/git/git-rebase/"');
    expect(page).toContain('hrefLang="x-default" href="https://kibotos.dev/en/blog/dev/git/git-rebase/"');
    const ld = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(page)?.[1];
    expect(JSON.parse(ld ?? '{}')).toMatchObject({ '@type': 'BlogPosting', url: 'https://kibotos.dev/kr/blog/dev/git/git-rebase/' });
  });

  it('FR-57, FR-58 post HTML shows title, category, level, date and lastmod', async () => {
    const basics = await html('/kr/blog/dev/git/git-basics/');
    expect(field(basics, 'category')).toBe('dev/git');
    expect(field(basics, 'level')).toBe('Lv1');
    expect(field(basics, 'date')).toBe('2026-11-20');
    expect(field(basics, 'lastmod')).toBe('2026-11-25');

    const rebase = await html('/en/blog/dev/git/git-rebase/');
    expect(field(rebase, 'title')).toBe('Git rebase');
    expect(field(rebase, 'level')).toBe('Lv2');
    expect(field(rebase, 'date')).toBe('2026-11-10');
    expect(field(rebase, 'lastmod')).toBeNull();

    expect(field(await html('/kr/blog/cs-fundamentals/data-structures/ch2-list/'), 'level')).toBe('—');
  });

  it('FR-71 post HTML links previous and next in chapter order', async () => {
    const base = '/kr/blog/cs-fundamentals/data-structures';
    const first = await html(`${base}/ch1-array/`);
    expect(neighbor(first, 'prev')).toBeNull();
    expect(neighbor(first, 'next')).toBe(`${base}/ch2-list/`);
    const middle = await html(`${base}/ch2-list/`);
    expect(neighbor(middle, 'prev')).toBe(`${base}/ch1-array/`);
    expect(neighbor(middle, 'next')).toBe(`${base}/ch10-heap/`);
    expect(neighbor(await html(`${base}/ch10-heap/`), 'next')).toBeNull();
  });

  it('FR-66 post images are served from /static/images', async () => {
    expect(await html('/kr/blog/dev/git/git-basics/')).toContain('src="/static/images/dev/git-graph.png"');
    expect((await get('/static/images/dev/git-graph.png')).status).toBe(200);
  });
});
