import { expect, test, type Locator, type Page } from '@playwright/test';

async function dragTo(page: Page, from: Locator, to: Locator) {
  await to.scrollIntoViewIfNeeded();
  await page.waitForTimeout(120);
  const fromBox = await from.boundingBox();
  const toBox = await to.boundingBox();
  expect(fromBox).not.toBeNull();
  expect(toBox).not.toBeNull();
  if (!fromBox || !toBox) return;

  await page.mouse.move(fromBox.x + fromBox.width / 2, fromBox.y + fromBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(toBox.x + toBox.width / 2, toBox.y + toBox.height / 2, { steps: 14 });
  await page.mouse.up();
}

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
  await dragTo(
    page,
    page.getByTestId('drag-object-african-elephant'),
    page.getByTestId('drop-target-african-elephant'),
  );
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
  await expect(page.getByText(/大象喝到水啦/)).toBeVisible();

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

  await page.getByTestId('drop-target-african-elephant').click();
  await expect(page.getByText(/再试一次/)).toBeVisible();
  await expect(page.getByTestId('drop-target-african-elephant')).toBeVisible();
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
  await dragTo(page, page.getByTestId('drag-object-moon'), page.getByTestId('drop-target-moon'));
  await expect(page.getByText(/夜空亮起来了/)).toBeVisible();
  await page.getByRole('button', { name: '打开印章册' }).click();
  await expect(page.getByTestId('stamp-slot-moon')).toHaveAttribute('data-discovered', 'true');
});

test('parent gate only opens after a two second hold', async ({ page }) => {
  await page.goto('/');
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
  await page.waitForTimeout(2100);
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
