// Runs every spike check against `next start` and prints a pass count.
// Usage: npm run build && npm run check
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const PORT = 3210;
const BASE = `http://localhost:${PORT}`;
const POST = '/kr/blog/dev/git/post-a/';
const POST_B = '/kr/blog/dev/git/post-b/';
const results = [];
const check = (title, pass, detail = '') => {
  const name = `${results.length + 1} ${title}`;
  pass = Boolean(pass);
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`);
};
const get = (path, headers = {}) => fetch(BASE + path, { redirect: 'manual', headers });

const OLD_CHUNK = '.next/static/chunks/old-release-test.js';
fs.writeFileSync(OLD_CHUNK, 'console.log("from an earlier release");');
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { stdio: 'ignore' });
try {
  for (let i = 0; i < 50; i++) {
    try { await fetch(BASE + '/kr/'); break; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }

  // 1. static generation
  const manifest = JSON.parse(fs.readFileSync('.next/prerender-manifest.json', 'utf8'));
  const routes = Object.keys(manifest.routes);
  check('post page is prerendered (SSG)', routes.includes('/kr/blog/dev/git/post-a'));
  check('intercepted post route is prerendered (SSG)', routes.some((r) => r.includes('(.)blog/dev/git/post-a')));

  // 2. first HTML
  const res = await get(POST);
  const html = await res.text();
  check('post URL returns 200', res.status === 200, `status ${res.status}`);
  check('first HTML holds the last paragraph', html.includes('LAST-PARAGRAPH-MARKER-post-a-kr'));
  check('first HTML holds the shell', html.includes('shell top bar'));
  check('prerendered page sends a shared-cache Cache-Control', /s-maxage=\d+/.test(res.headers.get('cache-control') ?? ''), res.headers.get('cache-control'));
  check('no Set-Cookie header', !res.headers.has('set-cookie'));

  // 3. status codes
  const noSlash = await get(POST.slice(0, -1));
  check('URL without trailing slash redirects once (308)', noSlash.status === 308 && noSlash.headers.get('location') === POST, `${noSlash.status} ${noSlash.headers.get('location')}`);
  const missing = await get('/kr/blog/dev/git/nope/');
  check('unknown slug returns 404', missing.status === 404, `status ${missing.status}`);

  // 4. proxy under next start
  const ko = await get('/', { 'accept-language': 'ko-KR,ko;q=0.9' });
  check('/ with ko-KR redirects 307 to /kr/', ko.status === 307 && new URL(ko.headers.get('location'), BASE).pathname === '/kr/', `${ko.status} ${ko.headers.get('location')}`);
  const en = await get('/', { 'accept-language': 'en-US' });
  check('/ with en-US redirects 307 to /en/', en.status === 307 && new URL(en.headers.get('location'), BASE).pathname === '/en/', `${en.status} ${en.headers.get('location')}`);
  const none = await get('/');
  check('/ without Accept-Language redirects 307 to /en/', none.status === 307 && new URL(none.headers.get('location'), BASE).pathname === '/en/');
  const old = await get('/blog/dev/git/post-a/');
  check('path without locale redirects 308 to /kr/...', old.status === 308 && new URL(old.headers.get('location'), BASE).pathname === POST, `${old.status} ${old.headers.get('location')}`);

  const oldNoSlash = await get('/blog/dev/git/post-a');
  check('path without locale and without slash still redirects once', oldNoSlash.status === 308 && new URL(oldNoSlash.headers.get('location'), BASE).pathname === POST, `${oldNoSlash.status} ${oldNoSlash.headers.get('location')}`);
  for (const from of ['/blog/old-post', '/blog/old-post/', '/kr/blog/git/post-a', '/kr/blog/git/post-a/']) {
    const r = await get(from);
    check(`config redirect ${from} goes to the post in one 308`, r.status === 308 && new URL(r.headers.get('location'), BASE).pathname === POST, `${r.status} ${r.headers.get('location')}`);
  }
  const rsc = await get(POST, { rsc: '1' });
  check('an RSC request without the _rsc query is redirected to a URL that has it', rsc.status === 307 && (rsc.headers.get('location') ?? '').includes('_rsc'), `${rsc.status} ${rsc.headers.get('location')}`);

  // 5. 404 pages (FR-114)
  const dialogAttr = 'data-testid="not-found-dialog"';
  const LOCALE_404 = ['/kr/nope/', '/kr/a/b/c/', '/kr/blog/dev/git/nope/', '/kr/blog/nope/', '/kr/foo.php'];
  for (const path of LOCALE_404) {
    const r = await get(path);
    check(`${path} returns 404`, r.status === 404, `status ${r.status}`);
  }
  const outside = await get('/foo.php');
  const outsideBody = await outside.text();
  check('a path outside any locale (/foo.php) returns 404 from global-not-found with the dialog', outside.status === 404 && outsideBody.includes('shell top bar (global)') && outsideBody.includes(dialogAttr), `status ${outside.status}`);
  check('a normal post page does not render the error dialog', !(await (await get(POST)).text()).includes(dialogAttr));
  check('404 responses set no cookie', !outside.headers.has('set-cookie'));

  // 6. images linked from the content folder, and static files from an earlier release
  const img = await get('/static/images/test/pixel.png');
  check('an image under the symlinked/junctioned public/static/images returns 200', img.status === 200 && (img.headers.get('content-type') ?? '').startsWith('image/png'), `${img.status} ${img.headers.get('content-type')}`);
  check('headers() sets Cache-Control on that image', img.headers.get('cache-control') === 'public, max-age=31536000, immutable', img.headers.get('cache-control'));
  const oldChunk = await get('/_next/static/chunks/old-release-test.js');
  check('a chunk copied into .next/static from an earlier release is served', oldChunk.status === 200 && (await oldChunk.text()).includes('earlier release'), `${oldChunk.status}`);
  check('it gets the immutable Cache-Control of /_next/static', (oldChunk.headers.get('cache-control') ?? '').includes('immutable'), oldChunk.headers.get('cache-control'));
  const folder = await get('/kr/blog/dev/git/');
  const folderBody = await folder.text();
  check('category URL returns 200 with links to its posts in the first HTML', folder.status === 200 && folderBody.includes('href="/kr/blog/dev/git/post-a/"') && folderBody.includes('href="/kr/blog/dev/git/post-b/"'), `status ${folder.status}`);

  // 7. browser
  let browser;
  for (const channel of ['chrome', 'msedge']) {
    try { browser = await chromium.launch({ channel }); break; } catch {}
  }
  if (!browser) throw new Error('No Chrome or Edge found for playwright-core');

  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const p0 = await noJs.newPage();
  await p0.goto(BASE + POST);
  check('body is readable with JavaScript off', await p0.getByText('LAST-PARAGRAPH-MARKER-post-a-kr').isVisible());
  await noJs.close();

  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const docs = [];
  const rscUrls = [];
  page.on('request', (r) => { if (r.resourceType() === 'document') docs.push(r.url()); if (r.headers()['rsc']) rscUrls.push(r.url()); });
  await page.goto(BASE + '/kr/');
  await page.getByTestId('counter').click();
  await page.evaluate(() => { window.__sameDocument = true; });
  await page.waitForLoadState('networkidle');
  docs.length = 0;

  const t0 = Date.now();
  await page.getByTestId('link-post-a').click();
  await page.getByTestId('post-window').getByText('LAST-PARAGRAPH-MARKER-post-a-kr').waitFor();
  const openMs = Date.now() - t0;
  check('opening a post from home changes the URL to the post URL', new URL(page.url()).pathname === POST, page.url());
  check('no document request while opening the window', docs.length === 0, `${docs.length} document requests`);
  check('same document, shell state kept', (await page.evaluate(() => window.__sameDocument === true)) && (await page.getByTestId('counter').textContent()).includes('1'));
  check('home stays mounted behind the window', await page.getByText('HOME-MARKER').isVisible());
  check('window content is the intercepted route, not the full page', (await page.getByTestId('post-full').count()) === 0);
  console.log(`      click to body visible: ${openMs} ms (one run, localhost, prefetched)`);

  await page.getByTestId('link-post-b').click();
  await page.getByText('LAST-PARAGRAPH-MARKER-post-b-kr').waitFor();
  check('a second window opens and the first one stays', (await page.locator('[data-window]').count()) === 2 && (await page.getByText('LAST-PARAGRAPH-MARKER-post-a-kr').count()) === 1);
  check('URL follows the newest window', new URL(page.url()).pathname === POST_B);

  await page.goBack();
  check('back returns to the previous window URL', new URL(page.url()).pathname === POST);
  await page.goBack();
  await page.waitForURL(BASE + '/kr/');
  await page.waitForFunction(() => document.querySelectorAll('[data-active="true"]').length === 0);
  check('back to home leaves no active route window and no reload', (await page.evaluate(() => window.__sameDocument === true)));

  check('every RSC request the browser sent has its own _rsc query, so a URL-keyed CDN cache cannot mix it with HTML', rscUrls.length > 0 && rscUrls.every((u) => /[?&]_rsc=/.test(u)), `${rscUrls.length} RSC requests`);

  await page.goto(BASE + POST);
  check('direct entry renders the full page inside the shell', (await page.getByTestId('post-full').count()) === 1 && (await page.getByTestId('shell').count()) === 1 && (await page.getByTestId('post-window').count()) === 0);
  await page.getByTestId('taskbar-post-b').click();
  await page.getByTestId('post-window').getByText('LAST-PARAGRAPH-MARKER-post-b-kr').waitFor();
  check('from a directly entered post, another post opens as a window and the entered page stays', (await page.getByTestId('post-full').count()) === 1 && new URL(page.url()).pathname === POST_B);

  // 8. folder window (intercepted category route) and a post opened from inside it
  await page.goto(BASE + '/kr/');
  await page.evaluate(() => { window.__sameDocument = true; });
  await page.waitForLoadState('networkidle');
  const folderDocs = [];
  page.on('request', (r) => { if (r.resourceType() === 'document') folderDocs.push(r.url()); });
  await page.getByTestId('link-folder').click();
  await page.getByTestId('folder-window').waitFor();
  check('opening a category from home shows the intercepted folder window and changes the URL', new URL(page.url()).pathname === '/kr/blog/dev/git/' && (await page.getByTestId('folder-full').count()) === 0);
  await page.getByTestId('folder-window').getByTestId('folder-link-post-a').click();
  await page.getByTestId('post-window').getByText('LAST-PARAGRAPH-MARKER-post-a-kr').waitFor();
  check('a post opened from inside the folder window opens as a window and the folder window stays', new URL(page.url()).pathname === POST && (await page.getByTestId('folder-window').count()) === 1);
  check('no document request while opening the folder and the post', folderDocs.length === 0 && (await page.evaluate(() => window.__sameDocument === true)), `${folderDocs.length} document requests`);
  await page.goBack();
  await page.waitForURL(BASE + '/kr/blog/dev/git/');
  check('back from the post returns to the folder URL', new URL(page.url()).pathname === '/kr/blog/dev/git/');
  await page.goto(BASE + '/kr/blog/dev/git/');
  check('direct entry to the category URL renders the folder page inside the shell', (await page.getByTestId('folder-full').count()) === 1 && (await page.getByTestId('shell').count()) === 1);
  for (const path of LOCALE_404) {
    await page.goto(BASE + path);
    check(`${path} shows the shell and the error dialog in the browser`, (await page.getByTestId('not-found-dialog').isVisible()) && (await page.getByTestId('shell').isVisible()));
  }
  const noJs404 = await browser.newContext({ javaScriptEnabled: false });
  const p404 = await noJs404.newPage();
  await p404.goto(BASE + '/kr/nope/');
  check('the in-shell 404 needs JavaScript: with it off, the dialog is not in the page (recorded, not a requirement)', (await p404.getByTestId('not-found-dialog').count()) === 0);
  await noJs404.close();

  // 9. windows without a route of their own: URL by history.pushState only
  await page.goto(BASE + '/kr/');
  await page.evaluate(() => { window.__sameDocument = true; });
  await page.waitForLoadState('networkidle');
  const all = [];
  page.on('request', (r) => all.push(r.url()));
  await page.getByTestId('open-glossary').click();
  await page.getByTestId('tool-glossary').waitFor();
  await page.waitForTimeout(500);
  check('pushState to a tool window URL updates the pathname the shell sees', new URL(page.url()).pathname === '/kr/glossary/');
  check('no request of any kind while the tool window opens', all.length === 0, `${all.length} requests`);
  check('home stays mounted under the tool window', await page.getByText('HOME-MARKER').isVisible());
  await page.goBack();
  await page.getByTestId('tool-glossary').waitFor({ state: 'detached' });
  await page.waitForTimeout(500);
  check('back closes the tool window with no request and no reload', new URL(page.url()).pathname === '/kr/' && all.length === 0 && (await page.evaluate(() => window.__sameDocument === true)), `${all.length} requests`);
  await page.goForward();
  await page.getByTestId('tool-glossary').waitFor();
  check('forward reopens it, still with no request', all.length === 0, `${all.length} requests`);
  const direct = await get('/kr/glossary/');
  check('the tool window URL is also a real page for direct entry (200)', direct.status === 200 && (await direct.text()).includes('glossary entry page'));
  await browser.close();
} finally {
  server.kill();
  fs.rmSync(OLD_CHUNK, { force: true });
}
const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} passed`);
fs.writeFileSync('check-result.json', JSON.stringify(results, null, 2));
process.exit(passed === results.length ? 0 : 1);
