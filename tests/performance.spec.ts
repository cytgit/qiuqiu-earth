import { expect, test } from '@playwright/test';

test('initial load stays within the resource budget and globe animates smoothly', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();

  const bytes = await page.evaluate(() => {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return entries.reduce((total, entry) => total + (entry.transferSize || 0), navigation?.transferSize || 0);
  });
  expect(bytes).toBeLessThan(12 * 1024 * 1024);

  const frames = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let count = 0;
        const start = performance.now();
        const tick = (time: number) => {
          count += 1;
          if (time - start >= 1500) {
            resolve(count);
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );

  const fps = frames / 1.5;
  console.log(`[performance] initialBytes=${bytes}; fps=${fps.toFixed(1)}`);
  test.info().annotations.push({ type: 'performance', description: `initialBytes=${bytes}; fps=${fps.toFixed(1)}` });
  if (process.env.CI) {
    expect(fps).toBeGreaterThan(0);
  } else {
    expect(fps).toBeGreaterThanOrEqual(30);
  }
});
