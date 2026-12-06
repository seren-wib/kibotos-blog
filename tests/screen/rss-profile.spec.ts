import { type Page } from '@playwright/test';
import { expect, test } from './setup';

// STP 4.2, the RSS and profile windows. Runs against `next start` of the fixture build.
const win = (page: Page, id: string) => page.locator(`section.window[data-window-id="${id}"]`);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
});

test('FR-101, FR-92 entering /kr/rss/ opens the RSS window with both full feeds and the tag feeds', async ({ page }) => {
  await page.goto('/kr/rss/');
  const rss = win(page, 'rss');
  await expect(rss).toBeVisible();
  const origin = new URL(page.url()).origin;
  await expect(rss.locator('[data-feed="all:kr"] code')).toHaveText(`${origin}/feed.xml`);
  await expect(rss.locator('[data-feed="all:en"] code')).toHaveText(`${origin}/en/feed.xml`);
  await expect(rss.locator('[data-feed^="tag:"]').first()).toBeVisible();
});

test('FR-93 "주소 복사" puts the absolute feed address on the clipboard', async ({ page }) => {
  // The page records what it writes instead of reading the clipboard, as in post-window.spec.ts (STP 7.1).
  await page.addInitScript(() => {
    const w = window as unknown as { copied: string[] };
    w.copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void w.copied.push(text) },
    });
  });
  await page.goto('/kr/rss/');
  const row = win(page, 'rss').locator('[data-feed="all:en"]');
  await row.getByRole('button', { name: /^주소 복사/ }).click();
  await expect(row.getByRole('button', { name: /^복사됨/ })).toBeVisible();
  const origin = new URL(page.url()).origin;
  expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([`${origin}/en/feed.xml`]);
});

test('FR-94 choosing the Korean full feed previews its latest items', async ({ page, request }) => {
  const xml = await (await request.get('/feed.xml')).text();
  const titles = [...xml.matchAll(/<item>\s*<title>([^<]*)<\/title>/g)].slice(0, 5).map((m) => m[1].replace(/&amp;/g, '&'));
  expect(titles.length).toBeGreaterThan(0);
  await page.goto('/kr/rss/');
  const rss = win(page, 'rss');
  await rss.locator('[data-feed="all:kr"]').getByRole('button', { name: 'Korean 전체 글', exact: true }).click();
  const preview = rss.getByRole('region', { name: '미리보기' });
  await expect(preview.getByRole('link')).toHaveCount(titles.length);
  await expect(preview.getByRole('link')).toHaveText(titles);
  await page.screenshot({ path: 'test-results/rss-window-kr.png' });
});

test('FR-101, FR-95 entering /kr/about/ opens the profile window and a tab shows only its content', async ({ page }) => {
  await page.goto('/kr/about/');
  const profile = win(page, 'profile');
  await expect(profile).toBeVisible();
  await expect(profile.getByRole('tab')).toHaveText(['소개', '관심 분야', '보유 기술', '연락']);
  await expect(profile.getByRole('tab', { name: '소개' })).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: 'test-results/profile-window-kr.png' });
  await profile.getByRole('tab', { name: '보유 기술' }).click();
  await expect(profile.getByRole('tabpanel')).toHaveCount(1);
  await expect(profile.getByRole('tabpanel')).toContainText('DevOps');
});

test('FR-96 the tab row shows the portfolio link before any tab is clicked', async ({ page }) => {
  await page.goto('/kr/about/');
  const profile = win(page, 'profile');
  const link = profile.getByRole('link', { name: '포트폴리오' }).first();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', '/kr/blog/portfolio/projects/portfolio/');
  await page.screenshot({ path: 'test-results/profile-window-kr-portfolio.png' });
});

test('FR-96 the contact tab links GitHub, LinkedIn, email, RSS and the portfolio', async ({ page }) => {
  await page.goto('/en/about/');
  const profile = win(page, 'profile');
  await profile.getByRole('tab', { name: 'Contact' }).click();
  const hrefs = await profile.getByRole('tabpanel').getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs).toHaveLength(5);
  expect(hrefs[0]).toMatch(/^https:\/\/github\.com\//);
  expect(hrefs[1]).toMatch(/^https:\/\/www\.linkedin\.com\//);
  expect(hrefs[2]).toMatch(/^mailto:/);
  expect(hrefs[3]).toBe('/en/feed.xml');
  expect(hrefs[4]).toBe('/kr/blog/portfolio/projects/portfolio/');
  await page.screenshot({ path: 'test-results/profile-window-en-contact.png' });
});

test('FR-92 the start menu opens the RSS window over the home screen', async ({ page }) => {
  await page.goto('/kr/');
  await page.getByRole('button', { name: '메뉴' }).click();
  await page.getByRole('menuitem', { name: 'RSS 구독' }).click();
  await expect(win(page, 'rss')).toBeVisible();
  await expect(page).toHaveURL(/\/kr\/rss\/$/);
});
