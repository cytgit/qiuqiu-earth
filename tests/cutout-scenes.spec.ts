import { expect, test } from '@playwright/test';

test('completed photo diorama keeps the full-color photographic patch and removes the gap', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await expect(page.getByText('现在探索')).toBeVisible();

  await page.locator('button[aria-label="探索蓝鲸"]').dispatchEvent('click');
  await expect(page.getByRole('complementary', { name: '蓝鲸知识卡' })).toBeVisible();
  await page.getByTestId('scene-object-blue-whale').click();
  await page.getByTestId('scene-target-blue-whale').click();

  await expect(page.getByText(/蓝鲸张口向前游去/).first()).toBeVisible();
  await expect(page.getByTestId('scene-target-blue-whale')).toHaveCount(0);
  await expect(page.getByTestId('scene-placed-blue-whale')).toBeVisible();
});
