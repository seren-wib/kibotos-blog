import { expect, test } from '@playwright/test';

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
  await page.goto(BASICS);
  const toc = page.getByRole('navigation', { name: '목차' });
  await toc.getByRole('link', { name: '2. branch' }).click();
  await expect(page).toHaveURL(BASICS);
  await expect(page.locator('h2[id="2-branch"]')).toBeInViewport();
  await expect(toc.locator('[aria-current="true"]')).toHaveText(['2. branch']);
  expect(await body(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('FR-65 a wide table scrolls inside its box, not the window body', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 700 });
  await page.goto(BASICS);
  const box = page.locator('.table-scroll').first();
  expect(await box.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await body(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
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
