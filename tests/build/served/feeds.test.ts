import { readdirSync } from 'node:fs';
import { XMLParser } from 'fast-xml-parser';
import { describe, expect, it } from 'vitest';
import { get } from './fetch';

// STP 3.2, the served-address rows. The files come from `npm run generate` inside `npm run build`.
const parse = (xml: string) => new XMLParser({ ignoreAttributes: false, isArray: (n) => n === 'item' }).parse(xml);
const tags = (dir: string) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);

describe('served feeds', () => {
  it('FR-126 feed.xml and en/feed.xml are served as RSS 2.0', async () => {
    for (const path of ['/feed.xml', '/en/feed.xml']) {
      const response = await get(path);
      expect(response.status, path).toBe(200);
      const rss = parse(await response.text()).rss;
      expect(rss['@_version'], path).toBe('2.0');
      expect(rss.channel.title, path).toBeTruthy();
    }
  });

  it('FR-127 tag feeds exist for both locales', async () => {
    const kr = tags('public/tags');
    const en = tags('public/en/tags');
    expect(kr).toContain('git');
    expect(en).toContain('git');
    for (const path of [...kr.map((t) => `/tags/${t}/feed.xml`), ...en.map((t) => `/en/tags/${t}/feed.xml`)]) {
      expect((await get(path)).status, path).toBe(200);
    }
  });

  it('FR-166 the feed of an AI-only tag is 200 with no items', async () => {
    const response = await get('/en/tags/ai/feed.xml');
    expect(response.status).toBe(200);
    expect(parse(await response.text()).rss.channel.item ?? []).toHaveLength(0);
  });
});
