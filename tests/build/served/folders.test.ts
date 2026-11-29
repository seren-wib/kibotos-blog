import { describe, expect, it } from 'vitest';
import { get, html } from './fetch';

// STP 3.3. Folder, post list and AI chip markup in the server HTML, read without JavaScript.
const items = (page: string) => [...page.matchAll(/<a[^>]*data-item="([^"]+)"[^>]*>/g)].map((m) => m[1]);
const hrefs = (page: string) =>
  [...page.matchAll(/<a[^>]*data-item="[^"]+"[^>]*>/g)].map((m) => m[0].match(/href="([^"]*)"/)?.[1]);

describe('folder addresses', () => {
  it('FR-118 top category and category addresses are 200, also a tree category with no posts', async () => {
    for (const path of ['/kr/blog/dev/', '/kr/blog/dev/git/', '/kr/blog/dev/docker/', '/kr/blog/cs-fundamentals/os/', '/en/blog/dev/'])
      expect((await get(path)).status, path).toBe(200);
  });

  it('FR-118 an empty tree category draws the empty folder', async () => {
    const page = await html('/kr/blog/cs-fundamentals/os/');
    expect(items(page)).toEqual([]);
    expect(page).toContain('이 폴더는 비어 있어요');
  });

  it('FR-118 an unknown top category or category is 404', async () => {
    expect((await get('/kr/blog/no-such-parent/')).status).toBe(404);
    expect((await get('/kr/blog/dev/no-such-category/')).status).toBe(404);
  });

  it('FR-49 a top category folder lists its categories in tree order with post counts', async () => {
    const page = await html('/kr/blog/dev/');
    expect(items(page)).toEqual(['git', 'docker', 'linux']);
    expect(hrefs(page)).toEqual(['/kr/blog/dev/git/', '/kr/blog/dev/docker/', '/kr/blog/dev/linux/']);
    expect(page).toContain('글 2편');
  });

  it('FR-50, FR-120 a category folder links every post in chapter order', async () => {
    const page = await html('/kr/blog/cs-fundamentals/data-structures/');
    expect(items(page)).toEqual(['ch1-array', 'ch2-list', 'ch10-heap']);
    expect(hrefs(page)).toEqual([
      '/kr/blog/cs-fundamentals/data-structures/ch1-array/',
      '/kr/blog/cs-fundamentals/data-structures/ch2-list/',
      '/kr/blog/cs-fundamentals/data-structures/ch10-heap/',
    ]);
    expect(page).toContain('ch10 heap (kr)');
  });

  it('FR-51 a category folder shows the path of the top category and category names', async () => {
    const page = await html('/kr/blog/dev/git/');
    const path = page.match(/<nav[^>]*data-folder-path[^>]*>(.*?)<\/nav>/)?.[1].replace(/<[^>]+>/g, '').replace(/&gt;/g, '>');
    expect(path).toBe('개발>Git');
  });

  it('FR-121, FR-122 folder pages carry the canonical and both languages', async () => {
    const page = await html('/kr/blog/dev/git/');
    expect(page).toContain('<link rel="canonical" href="https://kibotos.dev/kr/blog/dev/git/"');
    expect(page).toContain('hrefLang="en" href="https://kibotos.dev/en/blog/dev/git/"');
  });
});

describe('post list address and AI chip', () => {
  it('FR-42 the post list address is 200 and draws the post list window', async () => {
    const page = await html('/kr/posts/');
    expect(page).toMatch(/data-kind="posts"/);
    expect(page).toContain('카테고리 트리');
  });

  it('FR-174, FR-187 only an AI post window carries the AI chip with the review note', async () => {
    const ai = await html('/kr/blog/projects/kibotos/ai-notes/');
    expect(ai).toMatch(/data-ai-chip="" title="이 글은 AI가 작성하고 사람이 검토했어요"|title="이 글은 AI가 작성하고 사람이 검토했어요"[^>]*data-ai-chip/);
    expect(await html('/kr/blog/dev/git/git-basics/')).not.toContain('data-ai-chip');
  });
});
