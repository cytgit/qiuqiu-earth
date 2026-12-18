import { describe, expect, it } from 'vitest';
import cloudObservationData from '../../../public/earth/cloud-observation.json';
import { parseEarthCloudObservation } from './earthCloudObservation';

describe('NASA cloud observation metadata', () => {
  it('describes the three-day MODIS Aqua composite', () => {
    const observation = parseEarthCloudObservation(cloudObservationData);

    expect(observation.version).toBe(3);
    expect(observation.source).toBe('NASA EOSDIS GIBS');
    expect(observation.product).toBe('MODIS_Aqua_Cloud_Fraction_Day + MODIS_Aqua_Cloud_Top_Height_Day');
    expect(observation.cloudFractionProduct).toBe('MODIS_Aqua_Cloud_Fraction_Day');
    expect(observation.cloudTopHeightProduct).toBe('MODIS_Aqua_Cloud_Top_Height_Day');
    expect(observation.primaryDate).toBe('2026-12-16');
    expect(observation.observationDates).toEqual(['2026-12-16', '2026-12-15', '2026-12-14']);
    expect(observation.dateRange).toBe('2026-12-14/2026-12-16');
    expect(observation.compositeDays).toBe(3);
    expect(observation.coverage).toBeGreaterThanOrEqual(0.98);
    expect(observation.cloudTopHeightCoverage).toBeGreaterThanOrEqual(0.95);
    expect(observation.textureUrl).toBe('/textures/earth-clouds-topography.png');
    expect(observation.width).toBe(1536);
    expect(observation.height).toBe(768);
    expect(observation.cloudTopHeightRangeMeters).toEqual([0, 12000]);
    expect(observation.channels).toEqual({
      r: 'cloud-fraction',
      g: 'cloud-top-height',
      b: 'cloud-top-height-relief',
    });
    expect(observation.reliefFilter).toBe('radius-4-local-contrast');
    expect(observation.licenseUrl).toBe('https://www.nasa.gov/nasa-brand-center/images-and-media/');
  });

  it('rejects incomplete or unsupported metadata', () => {
    expect(() =>
      parseEarthCloudObservation({
        ...cloudObservationData,
        cloudTopHeightCoverage: 0.4,
      }),
    ).toThrow('cloud-top-height coverage is too low');

    expect(() =>
      parseEarthCloudObservation({
        ...cloudObservationData,
        compositeMode: 'average',
      }),
    ).toThrow('composite mode is unsupported');

    expect(() =>
      parseEarthCloudObservation({
        ...cloudObservationData,
        attributionUrl: 'javascript:alert(1)',
      }),
    ).toThrow('attributionUrl is invalid');
  });
});
