import { describe, expect, it } from 'vitest';
import scienceLayersData from '../../../public/earth/science-layers.json';
import gfsWindSnapshotData from '../../../public/earth/gfs-wind-snapshot.json';
import oceanCurrentsData from '../../../public/earth/ocean-currents.json';
import visualWindData from '../../../public/earth/visual-wind-field.json';
import {
  advanceOceanCurrentParticle,
  advanceWindParticle,
  getEarthScienceAttributions,
  isOceanCurrentGridPointValid,
  isOceanCurrentSegmentValid,
  sampleOceanCurrentGrid,
  sampleWindGrid,
  type EarthScienceData,
  type EarthWindVectorGrid,
} from './earthScience';

const earthScienceData = {
  ...scienceLayersData,
  windSource: gfsWindSnapshotData,
  oceanCurrents: oceanCurrentsData,
  visualWind: visualWindData,
} as unknown as EarthScienceData;

describe('earth science attribution contract', () => {
  it('shows attribution only for enabled visible layers', () => {
    expect(
      getEarthScienceAttributions(earthScienceData, {
        clouds: false,
        currents: false,
        rivers: false,
        wind: false,
      }),
    ).toEqual([]);

    const defaultAttributions = getEarthScienceAttributions(earthScienceData, {
      clouds: true,
      currents: true,
      rivers: false,
      wind: false,
    });
    expect(defaultAttributions.map((item) => item.id)).toEqual(['currents', 'clouds']);
    expect(defaultAttributions[0].text).toBe('实际洋流 · GLORYS12V1 0.5° 2026-10');
    expect(defaultAttributions[0].link).toEqual({
      label: 'E.U. Copernicus Marine Service Information (CMEMS)',
      url: 'https://data.marine.copernicus.eu/product/GLOBAL_MULTIYEAR_PHY_001_030/description',
    });
    expect(defaultAttributions[1].link).toEqual({
      label: 'Solar System Scope · CC BY 4.0',
      url: 'https://www.solarsystemscope.com/textures/',
    });

    const allAttributions = getEarthScienceAttributions(earthScienceData, {
      clouds: true,
      currents: true,
      rivers: true,
      wind: true,
    });
    expect(allAttributions.map((item) => item.id)).toEqual(['currents', 'clouds', 'rivers', 'wind']);
    expect(allAttributions[2].text).toBe('河流与湖泊 · HydroRIVERS / HydroLAKES · HydroSHEDS');
    expect(allAttributions[2].link).toEqual({
      label: 'HydroSHEDS License',
      url: 'https://www.hydrosheds.org/page/license',
    });
    expect(allAttributions.at(-1)?.link).toEqual({
      label: 'Weather data by Open-Meteo.com',
      url: 'https://open-meteo.com/',
    });
  });
});

describe('CMEMS ocean-current snapshot contract', () => {
  it('ships a 0.5 degree GLORYS12V1 surface-current grid with licence metadata', () => {
    expect(oceanCurrentsData.product).toBe('GLOBAL_MULTIYEAR_PHY_001_030');
    expect(oceanCurrentsData.model).toBe('GLORYS12V1');
    expect(oceanCurrentsData.sampleDate).toBe('2026-10');
    expect(oceanCurrentsData.resolutionDegrees).toBe(0.5);
    expect(oceanCurrentsData.license).toContain('Copernicus Marine');
    expect(oceanCurrentsData.grid.nx).toBe(720);
    expect(oceanCurrentsData.grid.ny).toBe(340);
    expect(oceanCurrentsData.grid.lon0).toBe(-179.75);
    expect(oceanCurrentsData.grid.lat0).toBe(89.75);
    expect(oceanCurrentsData.grid.dx).toBe(0.5);
    expect(oceanCurrentsData.grid.dy).toBe(-0.5);
    expect(oceanCurrentsData.grid.scale).toBe(1000);
    expect(oceanCurrentsData.grid.fillValue).toBe(-32767);
    expect(oceanCurrentsData.grid.u).toHaveLength(720 * 340);
    expect(oceanCurrentsData.grid.v).toHaveLength(720 * 340);
    expect(oceanCurrentsData.stats.validCells).toBeGreaterThan(170_000);
    expect(oceanCurrentsData.stats.meanSpeed).toBeGreaterThan(0.1);
    expect(oceanCurrentsData.stats.maxSpeed).toBeGreaterThan(1);
  });

  it('advances only through valid U/V ocean cells and stops at the land mask', () => {
    const grid: EarthWindVectorGrid = {
      nx: 2,
      ny: 2,
      lon0: 0,
      lat0: 90,
      dx: 180,
      dy: -180,
      scale: 1000,
      fillValue: -32767,
      u: [1000, 1000, 1000, 1000],
      v: [0, 0, 0, 0],
    };

    const sample = sampleOceanCurrentGrid(grid, 45, 0);
    expect(sample.u).toBe(1);
    expect(sample.speed).toBe(1);

    const step = advanceOceanCurrentParticle({ lat: 0, lng: 0, age: 0, lifetime: 100, phase: 0 }, grid, 1, 18_000);
    expect(step.lng).toBeGreaterThan(0);

    grid.u[0] = -32767;
    expect(sampleOceanCurrentGrid(grid, 45, 0)).toEqual({ u: 0, v: 0, speed: 0 });
  });

  it('keeps land cells masked after latitude reorientation', () => {
    const grid = oceanCurrentsData.grid as EarthWindVectorGrid;
    expect(isOceanCurrentGridPointValid(grid, 22, 78)).toBe(false);
    expect(isOceanCurrentGridPointValid(grid, 15, 65)).toBe(true);
    expect(isOceanCurrentSegmentValid(grid, 15, 65, 22, 78)).toBe(false);
    expect(isOceanCurrentSegmentValid(grid, 10, 70, 15, 65)).toBe(true);
    expect(sampleOceanCurrentGrid(grid, 22, 78)).toEqual({ u: 0, v: 0, speed: 0 });
    expect(sampleOceanCurrentGrid(grid, 28, 77)).toEqual({ u: 0, v: 0, speed: 0 });
    expect(sampleOceanCurrentGrid(grid, 15, 65).speed).toBeGreaterThan(0);
    expect(sampleOceanCurrentGrid(grid, 15, 88).speed).toBeGreaterThan(0);
  });
});

describe('unified GFS wind snapshot contract', () => {
  it('stores 10m, 850, 700 and 500 hPa grids from one snapshot', () => {
    expect(gfsWindSnapshotData.version).toBe(1);
    expect(gfsWindSnapshotData.model).toBe('gfs_global');
    expect(gfsWindSnapshotData.sampleDate).toBe('2026-12-16T10:00');
    expect(gfsWindSnapshotData.license).toBe('CC BY 4.0');
    expect(gfsWindSnapshotData.licenseUrl).toBe('https://open-meteo.com/en/licence');
    expect(gfsWindSnapshotData.attributionUrl).toBe('https://open-meteo.com/');
    expect(gfsWindSnapshotData.surface10m.heightMeters).toBe(10);
    expect(gfsWindSnapshotData.levels.map((layer) => layer.levelHpa)).toEqual([850, 700, 500]);

    const grids = [gfsWindSnapshotData.surface10m.grid, ...gfsWindSnapshotData.levels.map((layer) => layer.grid)];
    for (const grid of grids) {
      expect(grid.nx).toBe(36);
      expect(grid.ny).toBe(18);
      expect(grid.lon0).toBe(-180);
      expect(grid.lat0).toBe(85);
      expect(grid.dx).toBe(10);
      expect(grid.dy).toBe(-10);
      expect(grid.u).toHaveLength(648);
      expect(grid.v).toHaveLength(648);
    }

    expect(gfsWindSnapshotData.surface10m.grid.u[0]).toBe(-282);
    expect(gfsWindSnapshotData.surface10m.grid.v[0]).toBe(-699);
    expect(gfsWindSnapshotData.levels[0].grid.u[0]).toBe(-1046);
    expect(gfsWindSnapshotData.levels[0].grid.v[0]).toBe(-653);
    expect(gfsWindSnapshotData.levels[1].grid.u[0]).toBe(-1018);
    expect(gfsWindSnapshotData.levels[1].grid.v[0]).toBe(-311);
    expect(gfsWindSnapshotData.levels[2].grid.u[0]).toBe(-1266);
    expect(gfsWindSnapshotData.levels[2].grid.v[0]).toBe(-269);
  });
});

describe('wind sampling contract', () => {
  it('ships a cloud-texture visual wind field with GFS fallback metadata', () => {
    expect(visualWindData.version).toBe(1);
    expect(visualWindData.source).toBe('qiuqiu-cloud-structure-tensor');
    expect(visualWindData.levelHpa).toBe(700);
    expect(visualWindData.sampleDate).toBe('2026-12-16T10:00');
    expect(visualWindData.grid.nx).toBe(144);
    expect(visualWindData.grid.ny).toBe(72);
    expect(visualWindData.grid.lon0).toBe(-180);
    expect(visualWindData.grid.lat0).toBe(87.5);
    expect(visualWindData.grid.dx).toBe(2.5);
    expect(visualWindData.grid.dy).toBe(-2.5);
    expect(visualWindData.grid.u).toHaveLength(144 * 72);
    expect(visualWindData.grid.v).toHaveLength(144 * 72);
    expect(visualWindData.grid.u[0]).toBe(-615);
    expect(visualWindData.grid.v[0]).toBe(26);
    expect(visualWindData.stats.meanCoherence).toBeGreaterThan(0);
  });

  it('retains the legacy streamline fixture independently from the particle grid', () => {
    const wind = scienceLayersData.wind;
    const grid = wind.grid;
    expect(scienceLayersData.version).toBe(5);
    expect('currents' in scienceLayersData).toBe(false);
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

  it('ships 30 downstream-verified HydroRIVERS main stems including the Yellow River', () => {
    const riverNames = [...new Set(scienceLayersData.rivers.paths.map((path) => path.name))];
    expect(scienceLayersData.rivers.source).toBe('HydroRIVERS v10 · HydroSHEDS');
    expect(scienceLayersData.rivers.featureClasses).toEqual(['River']);
    expect(scienceLayersData.rivers.selection).toBe('curated-30-main-stem-downstream-verified');
    expect(scienceLayersData.rivers.licenseUrl).toBe('https://www.hydrosheds.org/page/license');
    expect(riverNames).toHaveLength(30);
    expect(riverNames).toContain('黄河');
    expect(scienceLayersData.rivers.paths).toHaveLength(30);
    expect(scienceLayersData.rivers.paths.every((path) => path.points.length >= 2)).toBe(true);
    expect(scienceLayersData.rivers.paths.every((path) => path.points.every((point) => point[2] === 0.008))).toBe(true);
    expect(scienceLayersData.rivers.paths.every((path) => path.flowDirection === 'downstream')).toBe(true);
    expect(scienceLayersData.rivers.paths.every((path) => path.source === 'hydrorivers')).toBe(true);
    expect(scienceLayersData.rivers.paths.every((path) => (path.sourceReachCount ?? 0) > 0)).toBe(true);
    expect(scienceLayersData.rivers.paths.every((path) => Number.isInteger(path.flowBridgeCount))).toBe(true);
  });

  it('keeps representative river paths ordered from upstream toward their outlets', () => {
    const river = (name: string) => scienceLayersData.rivers.paths.find((path) => path.name === name)!;

    const nile = river('尼罗河');
    expect(nile.points.at(-1)![0]).toBeGreaterThan(nile.points[0][0]);
    expect(nile.points.at(-1)![0]).toBeGreaterThan(31);

    const amazon = river('亚马逊河');
    expect(amazon.points.at(-1)![1]).toBeGreaterThan(amazon.points[0][1]);

    const yangtze = river('长江');
    expect(yangtze.points.at(-1)![1]).toBeGreaterThan(yangtze.points[0][1]);

    const murray = river('墨累河');
    expect(murray.points.at(-1)![1]).toBeLessThan(murray.points[0][1]);
  });

  it('ships 24 HydroLAKES shoreline polygons', () => {
    expect(scienceLayersData.lakes.source).toBe('HydroLAKES v10 · HydroSHEDS');
    expect(scienceLayersData.lakes.paths).toHaveLength(24);
    expect(scienceLayersData.lakes.paths.every((path) => path.source === 'hydrolakes')).toBe(true);
    expect(scienceLayersData.lakes.paths.every((path) => path.points.length >= 4)).toBe(true);
    expect(scienceLayersData.lakes.paths.every((path) => path.points.every((point) => point[2] === 0.006))).toBe(true);
  });

  it('maps major river aliases without leaking same-name rivers from other regions', () => {
    const rangeFor = (name: string) => {
      const points = scienceLayersData.rivers.paths.filter((path) => path.name === name).flatMap((path) => path.points);
      return {
        minLat: Math.min(...points.map((point) => point[0])),
        maxLat: Math.max(...points.map((point) => point[0])),
        minLng: Math.min(...points.map((point) => point[1])),
        maxLng: Math.max(...points.map((point) => point[1])),
      };
    };

    const nile = rangeFor('尼罗河');
    expect(nile.minLat).toBeLessThan(12);
    expect(nile.maxLat).toBeGreaterThan(31);
    expect(rangeFor('长江').maxLat).toBeGreaterThan(34);
    expect(rangeFor('叶尼塞河').minLat).toBeLessThan(52);
    expect(rangeFor('莱茵河').minLat).toBeLessThan(47);

    const colorado = rangeFor('科罗拉多河');
    expect(colorado.minLat).toBeGreaterThan(30);
    expect(colorado.maxLat).toBeLessThan(45);
    expect(colorado.minLng).toBeGreaterThan(-120);
    expect(colorado.maxLng).toBeLessThan(-105);

    const negro = rangeFor('内格罗河');
    expect(negro.minLat).toBeGreaterThan(-5);
    expect(negro.maxLat).toBeLessThan(5);
    expect(negro.minLng).toBeGreaterThan(-72);
    expect(negro.maxLng).toBeLessThan(-55);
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

  it('keeps the existing wind streamlines as a separate visual backdrop', () => {
    expect(scienceLayersData.wind.paths).toHaveLength(154);
    expect(scienceLayersData.wind.paths.every((path) => path.points.length >= 8)).toBe(true);
  });
});
