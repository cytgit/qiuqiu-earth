import { describe, expect, it } from 'vitest';
import scienceLayersData from '../../../public/earth/science-layers.json';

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

  it('keeps existing wind streamlines during the data-layer migration', () => {
    expect(scienceLayersData.wind.paths).toHaveLength(154);
    expect(scienceLayersData.wind.paths.every((path) => path.points.length >= 8)).toBe(true);
  });
});
