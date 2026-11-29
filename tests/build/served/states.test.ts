import { describe, expect, it } from 'vitest';
import { get } from './fetch';

// STP 3, SDD 4.1.6. Addresses that no route has: status, cache header and which 404 page answers.
const noStore = (value: string | null) => {
  const parts = (value ?? '').split(',').map((p) => p.trim());
  return parts.includes('private') && parts.includes('no-store');
};

describe('404 inside the shell', () => {
  const paths = ['/kr/does-not-exist/', '/kr/a/b/c/', '/en/nope/', '/kr/foo.php', '/kr/blog/dev/git/no-such-post/'];

  it('FR-114 addresses under a language that no route has are 404', async () => {
    for (const path of paths) expect((await get(path)).status, path).toBe(404);
  });

  it('FR-114 404 responses are Cache-Control private, no-store and set no cookie', async () => {
    for (const path of paths) {
      const response = await get(path);
      expect(noStore(response.headers.get('cache-control')), `${path}: ${response.headers.get('cache-control')}`).toBe(true);
      expect(response.headers.get('set-cookie'), path).toBeNull();
    }
  });

  it('FR-114 an unknown address draws the shell with the error dialog in the server HTML', async () => {
    const page = await (await get('/kr/does-not-exist/')).text();
    expect(page).toContain('class="taskbar"');
    expect(page).toContain('data-window-id="error"');
    expect(page).toContain('class="error-dialog"');
  });
});

describe('404 outside the languages', () => {
  it('FR-114 a dotted address outside the languages is the global 404 with a link home', async () => {
    const response = await get('/foo.php');
    expect(response.status).toBe(404);
    expect(noStore(response.headers.get('cache-control'))).toBe(true);
    const page = await response.text();
    expect(page).toContain('class="error-page"');
    expect(page).toContain('class="error-dialog"');
    expect(page).toMatch(/<a[^>]*href="\/kr\/"/);
    expect(page).not.toContain('class="taskbar"');
  });
});
