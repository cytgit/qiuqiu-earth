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
  await expect(page.getByText('现在探索')).toBeVisible();
}

test('earth entrance pushes the real 3D camera into the globe', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();

  const scene = page.locator('.cosmos-scene');
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });

  await expect(scene).toHaveAttribute('data-earth-transition', 'active');
  await expect(scene).toHaveAttribute('data-earth-transition-duration', '1600');
  await expect(scene).toHaveAttribute('data-earth-entry-motion', 'frozen');
  await expect(scene).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.earth-portal-transition')).toHaveCount(0);
  await expect(page.getByText('现在探索')).toBeVisible();
  await expect(scene).toBeHidden();
});

test('reduced motion completes the earth entrance without a static loading page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();

  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await expect(page.getByText('现在探索')).toBeVisible();
  await expect(page.locator('.earth-portal-transition')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
});

test('clicking the 3D earth sphere starts the same camera entrance', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();

  const earthLabel = page.getByRole('button', { name: '进入家园：地球' });
  await expect(earthLabel).toBeVisible();
  const labelBox = await earthLabel.boundingBox();
  expect(labelBox).not.toBeNull();
  if (!labelBox) return;

  const x = labelBox.x + labelBox.width / 2 + 34;
  const y = labelBox.y + labelBox.height / 2 - 62;
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, { x, y })).toBe('CANVAS');
  await page.mouse.click(x, y);

  await expect(page.locator('.cosmos-scene')).toHaveAttribute('data-earth-transition', 'active');
  await expect(page.getByText('现在探索')).toBeVisible();
});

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
      path: `output/playwright/screenshots/cosmos-${viewport.name}.png`,
      fullPage: true,
    });

    await enterEarth(page);
    await expect(page.getByTestId('earth-layer-dock')).toBeVisible();
    await expect(page.getByTestId('earth-science-sources-toggle')).toBeVisible();
    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      hintHeight:
        document.querySelector<HTMLElement>('[data-testid="earth-return-hint"]')?.getBoundingClientRect().height ?? 0,
      headerHeight: document.querySelector<HTMLElement>('.explorer-header')?.getBoundingClientRect().height ?? 0,
      brandTitleFontSize: Number.parseFloat(
        getComputedStyle(document.querySelector<HTMLElement>('.explorer-shell--earth .brand-title') ?? document.body)
          .fontSize,
      ),
      dockBottom:
        window.innerHeight -
        (document.querySelector<HTMLElement>('[data-testid="earth-layer-dock"]')?.getBoundingClientRect().bottom ?? 0),
      hintToDockGap:
        (document.querySelector<HTMLElement>('[data-testid="earth-layer-dock"]')?.getBoundingClientRect().top ?? 0) -
        (document.querySelector<HTMLElement>('[data-testid="earth-return-hint"]')?.getBoundingClientRect().bottom ?? 0),
      dockWidth:
        document.querySelector<HTMLElement>('[data-testid="earth-layer-dock"]')?.getBoundingClientRect().width ?? 0,
      dockHeight:
        document.querySelector<HTMLElement>('[data-testid="earth-layer-dock"]')?.getBoundingClientRect().height ?? 0,
      cardHeight: document.querySelector<HTMLElement>('.earth-layer-item')?.getBoundingClientRect().height ?? 0,
      dataSourceFontSize: Number.parseFloat(
        getComputedStyle(
          document.querySelector<HTMLElement>('[data-testid="earth-science-sources-toggle"]') ?? document.body,
        ).fontSize,
      ),
      dataSourceRightDelta: (() => {
        const dock = document.querySelector<HTMLElement>('[data-testid="earth-layer-dock"]')?.getBoundingClientRect();
        const source = document
          .querySelector<HTMLElement>('[data-testid="earth-science-sources-toggle"]')
          ?.getBoundingClientRect();
        if (!dock || !source) return Number.POSITIVE_INFINITY;
        return Math.abs(dock.right - source.right);
      })(),
      layerCardJustifyContent: getComputedStyle(
        document.querySelector<HTMLElement>('.earth-layer-item') ?? document.body,
      ).justifyContent,
      layerCardTextAlign: getComputedStyle(document.querySelector<HTMLElement>('.earth-layer-item') ?? document.body)
        .textAlign,
      layerCardContentCenterOffset: (() => {
        const card = document.querySelector<HTMLElement>('.earth-layer-item')?.getBoundingClientRect();
        const icon = document.querySelector<SVGElement>('.earth-layer-item svg')?.getBoundingClientRect();
        const text = document.querySelector<HTMLElement>('.earth-layer-item span')?.getBoundingClientRect();
        if (!card || !icon || !text) return Number.POSITIVE_INFINITY;
        return Math.abs((icon.left + text.right) / 2 - (card.left + card.width / 2));
      })(),
      stackCenterOffset: (() => {
        const stack = document
          .querySelector<HTMLElement>('[data-testid="earth-bottom-stack"]')
          ?.getBoundingClientRect();
        if (!stack) return Number.POSITIVE_INFINITY;
        return Math.abs(stack.left + stack.width / 2 - window.innerWidth / 2);
      })(),
    }));

    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
    expect(layout.hintHeight).toBeGreaterThanOrEqual(32);
    expect(layout.hintHeight).toBeLessThanOrEqual(40);
    expect(layout.headerHeight).toBeLessThanOrEqual(80);
    expect(layout.brandTitleFontSize).toBeLessThanOrEqual(28);
    expect(layout.dockBottom).toBeGreaterThanOrEqual(4);
    expect(layout.dockBottom).toBeLessThanOrEqual(12);
    expect(layout.hintToDockGap).toBeGreaterThanOrEqual(6);
    expect(layout.dockHeight).toBeLessThanOrEqual(115);
    expect(layout.cardHeight).toBeLessThanOrEqual(42);
    expect(layout.dataSourceFontSize).toBe(10);
    expect(layout.dataSourceRightDelta).toBeLessThanOrEqual(1);
    expect(layout.layerCardJustifyContent).toBe('center');
    expect(layout.layerCardTextAlign).toBe('center');
    expect(layout.layerCardContentCenterOffset).toBeLessThanOrEqual(1);
    expect(layout.stackCenterOffset).toBeLessThanOrEqual(1);
    if (viewport.width > 900) expect(layout.dockWidth).toBeLessThanOrEqual(540);
    await page.screenshot({
      path: `output/playwright/screenshots/${viewport.name}.png`,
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
      Number.parseFloat(await hotspot.evaluate((element) => getComputedStyle(element, '::after').animationDuration)),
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

test('earth renders the bundled natural clouds and flowing blue rivers', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: true,
        atmosphere: true,
        clouds: true,
        currents: false,
        rivers: true,
        wind: true,
        cityLights: true,
      }),
    );
  });
  await page.goto('/');
  await enterEarth(page);

  const globe = page.getByTestId('earth-globe');
  await expect(globe).toHaveAttribute('data-cloud-render', 'single-layer');
  await expect(globe).toHaveAttribute('data-cloud-anchor', 'globe-surface');
  await expect(globe).toHaveAttribute('data-cloud-content', 'bundled-static');
  await expect(globe).toHaveAttribute('data-cloud-motion', 'globe-rotation');
  await expect(globe).toHaveAttribute('data-rivers', 'on');
  await expect(globe).toHaveAttribute('data-river-motion', 'flowing');
  await expect(globe).toHaveAttribute('data-wind', 'on');
  await expect(globe).toHaveAttribute('data-wind-render', 'trail-vector-field');
  await expect(globe).toHaveAttribute('data-wind-background-lines', 'hidden');
  await expect(globe).toHaveAttribute('data-wind-level', '10m');
  await expect(globe).toHaveAttribute('data-wind-source', 'gfs-10m');
  await expect(globe).toHaveAttribute('data-wind-grid', '36x18');
  await page.getByTestId('earth-science-sources-toggle').click();
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({
    path: 'output/playwright/screenshots/earth-surface-cloud-river-flow-start.png',
    fullPage: true,
  });
  await page.waitForTimeout(1600);
  await page.screenshot({
    path: 'output/playwright/screenshots/earth-surface-cloud-river-flow-rotated.png',
    fullPage: true,
  });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await enterEarth(page);
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-cloud-motion', 'static');
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-river-motion', 'static');
});

test('earth wind particles use the GFS 10m trail field', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: true,
        atmosphere: true,
        clouds: false,
        currents: false,
        rivers: false,
        wind: true,
        cityLights: false,
      }),
    );
  });
  await page.goto('/');
  await enterEarth(page);

  const globe = page.getByTestId('earth-globe');
  await expect(globe).toHaveAttribute('data-wind', 'on');
  await expect(globe).toHaveAttribute('data-wind-render', 'trail-vector-field');
  await expect(globe).toHaveAttribute('data-wind-background-lines', 'hidden');
  await expect(globe).toHaveAttribute('data-wind-level', '10m');
  await expect(globe).toHaveAttribute('data-wind-source', 'gfs-10m');
  await expect(globe).toHaveAttribute('data-wind-motion', 'vector-advection');
  await expect(globe).toHaveAttribute('data-wind-source-date', '2026-12-16T10:00');
  await expect(globe).toHaveAttribute('data-wind-grid', '36x18');
  await expect(page.getByTestId('wind-speed-legend-slow')).toHaveText('≤5 m/s');
  await expect(page.getByTestId('wind-speed-legend-medium')).toHaveText('5–10 m/s');
  await expect(page.getByTestId('wind-speed-legend-fast')).toHaveText('>10 m/s');
  await page.waitForTimeout(900);
  await page.screenshot({
    path: 'output/playwright/screenshots/earth-wind-gfs-grid-start.png',
    fullPage: true,
  });
  await page.waitForTimeout(1800);
  await page.screenshot({
    path: 'output/playwright/screenshots/earth-wind-gfs-grid-motion.png',
    fullPage: true,
  });
});

test('earth currents use the GLORYS12V1 surface vector field', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: true,
        atmosphere: true,
        clouds: false,
        currents: true,
        rivers: false,
        wind: false,
        cityLights: false,
      }),
    );
  });
  await page.goto('/');
  await enterEarth(page);

  const globe = page.getByTestId('earth-globe');
  await expect(globe).toHaveAttribute('data-currents', 'on');
  await expect(globe).toHaveAttribute('data-currents-render', 'cmems-vector-field');
  await expect(globe).toHaveAttribute('data-currents-source', 'GLORYS12V1');
  await expect(globe).toHaveAttribute('data-currents-grid', '0.5deg');
  await expect(globe).toHaveAttribute('data-currents-source-date', '2026-10');
  await expect(globe).toHaveAttribute('data-current-altitude', '0.013');
  await expect(globe).toHaveAttribute('data-wind-altitude', '0.014');
  await expect(globe).toHaveAttribute('data-cloud-altitude', '0.016');
  await expect(globe).toHaveAttribute('data-water-interaction', 'disabled');
  await expect(globe).not.toHaveAttribute('data-current-path-count');
  await page.getByTestId('earth-science-sources-toggle').click();
  await expect(page.getByRole('link', { name: 'E.U. Copernicus Marine Service Information (CMEMS)' })).toBeVisible();
  await page.waitForTimeout(1400);
  await page.screenshot({
    path: 'output/playwright/screenshots/earth-currents-glorys-field.png',
    fullPage: true,
  });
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
    path: 'output/playwright/screenshots/portrait-knowledge-drawer.png',
    fullPage: true,
  });
});

test('capture cosmic system and direct moon manipulation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.cosmos-scene')).toHaveAttribute(
    'data-effects',
    'sun-prominences-flares sun-multi-region-rotation earth-day-night earth-clouds-normal fresnel-atmosphere moon-real-albedo lommel-seeliger relief earthshine libration',
  );
  await expect(page.locator('.cosmos-scene')).toHaveAttribute('data-moon-lock', 'tidal');
  await expect(page.locator('.cosmos-scene')).toHaveAttribute('data-moon-libration-deg', '1.5,0.8');
  const skipGuide = page.getByRole('button', { name: '跳过引导' });
  if (await skipGuide.isVisible()) await skipGuide.click();
  await page.waitForTimeout(700);
  await page.screenshot({
    path: 'output/playwright/screenshots/cosmos-main.png',
    fullPage: true,
  });

  await page.getByRole('button', { name: '探索卫星：月球' }).click({ force: true });
  const panel = page.getByRole('complementary', { name: '月球知识卡' });
  await expect(panel).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({
    path: 'output/playwright/screenshots/moon-drag-challenge.png',
    fullPage: true,
  });

  await page.getByTestId('scene-object-moon').click();
  await page.locator('[data-scene-target="moon"]').click();
  await expect(page.getByText(/月球进入轨道/)).toBeVisible();
  await page.screenshot({
    path: 'output/playwright/screenshots/moon-drag-success.png',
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

test('selected country card fits the portrait layout', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: '关闭声音' }).click();
  await enterEarth(page);

  const france = page.getByRole('button', { name: '选择国家：法国', exact: true });
  await france.focus();
  await page.keyboard.press('Enter');

  const card = page.getByTestId('selected-country');
  await expect(card).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator('.globe-stage')
        .evaluate((element) => element.getAnimations().every((animation) => animation.playState === 'finished')),
    )
    .toBe(true);
  const layout = await page.evaluate(() => {
    const cardElement = document.querySelector<HTMLElement>('[data-testid="selected-country"]');
    const enterButton = cardElement?.querySelector<HTMLButtonElement>('button');
    if (!cardElement || !enterButton) return null;
    const cardBox = cardElement.getBoundingClientRect();
    const buttonBox = enterButton.getBoundingClientRect();
    return {
      cardLeft: cardBox.left,
      cardRight: cardBox.right,
      cardBottom: cardBox.bottom,
      buttonHeight: buttonBox.height,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });

  expect(layout).not.toBeNull();
  if (!layout) return;
  expect(layout.cardLeft).toBeGreaterThanOrEqual(0);
  expect(layout.cardRight).toBeLessThanOrEqual(820);
  expect(layout.cardBottom).toBeLessThanOrEqual(1180);
  expect(layout.buttonHeight).toBeGreaterThanOrEqual(56);
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);

  await page.screenshot({
    path: 'output/playwright/screenshots/earth-country-selected-portrait.png',
    fullPage: true,
  });
});

test('backside knowledge hotspots never render through the globe', async ({ page }) => {
  await page.goto('/');
  await enterEarth(page);

  const behind = page.locator('.globe-hotspot.is-behind-globe').first();
  await expect.poll(() => page.locator('.globe-hotspot.is-behind-globe').count()).toBeGreaterThan(0);
  await expect(behind).toHaveAttribute('aria-hidden', 'true');
  await expect(behind).toHaveAttribute('tabindex', '-1');
  await expect.poll(() => behind.evaluate((element) => getComputedStyle(element).visibility)).toBe('hidden');
  await expect
    .poll(async () => Number.parseFloat(await behind.evaluate((element) => getComputedStyle(element).opacity)))
    .toBe(0);

  const visible = page.locator('.globe-hotspot.is-positioned:not(.is-behind-globe)').first();
  await expect(visible).toHaveAttribute('aria-hidden', 'false');
  await expect.poll(() => visible.evaluate((element) => getComputedStyle(element).visibility)).toBe('visible');
});

test('sun flare activity cycles through six random visible low-latitude regions', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'Timing-sensitive WebGL animation is covered by local browser acceptance.');

  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  const scene = page.locator('.cosmos-scene');
  await expect(scene).toHaveAttribute('data-flare-region-count', '6');
  await expect(scene).toHaveAttribute('data-flare-region-mode', 'random-low-latitude');
  await expect(scene).toHaveAttribute('data-flare-latitude-limit', '60');
  await expect(scene).toHaveAttribute('data-solar-active-region', '0');
  await expect(scene).toHaveAttribute('data-flare-burst-interval', '1.433');
  await expect(scene).toHaveAttribute('data-flare-burst-duration', '4.2');
  await expect(scene).toHaveAttribute('data-flare-particles-per-burst', '76');

  await expect
    .poll(async () => Number.parseFloat((await scene.getAttribute('data-solar-active-facing')) ?? '-1'))
    .toBeGreaterThan(0.08);

  await expect.poll(async () => scene.getAttribute('data-solar-active-region'), { timeout: 11_000 }).not.toBe('0');

  const activeRegion = Number.parseInt((await scene.getAttribute('data-solar-active-region')) ?? '-1', 10);
  const activeFacing = Number.parseFloat((await scene.getAttribute('data-solar-active-facing')) ?? '-1');
  const activeLatitude = Number.parseFloat((await scene.getAttribute('data-solar-active-latitude')) ?? '999');
  expect(activeRegion).toBeGreaterThanOrEqual(1);
  expect(activeRegion).toBeLessThanOrEqual(5);
  expect(activeFacing).toBeGreaterThan(0.08);
  expect(Math.abs(activeLatitude)).toBeLessThanOrEqual(60);
  await expect
    .poll(async () => Number.parseInt((await scene.getAttribute('data-flare-active-bursts')) ?? '0', 10))
    .toBeGreaterThanOrEqual(2);
  await page.waitForTimeout(700);
  await page.screenshot({
    path: 'output/playwright/screenshots/cosmos-sun-random-low-latitude.png',
    fullPage: true,
  });
});
