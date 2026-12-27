import { expect, test, type Page } from '@playwright/test';

async function enterEarth(page: Page) {
  const skip = page.getByRole('button', { name: '跳过引导' });
  if (await skip.isVisible()) await skip.click();
  await page.getByRole('button', { name: '进入家园：地球' }).click({ force: true });
  await page.getByTestId('earth-layer-dock').waitFor();
}

test('science layers load locally, toggle, and persist between visits', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'Full WebGL layer persistence is covered by local browser acceptance.');

  await page.goto('/');
  const scienceData = page.waitForResponse(
    (response) => response.url().endsWith('/earth/science-layers.json') && response.status() === 200,
  );
  await enterEarth(page);
  await scienceData;

  const globe = page.getByTestId('earth-globe');
  await expect(globe).toHaveAttribute('data-day-night', 'on');
  await expect(globe).toHaveAttribute('data-day-night-cycle', '50s');
  await expect(globe).toHaveAttribute('data-day-night-motion', 'simulated');
  await expect(globe).toHaveAttribute('data-atmosphere', 'on');
  await expect(globe).toHaveAttribute('data-clouds', 'on');
  await expect(globe).toHaveAttribute('data-cloud-render', 'single-layer');
  await expect(globe).toHaveAttribute('data-cloud-content', 'bundled-static');
  await expect(globe).toHaveAttribute('data-cloud-motion', 'globe-rotation');
  await expect(page.getByRole('link', { name: 'Solar System Scope · CC BY 4.0' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toHaveCount(0);
  await expect(globe).toHaveAttribute('data-currents', 'on');
  await expect(globe).toHaveAttribute('data-currents-render', 'cmems-vector-field');
  await expect(globe).toHaveAttribute('data-currents-source', 'GLORYS12V1');
  await expect(globe).toHaveAttribute('data-currents-grid', '0.5deg');
  await expect(globe).toHaveAttribute('data-currents-source-date', '2026-10');
  await expect(globe).toHaveAttribute('data-current-path-visual', 'selection-only');
  await expect(globe).toHaveAttribute('data-current-path-count', '12');
  await expect(page.getByRole('link', { name: 'E.U. Copernicus Marine Service Information (CMEMS)' })).toBeVisible();
  await expect(globe).toHaveAttribute('data-rivers', 'off');
  await expect(globe).toHaveAttribute('data-wind', 'off');
  await expect(globe).toHaveAttribute('data-city-lights', 'on');

  await page.getByTestId('earth-layer-toggle-rivers').click();
  await page.getByTestId('earth-layer-toggle-wind').click();
  await page.getByTestId('earth-layer-toggle-cityLights').click();
  await page.getByTestId('earth-layer-toggle-dayNight').click();
  await expect(globe).toHaveAttribute('data-rivers', 'on');
  await expect(globe).toHaveAttribute('data-river-width', '0.87');
  await expect(globe).toHaveAttribute('data-river-glow-width', '1.82');
  await expect(globe).toHaveAttribute('data-wind', 'on');
  await expect(globe).toHaveAttribute('data-wind-render', 'trail-vector-field');
  await expect(globe).toHaveAttribute('data-wind-background-lines', 'hidden');
  await expect(globe).toHaveAttribute('data-wind-level', '10m');
  await expect(globe).toHaveAttribute('data-wind-source', 'gfs-10m');
  await expect(globe).toHaveAttribute('data-wind-source-date', '2026-12-16T10:00');
  await expect(globe).toHaveAttribute('data-wind-grid', '36x18');
  await expect(globe).toHaveAttribute('data-wind-motion', 'vector-advection');
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toBeVisible();
  await expect(page.getByText('河流与湖泊 · HydroRIVERS / HydroLAKES · HydroSHEDS')).toBeVisible();
  await expect(globe).toHaveAttribute('data-city-lights', 'off');
  await expect(globe).toHaveAttribute('data-day-night', 'off');
  await expect(page.getByTestId('earth-layer-toggle-cityLights')).toBeDisabled();

  await page.reload();
  await enterEarth(page);
  const restoredGlobe = page.getByTestId('earth-globe');
  await expect(restoredGlobe).toHaveAttribute('data-rivers', 'on');
  await expect(restoredGlobe).toHaveAttribute('data-wind', 'on');
  await expect(restoredGlobe).toHaveAttribute('data-city-lights', 'off');
  await expect(restoredGlobe).toHaveAttribute('data-day-night', 'off');

  await page.getByTestId('earth-layer-toggle-dayNight').click();
  await expect(restoredGlobe).toHaveAttribute('data-day-night', 'on');
  await expect(page.getByTestId('earth-layer-toggle-cityLights')).toBeEnabled();
});

test('layer controls stay usable without horizontal page overflow on portrait', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/');
  await enterEarth(page);

  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);

  await expect(page.getByRole('switch', { name: '大气层图层' })).toBeVisible();
  await expect(page.getByRole('switch', { name: '城市灯光图层' })).toBeVisible();
  await page.getByTestId('earth-layer-toggle-clouds').click();
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-clouds', 'off');
});

test('city lights breathe slowly and stay static when reduced motion is requested', async ({ page }) => {
  await page.goto('/');
  await enterEarth(page);
  const globe = page.getByTestId('earth-globe');
  await expect(globe).toHaveAttribute('data-day-night-cycle', '50s');
  await expect(globe).toHaveAttribute('data-day-night-motion', 'simulated');
  await expect(globe).toHaveAttribute('data-city-light-motion', 'breathing');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await enterEarth(page);
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-day-night-motion', 'static');
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-city-light-motion', 'static');
});

test('legacy ocean-current paths remain interactive without visible default lines', async ({ page }) => {
  test.skip(Boolean(process.env.CI), 'WebGL path raycasting is covered by local browser acceptance.');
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
  await expect(globe).toHaveAttribute('data-current-path-visual', 'selection-only');
  await expect(globe).toHaveAttribute('data-current-path-count', '12');
  await page.waitForTimeout(600);

  let hovered: string | null = null;
  let hoverPoint: { x: number; y: number } | null = null;
  for (let y = 160; y <= 300 && !hovered; y += 8) {
    for (let x = 650; x <= 850; x += 8) {
      await page.mouse.move(x, y);
      hovered = await globe.getAttribute('data-water-hovered');
      if (hovered) {
        hoverPoint = { x, y };
        break;
      }
    }
  }
  expect(hovered).toMatch(/^current:/);
  expect(hoverPoint).not.toBeNull();

  await page.mouse.click(hoverPoint!.x, hoverPoint!.y);
  await expect(globe).toHaveAttribute('data-water-selected', hovered!);

  await page.mouse.click(590, 410);
  await expect(globe).toHaveAttribute('data-water-selected', '');
});
