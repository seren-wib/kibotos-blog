import { type Page } from '@playwright/test';
import { expect, test } from './setup';

// STP 4.2, the glossary and search result windows. Runs against `next start` of the fixture build.
const win = (page: Page, id: string) => page.locator(`section.window[data-window-id="${id}"]`);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
});

test('FR-80 entering /kr/glossary/#tailscale opens the glossary window at Tailscale', async ({ page }) => {
  await page.goto('/kr/glossary/#tailscale');
  const entry = win(page, 'glossary').locator('[id="tailscale"]');
  await expect(entry).toBeVisible();
  await expect(entry).toContainText('WireGuard');
  await expect(win(page, 'glossary').getByRole('button', { name: 'T (1)' })).toHaveAttribute('aria-expanded', 'true');
});

test('FR-74, FR-76 expanding A in the glossary window shows the merged A terms', async ({ page }) => {
  await page.goto('/kr/glossary/');
  const glossary = win(page, 'glossary');
  await glossary.getByRole('button', { name: 'A (2)' }).click();
  await expect(glossary.locator('.term-entry')).toHaveCount(2);
  await page.screenshot({ path: 'test-results/glossary-window-kr.png' });
});

test('FR-82, FR-87 a top-bar search opens the result window, and a hit opens the post', async ({ page }) => {
  await page.goto('/kr/');
  const box = page.getByRole('searchbox', { name: '글 검색' });
  await box.fill('array');
  await box.press('Enter');
  const search = win(page, 'search');
  await expect(search.locator('[data-hit]').first()).toBeVisible();
  await expect(page).toHaveURL(/\/kr\/search\/\?q=array$/);
  await expect(search.locator('[data-hit] mark').first()).toHaveText(/array/i);
  await page.screenshot({ path: 'test-results/search-window-kr.png' });
  await search.locator('[data-hit] a').first().click();
  await expect(page.locator('section.window[data-window-id^="post:"]')).toBeVisible();
});

test('FR-152 entering /kr/search/?q=kubernetse suggests kubernetes', async ({ page }) => {
  await page.goto('/kr/search/?q=kubernetse');
  const search = win(page, 'search');
  await search.getByRole('button', { name: '혹시 kubernetes?' }).click();
  await expect(page).toHaveURL(/\?q=kubernetes$/);
  await expect(search.getByRole('tab', { name: /^용어/ })).toContainText('(1)');
});
