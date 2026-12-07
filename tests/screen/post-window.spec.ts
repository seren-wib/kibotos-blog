import { expect, test } from './setup';

// STP 4.2, the post window rows. Runs against `next start` of the fixture build.
const BASE = '/kr/blog/cs-fundamentals/data-structures';
const windows = (page: import('@playwright/test').Page) => page.locator('section.window:not([hidden])');

test('FR-35 a post address opens with one maximized post window', async ({ page }) => {
  await page.goto(`${BASE}/ch2-list/`);
  await expect(windows(page)).toHaveCount(1);
  const w = windows(page).first();
  await expect(w).toHaveAttribute('data-kind', 'post');
  await expect(w).toHaveAttribute('data-maximized', 'true');
  await expect(w.locator('.window-title')).toHaveText('ch2 list (kr)');
  await expect(w.locator('[data-field="title"]')).toHaveText('ch2 list (kr)');
});

test('FR-33 opening a post window sets the address to the post address', async ({ page }) => {
  await page.goto(`${BASE}/ch2-list/`);
  await page.evaluate(() => ((window as unknown as { marker: number }).marker = 1));
  await page.locator('a[data-neighbor="next"]').click();
  await expect(page).toHaveURL(`${BASE}/ch10-heap/`);
  const opened = page.locator(`section.window[data-window-id="post:${BASE}/ch10-heap/"]`);
  await expect(opened).toHaveAttribute('data-status', 'ready');
  await expect(opened.locator('.window-title')).toHaveText('ch10 heap (kr)');
  await expect(opened.locator('[data-field="title"]')).toHaveText('ch10 heap (kr)');
  // FR-32: same document, the first window is still there.
  expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);
  await expect(windows(page)).toHaveCount(2);
});

test('FR-34 back closes the window opened last and restores the address', async ({ page }) => {
  await page.goto(`${BASE}/ch2-list/`);
  await page.locator('a[data-neighbor="next"]').click();
  await expect(page).toHaveURL(`${BASE}/ch10-heap/`);
  await expect(windows(page)).toHaveCount(2);
  await page.goBack();
  await expect(page).toHaveURL(`${BASE}/ch2-list/`);
  await expect(windows(page)).toHaveCount(1);
  await expect(windows(page).first().locator('.window-title')).toHaveText('ch2 list (kr)');
});

// STP 4.2, the post body in a real browser (SDD 7.6).
const BASICS = '/kr/blog/dev/git/git-basics/';
const body = (page: import('@playwright/test').Page) => windows(page).first().locator('.window-body');

test('FR-64 math shows once: the MathML copy is hidden and the HTML copy is drawn', async ({ page }) => {
  await page.goto(BASICS);
  const mathml = page.locator('.katex .katex-mathml').first();
  const drawn = page.locator('.katex .katex-html').first();
  const box = await mathml.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(1);
  expect(box!.height).toBeLessThanOrEqual(1);
  await expect(drawn).toBeVisible();
  expect(await page.evaluate(() => document.fonts.check('16px KaTeX_Main'))).toBe(true);
});

test('FR-60, FR-61 a contents click scrolls the window and the section read is highlighted', async ({ page }) => {
  // The short fixture post must scroll far enough to bring its last heading into the reading band.
  // A maximized post window fills the viewport (FR-292), so keep the window body as tall as it was
  // between the bars of a 1280x720 viewport.
  await page.setViewportSize({ width: 1280, height: 652 });
  await page.goto(BASICS);
  const toc = page.getByRole('navigation', { name: '목차' });
  await toc.getByRole('link', { name: '2. branch' }).click();
  await expect(page).toHaveURL(BASICS);
  await expect(page.locator('h2[id="2-branch"]')).toBeInViewport();
  await expect(toc.locator('[aria-current="true"]')).toHaveText(['2. branch']);
  expect(await body(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('FR-65 a wide table wraps its cells to fit the window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 700 });
  await page.goto(BASICS);
  const box = page.locator('.table-scroll').first();
  expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  expect(await body(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  // The long cell wraps instead of widening its column.
  const cell = box.locator('td', { hasText: '길게 적은 설명 칸' }).first();
  const lines = await cell.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
  });
  expect(lines).toBeGreaterThan(1);
});

test('FR-63 the copy button puts the code on the clipboard', async ({ page }) => {
  // Reading the clipboard needs a permission only Chromium grants to tests, so the page records
  // what it writes instead. The same check runs on all three engines (STP 7.1).
  await page.addInitScript(() => {
    const w = window as unknown as { copied: string[] };
    w.copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void w.copied.push(text) },
    });
  });
  await page.goto(BASICS);
  await page.locator('.code-block').first().getByRole('button', { name: '복사' }).click();
  await expect(page.locator('.code-block').first().getByRole('button', { name: '복사됨' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([
    'const answer = 42;\nconsole.log(answer);',
  ]);
});

test('FR-69 a term link opens its popup next to the link', async ({ page }) => {
  await page.goto(BASICS);
  await page.locator('a.gl[data-term="api"]').click();
  const popup = page.getByRole('dialog', { name: 'API' });
  await expect(popup).toBeVisible();
  await expect(popup).toContainText('프로그램끼리 기능을 주고받는 약속.');
  await expect(popup).toContainText('web');
  await expect(page).toHaveURL(BASICS);
  await page.mouse.click(5, 300);
  await expect(popup).toBeHidden();
});

test('FR-106 an English post shows the translation band', async ({ page }) => {
  await page.goto('/en/blog/dev/git/git-basics/');
  const band = page.locator('[data-field="translation"]');
  await expect(band).toContainText('Translated from Korean');
  await expect(band.getByRole('link')).toHaveAttribute('href', BASICS);
});

// STP 4.2, the reading settings and the body column (FR-186, FR-288 ~ FR-291, NFR-46).
const paragraph = (page: import('@playwright/test').Page) => windows(page).first().locator('.post-body > p').first();
const style = (loc: import('@playwright/test').Locator, prop: 'fontFamily' | 'fontSize') =>
  loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const pick = async (page: import('@playwright/test').Page, item: string) => {
  const menu = page.getByRole('menu', { name: '설정' });
  // A maximized post window covers the top bar (FR-292); restore it to reach the Settings button.
  const restore = windows(page).first().getByRole('button', { name: '이전 크기로' });
  if (await restore.isVisible()) await restore.click();
  if (!(await menu.isVisible())) await page.getByRole('button', { name: '설정' }).click();
  await menu.getByRole('menuitemradio', { name: item, exact: true }).click();
};

test('FR-186 the post column reaches from the table of contents to the window edge at width 1920', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(BASICS);
  const w = windows(page).first();
  const measure = () =>
    w.evaluate((el) => {
      const rect = (s: string) => el.querySelector(s)!.getBoundingClientRect();
      const main = el.querySelector('.post-main')!;
      const cs = getComputedStyle(main);
      return {
        gapLeft: main.getBoundingClientRect().left - rect('.post-toc').right,
        gapRight: rect('.post').right - main.getBoundingClientRect().right,
        scrollRight: el.querySelector('.window-body')!.getBoundingClientRect().left + el.querySelector('.window-body')!.clientWidth - rect('.post').right,
        padding: [cs.paddingLeft, cs.paddingRight],
        width: main.getBoundingClientRect().width,
      };
    });
  for (const maximized of ['true', 'false']) {
    await expect(w).toHaveAttribute('data-maximized', maximized);
    const m = await measure();
    expect(Math.abs(m.gapLeft)).toBeLessThanOrEqual(1);
    expect(Math.abs(m.gapRight)).toBeLessThanOrEqual(1);
    expect(Math.abs(m.scrollRight)).toBeLessThanOrEqual(1);
    expect(m.padding[0]).toBe(m.padding[1]);
    if (maximized === 'true') {
      expect(m.width).toBeGreaterThan(1400);
      await page.screenshot({ path: 'test-results/post-wide-1920.png' });
      await w.locator('.window-title').dblclick();
    }
  }
});

test('FR-289 a chosen font applies to the post window and not to the top bar', async ({ page }) => {
  await page.goto(BASICS);
  expect(await style(paragraph(page), 'fontFamily')).toMatch(/^"?Noto Sans KR/);
  await pick(page, '나눔명조');
  expect(await style(paragraph(page), 'fontFamily')).toMatch(/^"?Nanum Myeongjo/);
  expect(await style(page.locator('.top-bar'), 'fontFamily')).toMatch(/^"?Galmuri11/);
  await expect(page.getByRole('menu', { name: '설정' })).toBeVisible();
});

test('FR-290 a chosen size sets the post paragraph font size', async ({ page }) => {
  await page.goto(BASICS);
  expect(await style(paragraph(page), 'fontSize')).toBe('16px');
  await pick(page, '크게 18px');
  expect(await style(paragraph(page), 'fontSize')).toBe('18px');
});

test('FR-291 the chosen font and size are applied from the first paint of the next visit', async ({ page }) => {
  await page.goto(BASICS);
  await pick(page, '나눔고딕');
  await pick(page, '아주 크게 20px');
  // No JavaScript bundle: what is on the page came from the inline script and CSS alone.
  await page.route('**/_next/static/**/*.js', (route) => route.abort());
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-reading-font', 'nanum-gothic');
  await expect(page.locator('html')).toHaveAttribute('data-reading-size', '20');
  expect(await style(paragraph(page), 'fontSize')).toBe('20px');
  expect(await style(paragraph(page), 'fontFamily')).toMatch(/^"?Nanum Gothic/);
});

test('NFR-46 a post in the default font requests no other reading font', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (r) => {
    if (/\.woff2?(\?|$)/.test(r.url())) fonts.push(r.url());
  });
  await page.goto(BASICS);
  await expect(paragraph(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.filter((u) => u.includes('noto-sans-kr')).length).toBeGreaterThan(0);
  expect(fonts.filter((u) => /ibm-plex-sans-kr|nanum-gothic|nanum-myeongjo/.test(u))).toEqual([]);
});

// STP 4.2, FR-292: a maximized post window in front covers the top bar and taskbar at desktop width.
test('FR-292 a maximized post window covers the top bar and taskbar at desktop width', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BASE}/ch2-list/`);
  const w = windows(page).first();
  await expect(w).toHaveAttribute('data-maximized', 'true');
  await expect(page.locator('.top-bar')).toBeHidden();
  await expect(page.locator('.taskbar')).toBeHidden();
  expect(await w.boundingBox()).toEqual({ x: 0, y: 0, width: 1280, height: 800 });

  await w.getByRole('button', { name: '이전 크기로' }).click();
  await expect(page.locator('.top-bar')).toBeVisible();
  await expect(page.locator('.taskbar')).toBeVisible();

  await w.getByRole('button', { name: '최대화' }).click();
  await expect(page.locator('.taskbar')).toBeHidden();
  await w.getByRole('button', { name: '최소화' }).click();
  await expect(page.locator('.top-bar')).toBeVisible();
  await expect(page.locator('.taskbar')).toBeVisible();
});

test('FR-292 the bars stay at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/ch2-list/`);
  await expect(windows(page).first()).toHaveAttribute('data-maximized', 'true');
  await expect(page.locator('.top-bar')).toBeVisible();
  await expect(page.locator('.taskbar')).toBeVisible();
});
