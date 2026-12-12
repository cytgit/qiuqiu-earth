import { writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';
import world from 'world-atlas/countries-110m.json' with { type: 'json' };

const width = 2048;
const height = 1024;
const countries = feature(world, world.objects.countries);
const sphere = { type: 'Sphere' };
const projection = geoEquirectangular().fitSize([width, height], sphere);
const path = geoPath(projection);

const land = countries.features.map((country) => {
  const d = path(country);
  return d ? `<path d="${d}" fill="url(#landGradient)" stroke="#3E665D" stroke-width="0.7"/>` : '';
}).join('');
const coast = path(countries) ?? '';
const graticule = path({
  type: 'MultiLineString',
  coordinates: [
    ...Array.from({ length: 11 }, (_, i) => [[-180, -90 + i * 18], [180, -90 + i * 18]]),
    ...Array.from({ length: 19 }, (_, i) => [[-180 + i * 20, -90], [-180 + i * 20, 90]]),
  ],
});

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="oceanGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#174D5C"/>
      <stop offset="0.5" stop-color="#0D5365"/>
      <stop offset="1" stop-color="#123F52"/>
    </linearGradient>
    <linearGradient id="landGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C7C8A6"/>
      <stop offset="0.18" stop-color="#8EA77A"/>
      <stop offset="0.48" stop-color="#6E916B"/>
      <stop offset="0.72" stop-color="#9B9D66"/>
      <stop offset="1" stop-color="#D4D2B8"/>
    </linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#oceanGradient)"/>
  <path d="${path(sphere) || ''}" fill="url(#oceanGradient)" stroke="none"/>
  <g opacity="0.82">${land}</g>
  <path d="${graticule || ''}" fill="none" stroke="#A9D2CF" stroke-width="0.35" opacity="0.12"/>
  <ellipse cx="${width / 2}" cy="18" rx="${width / 2}" ry="86" fill="#F2F4EC" opacity="0.78" filter="url(#soft)"/>
  <ellipse cx="${width / 2}" cy="${height - 18}" rx="${width / 2}" ry="96" fill="#F4F5ED" opacity="0.88" filter="url(#soft)"/>
  <path d="${coast}" fill="none" stroke="#335D55" stroke-width="1.05" opacity="0.7"/>
</svg>`;
writeFileSync('/private/tmp/earth-equirectangular.svg', svg);
console.log('earth svg written', svg.length);
