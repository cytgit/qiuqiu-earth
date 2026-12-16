import { expect, test, type Page } from '@playwright/test';

async function enterEarth(page: Page) {
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await expect(page.getByText('现在探索')).toBeVisible();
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
  await expect(page.getByRole('navigation', { name: '地球探索主题' })).toBeVisible();

  await page.getByRole('button', { name: '返回太阳—地球—月球' }).click();
  await expect(page.getByRole('region', { name: '太阳—地球—月球三维场景' })).toBeVisible();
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
  await page.getByRole('button', { name: '回到地球' }).click();

  await page.getByRole('button', { name: '探索卫星：月球' }).click({ force: true });
  await expect(page.getByRole('complementary', { name: '月球知识卡' })).toBeVisible();
  await page.getByTestId('scene-object-moon').click();
  await page.locator('[data-scene-target="moon"]').click();
  await expect(page.getByText(/月球进入轨道/)).toBeVisible();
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
  await expect(page.getByRole('navigation', { name: '地球探索主题' })).toBeVisible();
  await expect(page.getByRole('button', { name: /只看/ })).toHaveCount(0);
  await expect(page.locator('button[aria-label^="探索"]')).toHaveCount(19);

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

  const picker = page.getByRole('combobox', { name: '选择国家' });
  await expect(picker.locator('option')).toHaveCount(178);
  await picker.selectOption({ label: '中国' });
  await expect(page.getByTestId('selected-country')).toContainText('中国');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __spokenCountry: string }).__spokenCountry))
    .toBe('中国');

  await page.getByRole('button', { name: '进入中国' }).click();
  await expect(page.getByText('中国内容正在准备中')).toBeVisible();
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
