import { defineConfig, devices } from '@playwright/test';

// Screen (browser) and end-to-end layers (STP 1.1). Both run against `next start` of the fixture build.
// Chromium by default. The CI `e2e` job picks each of the three engines (STP 7.1).
const ENGINES = { chromium: devices['Desktop Chrome'], firefox: devices['Desktop Firefox'], webkit: devices['Desktop Safari'] };
const engine = ENGINES[(process.env.E2E_BROWSER || 'chromium') as keyof typeof ENGINES];
if (!engine) throw new Error(`E2E_BROWSER must be one of ${Object.keys(ENGINES).join(', ')}`);

export default defineConfig({
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  // Starts the built blog unless BASE_URL points at a running one. Locally a server on port 3000 is reused.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node node_modules/next/dist/bin/next start -p 3000',
        url: 'http://localhost:3000/kr/',
        reuseExistingServer: !process.env.CI,
      },
  projects: [
    // Specs import tests/screen/setup.ts, which presets a rejected consent (STP 1.2).
    { name: 'screen', testDir: 'tests/screen', use: { ...engine } },
    { name: 'e2e', testDir: 'tests/e2e', use: { ...engine } },
  ],
});
