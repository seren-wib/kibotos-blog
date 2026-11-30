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

  it('FR-148, FR-226 post HTML links its 1200x630 share card PNG and summary_large_image', async () => {
    const page = await html('/kr/blog/dev/git/git-basics/');
    const ogImage = /<meta property="og:image" content="([^"]+)"/.exec(page)?.[1] ?? '';
    expect(ogImage).toMatch(/^https:\/\/kibotos\.dev\/og\/kr\/git-basics-[0-9a-f]{8}\.png$/);
    expect(page).toContain('<meta name="twitter:card" content="summary_large_image"');
    const ogPath = new URL(ogImage).pathname;
    const res = await get(ogPath);
    expect(res.status).toBe(200);
    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);
    expect(buf.byteLength).toBeLessThanOrEqual(300 * 1024);
  });
});

// STP 3.3. The post body as the server HTML draws it (SDD 4.3.5, 7.6).
describe('post body', () => {
  it('FR-106 an English post has the translation band linking the Korean post of the same slug', async () => {
    const page = await html('/en/blog/dev/git/git-basics/');
    const band = /<p[^>]*data-field="translation"[^>]*>.*?<\/p>/s.exec(page)?.[0] ?? '';
    expect(band).toContain('Translated from Korean');
    expect(band).toContain('href="/kr/blog/dev/git/git-basics/"');
    expect(await html('/kr/blog/dev/git/git-basics/')).not.toContain('data-field="translation"');
  });

  it('FR-59 the table of contents lists h2 and h3 headings in order', async () => {
    const page = await html('/kr/blog/dev/git/git-basics/');
    const toc = /<details class="post-toc"[^>]*>.*?<\/details>/s.exec(page)?.[0] ?? '';
    expect([...toc.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])).toEqual(['0-들어가며', '1-commit', '11-해시', '2-branch']);
  });

  it('FR-62, FR-157, FR-63 a code block is highlighted, has its file name tab and a copy button', async () => {
    const page = await html('/kr/blog/dev/git/git-basics/');
    expect(page).toContain('<div class="remark-code-title">app.js</div>');
    const block = /<div class="code-block">.*?<\/div>/s.exec(page)?.[0] ?? '';
    expect(block).toContain('class="token keyword"');
    expect(page).toMatch(/<button[^>]*class="copy-button"[^>]*>복사<\/button>/);
  });

  it('FR-64 math is KaTeX markup and the page loads the KaTeX stylesheet', async () => {
    const page = await html('/kr/blog/dev/git/git-basics/');
    expect(page).toContain('class="katex"');
    expect(page).toContain('class="katex-display"');
    const sheets = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    const css = await Promise.all(sheets.map(async (sheet) => ({ sheet, text: await (await get(sheet)).text() })));
    const katex = css.find((c) => c.text.includes('.katex-mathml'));
    expect(katex).toBeDefined();
    // The font address is relative to its stylesheet.
    const font = /url\(([^)]*KaTeX_Main-Regular[^)]*\.woff2)\)/.exec(katex!.text)?.[1];
    expect(font).toBeTruthy();
    const { pathname } = new URL(font!.replace(/^["']|["']$/g, ''), `http://served${katex!.sheet}`);
    expect((await get(pathname)).status).toBe(200);
  });

  it('FR-66, FR-68 images load lazily and term links carry the term class', async () => {
    const page = await html('/kr/blog/dev/git/git-basics/');
    expect(page).toMatch(/<img loading="lazy"[^>]*src="\/static\/images\/dev\/git-graph.png"/);
    expect(page).toContain('<a href="/kr/glossary/#api" class="gl" data-term="api" data-letter="a">');
  });

  it('FR-73 the comment slot is in the HTML but giscus is not', async () => {
    const page = await html('/kr/blog/dev/git/git-basics/');
    expect(page).toContain('class="post-comments"');
    expect(page).not.toContain('giscus.app/client.js');
    expect(page).not.toContain('<iframe');
  });
});
