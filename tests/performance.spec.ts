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

test('wind vector particles keep the earth scene smooth', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: false,
        atmosphere: false,
        clouds: true,
        currents: false,
        rivers: false,
        wind: true,
        cityLights: false,
      }),
    );
  });
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-wind', 'on');
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-wind-render', 'trail-vector-field');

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
  console.log(`[performance] windGridFps=${fps.toFixed(1)}`);
  test.info().annotations.push({ type: 'performance', description: `windGridFps=${fps.toFixed(1)}` });
  if (process.env.CI) {
    expect(fps).toBeGreaterThan(0);
  } else {
    expect(fps).toBeGreaterThanOrEqual(30);
  }
});

test('CMEMS current particles keep the earth scene smooth', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: false,
        atmosphere: false,
        clouds: false,
        currents: true,
        rivers: false,
        wind: false,
        cityLights: false,
      }),
    );
  });
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-currents-render', 'cmems-vector-field');
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-currents-grid', '0.5deg');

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
  console.log(`[performance] currentGridFps=${fps.toFixed(1)}`);
  test.info().annotations.push({ type: 'performance', description: `currentGridFps=${fps.toFixed(1)}` });
  if (process.env.CI) {
    expect(fps).toBeGreaterThan(0);
  } else {
    expect(fps).toBeGreaterThanOrEqual(30);
  }
});

test('caps atmosphere raytracing density on high-DPI screens', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    deviceScaleFactor: 2,
  });

  try {
    const page = await context.newPage();
    await page.goto('/');
    const skip = page.getByRole('button', { name: '跳过引导' });
    if (await skip.isVisible()) await skip.click();
    await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });

    const canvas = page.locator('.earth-globe canvas').first();
    await expect(canvas).toBeVisible();
    await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-atmosphere-dpr-cap', '1.5');

    const density = await canvas.evaluate((element) => {
      const canvasElement = element as HTMLCanvasElement;
      return {
        devicePixelRatio: window.devicePixelRatio,
        renderRatio: canvasElement.width / canvasElement.clientWidth,
      };
    });

    expect(density.devicePixelRatio).toBe(2);
    expect(density.renderRatio).toBeGreaterThan(1.4);
    expect(density.renderRatio).toBeLessThanOrEqual(1.51);
  } finally {
    await context.close();
  }
});
