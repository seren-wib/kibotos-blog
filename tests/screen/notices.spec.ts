import { expect, test } from '@playwright/test';

test('FR-142, FR-143, FR-191, FR-194, FR-195, FR-197, FR-198, FR-200 unread bell, bubble and notices window', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-30T05:00:00Z'));
  await page.goto('/kr/');

  const bell = page.getByRole('button', { name: '공지사항, 새 공지 있음' });
  await expect(bell).toBeVisible();
  await expect(bell.locator('.notice-bell-dot')).toBeVisible();

  const bubble = page.locator('.notice-bubble');
  await expect(bubble).toBeVisible();
  await expect(bubble).toContainText('서버 점검 안내');

  // FR-198 clicking the bubble opens notices and marks all read (FR-200).
  let docRequests = 0;
  page.on('request', (req) => {
    if (req.resourceType() === 'document') docRequests++;
  });
  await bubble.locator('.notice-bubble-body').click();
  await expect(page).toHaveURL(/\/kr\/notices\/$/);
  expect(docRequests).toBe(0);

  const win = page.locator('.window[data-kind="notices"]');
  await expect(win).toBeVisible();
  await expect(win).toContainText('서버 점검 안내');
  await expect(bell.locator('.notice-bell-dot')).toHaveCount(0);
  await expect(bubble).toHaveCount(0);

  // FR-195 expand and collapse notice body.
  await win.getByRole('button', { name: /서버 점검 안내/ }).click();
  await expect(win).toContainText('점검 시간 동안 사이트가 잠시 닫힙니다.');
  await win.getByRole('button', { name: /서버 점검 안내/ }).click();
  await expect(win).not.toContainText('점검 시간 동안 사이트가 잠시 닫힙니다.');

  // FR-200 stays read across reload.
  await page.reload();
  await expect(page.locator('.notice-bell-dot')).toHaveCount(0);
  await expect(page.locator('.notice-bubble')).toHaveCount(0);
});

test('FR-192 taskbar notices button hides at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kr/');
  await expect(page.getByRole('toolbar', { name: '작업 표시줄' }).getByRole('button', { name: '공지사항', exact: true })).toBeHidden();
});

test('FR-203 direct visit to /kr/notices/ returns 200 with noindex and opens the notices window', async ({ page }) => {
  const res = await page.goto('/kr/notices/');
  expect(res?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('.window[data-kind="notices"]')).toBeVisible();
});
