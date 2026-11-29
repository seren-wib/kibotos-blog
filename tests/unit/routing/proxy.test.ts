import { NextRequest } from 'next/server';
import { pathToRegexp } from 'path-to-regexp';
import { describe, expect, it } from 'vitest';
import { config, normalizePath, proxy } from '../../../src/proxy';

const request = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(new URL(path, 'https://kibotos.dev'), { headers });

describe('normalizePath', () => {
  it('FR-164 normalizePath adds /kr and the trailing slash in one step', () => {
    expect(normalizePath('/about')).toBe('/kr/about/');
    expect(normalizePath('/glossary')).toBe('/kr/glossary/');
    expect(normalizePath('/blog/dev/git/')).toBe('/kr/blog/dev/git/');
    expect(normalizePath('/kr')).toBe('/kr/');
    expect(normalizePath('/en/blog/dev')).toBe('/en/blog/dev/');
    expect(normalizePath('/english/')).toBe('/kr/english/');
    // Nothing to fix: the same value back.
    expect(normalizePath('/en/')).toBe('/en/');
    expect(normalizePath('/kr/blog/dev/git/branch-basics/')).toBe('/kr/blog/dev/git/branch-basics/');
  });
});

describe('proxy', () => {
  it('FR-164 proxy answers one 308 to the fixed address and keeps the query', () => {
    const res = proxy(request('/blog/dev/git?x=1'));
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://kibotos.dev/kr/blog/dev/git/?x=1');
    expect(proxy(request('/kr/about')).headers.get('location')).toBe('https://kibotos.dev/kr/about/');
  });

  it('FR-129 proxy sends / by Accept-Language with an uncached 307', () => {
    const cases: [string | null, string][] = [
      ['ko-KR,ko;q=0.9,en-US;q=0.8', '/kr/'],
      ['en-US,en;q=0.9,ko;q=0.5', '/kr/'],
      ['ko', '/kr/'],
      ['en-US', '/en/'],
      ['fr-FR,kok;q=0.5', '/en/'],
      [null, '/en/'],
      // A language the visitor refuses does not count (preferredLocale, SDD 5.3.3).
      ['ja,ko;q=0', '/en/'],
    ];
    for (const [lang, to] of cases) {
      const res = proxy(request('/', lang === null ? {} : { 'accept-language': lang }));
      expect(res.status, String(lang)).toBe(307);
      expect(res.headers.get('location'), String(lang)).toBe(`https://kibotos.dev${to}`);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('FR-164 proxy passes built addresses through and skips files and /_next/', () => {
    expect(proxy(request('/kr/blog/dev/git/')).headers.get('x-middleware-next')).toBe('1');
    // Next.js reads the matcher as a path-to-regexp pattern.
    const matcher = pathToRegexp(config.matcher[0]);
    expect(matcher.test('/about')).toBe(true);
    expect(matcher.test('/')).toBe(true);
    expect(matcher.test('/feed.xml')).toBe(false);
    expect(matcher.test('/en/tags/git/feed.xml')).toBe(false);
    expect(matcher.test('/_next/static/chunks/a.js')).toBe(false);
  });

  it('NFR-42 proxy drops preview and draft mode cookies before the page renders', () => {
    const res = proxy(
      request('/kr/', { cookie: '__prerender_bypass=forged; theme=dark; __next_preview_data=forged' }),
    );
    expect(res.headers.get('x-middleware-next')).toBe('1');
    expect(res.headers.get('x-middleware-override-headers')).toContain('cookie');
    const cookie = res.headers.get('x-middleware-request-cookie') ?? '';
    expect(cookie).toContain('theme=dark');
    expect(cookie).not.toContain('__prerender_bypass');
    expect(cookie).not.toContain('__next_preview_data');
  });
});
