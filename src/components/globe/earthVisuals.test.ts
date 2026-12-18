import { geoContains } from 'd3-geo';
import type { GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import cityLightData from '../../../public/earth/city-lights.json';
import gfsWindSnapshotData from '../../../public/earth/gfs-wind-snapshot.json';
import scienceLayersData from '../../../public/earth/science-layers.json';
import { countryPolygons } from '../../content/countries';
import {
  cityLightSeed,
  createCityLightsPoints,
  createCloudMaterial,
  createCloudWindTexture,
  createWindParticleSystem,
  getEarthPathColor,
  getEarthPathMotion,
  updateWindParticleSystem,
} from './earthVisuals';

const earthLand = { type: 'FeatureCollection', features: countryPolygons };

function distanceKm(latA: number, lngA: number, latB: number, lngB: number) {
  const radians = Math.PI / 180;
  const deltaLat = (latB - latA) * radians;
  const deltaLng = (lngB - lngA) * radians;
  const haversine =
    Math.sin(deltaLat / 2) ** 2 + Math.cos(latA * radians) * Math.cos(latB * radians) * Math.sin(deltaLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

describe('city light rendering', () => {
  it('ships a dense, valid city light sample', () => {
    expect(cityLightData.points).toHaveLength(28000);
    expect(Math.min(...cityLightData.points.map((point) => point.brightness))).toBeGreaterThan(0);
    expect(Math.max(...cityLightData.points.map((point) => point.brightness))).toBe(1);
    expect(cityLightData.points.every((point) => point.lat >= -90 && point.lat <= 90)).toBe(true);
    expect(cityLightData.points.every((point) => point.lng >= -180 && point.lng <= 180)).toBe(true);
  });

  it('places lights on land, near real cities, without a visible coordinate grid', () => {
    const sampled = cityLightData.points.filter((_, index) => index % 10 === 0);
    const landSamples = sampled.filter((point) => geoContains(earthLand as never, [point.lng, point.lat])).length;
    expect(landSamples / sampled.length).toBeGreaterThan(0.85);

    const cities = [
      ['北京', 39.9042, 116.4074],
      ['上海', 31.2304, 121.4737],
      ['东京', 35.6762, 139.6503],
      ['伦敦', 51.5074, -0.1278],
      ['纽约', 40.7128, -74.006],
      ['巴黎', 48.8566, 2.3522],
      ['悉尼', -33.8688, 151.2093],
      ['开罗', 30.0444, 31.2357],
      ['孟买', 19.076, 72.8777],
      ['圣保罗', -23.5505, -46.6333],
    ] as const;
    for (const [name, lat, lng] of cities) {
      const nearestKm = Math.min(...cityLightData.points.map((point) => distanceKm(lat, lng, point.lat, point.lng)));
      expect(nearestKm, `${name} nearest city light`).toBeLessThanOrEqual(15);
    }

    const quantizedTo005 = cityLightData.points.filter(
      (point) =>
        Math.abs(point.lat * 20 - Math.round(point.lat * 20)) < 1e-9 &&
        Math.abs(point.lng * 20 - Math.round(point.lng * 20)) < 1e-9,
    ).length;
    expect(quantizedTo005 / cityLightData.points.length).toBeLessThan(0.01);
  });

  it('creates stable breathing phases and compact soft light attributes', () => {
    const cityLights = [
      { lat: 31.2, lng: 121.5, brightness: 0.94 },
      { lat: 51.5, lng: -0.1, brightness: 0.72 },
      { lat: -33.9, lng: 151.2, brightness: 0.58 },
    ];
    const globe = {
      getCoords: (lat: number, lng: number, altitude: number) => new THREE.Vector3(lng, lat, altitude),
    } as unknown as GlobeMethods;
    const cloudTexture = new THREE.Texture();
    const system = createCityLightsPoints(cityLights, globe, cloudTexture);
    const geometry = system.points.geometry as THREE.BufferGeometry;
    const material = system.material as THREE.ShaderMaterial;

    const firstSeed = cityLightSeed(cityLights[0]);
    expect(firstSeed).toBe(cityLightSeed(cityLights[0]));
    expect(firstSeed).toBeGreaterThanOrEqual(0);
    expect(firstSeed).toBeLessThan(1);
    expect(geometry.getAttribute('aSeed').count).toBe(cityLights.length);
    expect(geometry.getAttribute('aPhase').getX(0)).toBeCloseTo(firstSeed * Math.PI * 2);
    expect(geometry.getAttribute('aSize').getX(0)).toBeLessThan(2.5);
    expect(material.vertexShader).toContain('breathDepth');
    expect(material.vertexShader).toContain('breathWave');
    expect(material.vertexShader).toContain('max(1.50, aSize');
    expect(material.vertexShader).not.toContain('Math.random');
    expect(material.fragmentShader).not.toContain('satellite');
    expect(material.fragmentShader).not.toContain('halo');
    expect(material.fragmentShader).toContain('texture2D(cloudMap, vUv).r');
    expect(material.blending).toBe(THREE.NormalBlending);

    geometry.dispose();
    cloudTexture.dispose();
    material.dispose();
  });
});

describe('GFS wind particle rendering', () => {
  it('derives particle speed from the grid and advances its position', () => {
    const grid = {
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
    const globe = {
      getCoords: (lat: number, lng: number, altitude: number) => new THREE.Vector3(lng, lat, altitude),
    } as unknown as GlobeMethods;
    const values = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
    let cursor = 0;
    const random = () => values[cursor++ % values.length];
    const system = createWindParticleSystem(grid, globe, 1, random);
    const position = system.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const speed = system.points.geometry.getAttribute('aSpeed') as THREE.BufferAttribute;

    expect(position.count).toBe(1);
    expect(speed.getX(0)).toBe(10);
    expect(system.material.vertexShader).toContain('attribute float aSpeed');

    const initialLng = position.getX(0);
    updateWindParticleSystem(system, globe, 0);
    updateWindParticleSystem(system, globe, 1000);
    expect(position.getX(0)).toBeGreaterThan(initialLng);

    system.points.geometry.dispose();
    system.material.dispose();
  });
});

describe('cloud and water path rendering', () => {
  it('uses bounded spatial wind advection without unbounded UV flow', () => {
    const texture = new THREE.Texture();
    const windTexture = createCloudWindTexture(gfsWindSnapshotData);
    const material = createCloudMaterial(texture, windTexture);

    expect(material.blending).toBe(THREE.NormalBlending);
    expect(material.transparent).toBe(true);
    expect(material.depthWrite).toBe(false);
    expect(material.uniforms.layerOpacity.value).toBeCloseTo(0.18);
    expect(material.uniforms.cloudWindMap.value).toBe(windTexture);
    expect(material.fragmentShader).toContain('sampler2D cloudWindMap');
    expect(material.fragmentShader).toContain('vec2 decodeCloudWind');
    expect(material.fragmentShader).toContain('float motionPhase');
    expect(material.fragmentShader).toContain('float polarDetail');
    expect(material.fragmentShader).toContain('float polarOpacity');
    expect(material.fragmentShader).toContain('float polarMotion');
    expect(material.fragmentShader).toContain('vec4 cloudSample = texture2D(cloudMap, cloudUv)');
    expect(material.fragmentShader).not.toContain('float phase0');
    expect(material.fragmentShader).not.toContain('float phase1');
    expect(material.fragmentShader).toContain('float breathing');
    expect(material.fragmentShader).toContain('float coverage = cloudSample.r');
    expect(material.fragmentShader).toContain('float cloudTopHeight = mix(0.42, cloudSample.g, polarDetail)');
    expect(material.fragmentShader).toContain('float relief = mix(0.5, cloudSample.b, polarDetail)');
    expect(material.fragmentShader).toContain('float heightMask = smoothstep(0.04, 0.72, cloudTopHeight)');
    expect(material.fragmentShader).toContain('smoothstep(0.30, 0.85, coverage)');
    expect(material.fragmentShader).not.toContain('weatherWarp');
    expect(material.fragmentShader).not.toContain('warpedUv');
    expect(material.fragmentShader).not.toContain('time * 0.0000048');

    texture.dispose();
    windTexture.dispose();
    material.dispose();
  });

  it('encodes 700hPa wind into a south-to-north RG texture', () => {
    const texture = createCloudWindTexture(gfsWindSnapshotData);
    const bytes = texture.image.data as Uint8Array;
    const layer = gfsWindSnapshotData.levels.find((item) => item.levelHpa === 700);
    expect(layer).toBeDefined();
    const grid = layer!.grid;
    const southRow = (grid.ny - 1) * grid.nx;

    expect(texture.image.width).toBe(36);
    expect(texture.image.height).toBe(18);
    expect(bytes).toHaveLength(36 * 18 * 4);
    expect(bytes[0]).toBe(Math.round(((grid.u[southRow] / grid.scale / 64) * 0.5 + 0.5) * 255));
    expect(bytes[1]).toBe(Math.round(((grid.v[southRow] / grid.scale / 64) * 0.5 + 0.5) * 255));
    expect(bytes[3]).toBe(255);

    texture.dispose();
  });

  it('keeps lake outlines at the same altitude as the lake fill', () => {
    const altitudes = scienceLayersData.lakes.paths.flatMap((path) => path.points.map((point) => point[2]));
    expect(new Set(altitudes)).toEqual(new Set([0.006]));
  });

  it('keeps rivers and lakes in distinct blue water colors', () => {
    const river = getEarthPathColor({ id: 'river-0', layer: 'rivers', points: [] });
    const riverGlow = getEarthPathColor({ id: 'river-0-glow', layer: 'rivers', points: [] });
    const lake = getEarthPathColor({ id: 'lake-0', layer: 'lakes', points: [] });
    const warmCurrent = getEarthPathColor({ id: 'gulf-stream', layer: 'currents', kind: 'warm', points: [] });

    expect(river).toEqual(['rgba(38, 116, 220, 0.3)', 'rgba(92, 190, 255, 1)', 'rgba(230, 249, 255, 0.82)']);
    expect(riverGlow).toBe('rgba(56, 146, 255, 0.22)');
    expect(lake).toBe('rgba(100, 216, 201, 0.72)');
    expect(warmCurrent).toEqual(['rgba(255, 210, 160, 0.28)', 'rgba(255, 131, 104, 1)', 'rgba(255, 232, 184, 0.78)']);

    const riverMotion = getEarthPathMotion({ id: 'river-0', layer: 'rivers', points: [] });
    expect(riverMotion).toEqual({ stroke: 0.58, dashLength: 0.18, dashGap: 0.12, animationTime: 8400 });
    expect(getEarthPathMotion({ id: 'river-0', layer: 'rivers', points: [] }, true).animationTime).toBe(0);
  });
});
