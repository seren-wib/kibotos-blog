import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildMaintenance } from '../../../scripts/build-maintenance';
import { rules, isPageRequest, type MaintenanceRules } from '../../../src/maintenance/rules';

const ORIGIN = 'https://kibotos.dev';
const POST = '/kr/blog/dev/git/git-basics/';

function request(pathname: string, headers?: HeadersInit): Request {
  return new Request(`${ORIGIN}${pathname}`, { headers });
}

const WORKER_KEYS = ['localePrefixes', 'defaultLocale', 'nonPagePrefixes', 'nonPageHeaders'] as const;

describe('maintenance rules', () => {
  let dir: string | undefined;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it('FR-285 the maintenance config lists exactly the locale prefixes /kr/ and /en/', async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'maintenance-'));
    await buildMaintenance(dir);
    const config = JSON.parse(await readFile(path.join(dir, 'config.json'), 'utf8')) as MaintenanceRules;
    const locales = ['/kr/', '/en/'];
    expect(config.localePrefixes.filter((prefix) => !locales.includes(prefix))).toEqual([]);
    expect(locales.filter((prefix) => !config.localePrefixes.includes(prefix))).toEqual([]);
    expect(config.defaultLocale).toBe('kr');
  });

  it('FR-286 isPageRequest treats data, feeds, sitemap, _next, og, static and RSC requests as non-page', () => {
    const paths = [
      '/data/posts.json',
      '/feed.xml',
      '/en/feed.xml',
      '/tags/git/feed.xml',
      '/sitemap.xml',
      '/_next/static/x.js',
      '/og/x.png',
      '/static/images/x.png',
    ];
    for (const pathname of paths) expect(isPageRequest(rules, request(pathname))).toBe(false);
    expect(isPageRequest(rules, request(POST, { RSC: '1' }))).toBe(false);
  });

  it('FR-286 isPageRequest treats home and post addresses as pages', () => {
    expect(isPageRequest(rules, request('/kr/'))).toBe(true);
    expect(isPageRequest(rules, request('/en/'))).toBe(true);
    expect(isPageRequest(rules, request(POST))).toBe(true);
    expect(isPageRequest(rules, request(POST, { Accept: '*/*' }))).toBe(true);
  });

  it('FR-286 the maintenance config carries the same rules isPageRequest uses', async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'maintenance-'));
    await buildMaintenance(dir);
    const config = JSON.parse(await readFile(path.join(dir, 'config.json'), 'utf8')) as MaintenanceRules;
    expect(Object.keys(config).sort()).toEqual([...WORKER_KEYS].sort());
    expect(config.nonPagePrefixes).toEqual(rules.nonPagePrefixes);
    expect(config.nonPageHeaders).toEqual(rules.nonPageHeaders);
    expect(config.localePrefixes).toEqual(rules.localePrefixes);
    expect(config.defaultLocale).toEqual(rules.defaultLocale);
  });
});
