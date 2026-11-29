import { describe, expect, it } from 'vitest';
import { get } from './fetch';

// STP 3, SDD 4.1.6. Every address no page was built for answers the built global 404 page.
const noStore = (value: string | null) => {
  const parts = (value ?? '').split(',').map((p) => p.trim());
  return parts.includes('private') && parts.includes('no-store');
};

const paths = [
  '/kr/does-not-exist/',
  '/kr/a/b/c/',
  '/en/nope/',
  '/kr/foo.php',
  '/kr/blog/dev/git/no-such-post/',
  '/kr/blog/no-such-parent/',
  '/foo.php',
];

describe('404', () => {
  it('FR-114 addresses no page was built for are 404', async () => {
    for (const path of paths) expect((await get(path)).status, path).toBe(404);
  });

  it('FR-114 404 responses are Cache-Control private, no-store and set no cookie', async () => {
    for (const path of paths) {
      const response = await get(path);
      expect(noStore(response.headers.get('cache-control')), `${path}: ${response.headers.get('cache-control')}`).toBe(true);
      expect(response.headers.get('set-cookie'), path).toBeNull();
    }
  });

  it('FR-114 the 404 page is the error dialog on its own, without the shell', async () => {
    for (const path of ['/kr/does-not-exist/', '/kr/blog/dev/git/no-such-post/', '/foo.php']) {
      const page = await (await get(path)).text();
      expect(page, path).toContain('class="error-page"');
      expect(page, path).toContain('class="error-dialog"');
      expect(page, path).toContain('data-field="path"');
      expect(page, path).not.toContain('class="taskbar"');
    }
  });

  it('FR-115, FR-116 the dialog links to the home and the post list', async () => {
    // The server HTML is the Korean dialog; the browser switches /en/ addresses to English (screen test).
    const page = await (await get('/en/nope/')).text();
    for (const href of ['/kr/', '/kr/posts/']) expect(page).toMatch(new RegExp(`<a[^>]*href="${href}"`));
  });
});
