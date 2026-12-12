import { expect, test } from '@playwright/test';

async function completeFirstGuide(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /帮我找非洲象/ }).click();
  await page.locator('button[aria-label="探索非洲象"]').dispatchEvent('click');
  await expect(page.getByRole('complementary', { name: '非洲象知识卡' })).toBeVisible();
}

test('first guide opens elephant, plays narration, and grants a stamp', async ({ page }) => {
  await page.goto('/');
  await completeFirstGuide(page);

  await page.getByRole('button', { name: '播放讲解' }).click();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const audio = document.querySelector('audio');
        return audio ? !audio.paused && audio.currentTime > 0 : false;
      }),
    )
    .toBe(true);

  await page.getByRole('button', { name: '小河', exact: true }).click();
  await expect(page.getByText(/找到大象脚印/)).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: '打开印章册' }).click();
  await expect(page.getByTestId('stamp-slot-african-elephant')).toHaveAttribute('data-discovered', 'true');
});

test('wrong answer gives gentle retry and sky mode opens', async ({ page }) => {
  await page.goto('/');
  await completeFirstGuide(page);
  await page.getByRole('button', { name: '云朵', exact: true }).click();
  await expect(page.getByText(/再找找看/)).toBeVisible();

  await page.getByRole('button', { name: '回到地球' }).click();
  await page.getByRole('button', { name: '只看天空' }).click();
  await expect(page.getByRole('heading', { name: '地球的好邻居' })).toBeVisible();
  await page.getByRole('button', { name: '探索月球' }).click();
  await expect(page.getByRole('complementary', { name: '月球知识卡' })).toBeVisible();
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
  await expect(page.getByRole('button', { name: '打开印章册' })).toBeVisible();
});
