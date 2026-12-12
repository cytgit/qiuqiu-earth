import { expect, test, type Page } from '@playwright/test';

const viewports = [
  { width: 1180, height: 820, name: 'ipad-landscape' },
  { width: 1024, height: 768, name: 'tablet-4x3' },
  { width: 820, height: 1180, name: 'tablet-portrait' },
];

async function enterEarth(page: Page) {
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await page.waitForTimeout(720);
  await expect(page.getByText('现在探索')).toBeVisible();
}

async function expectUnifiedSansTypography(page: Page) {
  const families = await page.evaluate(() => {
    const values = new Set<string>();
    for (const element of document.querySelectorAll('body *')) {
      if (!(element instanceof HTMLElement || element instanceof SVGElement)) continue;
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      const hasVisibleText = Array.from(element.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()),
      );
      if (hasVisibleText) values.add(style.fontFamily);
    }
    return [...values];
  });

  expect(families).toContain('"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif');
  expect(families.every((family) => !/Kaiti|STKaiti|WenKai|Songti/i.test(family))).toBe(true);
}

for (const viewport of viewports) {
  test(`no horizontal overflow at ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
    await page.waitForTimeout(700);

    let overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.screenshot({
      path: `docs/delivery/screenshots/cosmos-${viewport.name}.png`,
      fullPage: true,
    });

    await enterEarth(page);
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

test('reduced motion pauses the cosmos simulation and guided pulse', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText('运动已暂停')).toBeVisible();
  await page.getByRole('button', { name: /帮我找非洲象/ }).click();
  await page.waitForTimeout(720);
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

test('all visible text uses the shared sans-serif font stack', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.waitForTimeout(500);
  await expectUnifiedSansTypography(page);

  await page.getByRole('button', { name: '探索恒星：太阳' }).click({ force: true });
  await page.waitForTimeout(350);
  await expectUnifiedSansTypography(page);

  await page.goto('/');
  const skipAgain = page.getByRole('button', { name: '跳过引导' });
  if (await skipAgain.isVisible()) await skipAgain.click();
  await enterEarth(page);
  await expectUnifiedSansTypography(page);
});

test('hotspots meet touch and focus requirements', async ({ page }) => {
  await page.goto('/');
  await enterEarth(page);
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
  await page.waitForTimeout(720);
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

test('capture cosmic system and direct moon manipulation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cosmos-scene')).toHaveAttribute('data-effects', 'sun-prominences-flares earth-day-night');
  const skipGuide = page.getByRole('button', { name: '跳过引导' });
  if (await skipGuide.isVisible()) await skipGuide.click();
  await page.waitForTimeout(700);
  await page.screenshot({
    path: 'docs/delivery/screenshots/cosmos-main.png',
    fullPage: true,
  });

  await page.getByRole('button', { name: '探索卫星：月球' }).click({ force: true });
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


test('cosmos bodies move and can be paused', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  const earthLabel = page.getByRole('button', { name: '进入家园：地球' });
  await expect(earthLabel).toBeVisible();
  const left = async () => Number.parseFloat(await earthLabel.evaluate((element) => element.style.left));
  const before = await left();
  await page.waitForTimeout(900);
  const after = await left();
  expect(Math.abs(after - before)).toBeGreaterThan(0.5);

  await page.getByRole('button', { name: '暂停运动' }).click();
  const pausedAt = await left();
  await page.waitForTimeout(650);
  const stillAt = await left();
  expect(Math.abs(stillAt - pausedAt)).toBeLessThan(0.5);
});
