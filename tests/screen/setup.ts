import { test as base, expect, type Page } from '@playwright/test';
import { CONSENT_KEY } from '../../src/shell/consent';

// Screen rows start from a rejected consent so the card is not shown (STP 1.2).
// The date is the page clock's local today, the same calendar day as `todayIso`: a rejection
// older than a year shows the card again (FR-270). The script is registered on the first
// navigation, after `page.clock.install` / `setFixedTime`, so `new Date()` inside it is that clock.
// It seeds one document per tab. A reload that cleared the key (FR-261) stays empty, and a row
// that stored its own choice before navigation keeps that choice.

const SEEDED = 'screen-consent-seeded';

async function armRejectedConsent(page: Page): Promise<void> {
  await page.addInitScript(
    ({ key, seeded }) => {
      try {
        if (sessionStorage.getItem(seeded)) return;
        if (localStorage.getItem(key) == null) {
          const now = new Date();
          const month = String(now.getMonth() + 1).padStart(2, '0');
          const day = String(now.getDate()).padStart(2, '0');
          const date = `${now.getFullYear()}-${month}-${day}`;
          localStorage.setItem(key, JSON.stringify({ choice: 'rejected', date }));
        }
        sessionStorage.setItem(seeded, '1');
      } catch {
        // about:blank has no storage. The next document runs this script again.
      }
    },
    { key: CONSENT_KEY, seeded: SEEDED },
  );
}

export const test = base.extend({
  page: async ({ page }, expose) => {
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    let armed = false;
    const arm = async () => {
      if (armed) return;
      armed = true;
      await armRejectedConsent(page);
    };
    page.goto = (async (url: string, options?: Parameters<Page['goto']>[1]) => {
      await arm();
      return goto(url, options);
    }) as Page['goto'];
    page.reload = (async (options?: Parameters<Page['reload']>[0]) => {
      await arm();
      return reload(options);
    }) as Page['reload'];
    await expose(page);
  },
});

export { expect };
