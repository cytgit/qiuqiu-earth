import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SOURCE_PATH = path.join(ROOT, 'public/earth/science-layers.json');
const SELECTION_PATH = path.join(ROOT, 'scripts/hydrography/selection.json');
const OUTPUT_PATH = path.join(ROOT, 'public/earth/science-layers.json');
const CACHE_DIR = path.join(ROOT, '.cache/hydrography');
const REPORT_PATH = path.join(ROOT, 'docs/delivery/hydrorivers-hydrolakes-migration-report.json');

const RIVER_SERVICE = 'https://maps.fsc.org/server/rest/services/hosted/Optimized_Hyrdo/FeatureServer/0/query';
const LAKE_SERVICE =
  'https://services5.arcgis.com/caWDr9qv9f34KIAZ/arcgis/rest/services/HydroLAKES_Polygons/FeatureServer/0/query';

const RIVER_BUFFER_KM = 12;
const RIVER_FALLBACK_BUFFER_KM = 25;
const RIVER_MIN_ORDER = 4;
const RIVER_SELECT_MIN_ORDER = 4;
const RIVER_SELECT_MAX_DISTANCE_KM = 12;
const RIVER_ALTITUDE = 0.008;
const LAKE_ALTITUDE = 0.006;
const REQUEST_CONCURRENCY = 4;
const RIVER_FIELDS = [
  'hyriv_id',
  'next_down',
  'main_riv',
  'length_km',
  'dist_dn_km',
  'dist_up_km',
  'dis_av_cms',
  'ord_stra',
  'ord_clas',
  'ord_flow',
  'endorheic',
].join(',');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mercator(lat, lng) {
  const x = (lng * 20_037_508.34) / 180;
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const y = (Math.log(Math.tan(((90 + clampedLat) * Math.PI) / 360)) * 20_037_508.34) / Math.PI;
  return [x, y];
}

function distanceKm(a, b) {
  const radians = Math.PI / 180;
  const lat1 = a[0] * radians;
  const lat2 = b[0] * radians;
  const deltaLat = (b[0] - a[0]) * radians;
  const deltaLng = (b[1] - a[1]) * radians;
  const haversine = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return 12_742 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function pointSegmentDistanceKm(point, start, end) {
  const scale = Math.cos((((point[0] + start[0] + end[0]) / 3) * Math.PI) / 180);
  const px = point[1] * scale;
  const py = point[0];
  const ax = start[1] * scale;
  const ay = start[0];
  const bx = end[1] * scale;
  const by = end[0];
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared)) : 0;
  return distanceKm(point, [ay + dy * t, (ax + dx * t) / scale]);
}

function distanceToPathKm(point, points) {
  if (points.length === 1) return distanceKm(point, points[0]);
  let best = Number.POSITIVE_INFINITY;
  for (let index = 1; index < points.length; index += 1) {
    best = Math.min(best, pointSegmentDistanceKm(point, points[index - 1], points[index]));
  }
  return best;
}

function featureDistanceKm(feature, targetPoints) {
  const coordinates = feature.geometry?.coordinates ?? [];
  const paths = feature.geometry?.type === 'MultiLineString' ? coordinates : [coordinates];
  let best = Number.POSITIVE_INFINITY;
  for (const line of paths) {
    for (const coordinate of line) {
      best = Math.min(best, distanceToPathKm([coordinate[1], coordinate[0]], targetPoints));
    }
  }
  return best;
}

function simplifyPath(points, tolerance) {
  if (points.length <= 2) return points;
  const squaredTolerance = tolerance * tolerance;

  function squaredSegmentDistance(point, start, end) {
    let x = start[0];
    let y = start[1];
    let dx = end[0] - x;
    let dy = end[1] - y;
    if (dx !== 0 || dy !== 0) {
      const t = ((point[0] - x) * dx + (point[1] - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) {
        x = end[0];
        y = end[1];
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }
    dx = point[0] - x;
    dy = point[1] - y;
    return dx * dx + dy * dy;
  }

  function simplifyStep(first, last, output) {
    let maxDistance = squaredTolerance;
    let splitIndex = -1;
    for (let index = first + 1; index < last; index += 1) {
      const distance = squaredSegmentDistance(points[index], points[first], points[last]);
      if (distance > maxDistance) {
        splitIndex = index;
        maxDistance = distance;
      }
    }
    if (splitIndex < 0) return;
    if (splitIndex - first > 1) simplifyStep(first, splitIndex, output);
    output.push(points[splitIndex]);
    if (last - splitIndex > 1) simplifyStep(splitIndex, last, output);
  }

  const output = [points[0]];
  simplifyStep(0, points.length - 1, output);
  output.push(points.at(-1));
  return output;
}

function nearestEndpointDistance(point, coordinates) {
  return Math.min(
    distanceKm(point, [coordinates[0][1], coordinates[0][0]]),
    distanceKm(point, [coordinates.at(-1)[1], coordinates.at(-1)[0]]),
  );
}

function orientFeature(feature, downstreamOrUpstream, mode) {
  const coordinates = feature.geometry?.coordinates;
  if (!coordinates || coordinates.length < 2) return null;
  const start = [coordinates[0][1], coordinates[0][0]];
  const end = [coordinates.at(-1)[1], coordinates.at(-1)[0]];
  const firstDistance = nearestEndpointDistance(start, downstreamOrUpstream.geometry.coordinates);
  const lastDistance = nearestEndpointDistance(end, downstreamOrUpstream.geometry.coordinates);
  const reverse = mode === 'downstream' ? firstDistance < lastDistance : firstDistance > lastDistance;
  return reverse ? [...coordinates].reverse() : coordinates;
}

function appendCoordinates(target, coordinates) {
  for (let index = 0; index < coordinates.length; index += 1) {
    const point = [coordinates[index][1], coordinates[index][0]];
    const previous = target.at(-1);
    if (!previous || distanceKm(previous, point) > 0.02) target.push(point);
  }
}

async function fetchJson(url, { retries = 3, timeoutMs = 45_000, cacheKey } = {}) {
  if (cacheKey) {
    try {
      return JSON.parse(await readFile(cacheKey, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const value = await response.json();
      if (value.error) throw new Error(JSON.stringify(value.error));
      if (cacheKey) {
        await mkdir(path.dirname(cacheKey), { recursive: true });
        await writeFile(cacheKey, JSON.stringify(value));
      }
      return value;
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(750 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

async function runPool(items, limit, worker) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await worker(items[index], index);
    }
  });
  await Promise.all(workers);
}

function queryUrl(service, params) {
  return `${service}?${new URLSearchParams(params)}`;
}

function splitPath(points, maxPoints = 24) {
  if (points.length <= maxPoints) return [points];
  const chunks = [];
  for (let start = 0; start < points.length - 1; start += maxPoints - 1) {
    chunks.push(points.slice(start, Math.min(points.length, start + maxPoints)));
  }
  return chunks;
}

async function queryRiverSegment(name, pathIndex, points, bufferKm) {
  const lats = points.map((point) => point[0]);
  const lngs = points.map((point) => point[1]);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const padLat = Math.max(0.08, bufferKm / 111);
  const padLng = Math.max(0.08, bufferKm / (111 * Math.cos((midLat * Math.PI) / 180)));
  const [xmin, ymin] = mercator(Math.min(...lats) - padLat, Math.min(...lngs) - padLng);
  const [xmax, ymax] = mercator(Math.max(...lats) + padLat, Math.max(...lngs) + padLng);
  const cacheName = createHash('sha256').update(JSON.stringify({ name, pathIndex, points, bufferKm })).digest('hex');
  const cacheKey = path.join(CACHE_DIR, 'rivers-v2', `${cacheName}.json`);
  const params = {
    where: `ord_stra >= ${RIVER_MIN_ORDER}`,
    geometryType: 'esriGeometryEnvelope',
    geometry: JSON.stringify({
      xmin,
      ymin,
      xmax,
      ymax,
      spatialReference: { wkid: 3857 },
    }),
    inSR: '3857',
    spatialRel: 'esriSpatialRelIntersects',
    outFields: RIVER_FIELDS,
    returnGeometry: 'true',
    outSR: '4326',
    f: 'geojson',
    resultRecordCount: '2000',
    orderByFields: 'hyriv_id ASC',
  };
  try {
    return await fetchJson(queryUrl(RIVER_SERVICE, params), { cacheKey });
  } catch (error) {
    throw new Error(`${name} path ${pathIndex} buffer ${bufferKm}km: ${error.message}`, { cause: error });
  }
}

function endpointDistance(featureA, featureB) {
  const endpointsA = [featureA.geometry.coordinates[0], featureA.geometry.coordinates.at(-1)];
  const endpointsB = [featureB.geometry.coordinates[0], featureB.geometry.coordinates.at(-1)];
  let best = Number.POSITIVE_INFINITY;
  for (const a of endpointsA) {
    for (const b of endpointsB) {
      best = Math.min(best, distanceKm([a[1], a[0]], [b[1], b[0]]));
    }
  }
  return best;
}

function findSpatialPredecessor(candidates, current, visited) {
  let best = null;
  for (const candidate of candidates) {
    const id = Number(candidate.properties.hyriv_id);
    if (visited.has(id)) continue;
    const distance = endpointDistance(candidate, current);
    if (distance > 100) continue;
    const discharge = Number(candidate.properties.dis_av_cms);
    if (!best || distance < best.distance || (distance === best.distance && discharge > best.discharge)) {
      best = { candidate, distance, discharge };
    }
  }
  return best?.candidate ?? null;
}

async function collectRiverCandidates(sourceRivers) {
  const names = [...new Set(sourceRivers.paths.map((item) => item.name).filter(Boolean))];
  const queryItems = [];
  for (const name of names) {
    const namePaths = sourceRivers.paths.filter((item) => item.name === name);
    namePaths.forEach((item, pathIndex) => {
      splitPath(item.points).forEach((points, chunkIndex) => {
        queryItems.push({ name, pathIndex: `${pathIndex}-${chunkIndex}`, points });
      });
    });
  }

  const opportunities = new Map();
  let completed = 0;
  await runPool(queryItems, REQUEST_CONCURRENCY, async (item) => {
    const data = await queryRiverSegment(item.name, item.pathIndex, item.points, RIVER_BUFFER_KM);
    for (const feature of data.features ?? []) {
      const id = Number(feature.properties?.hyriv_id);
      if (!id) continue;
      const candidateDistance = featureDistanceKm(feature, item.points);
      const entry = opportunities.get(id) ?? { feature, matches: [] };
      entry.matches.push({ name: item.name, distance: candidateDistance });
      opportunities.set(id, entry);
    }
    completed += 1;
    if (completed % 20 === 0) {
      console.log(`river queries ${completed}/${queryItems.length}`);
    }
  });

  const byName = new Map(names.map((name) => [name, new Set()]));
  for (const [id, entry] of opportunities) {
    if (Number(entry.feature.properties?.ord_stra) < RIVER_SELECT_MIN_ORDER) continue;
    for (const match of entry.matches) {
      if (match.distance <= RIVER_SELECT_MAX_DISTANCE_KM) byName.get(match.name)?.add(id);
    }
  }

  const missing = names.filter((name) => !byName.get(name)?.size);
  for (const name of missing) {
    console.log(`fallback river buffer: ${name}`);
    const namePaths = sourceRivers.paths.filter((item) => item.name === name);
    for (let pathIndex = 0; pathIndex < namePaths.length; pathIndex += 1) {
      for (const [chunkIndex, points] of splitPath(namePaths[pathIndex].points).entries()) {
        const data = await queryRiverSegment(name, `${pathIndex}-${chunkIndex}`, points, RIVER_FALLBACK_BUFFER_KM);
        for (const feature of data.features ?? []) {
          const id = Number(feature.properties?.hyriv_id);
          if (id) byName.get(name).add(id);
        }
      }
    }
  }

  return { names, byName, opportunities };
}

function selectionNamePoints(sourceRivers, name) {
  return sourceRivers.paths.filter((item) => item.name === name).flatMap((item) => item.points);
}

async function buildRiverPaths(sourceRivers) {
  const { names, byName, opportunities } = await collectRiverCandidates(sourceRivers);
  const allIds = new Set();
  for (const ids of byName.values()) for (const id of ids) allIds.add(id);

  const lookup = new Map();
  for (const id of allIds) {
    const entry = opportunities.get(id);
    if (entry) lookup.set(id, entry.feature);
  }

  const reverse = new Map();
  for (const [id, feature] of lookup) {
    const nextDown = Number(feature.properties?.next_down);
    if (!nextDown) continue;
    const values = reverse.get(nextDown) ?? [];
    values.push(id);
    reverse.set(nextDown, values);
  }

  const result = [];
  for (let nameIndex = 0; nameIndex < names.length; nameIndex += 1) {
    const name = names[nameIndex];
    console.log(`building river ${nameIndex + 1}/${names.length}: ${name}`);
    const candidateIds = [...byName.get(name)];
    const candidateIdSet = new Set(candidateIds);
    const targetPoints = selectionNamePoints(sourceRivers, name);
    const candidates = candidateIds.map((id) => lookup.get(id)).filter(Boolean);
    if (!candidates.length) throw new Error(`No HydroRIVERS candidates for ${name}`);

    const terminalCandidates = candidates.filter(
      (feature) => !candidateIdSet.has(Number(feature.properties.next_down)),
    );
    const anchor = [...(terminalCandidates.length ? terminalCandidates : candidates)].sort((a, b) => {
      const dischargeDelta = Number(b.properties.dis_av_cms) - Number(a.properties.dis_av_cms);
      return dischargeDelta || Number(b.properties.ord_stra) - Number(a.properties.ord_stra);
    })[0];

    const upstream = [];
    let current = anchor;
    let flowBridgeCount = 0;
    const visited = new Set([Number(anchor.properties.hyriv_id)]);
    for (;;) {
      let predecessors = (reverse.get(Number(current.properties.hyriv_id)) ?? [])
        .map((id) => lookup.get(id))
        .filter((feature) => feature && candidateIds.includes(Number(feature.properties.hyriv_id)))
        .sort((a, b) => Number(b.properties.dis_av_cms) - Number(a.properties.dis_av_cms));
      let predecessor = predecessors[0];
      if (!predecessor) {
        predecessor = findSpatialPredecessor(candidates, current, visited);
        if (predecessor) flowBridgeCount += 1;
      }
      if (!predecessor) break;
      const id = Number(predecessor.properties.hyriv_id);
      if (visited.has(id)) break;
      visited.add(id);
      upstream.unshift(predecessor);
      current = predecessor;
    }

    const chain = [...upstream, anchor];
    if (chain.length < 2) throw new Error(`HydroRIVERS flow chain is incomplete for ${name}`);

    let oriented = [];
    const last = chain.at(-1);
    const previous = chain.at(-2);
    const terminalCoords = last.geometry.coordinates;
    const terminalStart = [terminalCoords[0][1], terminalCoords[0][0]];
    const terminalEnd = [terminalCoords.at(-1)[1], terminalCoords.at(-1)[0]];
    const previousEnd = [previous.geometry.coordinates.at(-1)[1], previous.geometry.coordinates.at(-1)[0]];
    const reverseTerminal = distanceKm(terminalEnd, previousEnd) < distanceKm(terminalStart, previousEnd);
    oriented[chain.length - 1] = reverseTerminal ? [...terminalCoords].reverse() : terminalCoords;

    for (let index = chain.length - 2; index >= 0; index -= 1) {
      oriented[index] = orientFeature(chain[index], { geometry: { coordinates: oriented[index + 1] } }, 'downstream');
    }

    const merged = [];
    for (const coordinates of oriented) appendCoordinates(merged, coordinates);
    const simplified = simplifyPath(merged, 0.012);
    if (simplified.length < 2) throw new Error(`Low point count after HydroRIVERS flow merge for ${name}`);

    const points = simplified.map(([lat, lng]) => [Number(lat.toFixed(5)), Number(lng.toFixed(5)), RIVER_ALTITUDE]);
    const chainIds = chain.map((feature) => Number(feature.properties.hyriv_id));
    result.push({
      id: `river-${nameIndex}`,
      name,
      points,
      source: 'hydrorivers',
      flowDirection: 'downstream',
      sourceIds: chainIds.length <= 2 ? chainIds : [chainIds[0], chainIds.at(-1)],
      sourceReachCount: chainIds.length,
      flowBridgeCount,
      lengthKm: Number(chain.reduce((sum, feature) => sum + Number(feature.properties.length_km), 0).toFixed(2)),
      averageDischargeCms: Number(anchor.properties.dis_av_cms),
      strahlerOrder: Math.max(...chain.map((feature) => Number(feature.properties.ord_stra))),
    });
  }
  return result;
}

async function queryLakeCandidate(name, ring) {
  const lats = ring.map((point) => point[0]);
  const lngs = ring.map((point) => point[1]);
  const latPad = Math.max(0.25, (Math.max(...lats) - Math.min(...lats)) * 0.4);
  const lngPad = Math.max(0.25, (Math.max(...lngs) - Math.min(...lngs)) * 0.4);
  const [xmin, ymin] = mercator(Math.min(...lats) - latPad, Math.min(...lngs) - lngPad);
  const [xmax, ymax] = mercator(Math.max(...lats) + latPad, Math.max(...lngs) + lngPad);
  const cacheName = createHash('sha256').update(JSON.stringify({ name, ring })).digest('hex');
  const cacheKey = path.join(CACHE_DIR, 'lakes', `${cacheName}.json`);
  const params = {
    where: '1=1',
    geometryType: 'esriGeometryEnvelope',
    geometry: JSON.stringify({
      xmin,
      ymin,
      xmax,
      ymax,
      spatialReference: { wkid: 3857 },
    }),
    inSR: '3857',
    spatialRel: 'esriSpatialRelIntersects',
    outFields: 'Hylak_id,Lake_name,Lake_area,Vol_total,Dis_avg,Res_time',
    returnGeometry: 'true',
    outSR: '4326',
    f: 'geojson',
    resultRecordCount: '2000',
    orderByFields: 'Lake_area DESC',
  };
  return fetchJson(queryUrl(LAKE_SERVICE, params), { cacheKey });
}

function largestPolygonCoordinates(feature) {
  const geometry = feature.geometry;
  if (!geometry) return null;
  if (geometry.type === 'Polygon') return geometry.coordinates;
  if (geometry.type !== 'MultiPolygon') return null;
  return geometry.coordinates.reduce((largest, polygon) => {
    const area = Math.abs(
      polygon[0].reduce((sum, point, index) => {
        const next = polygon[0][(index + 1) % polygon[0].length];
        return sum + point[0] * next[1] - next[0] * point[1];
      }, 0) / 2,
    );
    const largestArea = Math.abs(
      largest[0].reduce((sum, point, index) => {
        const next = largest[0][(index + 1) % largest[0].length];
        return sum + point[0] * next[1] - next[0] * point[1];
      }, 0) / 2,
    );
    return area > largestArea ? polygon : largest;
  });
}

async function buildLakePaths(sourceLakes) {
  const paths = [];
  const polygons = [];
  for (let index = 0; index < sourceLakes.paths.length; index += 1) {
    const lake = sourceLakes.paths[index];
    const data = await queryLakeCandidate(lake.name, lake.points);
    const currentLats = lake.points.map((point) => point[0]);
    const currentLngs = lake.points.map((point) => point[1]);
    const currentBounds = {
      minLat: Math.min(...currentLats),
      maxLat: Math.max(...currentLats),
      minLng: Math.min(...currentLngs),
      maxLng: Math.max(...currentLngs),
    };
    const currentArea = (currentBounds.maxLat - currentBounds.minLat) * (currentBounds.maxLng - currentBounds.minLng);
    let best = null;
    for (const feature of data.features ?? []) {
      const polygon = largestPolygonCoordinates(feature);
      if (!polygon?.[0]?.length) continue;
      const ring = polygon[0];
      const candidateLats = ring.map((point) => point[1]);
      const candidateLngs = ring.map((point) => point[0]);
      const candidateBounds = {
        minLat: Math.min(...candidateLats),
        maxLat: Math.max(...candidateLats),
        minLng: Math.min(...candidateLngs),
        maxLng: Math.max(...candidateLngs),
      };
      const overlapLat = Math.max(
        0,
        Math.min(currentBounds.maxLat, candidateBounds.maxLat) - Math.max(currentBounds.minLat, candidateBounds.minLat),
      );
      const overlapLng = Math.max(
        0,
        Math.min(currentBounds.maxLng, candidateBounds.maxLng) - Math.max(currentBounds.minLng, candidateBounds.minLng),
      );
      const overlap = overlapLat * overlapLng;
      const score = overlap / Math.max(1e-9, Math.min(currentArea, 1e9));
      if (!best || score > best.score) best = { feature, ring, score };
    }
    if (!best || best.score < 0.05) throw new Error(`No HydroLAKES polygon found for ${lake.name}`);
    const latLng = best.ring.map(([lng, lat]) => [lat, lng]);
    if (distanceKm(latLng[0], latLng.at(-1)) > 0.001) latLng.push(latLng[0]);
    const simplified = simplifyPath(latLng, 0.012);
    paths.push({
      ...lake,
      id: `lake-${index}`,
      points: simplified.map(([lat, lng]) => [Number(lat.toFixed(5)), Number(lng.toFixed(5)), LAKE_ALTITUDE]),
      source: 'hydrolakes',
      sourceIds: [Number(best.feature.properties.Hylak_id)],
      areaKm2: Number(best.feature.properties.Lake_area),
    });
    polygons.push({
      type: 'Feature',
      properties: {
        name: lake.name,
        Hylak_id: Number(best.feature.properties.Hylak_id),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [simplified.map(([lat, lng]) => [lng, lat])],
      },
    });
    if ((index + 1) % 6 === 0) console.log(`lake queries ${index + 1}/${sourceLakes.paths.length}`);
  }
  return { paths, polygons };
}

async function main() {
  const source = JSON.parse(await readFile(SOURCE_PATH, 'utf8'));
  const selection = JSON.parse(await readFile(SELECTION_PATH, 'utf8'));
  if (!Array.isArray(selection.rivers?.paths) || !Array.isArray(selection.lakes?.paths)) {
    throw new Error('Hydrography selection is missing expected river/lake paths');
  }

  console.log('building HydroRIVERS paths');
  const rivers = await buildRiverPaths(selection.rivers);
  console.log('building HydroLAKES paths');
  const lakeResult = await buildLakePaths(selection.lakes);
  const lakes = lakeResult.paths;

  if (new Set(rivers.map((river) => river.name)).size !== 30) {
    throw new Error('HydroRIVERS selection does not contain 30 named rivers');
  }
  if (rivers.some((river) => river.flowDirection !== 'downstream')) {
    throw new Error('Not every HydroRIVERS path is marked downstream');
  }
  if (lakes.length !== 24) throw new Error('HydroLAKES selection does not contain 24 lakes');

  const next = {
    version: 4,
    currents: source.currents,
    wind: source.wind,
    rivers: {
      source: 'HydroRIVERS v10 · HydroSHEDS',
      sourceUrl: 'https://www.hydrosheds.org/products/hydrorivers',
      licenseUrl: 'https://www.hydrosheds.org/page/license',
      featureClasses: ['River'],
      selection: 'curated-30-main-stem-downstream-verified',
      paths: rivers,
    },
    lakes: {
      source: 'HydroLAKES v10 · HydroSHEDS',
      sourceUrl: 'https://www.hydrosheds.org/products/hydrolakes',
      licenseUrl: 'https://www.hydrosheds.org/page/license',
      paths: lakes,
      polygons: lakeResult.polygons,
    },
  };

  const report = {
    generatedAt: new Date().toISOString(),
    rivers: {
      names: rivers.length,
      paths: rivers.length,
      points: rivers.reduce((sum, river) => sum + river.points.length, 0),
      allDownstream: rivers.every((river) => river.flowDirection === 'downstream'),
    },
    lakes: {
      names: lakes.length,
      paths: lakes.length,
      points: lakes.reduce((sum, lake) => sum + lake.points.length, 0),
      polygons: lakeResult.polygons.length,
    },
    sources: {
      rivers: next.rivers.sourceUrl,
      lakes: next.lakes.sourceUrl,
      license: next.rivers.licenseUrl,
    },
  };

  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);
  const temporaryPath = `${OUTPUT_PATH}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(next)}\n`);
  await rename(temporaryPath, OUTPUT_PATH);
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
