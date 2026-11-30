import { afterEach, describe, expect, it, vi } from 'vitest';
import { purgeAndWarm } from '../../../deploy/purge-and-warm.mjs';

// SDD 4.7.7 files whose names do not depend on content. Tag feeds and per-post OG images are named
// from the content folder, which this job does not have. Post HTML is warmed from the sitemap.
const letters = ['0-9', ...'abcdefghijklmnopqrstuvwxyz'];
const staticPaths = [
  ...['kr', 'en'].flatMap((locale) => [
    `/data/${locale}/posts.json`,
    `/data/${locale}/shell.json`,
    `/data/${locale}/search.json`,
    `/data/${locale}/notices.json`,
  ]),
  '/data/glossary/names.json',
  ...letters.map((letter) => `/data/glossary/${letter}.json`),
  '/feed.xml',
  '/en/feed.xml',
  '/sitemap.xml',
];

const env = {
  CLOUDFLARE_API_TOKEN: 'token-test',
  CLOUDFLARE_ZONE_ID: 'zone-test',
  SITE_URL: 'https://kibotos.dev',
  WARM_ORIGIN: 'https://warm.example',
};

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  '<url>',
  '<loc>https://kibotos.dev/kr/</loc>',
  '<xhtml:link rel="alternate" hreflang="en" href="https://kibotos.dev/en/"/>',
  '</url>',
  '<url><loc>https://kibotos.dev/en/blog/dev/git/git-basics/</loc></url>',
  '</urlset>',
].join('\n');

const locs = ['/kr/', '/en/blog/dev/git/git-basics/'];

type Call = { url: string; init?: RequestInit };

function authorization(init?: RequestInit): string | null {
  if (!init?.headers) return null;
  return new Headers(init.headers).get('authorization');
}

function warmUrls(origin: string): string[] {
  const paths = ['/sitemap.xml', ...locs];
  for (const path of staticPaths) {
    if (!paths.includes(path)) paths.push(path);
  }
  return paths.map((path) => `${origin}${path}`);
}

function fakeFetch(calls: Call[], fail?: (url: string) => boolean) {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.startsWith('https://api.cloudflare.com/')) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    if (fail?.(url)) return new Response('no', { status: 502 });
    if (url.endsWith('/sitemap.xml')) return new Response(sitemap, { status: 200 });
    return new Response('ok', { status: 200 });
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('purgeAndWarm', () => {
  it('FR-277 purgeAndWarm purges the zone before requesting the sitemap addresses', async () => {
    const calls: Call[] = [];
    const code = await purgeAndWarm({ env, fetch: fakeFetch(calls) });
    expect(code).toBe(0);

    const [purge, ...warm] = calls;
    expect(purge.url).toBe('https://api.cloudflare.com/client/v4/zones/zone-test/purge_cache');
    expect(purge.init?.method).toBe('POST');
    expect(JSON.parse(String(purge.init?.body))).toEqual({ purge_everything: true });
    expect(authorization(purge.init)).toBe('Bearer token-test');
    expect(warm.map((call) => call.url)).toEqual(warmUrls('https://warm.example'));
    for (const call of warm) {
      expect(call.url.startsWith('https://warm.example/')).toBe(true);
      expect(call.init?.method ?? 'GET').toBe('GET');
      expect(authorization(call.init)).toBeNull();
    }

    const siteCalls: Call[] = [];
    const siteEnv = { ...env, WARM_ORIGIN: undefined };
    expect(await purgeAndWarm({ env: siteEnv, fetch: fakeFetch(siteCalls) })).toBe(0);
    expect(siteCalls.slice(1).map((call) => call.url)).toEqual(warmUrls('https://kibotos.dev'));
  });

  it('FR-277 purgeAndWarm exits non-zero when the purge fails and only warns when warming fails', async () => {
    const blocked: Call[] = [];
    const failedPurge = async (input: RequestInfo | URL, init?: RequestInit) => {
      blocked.push({ url: String(input), init });
      return new Response(JSON.stringify({ success: false }), { status: 500 });
    };
    expect(await purgeAndWarm({ env, fetch: failedPurge })).not.toBe(0);
    expect(blocked.map((call) => call.url)).toEqual([
      'https://api.cloudflare.com/client/v4/zones/zone-test/purge_cache',
    ]);

    const calls: Call[] = [];
    const warnings: string[] = [];
    vi.spyOn(console, 'warn').mockImplementation((line) => {
      warnings.push(String(line));
    });
    const failedWarm = 'https://warm.example/kr/';
    const code = await purgeAndWarm({
      env,
      fetch: fakeFetch(calls, (url) => url === failedWarm),
    });
    expect(code).toBe(0);
    expect(warnings.join('\n')).toMatch(/warning/i);
    expect(warnings.join('\n')).toContain(failedWarm);
    expect(warnings.join('\n')).not.toContain(env.CLOUDFLARE_API_TOKEN);
    expect(calls.map((call) => call.url)).toContain('https://warm.example/en/blog/dev/git/git-basics/');
  });
});
