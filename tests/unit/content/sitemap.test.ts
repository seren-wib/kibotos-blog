import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from './fixture';

vi.mock('server-only', () => ({}));

const { buildSitemap } = await import('../../../scripts/generate-sitemap');
const { getPosts } = await import('../../../src/content/posts');
const { getTree } = await import('../../../src/content/tree');

beforeEach(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

type Url = { loc: string; lastmod?: string; 'xhtml:link'?: { '@_hreflang': string; '@_href': string }[] };

async function sitemap() {
  const xml = buildSitemap(
    { kr: await getPosts('kr'), en: await getPosts('en') },
    { kr: await getTree('kr'), en: await getTree('en') },
  );
  expect(XMLValidator.validate(xml)).toBe(true);
  const urls: Url[] = new XMLParser({
    ignoreAttributes: false,
    isArray: (name) => name === 'url' || name === 'xhtml:link',
  }).parse(xml).urlset.url;
  return { xml, urls, at: (path: string) => urls.find((u) => u.loc === `https://kibotos.dev${path}`) };
}

describe('buildSitemap', () => {
  it('FR-123 buildSitemap lists every indexable address and no client window address', async () => {
    const { urls } = await sitemap();
    const expected: string[] = [];
    for (const locale of ['kr', 'en'] as const) {
      expected.push(`/${locale}/`);
      for (const parent of await getTree(locale)) {
        expected.push(parent.path, ...parent.children.map((c) => c.path));
      }
      expected.push(...(await getPosts(locale)).map((p) => p.path));
    }
    expect(urls.map((u) => u.loc).sort()).toEqual(expected.map((p) => `https://kibotos.dev${p}`).sort());
    expect(urls.some((u) => /\/(glossary|search|posts|rss|about|notices)\//.test(u.loc))).toBe(false);
    expect(urls.some((u) => u.loc.includes('os-draft'))).toBe(false);
  });

  it('FR-124 buildSitemap uses lastmod, then date, for a post', async () => {
    const { at } = await sitemap();
    expect(at('/kr/blog/dev/git/git-basics/')?.lastmod).toBe('2026-11-25');
    expect(at('/kr/blog/dev/git/git-rebase/')?.lastmod).toBe('2026-11-10');
  });

  it('FR-162 buildSitemap gives a category the lastmod of its newest post', async () => {
    const first = await sitemap();
    expect(first.at('/kr/blog/dev/git/')?.lastmod).toBe('2026-11-25');
    expect(first.at('/kr/blog/dev/')?.lastmod).toBe('2026-11-25');
    expect(first.at('/kr/')?.lastmod).toBe('2026-11-28');
    expect(first.at('/kr/blog/dev/docker/')).toBeDefined();
    expect(first.at('/kr/blog/dev/docker/')?.lastmod).toBeUndefined();
    // Same input, same string.
    expect((await sitemap()).xml).toBe(first.xml);
  });

  it('FR-163 buildSitemap adds ko, en and x-default links to translated entries', async () => {
    const { at } = await sitemap();
    const links = at('/kr/blog/dev/git/git-basics/')?.['xhtml:link'] ?? [];
    expect(links.map((l) => [l['@_hreflang'], l['@_href']])).toEqual([
      ['ko', 'https://kibotos.dev/kr/blog/dev/git/git-basics/'],
      ['en', 'https://kibotos.dev/en/blog/dev/git/git-basics/'],
      ['x-default', 'https://kibotos.dev/kr/blog/dev/git/git-basics/'],
    ]);
    expect(at('/kr/blog/dev/linux/shell-tips/')?.['xhtml:link']).toBeUndefined();
  });
});
