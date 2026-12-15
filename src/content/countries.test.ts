import countriesTopology from 'world-atlas/countries-110m.json';
import { describe, expect, it } from 'vitest';
import {
  countries,
  countryNameZhByAtlasName,
  getCountryForPolygon,
} from './countries';

describe('country atlas data', () => {
  it('provides a Chinese label for every country polygon', () => {
    const atlasNames = countriesTopology.objects.countries.geometries.map(
      (country) => country.properties.name as string,
    );

    expect(countries).toHaveLength(atlasNames.length);
    expect(new Set(countries.map((country) => country.id)).size).toBe(countries.length);

    for (const atlasName of atlasNames) {
      expect(countryNameZhByAtlasName[atlasName], `${atlasName} should have a Chinese label`).toBeTruthy();
    }
  });

  it('maps every polygon back to its selectable country record', () => {
    const china = countries.find((country) => country.atlasName === 'China');

    expect(china?.name).toBe('中国');
    expect(getCountryForPolygon(china!.polygon)).toBe(china);
    expect(getCountryForPolygon({ ...china!.polygon, properties: { ...china!.polygon.properties } })).toBe(china);
    expect(getCountryForPolygon({})).toBeUndefined();
    expect(getCountryForPolygon(null)).toBeUndefined();
  });
});
