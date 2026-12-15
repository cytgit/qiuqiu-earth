import { writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoContains, geoEquirectangular, geoPath } from 'd3-geo';
import world from 'world-atlas/countries-110m.json' with { type: 'json' };

const width = 2048;
const height = 1024;
const countries = feature(world, world.objects.countries);
const sphere = { type: 'Sphere' };
const projection = geoEquirectangular().fitSize([width, height], sphere);
const path = geoPath(projection);

const land = countries.features
  .map((country) => {
    const d = path(country);
    return d ? `<path d="${d}" fill="url(#landGradient)" stroke="#3E665D" stroke-width="0.7"/>` : '';
  })
  .join('');
const coast = path(countries) ?? '';
const graticule = path({
  type: 'MultiLineString',
  coordinates: [
    ...Array.from({ length: 11 }, (_, i) => [
      [-180, -90 + i * 18],
      [180, -90 + i * 18],
    ]),
    ...Array.from({ length: 19 }, (_, i) => [
      [-180 + i * 20, -90],
      [-180 + i * 20, 90],
    ]),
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

const nightProjection = geoEquirectangular().fitSize([width, height], sphere);
const nightPath = geoPath(nightProjection);
const nightLand = countries.features
  .map((country) => {
    const d = nightPath(country);
    return d ? `<path d="${d}" fill="#081820" stroke="#18343b" stroke-width="0.8"/>` : '';
  })
  .join('');

const cityClusters = [
  [116.4, 39.9],
  [121.5, 31.2],
  [113.3, 23.1],
  [139.7, 35.7],
  [127.0, 37.6],
  [77.2, 28.6],
  [72.9, 19.1],
  [100.5, 13.8],
  [106.8, -6.2],
  [121.0, 14.6],
  [-0.1, 51.5],
  [2.35, 48.9],
  [13.4, 52.5],
  [37.6, 55.8],
  [29.0, 41.0],
  [31.2, 30.0],
  [3.4, 6.5],
  [36.8, -1.3],
  [28.0, -26.2],
  [-74.0, 40.7],
  [-118.2, 34.1],
  [-99.1, 19.4],
  [-46.6, -23.5],
  [-58.4, -34.6],
  [-77.0, -12.0],
  [55.3, 25.2],
  [46.7, 24.7],
  [51.4, 35.7],
  [151.2, -33.9],
  [145.0, -37.8],
  [101.7, 3.1],
  [103.8, 1.35],
];
let lights = '';
let seed = 20261212;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
for (const [lon, lat] of cityClusters) {
  const count = 18 + Math.floor(random() * 24);
  for (let index = 0; index < count; index += 1) {
    const offsetLon = (random() - 0.5) * (1.2 + random() * 4.5);
    const offsetLat = (random() - 0.5) * (0.8 + random() * 3.4);
    const point = [lon + offsetLon, lat + offsetLat];
    if (!geoContains(countries, point)) continue;
    const projected = nightProjection(point);
    if (!projected) continue;
    const radius = 0.7 + random() * 1.8;
    lights += `<circle cx="${projected[0].toFixed(1)}" cy="${projected[1].toFixed(1)}" r="${radius.toFixed(2)}" fill="#F6C86A" opacity="${(0.38 + random() * 0.55).toFixed(2)}"/>`;
  }
}
for (let index = 0; index < 450; index += 1) {
  const point = [-180 + random() * 360, -58 + random() * 116];
  if (!geoContains(countries, point)) continue;
  const projected = nightProjection(point);
  if (!projected) continue;
  lights += `<circle cx="${projected[0].toFixed(1)}" cy="${projected[1].toFixed(1)}" r="${(0.35 + random() * 0.95).toFixed(2)}" fill="#E6B45C" opacity="${(0.14 + random() * 0.3).toFixed(2)}"/>`;
}
const nightSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#02080E"/>
  <path d="${nightPath(sphere) || ''}" fill="#02080E" stroke="none"/>
  <g opacity="0.95">${nightLand}</g>
  <g>${lights}</g>
  <ellipse cx="${width / 2}" cy="18" rx="${width / 2}" ry="88" fill="#081820" opacity="0.92"/>
  <ellipse cx="${width / 2}" cy="${height - 18}" rx="${width / 2}" ry="96" fill="#081820" opacity="0.95"/>
</svg>`;
writeFileSync('/private/tmp/earth-night-equirectangular.svg', nightSvg);
console.log('earth night svg written', nightSvg.length);
