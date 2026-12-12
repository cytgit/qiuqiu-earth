import { expect, test } from '@playwright/test';

const viewports = [
  { width: 1180, height: 820, name: 'ipad-landscape' },
  { width: 1024, height: 768, name: 'tablet-4x3' },
  { width: 820, height: 1180, name: 'tablet-portrait' },
];

for (const viewport of viewports) {
  test(`no horizontal overflow at ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '地球转转' })).toBeVisible();

    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      minButtonHeight: Math.min(
        ...Array.from(document.querySelectorAll<HTMLElement>('.theme-dock__item')).map(
          (element) => element.getBoundingClientRect().height,
        ),
      ),
    }));

    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
    expect(layout.minButtonHeight).toBeGreaterThanOrEqual(56);
    await page.screenshot({
      path: `docs/delivery/screenshots/${viewport.name}.png`,
      fullPage: true,
    });
  });
}

test('reduced motion disables the guided pulse animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: /帮我找非洲象/ }).click();
  const hotspot = page.locator('button[aria-label="探索非洲象"]');
  await expect(hotspot).toHaveClass(/is-guided/);
  await expect
    .poll(async () =>
      Number.parseFloat(
        await hotspot.evaluate((element) => getComputedStyle(element, '::after').animationDuration),
      ),
    )
    .toBeLessThan(0.1);
});

test('hotspots meet touch and focus requirements', async ({ page }) => {
  await page.goto('/');
  const hotspot = page.locator('button[aria-label="探索非洲象"]');
  await expect(hotspot).toHaveCount(1);
  const box = await hotspot.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(64);
  expect(box?.height).toBeGreaterThanOrEqual(64);

  await hotspot.focus();
  const outlineWidth = await hotspot.evaluate((element) => getComputedStyle(element).outlineWidth);
  expect(Number.parseFloat(outlineWidth)).toBeGreaterThanOrEqual(2);
});

test('portrait knowledge card becomes a bottom drawer', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/');
  await page.getByRole('button', { name: /帮我找非洲象/ }).click();
  await page.locator('button[aria-label="探索非洲象"]').dispatchEvent('click');
  const panel = page.getByRole('complementary', { name: '非洲象知识卡' });
  await expect(panel).toBeVisible();

  const box = await panel.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.y ?? 0).toBeGreaterThan(300);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  await page.screenshot({
    path: 'docs/delivery/screenshots/portrait-knowledge-drawer.png',
    fullPage: true,
  });
});

test('capture immersive sky and direct moon manipulation', async ({ page }) => {
  await page.goto('/');
  const skipGuide = page.getByRole('button', { name: '跳过引导' });
  if (await skipGuide.isVisible()) await skipGuide.click();
  await page.getByRole('button', { name: '只看天空' }).click();
  await expect(page.getByRole('heading', { name: '今晚的星空' })).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({
    path: 'docs/delivery/screenshots/sky-scene.png',
    fullPage: true,
  });

  await page.getByRole('button', { name: '探索月球' }).click({ force: true });
  const panel = page.getByRole('complementary', { name: '月球知识卡' });
  await expect(panel).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({
    path: 'docs/delivery/screenshots/moon-drag-challenge.png',
    fullPage: true,
  });

  const from = page.getByTestId('drag-object-moon');
  const to = page.getByTestId('drop-target-moon');
  await to.scrollIntoViewIfNeeded();
  const fromBox = await from.boundingBox();
  const toBox = await to.boundingBox();
  expect(fromBox).not.toBeNull();
  expect(toBox).not.toBeNull();
  if (!fromBox || !toBox) return;
  await page.mouse.move(fromBox.x + fromBox.width / 2, fromBox.y + fromBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(toBox.x + toBox.width / 2, toBox.y + toBox.height / 2, { steps: 14 });
  await page.mouse.up();
  await expect(page.getByText(/夜空亮起来了/)).toBeVisible();
  await page.screenshot({
    path: 'docs/delivery/screenshots/moon-drag-success.png',
    fullPage: true,
  });
});
