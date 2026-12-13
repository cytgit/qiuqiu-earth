import { expect, test } from '@playwright/test';

test('service worker activates immediately for installed app updates', async ({ page, request }) => {
  const response = await request.get('/sw.js');
  expect(response.ok()).toBe(true);
  const source = await response.text();

  expect(source).toContain('self.skipWaiting()');
  expect(source).toContain('clientsClaim()');

  await page.goto('/');
  await expect
    .poll(async () => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state))
    .toBe('activated');
  const scriptUrl = await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.scriptURL);
  expect(scriptUrl).toContain('/sw.js');
});
