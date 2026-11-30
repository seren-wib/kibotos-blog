import { type Locator } from '@playwright/test';
import { expect, test } from './setup';

// The hand-drawn icons on the desktop and in folder windows (DR-13, SDD 7.1.2, 7.5.2). Runs against `next start`
// of the fixture build.
const loaded = (img: Locator) => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
const background = (el: Locator) => el.evaluate((node) => getComputedStyle(node).backgroundImage);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
});

test('FR-2, FR-3 every desktop icon draws its picture at 64 px', async ({ page }) => {
  await page.goto('/kr/');
  const pictures = page.locator('.desktop-icon .desktop-icon-picture img');
  await expect(pictures).toHaveCount(8);
  const sources = await pictures.evaluateAll((imgs) => imgs.map((img) => new URL((img as HTMLImageElement).src).pathname));
  expect(sources).toEqual([
    '/icons/latest.svg',
    '/icons/glossary.svg',
    '/icons/playground.svg',
    '/logo.png',
    '/icons/folder.svg',
    '/icons/folder.svg',
    '/icons/folder.svg',
    '/icons/folder.svg',
  ]);
  for (const img of await pictures.all()) {
    await expect.poll(() => loaded(img)).toBe(true);
    const src = await img.evaluate((el: HTMLImageElement) => new URL(el.src).pathname);
    const box = await img.boundingBox();
    if (src === '/logo.png') {
      expect(box?.width).toBe(36);
      expect(box?.height).toBe(44);
    } else {
      expect(box?.width).toBe(64);
      expect(box?.height).toBe(64);
    }
  }
  await page.locator('.desktop-icon[data-icon="glossary"]').click();
  await expect(page.locator('.desktop-icon[data-icon="glossary"]')).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: 'test-results/pixel-icons-desktop-kr.png' });
});

test('FR-49, FR-50 folder windows draw the big folder and the 16 px file icons', async ({ page }) => {
  await page.goto('/kr/blog/dev/');
  const folder = page.locator('section.window[data-window-id="folder:dev"]');
  await expect(folder).toHaveAttribute('data-status', 'ready');
  const bigIcon = folder.locator('.folder-item-folder .folder-item-icon').first();
  await expect.poll(() => background(bigIcon)).toContain('/icons/folder-large.svg');
  expect((await bigIcon.boundingBox())?.width).toBe(48);
  await page.screenshot({ path: 'test-results/pixel-icons-folders-kr.png' });
  await folder.locator('[data-item="git"]').dblclick();
  await expect(page).toHaveURL('/kr/blog/dev/git/');
  const fileIcon = folder.locator('.folder-item-post .folder-item-icon').first();
  await expect.poll(() => background(fileIcon)).toContain('/icons/file.svg');
  expect((await fileIcon.boundingBox())?.width).toBe(16);
  await page.screenshot({ path: 'test-results/pixel-icons-folder-kr.png' });
});
