import { type Page, type Route } from '@playwright/test';
import { expect, test } from './setup';

// STP 4, SDD 4.1.2, 4.1.6, 7.12. The 404 dialog, the loading pane and the fetch error of a route
// window, and the window layer between the top bar and the taskbar. Runs against `next start` of
// the fixture build, started without CONTENT_DIR as in the image (FR-272).
const win = (page: Page, id: string) => page.locator(`section.window[data-window-id="${id}"]`);
const dialog = (page: Page) => page.locator('section.window[data-kind="error"]:visible');
const firstPost = (page: Page) => win(page, 'latest').locator('tbody tr[data-path] a.post-table-link').first();

/** Holds every RSC request for a post address until `release` is called. */
function holdPostPayloads(page: Page) {
  const held: Route[] = [];
  let holding = true;
  const ready = page.route('**/kr/blog/**', async (route) => {
    if (!route.request().headers()['rsc']) return route.continue();
    if (holding) held.push(route);
    else await route.continue();
  });
  return {
    ready,
    release: async () => {
      holding = false;
      for (const route of held.splice(0)) await route.continue().catch(() => {});
    },
    stopHolding: () => {
      holding = false;
    },
  };
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
});

test('FR-114 an unknown address answers 404 with the error dialog on top of the shell', async ({ page }) => {
  const response = await page.goto('/kr/does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('toolbar', { name: '작업 표시줄' })).toBeVisible();
  await expect(page.locator('.top-bar')).toBeVisible();
  await expect(dialog(page)).toHaveCount(1);
  await expect(dialog(page).getByRole('alertdialog')).toContainText('주소를 찾을 수 없어요');
  await expect(dialog(page).locator('[data-field="path"]')).toHaveText('/kr/does-not-exist/');
  await page.screenshot({ path: 'test-results/error-dialog-kr.png' });
});

test('FR-114 an English address shows the English dialog', async ({ page }) => {
  await page.goto('/en/nope/');
  await expect(dialog(page)).toHaveCount(1);
  await expect(dialog(page)).toContainText('This address does not exist');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('FR-114, FR-117 an unknown post slug shows the shell and the error dialog, not a post window', async ({ page }) => {
  const response = await page.goto('/kr/blog/dev/git/no-such-post/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('toolbar', { name: '작업 표시줄' })).toBeVisible();
  await expect(dialog(page)).toHaveCount(1);
  await expect(page.locator('section.window[data-kind="post"]')).toHaveCount(0);
});

test('FR-115 OK goes to the home of the language', async ({ page }) => {
  await page.goto('/kr/blog/dev/git/no-such-post/');
  await dialog(page).getByRole('link', { name: '확인' }).click();
  await expect(page).toHaveURL(/\/kr\/$/);
  await expect(win(page, 'latest')).toBeVisible();
});

test('FR-116 Post list opens the post list window', async ({ page }) => {
  await page.goto('/kr/does-not-exist/');
  await expect(page.getByRole('toolbar', { name: '작업 표시줄' })).toBeVisible();
  await dialog(page).getByRole('button', { name: '글 목록' }).click();
  await expect(win(page, 'posts')).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/kr\/posts\/$/);
});

test('FR-112, FR-113 a route window shows the loading pane and the hourglass cursor while its body is on the way', async ({ page }) => {
  const hold = holdPostPayloads(page);
  await hold.ready;
  await page.goto('/kr/');
  await firstPost(page).click();
  const loading = page.locator('section.window[data-status="loading"]');
  await expect(loading).toHaveCount(1);
  await expect(loading.getByRole('status')).toHaveText('서버에서 받아 오고 있어요');
  await expect(loading.locator('.loading-progress > span')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-busy', '');
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toContain('hourglass');
  await page.screenshot({ path: 'test-results/loading-window-kr.png' });
  await hold.release();
  await expect(page.locator('section.window[data-status="loading"]')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-busy');
});

test('FR-33 a route window whose body does not arrive shows the fetch error, and retry loads it', async ({ page }) => {
  test.setTimeout(60_000);
  const hold = holdPostPayloads(page);
  await hold.ready;
  await page.goto('/kr/');
  await firstPost(page).click();
  const failed = page.locator('section.window[data-status="error"]');
  await expect(failed).toHaveCount(1, { timeout: 20_000 });
  await expect(failed.getByRole('alert')).toContainText('받아 오지 못했어요');
  await expect(page.locator('html')).not.toHaveAttribute('data-busy');
  await page.screenshot({ path: 'test-results/fetch-error-kr.png' });

  const id = await failed.getAttribute('data-window-id');
  hold.stopHolding();
  await failed.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.locator(`section.window[data-window-id="${id}"]`)).toHaveAttribute('data-status', 'ready', { timeout: 15_000 });
  await expect(page.locator(`section.window[data-window-id="${id}"] article`)).toBeVisible();
});

test('FR-24 the window layer sits between the 32px top bar and the 36px taskbar', async ({ page }) => {
  await page.goto('/kr/');
  const box = await page.locator('.window-layer').first().boundingBox();
  expect(box?.y).toBe(32);
  expect(1080 - (box!.y + box!.height)).toBe(36);
  const tokens = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return [s.getPropertyValue('--top-bar-height').trim(), s.getPropertyValue('--taskbar-height').trim()];
  });
  expect(tokens).toEqual(['32px', '36px']);
});
