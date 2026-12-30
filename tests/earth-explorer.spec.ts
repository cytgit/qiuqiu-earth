import { expect, test, type Locator, type Page } from '@playwright/test';

async function enterEarth(page: Page) {
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await expect(page.getByText('现在探索')).toBeVisible();
}

async function zoomOutForCosmosReturn(page: Page) {
  const globe = page.getByTestId('earth-globe');
  const canvas = globe.locator('canvas');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return globe;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 1200);
  return globe;
}

async function selectCountryOnGlobe(page: Page, globe: Locator, canvas: Locator, candidates: Array<[number, number]>) {
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  for (const [x, y] of candidates) {
    const px = box.x + box.width * x;
    const py = box.y + box.height * y;
    const topTag = await page.evaluate(({ px, py }) => document.elementFromPoint(px, py)?.tagName ?? null, {
      px,
      py,
    });
    if (topTag !== 'CANVAS') continue;
    await page.mouse.move(px, py);
    await page.waitForTimeout(50);
    if (await globe.getAttribute('data-water-hovered')) continue;
    await page.mouse.click(px, py);
    await page.waitForTimeout(150);
    if (await globe.getAttribute('data-country-selected')) return;
  }

  throw new Error('Unable to select a country directly on the globe');
}

async function completeFirstGuide(page: Page) {
  await page.getByRole('button', { name: /帮我找非洲象/ }).click();
  await expect(page.getByText('现在探索')).toBeVisible();
  await page.locator('button[aria-label="探索非洲象"]').dispatchEvent('click');
  await expect(page.getByRole('complementary', { name: '非洲象知识卡' })).toBeVisible();
  await page.getByTestId('scene-object-african-elephant').click();
  await page.getByTestId('scene-target-african-elephant').click();
}

test('cosmic entrance opens Earth and returns to the system', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
  await enterEarth(page);
  const returnButton = page.getByTestId('earth-return-hint');
  await expect(returnButton).toBeVisible();
  await expect(returnButton).toBeEnabled();

  await returnButton.click();
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
});

test('zooming out waits for gesture settle before returning to the cosmos', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'GPU-backed cosmos return animation is covered by local browser acceptance.');
  await page.goto('/');
  await enterEarth(page);
  const globe = await zoomOutForCosmosReturn(page);

  await expect(globe).toHaveAttribute('data-cosmos-return-armed', 'true');
  await expect(globe).toBeVisible();
  await expect(page.getByTestId('earth-return-hint')).toContainText('缩小地球返回日地月');
  await expect(page.getByText('正在返回日地月')).toBeVisible();
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
  await expect(page.getByTestId('earth-globe')).toHaveCount(0);
});

test('zooming back in cancels a pending cosmos return', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'GPU-backed cosmos return animation is covered by local browser acceptance.');
  await page.goto('/');
  await enterEarth(page);
  const globe = page.getByTestId('earth-globe');
  const canvas = globe.locator('canvas');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 1200);
  await page.mouse.wheel(0, -1200);
  await page.waitForTimeout(420);

  await expect(globe).toBeVisible();
  await expect(globe).toHaveAttribute('data-cosmos-return-armed', 'false');
  await expect(page.getByTestId('earth-return-hint')).toContainText('缩小地球返回日地月');
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toHaveCount(0);
});

test('continued trackpad zoom events at max altitude still trigger the return', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'GPU-backed cosmos return animation is covered by local browser acceptance.');
  await page.goto('/');
  await enterEarth(page);
  const globe = page.getByTestId('earth-globe');
  const canvas = globe.locator('canvas');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let index = 0; index < 4; index += 1) {
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(50);
  }

  await expect(globe).toHaveAttribute('data-earth-zoom-altitude', '5.20');
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
});

test('an existing country selection does not block the cosmos return', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'GPU-backed cosmos return animation is covered by local browser acceptance.');
  await page.goto('/');
  await enterEarth(page);
  const globe = page.getByTestId('earth-globe');
  const canvas = globe.locator('canvas');
  await selectCountryOnGlobe(page, globe, canvas, [
    [0.66, 0.3],
    [0.64, 0.32],
    [0.68, 0.28],
    [0.62, 0.35],
    [0.7, 0.25],
  ]);
  await expect(page.getByTestId('selected-country')).toBeVisible();

  await zoomOutForCosmosReturn(page);
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
});

test('fallback Earth keeps an explicit return path and Escape works with a selection', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    });
  });
  await page.goto('/');
  await enterEarth(page);

  const france = page.getByRole('button', { name: '选择国家：法国', exact: true });
  await france.dispatchEvent('click');
  await expect(page.getByTestId('selected-country')).toContainText('法国');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: '太阳—地球—月球场景' })).toBeVisible();

  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await page.getByText('现在探索').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: '返回太阳—地球—月球' }).click({ force: true });
  await expect(page.getByRole('region', { name: '太阳—地球—月球场景' })).toBeVisible();
});

test('returning restores the paused cosmos camera frame and pause source', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '暂停运动' }).click();
  await page.waitForTimeout(200);

  const scene = page.locator('.cosmos-scene');
  const earthLabel = page.getByRole('button', { name: '进入家园：地球' });
  const regionBefore = await scene.getAttribute('data-solar-active-region');
  const facingBefore = await scene.getAttribute('data-solar-active-facing');
  const labelBefore = await earthLabel.boundingBox();
  await earthLabel.click({ force: true });
  await page.getByText('现在探索').waitFor({ state: 'visible' });
  await page.waitForTimeout(700);
  await page.keyboard.press('Escape');
  await expect(scene).toBeVisible();
  await page.waitForTimeout(1000);

  expect(await scene.getAttribute('data-motion-state')).toBe('paused');
  expect(await scene.getAttribute('data-pause-source')).toBe('user');
  expect(await scene.getAttribute('data-solar-active-region')).toBe(regionBefore);
  expect(await scene.getAttribute('data-solar-active-facing')).toBe(facingBefore);
  const labelAfter = await earthLabel.boundingBox();
  expect(labelBefore).not.toBeNull();
  expect(labelAfter).not.toBeNull();
  if (!labelBefore || !labelAfter) return;
  expect(Math.abs(labelAfter.x - labelBefore.x)).toBeLessThanOrEqual(8);
  expect(Math.abs(labelAfter.y - labelBefore.y)).toBeLessThanOrEqual(8);
});

test('first guide drags water to the elephant and grants a stamp', async ({ page }) => {
  await page.goto('/');
  await completeFirstGuide(page);
  await expect(page.getByText(/大象吸足水/).first()).toBeVisible();

  await page.getByRole('button', { name: '播放讲解' }).click();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const audio = document.querySelector('audio');
        return audio ? !audio.paused && audio.currentTime > 0 : false;
      }),
    )
    .toBe(true);

  await page.reload();
  await enterEarth(page);
  await page.getByRole('button', { name: '打开印章册' }).click();
  await expect(page.getByTestId('stamp-slot-african-elephant')).toHaveAttribute('data-discovered', 'true');
});

test('earth labels are clickable and target feedback is gentle', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /帮我找非洲象/ }).click();
  await expect(page.getByText('现在探索')).toBeVisible();
  await page.locator('button[aria-label="探索非洲象"] .globe-hotspot__label').dispatchEvent('click');
  await expect(page.getByRole('complementary', { name: '非洲象知识卡' })).toBeVisible();

  await page.getByTestId('scene-target-african-elephant').click();
  await expect(page.getByText(/先拿起清水/)).toBeVisible();
  await expect(page.getByTestId('scene-target-african-elephant')).toBeVisible();
});

test('sun and moon open their tasks from the cosmic system', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();

  await page.getByRole('button', { name: '探索恒星：太阳' }).click({ force: true });
  await expect(page.getByRole('complementary', { name: '太阳知识卡' })).toBeVisible();
  await expect(page.locator('.cosmos-scene')).not.toHaveAttribute('data-earth-transition', 'active');
  const lockedEarth = page.getByRole('button', { name: '进入家园：地球' });
  await expect(lockedEarth).toBeDisabled();
  await expect(page.locator('.cosmos-scene')).toHaveAttribute('data-earth-entry-locked', 'true');
  const lockedEarthBox = await lockedEarth.boundingBox();
  if (lockedEarthBox) {
    await page.mouse.click(
      lockedEarthBox.x + lockedEarthBox.width / 2 + 34,
      lockedEarthBox.y + lockedEarthBox.height / 2 - 62,
    );
    await expect(page.locator('.cosmos-scene')).not.toHaveAttribute('data-earth-transition', 'active');
  }
  await page.getByRole('button', { name: '回到地球' }).click();

  await page.getByRole('button', { name: '探索卫星：月球' }).click({ force: true });
  await expect(page.getByRole('complementary', { name: '月球知识卡' })).toBeVisible();
  await expect(page.locator('.cosmos-scene')).not.toHaveAttribute('data-earth-transition', 'active');
  await page.getByTestId('scene-object-moon').click();
  await page.locator('[data-scene-target="moon"]').click();
  await expect(page.getByText(/月球进入轨道/)).toBeVisible();
  await expect(page.getByRole('button', { name: '进入家园：地球' })).toBeEnabled();
  await page.getByRole('button', { name: '打开印章册' }).click();
  await expect(page.getByTestId('stamp-slot-moon')).toHaveAttribute('data-discovered', 'true');
});

test('parent gate only opens after a two second hold', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  const parentButton = page.getByRole('button', { name: '长按进入家长设置' });
  const box = await parentButton.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(500);
  await page.mouse.up();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2600);
  await page.mouse.up();
  await expect(page.getByRole('dialog', { name: '家长设置' })).toBeVisible();
});

test('core content is available offline after the first load', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: '地球转转' })).toBeVisible();
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
});

test('earth has no category filters and marine scenes use the same puzzle interaction', async ({ page }) => {
  await page.goto('/');
  await enterEarth(page);
  await expect(page.getByTestId('earth-return-hint')).toBeVisible();
  await expect(page.getByRole('button', { name: /只看/ })).toHaveCount(0);
  await expect(page.locator('.globe-hotspot[aria-label^="探索"]')).toHaveCount(19);

  await page.locator('button[aria-label="探索蓝鲸"]').dispatchEvent('click');
  await expect(page.getByRole('complementary', { name: '蓝鲸知识卡' })).toBeVisible();
  await page.getByTestId('scene-object-blue-whale').click();
  await page.getByTestId('scene-target-blue-whale').click();
  await expect(page.getByText(/蓝鲸张口向前游去/).first()).toBeVisible();
});

test('earth uses the cool space theme and country selection keeps an entry action', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    });

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel: () => undefined,
        getVoices: () => [{ lang: 'zh-CN', name: 'Chinese Mainland' }],
        speak: (utterance: SpeechSynthesisUtterance) => {
          (window as unknown as { __spokenCountry: string }).__spokenCountry = utterance.text;
        },
      },
    });

    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: class {
        text: string;
        lang = '';
        rate = 1;
        pitch = 1;
        volume = 1;
        voice: SpeechSynthesisVoice | null = null;

        constructor(text: string) {
          this.text = text;
        }
      },
    });
  });

  await page.goto('/');
  await enterEarth(page);

  await expect
    .poll(() => page.locator('.explorer-shell--earth').evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgb(7, 26, 32)');

  const france = page.getByRole('button', { name: '选择国家：法国', exact: true });
  await expect(france).toBeVisible();
  await france.focus();
  await page.keyboard.press('Enter');

  await expect(france).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('selected-country')).toContainText('法国');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __spokenCountry: string }).__spokenCountry))
    .toBe('法国');

  await expect(page.getByRole('combobox', { name: '选择国家或水体' })).toHaveCount(0);
  await page.getByRole('button', { name: '进入法国' }).click();
  await expect(page.getByText('法国内容正在准备中')).toBeVisible();
});

test('country and water picker is absent while source attribution remains conditional', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: true,
        atmosphere: true,
        clouds: true,
        currents: true,
        rivers: true,
        wind: false,
        cityLights: true,
      }),
    );
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    });
  });

  await page.goto('/');
  await enterEarth(page);

  const globe = page.getByTestId('earth-globe');
  await expect(page.getByRole('combobox', { name: '选择国家或水体' })).toHaveCount(0);
  await page.getByTestId('earth-science-sources-toggle').click();
  await expect(page.getByText('河流与湖泊 · HydroRIVERS / HydroLAKES · HydroSHEDS')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toHaveCount(0);

  await page.getByTestId('earth-layer-toggle-rivers').click();
  await expect(globe).toHaveAttribute('data-rivers', 'off');
  await expect(page.getByText('河流与湖泊 · HydroRIVERS / HydroLAKES · HydroSHEDS')).toHaveCount(0);
});

test('webgl country polygons are directly selectable on the globe', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'GPU-backed WebGL country picking is covered by local browser acceptance.');

  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await enterEarth(page);

  const canvas = page.locator('.earth-globe canvas');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  await page.waitForTimeout(1000);
  for (const [x, y] of [
    [0.6, 0.4],
    [0.57, 0.52],
    [0.64, 0.52],
  ]) {
    await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
    await page.waitForTimeout(100);
    if (await canvas.evaluate((element) => element.classList.contains('clickable'))) {
      await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
      break;
    }
  }
  await expect(page.getByTestId('selected-country')).toBeVisible();
  await expect(page.getByRole('button', { name: /^进入/ })).toBeVisible();
  await page.mouse.move(box.x + 12, box.y + 12);
  await page.waitForTimeout(100);
  expect(pageErrors).toEqual([]);
  await page.screenshot({
    path: 'output/playwright/screenshots/earth-country-selected.png',
    fullPage: true,
  });
});

test('webgl lakes take priority over countries and expose stable selection state', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'GPU-backed WebGL water picking is covered by local browser acceptance.');
  test.setTimeout(90_000);

  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: true,
        atmosphere: true,
        clouds: true,
        currents: true,
        rivers: true,
        wind: false,
        cityLights: true,
      }),
    );
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel: () => undefined,
        getVoices: () => [{ lang: 'zh-CN', name: 'Chinese Mainland' }],
        speak: (utterance: SpeechSynthesisUtterance) => {
          (window as unknown as { __spokenPlace: string }).__spokenPlace = utterance.text;
        },
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: class {
        text: string;
        lang = '';
        rate = 1;
        pitch = 1;
        volume = 1;
        voice: SpeechSynthesisVoice | null = null;

        constructor(text: string) {
          this.text = text;
        }
      },
    });
  });

  await page.goto('/');
  await enterEarth(page);

  const globe = page.getByTestId('earth-globe');
  const canvas = globe.locator('canvas');
  await expect(globe).toHaveAttribute('data-water-snap', '6');
  await selectCountryOnGlobe(page, globe, canvas, [
    [0.6, 0.4],
    [0.57, 0.52],
    [0.64, 0.52],
  ]);
  await expect(globe).not.toHaveAttribute('data-country-selected', '');

  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  let lakeClickPoint: { x: number; y: number; name: string; key: string } | null = null;
  outer: for (let y = 0.08; y <= 0.62; y += 0.008) {
    for (let x = 0.32; x <= 0.74; x += 0.008) {
      const px = box.x + box.width * x;
      const py = box.y + box.height * y;
      await page.mouse.move(px, py);
      await page.waitForTimeout(7);
      const waterKey = await globe.getAttribute('data-water-hovered');
      if (!waterKey?.startsWith('lake:')) continue;
      const topTag = await page.evaluate(({ px, py }) => document.elementFromPoint(px, py)?.tagName ?? null, {
        px,
        py,
      });
      if (topTag !== 'CANVAS') continue;
      lakeClickPoint = { x, y, key: waterKey, name: waterKey.slice('lake:'.length) };
      break outer;
    }
  }

  expect(lakeClickPoint).not.toBeNull();
  if (!lakeClickPoint) return;
  const px = box.x + box.width * lakeClickPoint.x;
  const py = box.y + box.height * lakeClickPoint.y;
  await expect(globe).toHaveAttribute('data-water-hover-rotation', 'paused');
  await page.mouse.click(px, py);
  await expect(globe).toHaveAttribute('data-water-selected', lakeClickPoint.key);
  await expect(globe).toHaveAttribute('data-country-selected', '');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __spokenPlace: string }).__spokenPlace))
    .toBe(lakeClickPoint.name);

  await page.mouse.move(box.x + 8, box.y + 8);
  await expect(globe).toHaveAttribute('data-water-hover-rotation', 'running');
  await expect(globe).toHaveAttribute('data-globe-auto-rotation', 'paused');

  await expect
    .poll(() =>
      page.evaluate((waterKey) => {
        let lakeState: { altitude?: number; materials: Array<{ color?: string; opacity?: number }> } = {
          materials: [],
        };
        const scene = (
          window as unknown as {
            scene?: {
              traverse: (
                callback: (object: {
                  __data?: { data?: { __waterId?: string } };
                  children?: Array<{
                    material?:
                      | { color?: { getHexString?: () => string }; opacity?: number }
                      | Array<{
                          color?: { getHexString?: () => string };
                          opacity?: number;
                        }>;
                  }>;
                }) => void,
              ) => void;
            };
          }
        ).scene;
        scene?.traverse((object) => {
          if (object.__data?.data?.__waterId !== waterKey) return;
          const materials = (object.children ?? []).flatMap((child) => {
            const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
            return childMaterials.flatMap((material) =>
              material?.color?.getHexString
                ? [{ color: material.color.getHexString(), opacity: material.opacity }]
                : [],
            );
          });
          lakeState = { altitude: object.__data.altitude, materials };
        });
        return lakeState;
      }, lakeClickPoint.key),
    )
    .toEqual({
      altitude: 0.006,
      materials: expect.arrayContaining([
        { color: '68f1f8', opacity: 0.84 },
        { color: 'dffbff', opacity: 1 },
      ]),
    });

  expect(pageErrors).toEqual([]);
});

test('webgl fat river lines snap over a selected country', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'GPU-backed Line2 picking is covered by local browser acceptance.');

  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({
        dayNight: true,
        atmosphere: true,
        clouds: true,
        currents: true,
        rivers: true,
        wind: false,
        cityLights: true,
      }),
    );
  });

  await page.goto('/');
  await enterEarth(page);

  const globe = page.getByTestId('earth-globe');
  const canvas = globe.locator('canvas');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX - 380, centerY, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await page.mouse.wheel(0, -500);
  await page.waitForTimeout(400);

  await selectCountryOnGlobe(page, globe, canvas, [
    [0.66, 0.3],
    [0.64, 0.32],
    [0.68, 0.28],
    [0.62, 0.35],
    [0.7, 0.25],
  ]);
  await expect(globe).not.toHaveAttribute('data-country-selected', '');

  let riverPoint: { px: number; py: number; key: string } | null = null;
  outer: for (const y of [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5]) {
    for (let x = 0.45; x <= 0.8; x += 0.004) {
      const px = box.x + box.width * x;
      const py = box.y + box.height * y;
      const topTag = await page.evaluate(({ px, py }) => document.elementFromPoint(px, py)?.tagName ?? null, {
        px,
        py,
      });
      if (topTag !== 'CANVAS') continue;
      await page.mouse.move(px, py);
      await page.waitForTimeout(10);
      const waterKey = await globe.getAttribute('data-water-hovered');
      if (
        waterKey === 'river:黄河' ||
        waterKey === 'river:长江' ||
        waterKey === 'river:湄公河' ||
        waterKey === 'river:布拉马普特拉河'
      ) {
        riverPoint = { px, py, key: waterKey };
        break outer;
      }
    }
  }

  expect(riverPoint).not.toBeNull();
  if (!riverPoint) return;
  for (const [offsetX, offsetY] of [
    [3, 0],
    [-3, 0],
    [0, 3],
    [0, -3],
  ]) {
    await page.mouse.move(riverPoint.px + offsetX, riverPoint.py + offsetY);
    await page.waitForTimeout(60);
    if ((await globe.getAttribute('data-water-hovered')) === riverPoint.key) {
      await page.mouse.click(riverPoint.px + offsetX, riverPoint.py + offsetY);
      break;
    }
  }

  await expect(globe).toHaveAttribute('data-water-selected', riverPoint.key);
  await expect(globe).toHaveAttribute('data-country-selected', '');
  await expect(globe).toHaveAttribute('data-water-hover-rotation', 'paused');
  expect(pageErrors).toEqual([]);
});
