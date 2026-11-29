import { describe, expect, it } from 'vitest';
import { get } from './fetch';

// STP 3, SDD 4.1.6. Addresses no page was built for: status, cache header and which 404 page answers.
// setup.ts starts `next start` with CONTENT_DIR removed, as in the image (FR-272), so a 404 inside the
// shell proves the shell layout draws on a request from the build output alone.
const noStore = (value: string | null) => {
  const parts = (value ?? '').split(',').map((p) => p.trim());
  return parts.includes('private') && parts.includes('no-store');
};

// Under a language: the 404 inside the shell. FR-117 and FR-118 slugs that the build did not make come here too.
const inShell = [
  '/kr/does-not-exist/',
  '/kr/a/b/c/',
  '/en/nope/',
  '/kr/foo.php',
  '/kr/blog/dev/git/no-such-post/',
  '/kr/blog/cs-fundamentals/os/os-draft/',
  '/kr/blog/no-such-parent/',
  '/kr/blog/dev/no-such-category/',
];

describe('404 inside the shell', () => {
  it('FR-114 addresses under a language that no page was built for are 404', async () => {
    for (const path of inShell) expect((await get(path)).status, path).toBe(404);
  });

  it('FR-114 404 responses are Cache-Control private, no-store and set no cookie', async () => {
    for (const path of [...inShell, '/foo.php']) {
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
    expect(page).not.toContain('class="error-page"');
  });

  it('FR-114, FR-117, FR-118 unknown post and folder slugs draw the shell of their language', async () => {
    for (const path of ['/kr/blog/dev/git/no-such-post/', '/kr/blog/no-such-parent/', '/kr/blog/dev/no-such-category/']) {
      const page = await (await get(path)).text();
      expect(page, path).toContain('class="taskbar"');
      expect(page, path).toContain('<html lang="ko"');
    }
    expect(await (await get('/en/nope/')).text()).toContain('<html lang="en"');
  });

  it('FR-115 OK is a link to the home of the language', async () => {
    const page = await (await get('/en/nope/')).text();
    expect(page).toContain('<a class="state-button" href="/en/">');
  });
});

describe('404 outside the languages', () => {
  it('FR-114 a dotted address outside the languages is the global 404 with a link home', async () => {
    const response = await get('/foo.php');
    expect(response.status).toBe(404);
    const page = await response.text();
    expect(page).toContain('class="error-page"');
    expect(page).toContain('class="error-dialog"');
    expect(page).toMatch(/<a[^>]*href="\/kr\/"/);
    expect(page).not.toContain('class="taskbar"');
  });
});
