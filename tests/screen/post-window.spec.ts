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
