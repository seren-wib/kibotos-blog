import { describe, expect, it } from 'vitest';
import { get, html } from './fetch';

// STP 3.3. The RSS and profile window addresses (SDD 4.6.2, 4.6.3).
const listed = (page: string) => [...page.matchAll(/data-url="([^"]+)"/g)].map((m) => m[1]);

describe('RSS address', () => {
  it('FR-101 /kr/rss/ and /en/rss/ are 200 with the RSS window', async () => {
    for (const path of ['/kr/rss/', '/en/rss/']) expect(await html(path), path).toContain('class="rss-window"');
  });

  it('FR-92 the RSS window lists both full feeds and the tag feeds of its language, and every one is 200', async () => {
    for (const locale of ['kr', 'en']) {
      const urls = listed(await html(`/${locale}/rss/`));
      expect(urls.slice(0, 2).sort(), locale).toEqual(['/en/feed.xml', '/feed.xml']);
      const tagPrefix = locale === 'kr' ? '/tags/' : '/en/tags/';
      expect(urls.slice(2).length, locale).toBeGreaterThan(0);
      for (const url of urls.slice(2)) expect(url.startsWith(tagPrefix), url).toBe(true);
      for (const url of urls) expect((await get(url)).status, url).toBe(200);
    }
  });
});

describe('profile address', () => {
  it('FR-101 /kr/about/ and /en/about/ are 200 with the profile window', async () => {
    for (const path of ['/kr/about/', '/en/about/']) expect(await html(path), path).toContain('class="profile-window"');
  });
});

// DR-11 keeps these out of the sitemap only; the profile address was indexed on the old blog (SDD 12.1).
describe('tool window addresses', () => {
  it('DR-11 the RSS and profile addresses carry no robots noindex', async () => {
    for (const path of ['/kr/rss/', '/en/rss/', '/kr/about/', '/en/about/']) {
      expect(await html(path), path).not.toMatch(/<meta name="robots" content="noindex[^"]*"/);
    }
  });
});
