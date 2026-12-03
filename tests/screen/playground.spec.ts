import { type Page, type Request } from '@playwright/test';
import { expect, test } from './setup';

// STP 4.2 and 4.4, the playground window and the two post embeds. Runs against `next start` of the fixture build.
const win = (page: Page) => page.locator('section.window[data-window-id="playground"]');
const langButton = (page: Page, name: string) =>
  win(page).getByRole('group', { name: '언어' }).getByRole('button', { name, exact: true });
const result = (page: Page) => win(page).getByRole('region', { name: '결과' });
const LANGS = [
  ['sql', 'SQL'],
  ['html', 'HTML'],
  ['javascript', 'JavaScript'],
  ['python', 'Python'],
  ['c', 'C'],
  ['cpp', 'C++'],
] as const;
const NOTICE = '코드가 Compiler Explorer(godbolt.org)로 전송됩니다';

/** Requests the page makes from now on. */
function record(page: Page) {
  const seen: Request[] = [];
  page.on('request', (r) => seen.push(r));
  return seen;
}
const offSite = (seen: Request[], base: string) =>
  seen.map((r) => r.url()).filter((u) => /^https?:/.test(u) && new URL(u).origin !== new URL(base).origin);

/** A Compiler Explorer reply, so C and C++ runs do not leave the test machine. */
async function fakeGodbolt(page: Page, stdout: string) {
  await page.route('https://godbolt.org/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ code: 0, stdout: [{ text: stdout }], stderr: [], buildResult: { code: 0, stdout: [], stderr: [] } }),
    }),
  );
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
});

test('FR-100 home loads no playground engine or editor', async ({ page, baseURL }) => {
  const seen = record(page);
  await page.goto('/kr/');
  await page.waitForLoadState('networkidle');
  expect(seen.map((r) => r.url()).filter((u) => u.includes('/static/playground/'))).toEqual([]);
  expect(offSite(seen, baseURL!).filter((u) => u.includes('godbolt'))).toEqual([]);
  await expect(page.locator('.cm-editor')).toHaveCount(0);

  // Opening the window brings the editor, still no engine until the first run.
  await page.getByRole('toolbar', { name: '작업 표시줄' }).getByRole('button', { name: '플레이', exact: true }).click();
  await expect(win(page).locator('.cm-editor')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(seen.map((r) => r.url()).filter((u) => u.includes('/static/playground/'))).toEqual([]);
});

test('FR-158 /kr/playground/ opens with the playground window', async ({ page }) => {
  await page.goto('/kr/playground/');
  await expect(win(page)).toBeVisible();
  await expect(langButton(page, 'SQL')).toHaveAttribute('aria-pressed', 'true');
  await expect(win(page).locator('.cm-editor')).toBeVisible();
});

test('FR-159 /kr/playground/<lang>/ opens the playground in that language', async ({ page }) => {
  for (const [lang, name] of LANGS) {
    await page.goto(`/kr/playground/${lang}/`);
    await expect(langButton(page, name), lang).toHaveAttribute('aria-pressed', 'true');
    await expect(win(page).locator('.playground-window'), lang).toHaveAttribute('data-lang', lang);
  }
});

test('FR-97, FR-159 choosing a language swaps the example code and replaces the address', async ({ page }) => {
  await page.goto('/kr/playground/sql/');
  await expect(win(page).getByRole('group', { name: '언어' }).getByRole('button')).toHaveCount(6);
  await expect(win(page).locator('.cm-content')).toContainText('SELECT');
  const length = await page.evaluate(() => history.length);
  await langButton(page, 'Python').click();
  await expect(win(page).locator('.cm-content')).toContainText('print(');
  await expect(page).toHaveURL(/\/kr\/playground\/python\/$/);
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test('FR-159 a language change leaves the address alone when another window owns it', async ({ page }) => {
  await page.goto('/kr/');
  // The start menu opens windows the way that moves the address.
  const fromMenu = async (item: string) => {
    await page.getByRole('toolbar', { name: '작업 표시줄' }).getByRole('button', { name: '메뉴', exact: true }).click();
    await page.getByRole('menu').getByRole('menuitem', { name: item, exact: true }).click();
  };
  await fromMenu('플레이그라운드');
  await expect(page).toHaveURL(/\/kr\/playground\/$/);
  await fromMenu('용어사전');
  await expect(page).toHaveURL(/\/kr\/glossary\/$/);
  await langButton(page, 'Python').click();
  await expect(win(page).locator('.cm-content')).toContainText('print(');
  await expect(page).toHaveURL(/\/kr\/glossary\/$/);
});

test('FR-159, FR-34 after a language change, back still closes the playground window', async ({ page }) => {
  await page.goto('/kr/');
  await page.getByRole('toolbar', { name: '작업 표시줄' }).getByRole('button', { name: '메뉴', exact: true }).click();
  await page.getByRole('menu').getByRole('menuitem', { name: '플레이그라운드', exact: true }).click();
  await expect(page).toHaveURL(/\/kr\/playground\/$/);
  await langButton(page, 'C++').click();
  await expect(page).toHaveURL(/\/kr\/playground\/cpp\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/kr\/$/);
  await expect(win(page)).toHaveCount(0);
});

test('FR-159, FR-34 back in the same task as a language change still closes the playground window', async ({
  page,
}) => {
  await page.goto('/kr/');
  await page.getByRole('toolbar', { name: '작업 표시줄' }).getByRole('button', { name: '메뉴', exact: true }).click();
  await page.getByRole('menu').getByRole('menuitem', { name: '플레이그라운드', exact: true }).click();
  await expect(page).toHaveURL(/\/kr\/playground\/$/);
  // Back before Next.js has rendered the replaced address (WebKit on CI is often that slow).
  await langButton(page, 'C++').evaluate((button: HTMLElement) => {
    button.click();
    history.back();
  });
  await expect(page).toHaveURL(/\/kr\/$/);
  await expect(win(page)).toHaveCount(0);
});

test('FR-99 reset brings back the example code', async ({ page }) => {
  await page.goto('/kr/playground/javascript/');
  const content = win(page).locator('.cm-content');
  await expect(content).toContainText('console.log');
  await content.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('let changed = 1;');
  await expect(content).toHaveText('let changed = 1;');
  await win(page).getByRole('button', { name: '초기화' }).click();
  await expect(content).toContainText('console.log');
});

test('FR-161 choosing C shows the Compiler Explorer notice, Python does not', async ({ page }) => {
  await page.goto('/kr/playground/');
  await expect(win(page).getByText(NOTICE)).toHaveCount(0);
  await langButton(page, 'C').click();
  await expect(win(page).getByText(NOTICE)).toBeVisible();
  await langButton(page, 'C++').click();
  await expect(win(page).getByText(NOTICE)).toBeVisible();
  await langButton(page, 'Python').click();
  await expect(win(page).getByText(NOTICE)).toHaveCount(0);
});

test('FR-98, NFR-12 SQL, HTML, JavaScript and Python run in the browser with no off-site request', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const seen = record(page);
  await page.goto('/kr/playground/sql/');
  await win(page).getByRole('button', { name: '실행' }).click();
  await expect(result(page)).toContainText('level | posts', { timeout: 30_000 });
  await page.screenshot({ path: 'test-results/playground-window-kr.png' });

  await langButton(page, 'JavaScript').click();
  await win(page).getByRole('button', { name: '실행' }).click();
  await expect(result(page)).toContainText('lee: 95');

  await langButton(page, 'HTML').click();
  await win(page).getByRole('button', { name: '실행' }).click();
  const frame = result(page).frameLocator('iframe');
  await expect(frame.locator('h1')).toHaveText('Counter');
  await frame.getByRole('button', { name: '+1' }).click();
  await expect(frame.locator('#count')).toHaveText('1');

  await langButton(page, 'Python').click();
  await win(page).getByRole('button', { name: '실행' }).click();
  await expect(result(page)).toContainText('sum   = 24', { timeout: 90_000 });

  expect(offSite(seen, baseURL!)).toEqual([]);
});

test('FR-98, NFR-12 C and C++ go to godbolt.org only, and the reply shows in the result', async ({ page, baseURL }) => {
  await fakeGodbolt(page, 'sum = 24');
  await page.goto('/kr/playground/c/');
  const seen = record(page);
  await win(page).getByRole('button', { name: '실행' }).click();
  await expect(result(page)).toContainText('sum = 24');
  await langButton(page, 'C++').click();
  await win(page).getByRole('button', { name: '실행' }).click();
  await expect(result(page)).toContainText('sum = 24');
  const hosts = new Set(offSite(seen, baseURL!).map((u) => new URL(u).host));
  expect([...hosts]).toEqual(['godbolt.org']);
});

test('FR-98 a failed Compiler Explorer reply shows as text in the result', async ({ page }) => {
  await page.route('https://godbolt.org/**', (route) =>
    route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, body: 'down' }),
  );
  await page.goto('/kr/playground/cpp/');
  await win(page).getByRole('button', { name: '실행' }).click();
  await expect(result(page)).toContainText('500');
});

test('FR-98 a JavaScript error shows in the result', async ({ page }) => {
  await page.goto('/kr/playground/javascript/');
  const content = win(page).locator('.cm-content');
  await content.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText('throw new Error("boom")');
  await win(page).getByRole('button', { name: '실행' }).click();
  await expect(result(page)).toContainText('boom');
});

test('FR-67 SortVisualizer and SqlPlayground render inside a post and run', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/kr/blog/cs-fundamentals/data-structures/ch10-heap/');
  const sql = page.locator('.sql-playground');
  await expect(sql).toBeVisible();
  await sql.getByRole('button', { name: '실행' }).click();
  await expect(sql.locator('.playground-output')).toContainText('level | posts', { timeout: 30_000 });

  const sort = page.locator('.sort-visualizer').first();
  await expect(sort).toBeVisible();
  await sort.getByRole('button', { name: 'JavaScript', exact: true }).click();
  await sort.getByRole('button', { name: '실행' }).click();
  await expect(sort.locator('.sort-bars [data-bar]').first()).toBeVisible();
  await expect(sort.locator('.sort-problems')).toHaveCount(0);
  await expect(sort.locator('[data-frame]')).toHaveAttribute('data-frame', /^[1-9]/, { timeout: 15_000 });
  await sql.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/post-embeds-kr.png' });
});

test('FR-67 insertion sort and the searches run in JavaScript and Python inside a post', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/kr/blog/cs-fundamentals/data-structures/ch10-heap/');
  const embeds = page.locator('.sort-visualizer');
  await expect(embeds).toHaveCount(5);
  for (let n = 1; n < 5; n++) {
    const embed = embeds.nth(n);
    // C goes to Compiler Explorer, so the test leaves it out (NFR-12).
    for (const lang of ['JavaScript', 'Python']) {
      await embed.getByRole('button', { name: lang, exact: true }).click();
      await embed.getByRole('button', { name: '실행' }).click();
      await expect(embed.locator('[data-frame]'), `${n} ${lang}`).toHaveAttribute('data-frame', /^[1-9]/, { timeout: 60_000 });
      await expect(embed.locator('.sort-problems'), `${n} ${lang}`).toHaveCount(0);
    }
  }
});
