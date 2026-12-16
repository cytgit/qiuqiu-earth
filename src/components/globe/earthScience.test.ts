import { describe, expect, it } from 'vitest';
import scienceLayersData from '../../../public/earth/science-layers.json';
import cloudWindData from '../../../public/earth/cloud-wind.json';
import { advanceWindParticle, sampleWindGrid, type EarthWindVectorGrid } from './earthScience';

describe('cloud-height wind grid contract', () => {
  it('stores 850, 700 and 500 hPa grids with license metadata', () => {
    expect(cloudWindData.version).toBe(1);
    expect(cloudWindData.model).toBe('gfs_global');
    expect(cloudWindData.sampleDate).toBe('2026-12-16T09:15');
    expect(cloudWindData.license).toBe('CC BY 4.0');
    expect(cloudWindData.attributionUrl).toBe('https://open-meteo.com/');
    expect(cloudWindData.levels.map((layer) => layer.levelHpa)).toEqual([850, 700, 500]);

    for (const layer of cloudWindData.levels) {
      expect(layer.grid.nx).toBe(36);
      expect(layer.grid.ny).toBe(18);
      expect(layer.grid.lon0).toBe(-180);
      expect(layer.grid.lat0).toBe(85);
      expect(layer.grid.dx).toBe(10);
      expect(layer.grid.dy).toBe(-10);
      expect(layer.grid.u).toHaveLength(648);
      expect(layer.grid.v).toHaveLength(648);
    }
    expect(cloudWindData.levels[0].grid.u[0]).toBe(-1003);
    expect(cloudWindData.levels[0].grid.v[0]).toBe(-603);
  });
});

describe('GFS wind vector grid contract', () => {
  it('retains the complete 360 x 181 GFS vector grid', () => {
    const wind = scienceLayersData.wind;
    const grid = wind.grid;
    expect(scienceLayersData.version).toBe(2);
    const expectedPoints = grid.nx * grid.ny;

    expect(wind.sampleDate).toBe('2014-01-31');
    expect(grid.nx).toBe(360);
    expect(grid.ny).toBe(181);
    expect(grid.lon0).toBe(0);
    expect(grid.lat0).toBe(90);
    expect(grid.dx).toBe(1);
    expect(grid.dy).toBe(-1);
    expect(grid.scale).toBe(100);
    expect(grid.u).toHaveLength(expectedPoints);
    expect(grid.v).toHaveLength(expectedPoints);
    expect(grid.u[0]).toBe(-476);
    expect(grid.v[0]).toBe(75);
    expect(grid.u.every(Number.isInteger)).toBe(true);
    expect(grid.v.every(Number.isInteger)).toBe(true);
  });

  it('bilinearly samples the grid and wraps longitude at the seam', () => {
    const grid = scienceLayersData.wind.grid;
    expect(sampleWindGrid(grid, 90, 0)).toEqual({
      u: -4.76,
      v: 0.75,
      speed: expect.closeTo(Math.hypot(-4.76, 0.75), 5),
    });

    const seam = sampleWindGrid(grid, 90, -0.5);
    expect(seam.u).toBeCloseTo((grid.u[359] + grid.u[0]) / 2 / grid.scale, 6);
    expect(seam.v).toBeCloseTo((grid.v[359] + grid.v[0]) / 2 / grid.scale, 6);
  });

  it('moves particles from U/V direction and speed rather than random velocity', () => {
    const constantGrid: EarthWindVectorGrid = {
      nx: 2,
      ny: 2,
      lon0: 0,
      lat0: 90,
      dx: 180,
      dy: -180,
      scale: 100,
      u: [1000, 1000, 1000, 1000],
      v: [0, 0, 0, 0],
    };
    const step = advanceWindParticle({ lat: 0, lng: 0, age: 0, lifetime: 100, phase: 0 }, constantGrid, 1);

    expect(step.u).toBe(10);
    expect(step.v).toBe(0);
    expect(step.speed).toBe(10);
    expect(step.lat).toBe(0);
    expect(step.lng).toBeCloseTo(0.971, 2);
  });

  it('keeps existing wind streamlines during the data-layer migration', () => {
    expect(scienceLayersData.wind.paths).toHaveLength(154);
    expect(scienceLayersData.wind.paths.every((path) => path.points.length >= 8)).toBe(true);
  });
});
