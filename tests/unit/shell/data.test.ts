import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { FIXTURE_DIR } from '../content/fixture';

vi.mock('server-only', () => ({}));

import { generateData } from '../../../scripts/generate-data';
import { getGlossary } from '../../../src/content/glossary';
import { getPosts } from '../../../src/content/posts';
import { getTree } from '../../../src/content/tree';
import { getShellData, shellDataFile } from '../../../src/shell/builtData';
import { buildShellData } from '../../../src/shell/data';

beforeAll(() => {
  process.env.CONTENT_DIR = FIXTURE_DIR;
});

describe('buildShellData', () => {
  it('FR-3 carries the locale and the category tree of that locale', async () => {
    for (const locale of ['kr', 'en'] as const) {
      const data = await buildShellData(locale);
      expect(data.locale).toBe(locale);
      expect(data.tree).toEqual(await getTree(locale));
    }
  });

  it('FR-36, FR-37 latest is the first 50 posts by date, newest first, without bodies', async () => {
    const data = await buildShellData('kr');
    const posts = await getPosts('kr');
    expect(data.totalPosts).toBe(posts.length);
    expect(data.latest.length).toBe(Math.min(50, posts.length));
    const dates = data.latest.map((p) => p.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(data.latest[0]).not.toHaveProperty('body');
  });

  it('FR-74 glossaryCounts are the term counts per letter', async () => {
    expect((await buildShellData('kr')).glossaryCounts).toEqual((await getGlossary()).counts);
  });

  it('FR-92 feeds list the full feeds of both languages first, then one per tag of the locale', async () => {
    const kr = await buildShellData('kr');
    expect(kr.feeds.slice(0, 2)).toEqual([
      { id: 'all:kr', label: 'all', url: '/feed.xml', locale: 'kr' },
      { id: 'all:en', label: 'all', url: '/en/feed.xml', locale: 'en' },
    ]);
    const en = await buildShellData('en');
    expect(en.feeds.slice(0, 2).map((f) => f.url)).toEqual(['/en/feed.xml', '/feed.xml']);
    for (const f of kr.feeds.slice(2)) expect(f.url).toBe(`/tags/${f.tag}/feed.xml`);
    for (const f of en.feeds.slice(2)) expect(f.url).toBe(`/en/tags/${f.tag}/feed.xml`);
  });
});

// SDD 4.2.1: the shell layout also draws on a request (the 404 inside the shell, FR-114), and the image
// has no content folder (FR-272). So the layout reads the file the build wrote, never CONTENT_DIR.
describe('getShellData', () => {
  afterEach(() => {
    process.env.CONTENT_DIR = FIXTURE_DIR;
  });

  async function generated(): Promise<string> {
    const out = mkdtempSync(path.join(tmpdir(), 'kibotos-shell-'));
    await generateData(out);
    return out;
  }

  it('FR-272 generate writes data/<locale>/shell.json with the value of buildShellData', async () => {
    const out = await generated();
    for (const locale of ['kr', 'en'] as const) {
      expect(shellDataFile(locale)).toBe(`data/${locale}/shell.json`);
      expect(await getShellData(locale, out)).toEqual(await buildShellData(locale));
    }
  });

  it('FR-114, FR-272 getShellData reads the build output with CONTENT_DIR unset', async () => {
    const out = await generated();
    delete process.env.CONTENT_DIR;
    const kr = await getShellData('kr', out);
    expect(kr.locale).toBe('kr');
    expect(kr.totalPosts).toBeGreaterThan(0);
    expect((await getShellData('en', out)).locale).toBe('en');
  });

  it('FR-272 a missing build output names the file, not the content folder', async () => {
    const empty = mkdtempSync(path.join(tmpdir(), 'kibotos-shell-'));
    delete process.env.CONTENT_DIR;
    await expect(getShellData('kr', empty)).rejects.toThrow(/data\/kr\/shell\.json/);
  });
});
