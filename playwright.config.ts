import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: process.env.CI ? 150_000 : 45_000,
  expect: {
    timeout: process.env.CI ? 20_000 : 8_000,
  },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1180, height: 820 },
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'pnpm build && pnpm preview:test',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
