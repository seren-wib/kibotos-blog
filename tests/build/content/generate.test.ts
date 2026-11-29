import { readFileSync } from 'node:fs';
import path from 'node:path';
import { XMLParser } from 'fast-xml-parser';
import { beforeAll, describe, expect, it } from 'vitest';
import { FIXTURE_DIR } from '../../unit/content/fixture';
import { npmRun, tempDir } from './run';

// One generate run into a temporary folder; the files are read as written (SDD 4.7.7).
let out = '';
const read = (file: string) => readFileSync(path.join(out, file), 'utf8');
const json = (file: string) => JSON.parse(read(file));
const urls = () =>
  new XMLParser({ ignoreAttributes: false, isArray: (n) => n === 'url' || n === 'xhtml:link' }).parse(read('sitemap.xml'))
    .urlset.url as { loc: string; lastmod?: string; 'xhtml:link'?: unknown[] }[];

beforeAll(() => {
  out = tempDir();
  const { code, output } = npmRun('generate', FIXTURE_DIR, ['--out', out]);
  expect(code, output).toBe(0);
}, 120_000);

describe('generate', () => {
  it('FR-36, DR-5 posts.json lists published posts newest first', () => {
    const posts: { slug: string; date: string }[] = json('data/kr/posts.json');
    expect(posts).toHaveLength(8);
    expect(posts.map((p) => p.date)).toEqual(posts.map((p) => p.date).sort().reverse());
    expect(posts.some((p) => p.slug === 'os-draft')).toBe(false);
    expect(json('data/en/posts.json')).toHaveLength(7);
  });

  it('FR-3, FR-272 shell.json holds the shell data of each language for the request-time layout', () => {
    for (const [locale, total] of [['kr', 8], ['en', 7]] as const) {
      const shell = json(`data/${locale}/shell.json`);
      expect(shell.locale).toBe(locale);
      expect(shell.totalPosts).toBe(total);
      expect(shell.tree.length).toBeGreaterThan(0);
      expect(shell.latest[0]).not.toHaveProperty('body');
      expect(shell.feeds[0].id).toBe(`all:${locale}`);
    }
  });

  it('FR-137 glossary letter files hold the fixture terms', () => {
    expect(json('data/glossary/t.json')).toEqual([
      { slug: 'tailscale', term: 'Tailscale', categories: ['network'], ko: 'WireGuard 기반 mesh VPN.', en: 'A mesh VPN built on WireGuard.' },
    ]);
    expect(json('data/glossary/a.json').map((t: { slug: string }) => t.slug)).toEqual(['api', 'array']);
    expect(json('data/glossary/names.json')).toContainEqual(['kubernetes', 'kubernetes', 'k']);
  });

  it('FR-128 no feed contains an AI post', () => {
    for (const feed of ['feed.xml', 'en/feed.xml', 'tags/git/feed.xml', 'en/tags/ai/feed.xml', 'tags/ai/feed.xml']) {
      expect(read(feed)).not.toContain('AI notes');
    }
    expect(read('en/tags/ai/feed.xml')).not.toContain('<item>');
  });

  it('FR-123 sitemap.xml equals the set computed from the fixture', () => {
    const locs = urls().map((u) => u.loc.replace('https://kibotos.dev', ''));
    // 2 homes, 4 parents per locale, 7 kr and 6 en categories, 8 kr and 7 en posts.
    expect(locs).toHaveLength(2 + 8 + 13 + 15);
    expect(locs).toContain('/en/blog/dev/docker/');
    expect(locs.some((l) => /\/(glossary|search|posts|rss|about|notices)\//.test(l))).toBe(false);
  });

  it('FR-124 sitemap lastmod of a post equals its frontmatter', () => {
    const at = (loc: string) => urls().find((u) => u.loc === `https://kibotos.dev${loc}`);
    expect(at('/en/blog/dev/git/git-basics/')?.lastmod).toBe('2026-11-25');
    expect(at('/en/blog/dev/git/git-rebase/')?.lastmod).toBe('2026-11-10');
  });

  it('FR-162 sitemap.xml is byte-identical across two builds of the same content', () => {
    const second = tempDir();
    expect(npmRun('generate', FIXTURE_DIR, ['--out', second]).code).toBe(0);
    for (const file of ['sitemap.xml', 'feed.xml', 'data/kr/posts.json', 'data/kr/shell.json', 'data/kr/search.json', 'data/glossary/names.json']) {
      expect(readFileSync(path.join(second, file)).equals(readFileSync(path.join(out, file))), file).toBe(true);
    }
  }, 120_000);

  it('FR-163 sitemap post entries carry three xhtml:link elements', () => {
    const basics = urls().find((u) => u.loc === 'https://kibotos.dev/kr/blog/dev/git/git-basics/');
    expect(basics?.['xhtml:link']).toHaveLength(3);
  });
});
