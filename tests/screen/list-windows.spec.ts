import { type Page } from '@playwright/test';
import { expect, test } from './setup';

// STP 4.2, the latest, post list, categories and folder window rows. Runs against `next start` of the fixture build.
const windows = (page: Page) => page.locator('section.window:not([hidden])');
const win = (page: Page, id: string) => page.locator(`section.window[data-window-id="${id}"]`);
const rows = (page: Page, id: string) => win(page, id).locator('tbody tr[data-path]');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
});

test('FR-36, FR-173 the latest window lists posts newest first, AI posts with the chip', async ({ page }) => {
  await page.goto('/kr/');
  const latest = rows(page, 'latest');
  await expect(latest.first()).toBeVisible();
  const dates = await latest.locator('[data-col="date"]').allTextContents();
  expect(dates).toEqual([...dates].sort().reverse());
  await expect(latest.filter({ has: page.locator('[data-ai-chip]') })).toHaveCount(1);
  await page.screenshot({ path: 'test-results/latest-window-kr.png' });
});

test('FR-39 the head row of the post table stays at the top while the table scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 360 });
  await page.goto('/kr/');
  const body = win(page, 'latest').locator('.window-body');
  const head = win(page, 'latest').locator('thead th').first();
  await expect(head).toBeVisible();
  // The fixture has few posts, so a spacer under the table makes the body scroll.
  await win(page, 'latest').locator('.post-table-box').evaluate((el) => {
    const spacer = document.createElement('div');
    spacer.style.height = '2000px';
    el.querySelector('tbody')!.append(Object.assign(document.createElement('tr'), { innerHTML: '<td colspan="4"></td>' }));
    el.querySelector('tbody tr:last-child td')!.append(spacer);
  });
  const before = await head.boundingBox();
  await body.evaluate((el) => el.scrollBy(0, 200));
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect((await head.boundingBox())?.y).toBe(before?.y);
});

test('FR-40 at phone width the category and date columns are hidden', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kr/posts/');
  const first = rows(page, 'posts').first();
  await expect(first).toBeVisible();
  await expect(first.locator('[data-col="category"]')).toBeHidden();
  await expect(first.locator('[data-col="date"]')).toBeHidden();
  await expect(first.locator('[data-col="title"]')).toBeVisible();
});

test('FR-41 a latest row opens its post window', async ({ page }) => {
  await page.goto('/kr/');
  const row = rows(page, 'latest').first();
  const path = await row.getAttribute('data-path');
  await row.locator('[data-col="date"]').click();
  await expect(page).toHaveURL(path!);
  await expect(win(page, `post:${path}`)).toHaveAttribute('data-status', 'ready');
});

test('FR-42, FR-43, FR-44 the post list tree starts folded and picking filters the table', async ({ page }) => {
  await page.goto('/kr/posts/');
  const posts = win(page, 'posts');
  await expect(rows(page, 'posts')).toHaveCount(8);
  await expect(posts.getByRole('treeitem', { level: 2 })).toHaveCount(0);
  await posts.getByRole('tree').getByText('개발', { exact: true }).click();
  const categories = await rows(page, 'posts').locator('[data-col="category"]').allTextContents();
  expect(categories.length).toBeGreaterThan(0);
  expect(categories.every((c) => c.startsWith('dev/'))).toBe(true);
  await page.screenshot({ path: 'test-results/posts-window-kr.png' });
});

test('FR-46 chapter order inside data-structures puts ch2 before ch10', async ({ page }) => {
  await page.goto('/kr/posts/');
  const posts = win(page, 'posts');
  await expect(rows(page, 'posts')).toHaveCount(8);
  await posts.getByRole('button', { name: /펼치기 CS 기초/ }).click();
  await posts.getByText('Data Structures').click();
  await posts.getByLabel('정렬').selectOption('chapter');
  await expect(rows(page, 'posts').locator('[data-col="title"] a')).toHaveText(['ch1 array (kr)', 'ch2 list (kr)', 'ch10 heap (kr)']);
});

test('FR-48 the categories window shows the 4 top categories as folders', async ({ page }) => {
  await page.goto('/kr/');
  const items = win(page, 'categories').locator('.folder-item');
  await expect(items).toHaveCount(4);
  await expect(items.locator('[data-name]')).toHaveText(['개발', 'CS 기초', '프로젝트', 'notes']);
});

test('FR-48, FR-54, FR-154 a folder opened from the categories window moves in and back up', async ({ page }) => {
  await page.goto('/kr/');
  await win(page, 'categories').locator('[data-item="dev"]').dblclick();
  const folder = win(page, 'folder:dev');
  await expect(folder).toHaveAttribute('data-status', 'ready');
  await expect(page).toHaveURL('/kr/blog/dev/');
  await expect(folder.locator('[data-item]')).toHaveCount(3);
  await folder.locator('[data-item="git"]').dblclick();
  await expect(page).toHaveURL('/kr/blog/dev/git/');
  await expect(folder.locator('[data-folder-path]')).toHaveText('개발>Git');
  await expect(folder.locator('[data-item]')).toHaveText(['Git 기초', 'Git rebase']);
  await page.screenshot({ path: 'test-results/folder-window-kr.png' });
  await folder.getByRole('button', { name: '위로' }).click();
  await expect(page).toHaveURL('/kr/blog/dev/');
  await expect(folder.locator('[data-item]')).toHaveCount(3);
});

test('FR-54, FR-154 a folder address entered directly moves in and back up', async ({ page }) => {
  await page.goto('/kr/blog/dev/');
  const folder = win(page, 'folder:dev');
  await expect(folder).toHaveAttribute('data-maximized', 'true');
  await folder.locator('[data-item="git"]').dblclick();
  await expect(page).toHaveURL('/kr/blog/dev/git/');
  await expect(folder.locator('[data-item]')).toHaveText(['Git 기초', 'Git rebase']);
  await folder.getByRole('button', { name: '위로' }).click();
  await expect(page).toHaveURL('/kr/blog/dev/');
  await expect(folder.locator('[data-item]')).toHaveCount(3);
});

test('FR-52, FR-53, FR-155 click selects, empty click clears, double click opens the post', async ({ page }) => {
  await page.goto('/kr/blog/dev/git/');
  const folder = win(page, 'folder:dev');
  const item = folder.locator('[data-item="git-basics"]');
  await item.click();
  await expect(folder.locator('[data-selected="true"]')).toHaveCount(1);
  await folder.locator('.folder-items').click({ position: { x: 600, y: 300 } });
  await expect(folder.locator('[data-selected="true"]')).toHaveCount(0);
  await item.dblclick();
  await expect(page).toHaveURL('/kr/blog/dev/git/git-basics/');
  await expect(win(page, 'post:/kr/blog/dev/git/git-basics/')).toHaveAttribute('data-status', 'ready');
  await expect(windows(page)).toHaveCount(2);
});

test('FR-55 one tap opens a post at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kr/blog/dev/git/');
  await win(page, 'folder:dev').locator('[data-item="git-rebase"]').click();
  await expect(page).toHaveURL('/kr/blog/dev/git/git-rebase/');
});

test('FR-56, FR-156 a long post title stays on one line with the full title as title', async ({ page }) => {
  await page.goto('/kr/blog/dev/git/');
  const item = win(page, 'folder:dev').locator('[data-item="git-basics"]');
  const name = item.locator('[data-name]');
  // Swap and measure in one task: a React render in between would put the short title back.
  const { line, long, overflows } = await name.evaluate((el) => {
    const line = el.getBoundingClientRect().height;
    el.textContent = '아주 긴 제목 '.repeat(20);
    return { line, long: el.getBoundingClientRect().height, overflows: el.scrollWidth > el.clientWidth };
  });
  expect(long).toBe(line);
  expect(overflows).toBe(true);
  await expect(item).toHaveAttribute('title', 'Git 기초');
});
