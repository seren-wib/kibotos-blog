import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LOCALES, type Post } from '../../../src/content/types';
import { categoryLabelOf, ogFileName, ogRenderKey } from '../../../src/seo/og';
import { FIXTURE_DIR } from '../../unit/content/fixture';
import { tempDir } from './run';

vi.mock('server-only', () => ({}));

const { generateOgImages } = await import('../../../scripts/generate-og');
const { getPosts } = await import('../../../src/content/posts');
const { getTree } = await import('../../../src/content/tree');

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_OG_BYTES = 300 * 1024;

function pngDimensions(buf: Buffer): { width: number; height: number } {
  expect(buf.subarray(0, 8).equals(PNG_MAGIC)).toBe(true);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

let posts: Post[] = [];
let cacheDir = '';
let outDir = '';
let firstResult = { created: 0, copied: 0 };
const categoryLabels = new Map<string, string>();

beforeAll(async () => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
  posts = (await Promise.all(LOCALES.map((l) => getPosts(l)))).flat();
  for (const locale of LOCALES) {
    const tree = await getTree(locale);
    for (const post of posts.filter((p) => p.locale === locale)) {
      categoryLabels.set(`${post.locale}:${post.slug}`, categoryLabelOf(tree, post.parent, post.category));
    }
  }
  cacheDir = tempDir();
  outDir = tempDir();
  firstResult = await generateOgImages(posts, cacheDir, outDir);
}, 120_000);

describe('generateOgImages', () => {
  it('FR-148, FR-224 generates 1200x630 PNGs for every fixture post in kr and en', () => {
    expect(firstResult).toEqual({ created: posts.length, copied: 0 });
    const renderKey = ogRenderKey();
    for (const post of posts) {
      const categoryLabel = categoryLabels.get(`${post.locale}:${post.slug}`)!;
      const fileName = ogFileName({ locale: post.locale, slug: post.slug, title: post.title, categoryLabel }, renderKey);
      const buf = readFileSync(path.join(outDir, 'og', post.locale, fileName));
      expect(pngDimensions(buf), `${post.locale}/${fileName}`).toEqual({ width: 1200, height: 630 });
    }
    // KR and EN translations have distinct localized category labels and filenames.
    const krBasics = categoryLabels.get('kr:git-basics');
    const enBasics = categoryLabels.get('en:git-basics');
    expect(krBasics).not.toBe(enBasics);
  });

  it('NFR-34 every generated share card PNG is 300 KB or less and oversized output throws', async () => {
    const renderKey = ogRenderKey();
    for (const post of posts) {
      const categoryLabel = categoryLabels.get(`${post.locale}:${post.slug}`)!;
      const fileName = ogFileName({ locale: post.locale, slug: post.slug, title: post.title, categoryLabel }, renderKey);
      const buf = readFileSync(path.join(outDir, 'og', post.locale, fileName));
      expect(buf.byteLength, `${post.locale}/${fileName}`).toBeLessThanOrEqual(MAX_OG_BYTES);
    }
    await expect(generateOgImages([posts[0]], tempDir(), tempDir(), { maxBytes: 100 })).rejects.toThrow(
      new RegExp(`${posts[0].slug}.*bytes`, 'i'),
    );
  });

  it('NFR-35 reuses cached share card PNGs without recreating unchanged posts', async () => {
    const out2 = tempDir();
    const second = await generateOgImages(posts, cacheDir, out2);
    expect(second).toEqual({ created: 0, copied: posts.length });
  });

  it('FR-162 produces byte-identical PNGs across clean builds', async () => {
    const sample = posts.slice(0, 2);
    const outClean = tempDir();
    await generateOgImages(sample, tempDir(), outClean);
    const renderKey = ogRenderKey();
    for (const post of sample) {
      const categoryLabel = categoryLabels.get(`${post.locale}:${post.slug}`)!;
      const fileName = ogFileName({ locale: post.locale, slug: post.slug, title: post.title, categoryLabel }, renderKey);
      const a = readFileSync(path.join(outDir, 'og', post.locale, fileName));
      const b = readFileSync(path.join(outClean, 'og', post.locale, fileName));
      expect(b.equals(a), `${post.locale}/${fileName}`).toBe(true);
    }
  });

  it('FR-225 changing a post title produces a different share card filename', async () => {
    const original = posts[0];
    const modified: Post = { ...original, title: `${original.title} (updated)` };
    const renderKey = ogRenderKey();
    const categoryLabel = categoryLabels.get(`${original.locale}:${original.slug}`)!;
    const a = ogFileName({ locale: original.locale, slug: original.slug, title: original.title, categoryLabel }, renderKey);
    const b = ogFileName({ locale: modified.locale, slug: modified.slug, title: modified.title, categoryLabel }, renderKey);
    expect(a).not.toBe(b);
  });
});
