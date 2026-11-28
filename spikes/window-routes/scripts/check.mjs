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

  // 5. browser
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

  // 6. windows without a route of their own: URL by history.pushState only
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
}
const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} passed`);
fs.writeFileSync('check-result.json', JSON.stringify(results, null, 2));
process.exit(passed === results.length ? 0 : 1);
