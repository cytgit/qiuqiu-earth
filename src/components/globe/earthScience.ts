import { useEffect, useState } from 'react';
import type { EarthLayerState } from '../../content/earthLayers';
import { publicAssetUrl } from '../../lib/publicAssetUrl';

export type EarthPathPoint = [lat: number, lng: number, altitude: number];

export type EarthPathDatum = {
  id: string;
  name?: string;
  points: EarthPathPoint[];
  layer: 'rivers' | 'lakes' | 'wind';
  source?: 'hydrorivers' | 'hydrolakes';
  flowDirection?: 'downstream';
  sourceIds?: number[];
  sourceReachCount?: number;
  flowBridgeCount?: number;
  lengthKm?: number;
  averageDischargeCms?: number;
  strahlerOrder?: number;
  areaKm2?: number;
};

type RawEarthPath = {
  id: string;
  name?: string;
  points: EarthPathPoint[];
};

export type EarthWindVectorGrid = {
  nx: number;
  ny: number;
  lon0: number;
  lat0: number;
  dx: number;
  dy: number;
  scale: number;
  fillValue?: number;
  u: number[];
  v: number[];
};

export type EarthCloudWindLayer = {
  levelHpa: number;
  grid: EarthWindVectorGrid;
};

export type EarthWindSnapshot = {
  version: number;
  model: string;
  sampleDate: string;
  source: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  attributionUrl: string;
  surface10m: {
    heightMeters: number;
    grid: EarthWindVectorGrid;
  };
  levels: EarthCloudWindLayer[];
};

export type EarthVisualWindField = {
  version: number;
  source: 'qiuqiu-cloud-structure-tensor';
  description: string;
  cloudTexture: string;
  gfsSnapshot: string;
  sampleDate: string;
  levelHpa: 700;
  analysisResolution: [number, number];
  grid: EarthWindVectorGrid;
  stats: {
    meanCoherence: number;
    meanTangentWeight: number;
    tangentDominantRatio: number;
  };
};

export type EarthOceanCurrentSnapshot = {
  version: number;
  product: 'GLOBAL_MULTIYEAR_PHY_001_030';
  model: 'GLORYS12V1';
  sampleDate: string;
  source: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  attributionUrl: string;
  resolutionDegrees: number;
  grid: EarthWindVectorGrid;
  stats: {
    validCells: number;
    coverage: number;
    meanSpeed: number;
    p95Speed: number;
    maxSpeed: number;
  };
};

export type EarthCityLight = { lat: number; lng: number; brightness: number };

export type EarthScienceData = {
  version: number;
  wind: { sampleDate: string; source: string; grid: EarthWindVectorGrid; paths: RawEarthPath[] };
  windSource: EarthWindSnapshot;
  oceanCurrents: EarthOceanCurrentSnapshot;
  visualWind: EarthVisualWindField;
  rivers: {
    source: string;
    sourceUrl?: string;
    licenseUrl?: string;
    featureClasses?: string[];
    selection?: string;
    paths: RawEarthPath[];
  };
  lakes: {
    source: string;
    sourceUrl?: string;
    licenseUrl?: string;
    paths: RawEarthPath[];
    polygons?: object[];
  };
  cityLights?: { source: string; sampleDate: string; points: EarthCityLight[] };
};

export type EarthScienceAttribution = {
  id: 'currents' | 'clouds' | 'rivers' | 'wind';
  text: string;
  link?: { label: string; url: string };
};

export function getEarthScienceAttributions(
  data: EarthScienceData,
  layers: Pick<EarthLayerState, 'clouds' | 'currents' | 'rivers' | 'wind'>,
): EarthScienceAttribution[] {
  const attributions: EarthScienceAttribution[] = [];
  if (layers.currents) {
    const currents = data.oceanCurrents;
    attributions.push({
      id: 'currents',
      text: `实际洋流 · ${currents.model} ${currents.resolutionDegrees}° ${currents.sampleDate}`,
      link: { label: currents.attribution, url: currents.attributionUrl },
    });
  }
  if (layers.clouds) {
    attributions.push({
      id: 'clouds',
      text: '云图',
      link: { label: 'Solar System Scope · CC BY 4.0', url: 'https://www.solarsystemscope.com/textures/' },
    });
  }
  if (layers.rivers) {
    attributions.push({
      id: 'rivers',
      text: '河流与湖泊 · HydroRIVERS / HydroLAKES · HydroSHEDS',
      link: { label: 'HydroSHEDS License', url: data.rivers.licenseUrl ?? data.rivers.sourceUrl ?? '' },
    });
  }
  if (layers.wind) {
    attributions.push({
      id: 'wind',
      text: `实际风向 · GFS 10m 风场 ${data.windSource.sampleDate}`,
      link: { label: data.windSource.attribution, url: data.windSource.attributionUrl },
    });
  }
  return attributions;
}

export type WindVectorSample = {
  u: number;
  v: number;
  speed: number;
};

export type WindParticleState = {
  lat: number;
  lng: number;
  age: number;
  lifetime: number;
  phase: number;
};

export const WIND_VISUAL_TIME_SCALE = 10_800;
const EARTH_RADIUS_METERS = 6_371_000;

export function sampleWindGrid(grid: EarthWindVectorGrid, lat: number, lng: number): WindVectorSample {
  const clampedLat = Math.max(-90, Math.min(90, lat));
  const normalizedLng = ((((lng - grid.lon0) % 360) + 360) % 360) + grid.lon0;
  const x = (normalizedLng - grid.lon0) / grid.dx;
  const y = (clampedLat - grid.lat0) / grid.dy;
  const x0 = Math.floor(x);
  const y0 = Math.max(0, Math.min(grid.ny - 1, Math.floor(y)));
  const y1 = Math.min(grid.ny - 1, y0 + 1);
  const x1 = (x0 + 1) % grid.nx;
  const wrappedX0 = ((x0 % grid.nx) + grid.nx) % grid.nx;
  const tx = x - Math.floor(x);
  const ty = y - Math.floor(y);

  const interpolate = (values: number[]) => {
    const topLeft = values[y0 * grid.nx + wrappedX0];
    const topRight = values[y0 * grid.nx + x1];
    const bottomLeft = values[y1 * grid.nx + wrappedX0];
    const bottomRight = values[y1 * grid.nx + x1];
    const top = topLeft + (topRight - topLeft) * tx;
    const bottom = bottomLeft + (bottomRight - bottomLeft) * tx;
    return (top + (bottom - top) * ty) / grid.scale;
  };

  const u = interpolate(grid.u);
  const v = interpolate(grid.v);
  return { u, v, speed: Math.hypot(u, v) };
}

export function sampleOceanCurrentGrid(grid: EarthWindVectorGrid, lat: number, lng: number): WindVectorSample {
  const clampedLat = Math.max(-90, Math.min(90, lat));
  const normalizedLng = ((((lng - grid.lon0) % 360) + 360) % 360) + grid.lon0;
  const x = (normalizedLng - grid.lon0) / grid.dx;
  const y = (clampedLat - grid.lat0) / grid.dy;
  const x0 = Math.floor(x);
  const y0 = Math.max(0, Math.min(grid.ny - 1, Math.floor(y)));
  const y1 = Math.min(grid.ny - 1, y0 + 1);
  const x1 = (x0 + 1) % grid.nx;
  const wrappedX0 = ((x0 % grid.nx) + grid.nx) % grid.nx;
  const fillValue = grid.fillValue ?? -32767;
  const indices = [y0 * grid.nx + wrappedX0, y0 * grid.nx + x1, y1 * grid.nx + wrappedX0, y1 * grid.nx + x1];
  let uTotal = 0;
  let vTotal = 0;
  let validCount = 0;
  for (const index of indices) {
    const rawU = grid.u[index];
    const rawV = grid.v[index];
    if (rawU === fillValue || rawV === fillValue) return { u: 0, v: 0, speed: 0 };
    uTotal += rawU;
    vTotal += rawV;
    validCount += 1;
  }
  const u = uTotal / validCount / grid.scale;
  const v = vTotal / validCount / grid.scale;
  return { u, v, speed: Math.hypot(u, v) };
}

export function isOceanCurrentGridPointValid(grid: EarthWindVectorGrid, lat: number, lng: number): boolean {
  const clampedLat = Math.max(-90, Math.min(90, lat));
  const normalizedLng = ((((lng - grid.lon0) % 360) + 360) % 360) + grid.lon0;
  const x = Math.round((normalizedLng - grid.lon0) / grid.dx);
  const y = Math.max(0, Math.min(grid.ny - 1, Math.round((clampedLat - grid.lat0) / grid.dy)));
  const index = y * grid.nx + (((x % grid.nx) + grid.nx) % grid.nx);
  const fillValue = grid.fillValue ?? -32767;
  return grid.u[index] !== fillValue && grid.v[index] !== fillValue;
}

export function isOceanCurrentSegmentValid(
  grid: EarthWindVectorGrid,
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): boolean {
  const span = Math.max(Math.abs(toLat - fromLat), Math.abs(toLng - fromLng));
  const steps = Math.max(2, Math.min(32, Math.ceil(span / 0.2)));
  for (let index = 0; index <= steps; index += 1) {
    const progress = index / steps;
    const lat = fromLat + (toLat - fromLat) * progress;
    const lng = fromLng + (toLng - fromLng) * progress;
    if (!isOceanCurrentGridPointValid(grid, lat, lng)) return false;
  }
  return true;
}

function advanceParticleFromSample(
  particle: WindParticleState,
  sample: WindVectorSample,
  deltaSeconds: number,
  timeScale: number,
): WindParticleState & WindVectorSample {
  const age = particle.age + deltaSeconds;
  if (sample.speed < 1e-6) {
    return { ...particle, age, ...sample };
  }

  const distanceDegrees = ((sample.speed * deltaSeconds * timeScale) / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const lat = Math.max(-89.5, Math.min(89.5, particle.lat + (sample.v / sample.speed) * distanceDegrees));
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const lng =
    ((((particle.lng + (sample.u / sample.speed) * (distanceDegrees / cosLat) + 180) % 360) + 360) % 360) - 180;

  return { ...particle, age, lat, lng, ...sample };
}

export function advanceWindParticle(
  particle: WindParticleState,
  grid: EarthWindVectorGrid,
  deltaSeconds: number,
  timeScale = WIND_VISUAL_TIME_SCALE,
): WindParticleState & WindVectorSample {
  const sample = sampleWindGrid(grid, particle.lat, particle.lng);
  return advanceParticleFromSample(particle, sample, deltaSeconds, timeScale);
}

export function advanceOceanCurrentParticle(
  particle: WindParticleState,
  grid: EarthWindVectorGrid,
  deltaSeconds: number,
  timeScale = 18_000,
): WindParticleState & WindVectorSample {
  const sample = sampleOceanCurrentGrid(grid, particle.lat, particle.lng);
  return advanceParticleFromSample(particle, sample, deltaSeconds, timeScale);
}

let scienceDataPromise: Promise<EarthScienceData> | null = null;

function loadScienceData(signal: AbortSignal): Promise<EarthScienceData> {
  scienceDataPromise ??= Promise.all([
    fetch(publicAssetUrl('/earth/science-layers.json')),
    fetch(publicAssetUrl('/earth/city-lights.json')),
    fetch(publicAssetUrl('/earth/gfs-wind-snapshot.json')),
    fetch(publicAssetUrl('/earth/visual-wind-field.json')),
    fetch(publicAssetUrl('/earth/ocean-currents.json')),
  ]).then(async ([scienceResponse, cityResponse, windResponse, visualWindResponse, oceanCurrentsResponse]) => {
    if (!scienceResponse.ok) throw new Error(`Earth science layer data failed: ${scienceResponse.status}`);
    if (!cityResponse.ok) throw new Error(`Earth city light data failed: ${cityResponse.status}`);
    if (!windResponse.ok) throw new Error(`Earth wind snapshot data failed: ${windResponse.status}`);
    if (!visualWindResponse.ok) throw new Error(`Earth visual wind field failed: ${visualWindResponse.status}`);
    if (!oceanCurrentsResponse.ok) throw new Error(`Earth ocean current data failed: ${oceanCurrentsResponse.status}`);
    const science = (await scienceResponse.json()) as EarthScienceData;
    const cityLights = (await cityResponse.json()) as NonNullable<EarthScienceData['cityLights']>;
    const windSource = (await windResponse.json()) as EarthWindSnapshot;
    const visualWind = (await visualWindResponse.json()) as EarthVisualWindField;
    const oceanCurrents = (await oceanCurrentsResponse.json()) as EarthOceanCurrentSnapshot;
    return { ...science, cityLights, windSource, oceanCurrents, visualWind };
  });
  return scienceDataPromise.then((data) => {
    if (signal.aborted) throw new DOMException('Layer load aborted', 'AbortError');
    return data;
  });
}

export function useEarthScienceData(enabled: boolean) {
  const [data, setData] = useState<EarthScienceData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || data) return;
    const controller = new AbortController();
    loadScienceData(controller.signal)
      .then((next) => {
        setData(next);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return;
        setError('科学图层暂时没有加载出来');
        console.error('Unable to load Earth science layers.', reason);
      });
    return () => controller.abort();
  }, [data, enabled]);

  return { data, error };
}
