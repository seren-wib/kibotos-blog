import { expect, test } from './setup';

// STP 4.1, the shell rows. Runs against `next start` of the fixture build.

test('FR-1, FR-2, FR-8 the home screen draws the top bar, 8 desktop icons and the taskbar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/kr/');
  await expect(page.locator('.top-bar')).toBeVisible();
  await expect(page.locator('.top-bar').getByRole('button', { name: '설정' })).toBeVisible();
  await expect(page.locator('.top-bar').getByRole('button', { name: /화면 모드/ })).toBeVisible();
  await expect(page.locator('.desktop-icon')).toHaveCount(8);
  await expect(page.getByRole('toolbar', { name: '작업 표시줄' })).toBeVisible();
  await expect(page.locator('.tray time').first()).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  await page.screenshot({ path: 'test-results/shell-home-kr.png' });
});

test('FR-108, FR-178 Dark sets data-theme and the night picture', async ({ page }) => {
  await page.goto('/kr/');
  await page.getByRole('button', { name: /화면 모드/ }).click();
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const bg = await page.locator('.backdrop-picture').evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toContain('night.png');
});

test('FR-109 a stored mode is applied before the first paint', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('FR-20 at phone width the main menu buttons hide and the menu button stays', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kr/');
  await expect(page.getByRole('button', { name: '메뉴' })).toBeVisible();
  await expect(page.locator('.taskbar-main > *').first()).toBeHidden();
});
