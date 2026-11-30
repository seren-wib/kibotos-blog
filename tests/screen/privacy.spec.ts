import { expect, test } from '@playwright/test';

test.describe('privacy policy without JS', () => {
  test.use({ javaScriptEnabled: false });

  test('FR-249 /kr/privacy/ and /en/privacy/ return 200 with full policy in server HTML and no Hangul in EN', async ({
    page,
  }) => {
    const krRes = await page.goto('/kr/privacy/');
    expect(krRes?.status()).toBe(200);
    await expect(page.locator('.privacy-window h2')).toHaveCount(10);
    await expect(page.locator('.privacy-window h2').last()).toBeVisible();

    const enRes = await page.goto('/en/privacy/');
    expect(enRes?.status()).toBe(200);
    await expect(page.locator('.privacy-window h2')).toHaveCount(10);
    const enText = (await page.locator('.privacy-window').textContent()) ?? '';
    expect(/\p{Script=Hangul}/u.test(enText)).toBe(false);
  });
});

test('FR-253 start menu privacy link is in server HTML and opens the privacy window', async ({ page }) => {
  await page.goto('/kr/');
  await expect(page.locator('.start-menu a[href="/kr/privacy/"]')).toHaveCount(1);
  await page.getByRole('button', { name: '메뉴' }).click();
  await page.getByRole('menuitem', { name: '개인정보처리방침' }).click();
  await expect(page).toHaveURL(/\/kr\/privacy\/$/);
  await expect(page.locator('.window[data-kind="privacy"]')).toBeVisible();
});
