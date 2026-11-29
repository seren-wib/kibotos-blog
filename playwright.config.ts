import { defineConfig, devices } from '@playwright/test';

// Screen (browser) and end-to-end layers (STP 1.1). Both run against `next start` of the fixture build.
export default defineConfig({
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000', trace: 'retain-on-failure' },
  projects: [
    { name: 'screen', testDir: 'tests/screen', use: { ...devices['Desktop Chrome'] } },
    { name: 'e2e', testDir: 'tests/e2e', use: { ...devices['Desktop Chrome'] } },
  ],
});
