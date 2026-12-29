import { afterEach, describe, expect, it } from 'vitest';
import { defaultEarthLayerState, readEarthLayerState, toggleEarthLayer, writeEarthLayerState } from './earthLayers';

describe('earth science layer preferences', () => {
  afterEach(() => window.localStorage.clear());

  it('uses day-night, atmosphere, clouds, currents and city lights by default', () => {
    expect(readEarthLayerState()).toEqual(defaultEarthLayerState);
  });

  it('migrates v1 preferences and restores missing values to defaults', () => {
    window.localStorage.setItem('earth-spin:science-layers:v1', JSON.stringify({ rivers: true, wind: true }));
    expect(readEarthLayerState()).toMatchObject({
      dayNight: true,
      atmosphere: true,
      clouds: true,
      currents: true,
      rivers: true,
      wind: true,
      cityLights: true,
    });
  });

  it('toggles only the requested layer and survives malformed storage', () => {
    window.localStorage.setItem('earth-spin:science-layers:v2', '{bad json');
    expect(readEarthLayerState()).toEqual(defaultEarthLayerState);

    const next = toggleEarthLayer(defaultEarthLayerState, 'clouds');
    expect(next.clouds).toBe(false);
    expect(next.atmosphere).toBe(true);

    writeEarthLayerState(next);
    expect(readEarthLayerState().clouds).toBe(false);
  });

  it('keeps atmosphere enabled even when old storage tries to disable it', () => {
    window.localStorage.setItem(
      'earth-spin:science-layers:v2',
      JSON.stringify({ ...defaultEarthLayerState, atmosphere: false }),
    );

    expect(readEarthLayerState().atmosphere).toBe(true);
    expect(toggleEarthLayer(defaultEarthLayerState, 'atmosphere').atmosphere).toBe(true);
  });
});
