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
  const cloudObservation = page.waitForResponse(
    (response) => response.url().endsWith('/earth/cloud-observation.json') && response.status() === 200,
  );
  await enterEarth(page);
  await scienceData;
  await cloudObservation;

  const globe = page.getByTestId('earth-globe');
  await expect(globe).toHaveAttribute('data-day-night', 'on');
  await expect(globe).toHaveAttribute('data-atmosphere', 'on');
  await expect(globe).toHaveAttribute('data-clouds', 'on');
  await expect(globe).toHaveAttribute('data-cloud-render', 'single-layer');
  await expect(globe).toHaveAttribute('data-cloud-content', 'nasa-gibs-modis-aqua');
  await expect(globe).toHaveAttribute('data-cloud-observation-range', '2026-12-15/2026-12-17');
  await expect(globe).toHaveAttribute('data-cloud-observation-coverage', '0.9980');
  await expect(globe).toHaveAttribute('data-cloud-height-coverage', '0.9552');
  await expect(globe).toHaveAttribute('data-cloud-texture-channels', 'fraction,height');
  await expect(globe).toHaveAttribute('data-cloud-seam-feather', 'radius-2');
  await expect(globe).toHaveAttribute('data-cloud-sampling', 'single');
  await expect(globe).toHaveAttribute('data-polar-cloud-fade', 'on');
  await expect(globe).toHaveAttribute('data-cloud-wind', '700hPa');
  await expect.poll(async () => globe.getAttribute('data-cloud-wind-date')).not.toBe('unavailable');
  await expect(page.getByRole('link', { name: 'NASA EOSDIS GIBS / MODIS Aqua' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toBeVisible();
  await expect(globe).toHaveAttribute('data-currents', 'on');
  await expect(globe).toHaveAttribute('data-rivers', 'off');
  await expect(globe).toHaveAttribute('data-wind', 'off');
  await expect(globe).toHaveAttribute('data-city-lights', 'on');

  await page.getByTestId('earth-layer-toggle-rivers').click();
  await page.getByTestId('earth-layer-toggle-wind').click();
  await page.getByTestId('earth-layer-toggle-cityLights').click();
  await page.getByTestId('earth-layer-toggle-dayNight').click();
  await expect(globe).toHaveAttribute('data-rivers', 'on');
  await expect(globe).toHaveAttribute('data-wind', 'on');
  await expect(globe).toHaveAttribute('data-wind-render', 'vector-grid');
  await expect(globe).toHaveAttribute('data-wind-background-lines', 'hidden');
  await expect(globe).toHaveAttribute('data-wind-level', '700hPa');
  await expect(globe).toHaveAttribute('data-wind-source-date', '2026-12-16T10:00');
  await expect(globe).toHaveAttribute('data-wind-grid', '36x18');
  await expect(globe).toHaveAttribute('data-wind-motion', 'vector-advection');
  await expect(page.getByText(/云雾同层 700hPa/)).toBeVisible();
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

test('falls back to the bundled cloud texture when observation metadata is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
      if (url.endsWith('/earth/cloud-observation.json')) {
        return Promise.resolve(new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } }));
      }
      return nativeFetch(input, init);
    };
  });
  await page.goto('/');
  await enterEarth(page);

  const globe = page.getByTestId('earth-globe');
  await expect(globe).toHaveAttribute('data-cloud-content', 'bundled-fallback');
  await expect(globe).toHaveAttribute('data-cloud-observation-range', 'unavailable');
  await expect(page.getByText('本地备用云图')).toBeVisible();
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
  await expect(globe).toHaveAttribute('data-city-light-motion', 'breathing');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await enterEarth(page);
  await expect(page.getByTestId('earth-globe')).toHaveAttribute('data-city-light-motion', 'static');
});
