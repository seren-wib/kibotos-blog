import type { Page } from '@playwright/test';
import { expect, test } from './setup';

// An installed clock follows real time until it is paused, so it starts a minute before the pause time.
// Installed at the pause time itself, pauseAt throws "Cannot fast-forward to the past" once the clock has moved.
async function pauseClock(page: Page) {
  await page.clock.install({ time: new Date('2026-11-30T04:59:00Z') });
  await page.clock.pauseAt(new Date('2026-11-30T05:00:00Z'));
}

test('FR-144, FR-207, FR-208 boot screen covers first visit, closes on click, and stays hidden on reload', async ({
  page,
}) => {
  await pauseClock(page);
  await page.goto('/kr/');
  const boot = page.locator('[data-boot-screen]');
  await expect(boot).toBeVisible();

  await boot.click();
  await expect(boot).toBeHidden();

  await page.reload();
  await expect(boot).toBeHidden();
});

test('FR-209 boot screen auto-closes after 1.5s', async ({ page }) => {
  await pauseClock(page);
  await page.goto('/kr/');
  const boot = page.locator('[data-boot-screen]');
  await expect(boot).toBeVisible();
  await page.clock.fastForward(1400);
  await expect(boot).toBeVisible();
  await page.clock.fastForward(200);
  await expect(boot).toBeHidden();
});

test.describe('boot screen reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('FR-210 reduced motion skips the boot screen', async ({ page }) => {
    await page.goto('/kr/');
    await expect(page.locator('[data-boot-screen]')).toBeHidden();
  });
});

test.describe('boot screen without JS', () => {
  test.use({ javaScriptEnabled: false });
  test('FR-211 JS disabled skips the boot screen', async ({ page }) => {
    await page.goto('/kr/');
    await expect(page.locator('[data-boot-screen]')).toBeHidden();
  });
});

test('FR-145, FR-216, FR-220 desktop right-click stays in viewport and window right-click keeps browser menu', async ({
  page,
}) => {
  await page.addInitScript(() => sessionStorage.setItem('boot-seen', '1'));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/kr/');

  // Minimize all windows so desktop bottom-right is unobstructed, and click away from the notice bubble.
  await page.getByRole('button', { name: '홈', exact: true }).click();
  await page.locator('[data-desktop]').click({ button: 'right', position: { x: 1260, y: 560 } });

  const menu = page.locator('.context-menu');
  await expect(menu).toBeVisible();
  const box = (await menu.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
  expect(box.y + box.height).toBeLessThanOrEqual(720);

  // FR-220 right-clicking inside a window leaves defaultPrevented false.
  await page.getByRole('button', { name: '글 목록', exact: true }).click();
  const prevented = await page.locator('.window[data-kind="posts"] .window-body').evaluate((el) => {
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(prevented).toBe(false);
});
