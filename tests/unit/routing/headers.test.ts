import { afterEach, describe, expect, it, vi } from 'vitest';
import { contentSecurityPolicy, responseHeaders } from '../../../src/seo/headers';
import { resolveHeader } from './match';

afterEach(() => vi.unstubAllEnvs());

const directives = (csp: string) =>
  Object.fromEntries(
    csp.split(';').map((d) => {
      const [name, ...values] = d.trim().split(/\s+/);
      return [name, values];
    }),
  );

const origins = (csp: string) =>
  new Set(
    Object.values(directives(csp))
      .flat()
      .filter((v) => v.startsWith('https://')),
  );

describe('responseHeaders', () => {
  it('NFR-29 responseHeaders sets the four security headers', () => {
    const rules = responseHeaders();
    for (const path of ['/kr/', '/kr/blog/dev/git/git-rebase/', '/feed.xml', '/static/images/a.png']) {
      expect(resolveHeader(rules, path, 'Strict-Transport-Security')).toBe('max-age=31536000; includeSubDomains');
      expect(resolveHeader(rules, path, 'X-Content-Type-Options')).toBe('nosniff');
      expect(resolveHeader(rules, path, 'Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      expect(resolveHeader(rules, path, 'X-Frame-Options')).toBe('DENY');
      expect(resolveHeader(rules, path, 'Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=()');
      expect(resolveHeader(rules, path, 'Content-Security-Policy')).toBe(contentSecurityPolicy());
    }
  });

  it('NFR-4 responseHeaders caches files by the SDD 4.9.3 table', () => {
    const rules = responseHeaders();
    const cases: [string, string | undefined][] = [
      ['/data/posts-kr.json', 'public, max-age=0, s-maxage=31536000'],
      ['/feed.xml', 'public, max-age=0, s-maxage=31536000'],
      ['/en/feed.xml', 'public, max-age=0, s-maxage=31536000'],
      ['/tags/git/feed.xml', 'public, max-age=0, s-maxage=31536000'],
      ['/en/tags/git/feed.xml', 'public, max-age=0, s-maxage=31536000'],
      ['/sitemap.xml', 'public, max-age=0, s-maxage=31536000'],
      ['/robots.txt', 'public, max-age=0, s-maxage=31536000'],
      ['/ads.txt', 'public, max-age=0, s-maxage=31536000'],
      ['/static/images/dev/git/a.png', 'public, max-age=31536000, immutable'],
      ['/scene/day.png', 'public, max-age=31536000, immutable'],
      ['/logo.png', 'public, max-age=31536000, immutable'],
      ['/cursors/arrow.svg', 'public, max-age=31536000, immutable'],
      ['/favicon.ico', 'public, max-age=31536000, immutable'],
      ['/og/git-rebase-1a2b3c.png', 'public, max-age=31536000, immutable'],
      ['/fonts/galmuri11-2.40.3-400.woff2', 'public, max-age=31536000, immutable'],
      ['/static/playground/pyodide-0.27.0/pyodide.js', 'public, max-age=31536000, immutable'],
      ['/static/giscus/light.css', 'public, max-age=86400, s-maxage=31536000'],
      ['/healthz.txt', 'no-store'],
      // Pages keep the Next.js default.
      ['/kr/', undefined],
    ];
    for (const [path, value] of cases) expect(resolveHeader(rules, path, 'Cache-Control'), path).toBe(value);
    expect(resolveHeader(rules, '/static/giscus/dark.css', 'Access-Control-Allow-Origin')).toBe('*');
    expect(resolveHeader(rules, '/logo.png', 'Access-Control-Allow-Origin')).toBeUndefined();
  });
});

describe('contentSecurityPolicy', () => {
  it('NFR-10 contentSecurityPolicy allows only the listed origins', () => {
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', '');
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    const base = contentSecurityPolicy();
    expect(origins(base)).toEqual(
      new Set(['https://giscus.app', 'https://static.cloudflareinsights.com', 'https://godbolt.org', 'https://cloudflareinsights.com']),
    );
    const d = directives(base);
    expect(d['default-src']).toEqual(["'self'"]);
    expect(d['frame-ancestors']).toEqual(["'none'"]);
    expect(d['worker-src']).toEqual(["'self'", 'blob:']);

    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', 'ca-pub-0000000000000000');
    const ads = contentSecurityPolicy();
    expect([...origins(ads)].filter((o) => !origins(base).has(o))).toEqual(['https://pagead2.googlesyndication.com']);
    for (const name of ['script-src', 'frame-src', 'img-src', 'connect-src']) {
      expect(directives(ads)[name]).toContain('https://pagead2.googlesyndication.com');
    }

    vi.stubEnv('NEXT_PUBLIC_ADSENSE_CLIENT', '');
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TEST000000');
    const ga = directives(contentSecurityPolicy());
    expect(ga['script-src']).toContain('https://www.googletagmanager.com');
    expect(ga['img-src']).toEqual(expect.arrayContaining(['https://www.googletagmanager.com', 'https://*.google-analytics.com']));
    expect(ga['connect-src']).toEqual(
      expect.arrayContaining(['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.google.com']),
    );
    expect(JSON.stringify(ga)).not.toContain('googlesyndication');
  });
});
