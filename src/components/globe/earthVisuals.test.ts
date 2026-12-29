import { geoContains } from 'd3-geo';
import type { GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { describe, expect, it } from 'vitest';
import cityLightData from '../../../public/earth/city-lights.json';
import scienceLayersData from '../../../public/earth/science-layers.json';
import { countryPolygons } from '../../content/countries';
import {
  cityLightSeed,
  createAtmosphereMaterial,
  createCityLightsPoints,
  createCloudMaterial,
  createOceanCurrentParticleSystem,
  createWindParticleSystem,
  EARTH_ATMOSPHERE_MAX_DPR,
  EARTH_CLOUD_LAYER_RENDER_ORDER,
  EARTH_CLOUD_ALTITUDE,
  EARTH_CURRENT_ALTITUDE,
  EARTH_CURRENT_FIELD_SEED_COUNT,
  EARTH_CURRENT_FIELD_SEGMENTS,
  EARTH_CURRENT_FIELD_STEP_SECONDS,
  EARTH_CURRENT_MIN_SPEED,
  EARTH_CURRENT_PARTICLE_COUNT,
  EARTH_CURRENT_EQUATOR_DENSITY_FACTOR,
  EARTH_CURRENT_RESPAWN_FADE_SECONDS,
  EARTH_CURRENT_TRAIL_FADE_IN_SECONDS,
  EARTH_CURRENT_TRAIL_FADE_OUT_SECONDS,
  EARTH_CURRENT_TRAIL_SAMPLE_SECONDS,
  EARTH_CURRENT_TRAIL_SEGMENTS,
  EARTH_DAY_CYCLE_MS,
  EARTH_LAKE_STROKE_COLOR,
  EARTH_RIVER_GLOW_STROKE,
  EARTH_RIVER_STROKE,
  EARTH_TERMINATOR_END,
  EARTH_TERMINATOR_START,
  EARTH_FLOW_FIELD_RENDER_ORDER,
  EARTH_WIND_ALTITUDE,
  EARTH_WATER_PATH_HOVER_PRECISION,
  earthSunDirection,
  getEarthPathColor,
  getEarthPathMotion,
  getEarthPathStrokeWidth,
  getEarthSunDirectionAt,
  getCurrentLatitudeDensityFactor,
  getCurrentRespawnAlpha,
  getCurrentSeedWeight,
  getCurrentTrailLifecycleAlpha,
  interpolateFlowTrailPoint,
  updateOceanCurrentParticleSystem,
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
    expect(material.vertexShader).toContain(`smoothstep(${EARTH_TERMINATOR_START}, ${EARTH_TERMINATOR_END},`);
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

describe('atmosphere rendering', () => {
  it('renders one raymarched Rayleigh/Mie atmosphere with premultiplied alpha', () => {
    const material = createAtmosphereMaterial();

    expect(material.uniforms.time).toBeUndefined();
    expect(material.uniforms.planetRadius.value).toBe(100);
    expect(material.uniforms.atmosphereRadius.value).toBeCloseTo(107.5);
    expect(material.blending).toBe(THREE.NormalBlending);
    expect(material.premultipliedAlpha).toBe(true);
    expect(material.side).toBe(THREE.FrontSide);
    expect(material.depthWrite).toBe(false);
    expect(EARTH_ATMOSPHERE_MAX_DPR).toBe(1.5);
    expect(material.fragmentShader).toContain('const int MIN_PRIMARY_STEPS = 6');
    expect(material.fragmentShader).toContain('const int MAX_PRIMARY_STEPS = 8');
    expect(material.fragmentShader).toContain('const int LIGHT_STEPS = 4');
    expect(material.fragmentShader).toContain('int primarySteps');
    expect(material.fragmentShader).toContain('float limbRatio');
    expect(material.fragmentShader).toContain('float sampleJitter');
    expect(material.fragmentShader).toContain('vec2 intersectSphere');
    expect(material.fragmentShader).toContain('float rayleighPhase');
    expect(material.fragmentShader).toContain('float miePhase');
    expect(material.fragmentShader).toContain('float atmosphereDensity');
    expect(material.fragmentShader).toContain('float betaM = 0.0048');
    expect(material.fragmentShader).toContain('vec3 rayleighContribution = rayleighScattering * betaR * phaseR * 26.0');
    expect(material.fragmentShader).toContain('vec3 mieContribution = vec3(betaM * mieScattering * phaseM * 10.0)');
    expect(material.fragmentShader).toContain('0.0, 0.62)');
    expect(material.fragmentShader).toContain(
      `smoothstep(${EARTH_TERMINATOR_START}, ${EARTH_TERMINATOR_END}, sunFacing)`,
    );
    expect(material.fragmentShader).toContain(
      'float twilight = sunVisibility * (1.0 - smoothstep(0.22, 0.55, sunFacing)) * dayNight;',
    );
    expect(material.fragmentShader).not.toContain('groundHit > 0.0');
    expect(material.fragmentShader).toContain('gl_FragColor = vec4(color * alpha, alpha)');
    expect(material.fragmentShader).not.toContain('uniform float time');
    expect(material.fragmentShader).not.toContain('float waves');

    material.dispose();
  });
});

describe('GFS wind particle rendering', () => {
  it('keeps wind below clouds and above the surface-current overlay', () => {
    expect(EARTH_CURRENT_ALTITUDE).toBe(0.013);
    expect(EARTH_WIND_ALTITUDE).toBe(0.014);
    expect(EARTH_CLOUD_ALTITUDE).toBe(0.016);
    expect(EARTH_CURRENT_MIN_SPEED).toBe(0.05);
    expect(EARTH_CURRENT_PARTICLE_COUNT).toBe(2_400);
    expect(EARTH_CURRENT_FIELD_SEED_COUNT).toBe(1_600);
    expect(EARTH_CURRENT_EQUATOR_DENSITY_FACTOR).toBe(0.65);
    expect(getCurrentLatitudeDensityFactor(0)).toBeCloseTo(0.65, 5);
    expect(getCurrentLatitudeDensityFactor(18)).toBeCloseTo(0.91, 2);
    expect(getCurrentLatitudeDensityFactor(40)).toBeCloseTo(1, 5);
    expect(getCurrentSeedWeight(0.65, 0)).toBeLessThan(getCurrentSeedWeight(0.65, 40));
    expect(EARTH_CURRENT_ALTITUDE).toBeLessThan(EARTH_WIND_ALTITUDE);
    expect(EARTH_WIND_ALTITUDE).toBeLessThan(EARTH_CLOUD_ALTITUDE);
    expect(EARTH_FLOW_FIELD_RENDER_ORDER.heads).toBeLessThan(EARTH_CLOUD_LAYER_RENDER_ORDER);
  });

  it('interpolates trail longitudes across the antimeridian without a long detour', () => {
    expect(interpolateFlowTrailPoint([0, 179], [0, -179], 0.75)[1]).toBeCloseTo(-179.5, 5);
    expect(interpolateFlowTrailPoint([0, -179], [0, 179], 0.75)[1]).toBeCloseTo(179.5, 5);
  });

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
    const trailPosition = system.trails.geometry.getAttribute('position') as THREE.BufferAttribute;
    const speed = system.points.geometry.getAttribute('aSpeed') as THREE.BufferAttribute;

    expect(position.count).toBe(1);
    expect(speed.getX(0)).toBe(10);
    expect(system.material.vertexShader).toContain('attribute float aSpeed');
    expect(system.trails).toBeInstanceOf(THREE.LineSegments);
    expect(system.fieldTrails).toBeInstanceOf(THREE.LineSegments);
    expect(system.histories).toHaveLength(1);
    expect(system.histories[0]).toHaveLength(7);
    expect(system.trails.geometry.getAttribute('position').count).toBe(12);
    expect(system.fieldTrails.geometry.getAttribute('position').count).toBeGreaterThan(0);
    expect(system.trailMaterial.fragmentShader).toContain('gl_FragColor = vec4(vColor, vAlpha)');

    const initialLng = position.getX(0);
    updateWindParticleSystem(system, globe, 0);
    updateWindParticleSystem(system, globe, 1000);
    const trailAtBoundary = Array.from(trailPosition.array);
    updateWindParticleSystem(system, globe, 1100);
    expect(position.getX(0)).toBeGreaterThan(initialLng);
    const trailMidStep = Array.from(trailPosition.array);
    const midStepDelta = trailMidStep.reduce(
      (maximum, value, index) => Math.max(maximum, Math.abs(value - trailAtBoundary[index])),
      0,
    );
    expect(midStepDelta).toBeGreaterThan(0);

    updateWindParticleSystem(system, globe, 1899);
    const trailNearBoundary = Array.from(trailPosition.array);
    updateWindParticleSystem(system, globe, 1900);
    const boundaryDelta = Array.from(trailPosition.array).reduce(
      (maximum, value, index) => Math.max(maximum, Math.abs(value - trailNearBoundary[index])),
      0,
    );
    expect(boundaryDelta).toBeLessThanOrEqual(midStepDelta);

    system.points.geometry.dispose();
    system.material.dispose();
  });
});

describe('CMEMS ocean-current rendering', () => {
  it('uses the shared tapered trail renderer with warm/cold point colors', () => {
    const grid = {
      nx: 4,
      ny: 4,
      lon0: -180,
      lat0: 90,
      dx: 90,
      dy: -60,
      scale: 1000,
      fillValue: -32767,
      u: Array.from({ length: 16 }, (_, index) => (index % 2 === 0 ? -180 : 240)),
      v: Array.from({ length: 16 }, () => 160),
    };
    const globe = {
      getCoords: (lat: number, lng: number, altitude: number) => new THREE.Vector3(lng, lat, altitude),
    } as unknown as GlobeMethods;
    const values = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
    let cursor = 0;
    const system = createOceanCurrentParticleSystem(grid, globe, {
      count: 1,
      random: () => values[cursor++ % values.length],
    });

    expect(system.mode).toBe('current');
    expect(system.object.children).toEqual([system.fieldTrails, system.trails, system.points]);
    expect(system.histories[0]).toHaveLength(7);
    expect(system.trails.geometry.getAttribute('position').count).toBe(12);
    expect(system.points.geometry.getAttribute('color')).toBeInstanceOf(THREE.BufferAttribute);
    expect(system.material.uniforms.speedNormalization.value).toBe(0.8);
    expect(system.fieldTrails.geometry.getAttribute('position').count).toBeGreaterThan(0);
    expect(EARTH_CURRENT_TRAIL_SEGMENTS).toBe(6);
    expect(EARTH_CURRENT_TRAIL_SAMPLE_SECONDS).toBe(8);
    expect(EARTH_CURRENT_FIELD_SEGMENTS).toBe(12);
    expect(EARTH_CURRENT_FIELD_STEP_SECONDS).toBe(11);

    system.points.geometry.dispose();
    system.trails.geometry.dispose();
    system.fieldTrails.geometry.dispose();
    system.material.dispose();
    system.trailMaterial.dispose();
  });

  it('fades ocean current trails through their lifecycle without changing geometry density', () => {
    expect(EARTH_CURRENT_TRAIL_FADE_IN_SECONDS).toBe(2.5);
    expect(EARTH_CURRENT_TRAIL_FADE_OUT_SECONDS).toBe(5);
    expect(EARTH_CURRENT_RESPAWN_FADE_SECONDS).toBe(0.75);
    expect(getCurrentTrailLifecycleAlpha(-1, 30)).toBe(0);
    expect(getCurrentTrailLifecycleAlpha(0, 30)).toBe(0);
    expect(getCurrentTrailLifecycleAlpha(2.5, 30)).toBeCloseTo(1, 5);
    expect(getCurrentTrailLifecycleAlpha(25, 30)).toBeCloseTo(1, 5);
    expect(getCurrentTrailLifecycleAlpha(27.5, 30)).toBeGreaterThan(0);
    expect(getCurrentTrailLifecycleAlpha(27.5, 30)).toBeLessThan(1);
    expect(getCurrentTrailLifecycleAlpha(30, 30)).toBe(0);
    expect(getCurrentRespawnAlpha(EARTH_CURRENT_RESPAWN_FADE_SECONDS)).toBe(1);
    expect(getCurrentRespawnAlpha(EARTH_CURRENT_RESPAWN_FADE_SECONDS / 2)).toBeGreaterThan(0);
    expect(getCurrentRespawnAlpha(EARTH_CURRENT_RESPAWN_FADE_SECONDS / 2)).toBeLessThan(1);
    expect(getCurrentRespawnAlpha(0)).toBe(0);
  });

  it('keeps currents fully visible when lifecycle animation is disabled', () => {
    const grid = {
      nx: 4,
      ny: 4,
      lon0: -180,
      lat0: 90,
      dx: 90,
      dy: -60,
      scale: 1000,
      fillValue: -32767,
      u: Array.from({ length: 16 }, () => 160),
      v: Array.from({ length: 16 }, () => 80),
    };
    const globe = {
      getCoords: (lat: number, lng: number, altitude: number) => new THREE.Vector3(lng, lat, altitude),
    } as unknown as GlobeMethods;
    const system = createOceanCurrentParticleSystem(grid, globe, {
      count: 1,
      random: () => 0.35,
      animateLifecycle: false,
    });

    expect((system.points.geometry.getAttribute('aAlpha') as THREE.BufferAttribute).getX(0)).toBeGreaterThan(0);
    expect((system.trails.geometry.getAttribute('aAlpha') as THREE.BufferAttribute).getX(0)).toBeGreaterThan(0);

    system.points.geometry.dispose();
    system.trails.geometry.dispose();
    system.fieldTrails.geometry.dispose();
    system.material.dispose();
    system.trailMaterial.dispose();
  });

  it('fades an invalid current particle before replacing its seed', () => {
    const grid = {
      nx: 4,
      ny: 4,
      lon0: -180,
      lat0: 90,
      dx: 90,
      dy: -60,
      scale: 1000,
      fillValue: -32767,
      u: Array.from({ length: 16 }, () => 160),
      v: Array.from({ length: 16 }, () => 80),
    };
    const globe = {
      getCoords: (lat: number, lng: number, altitude: number) => new THREE.Vector3(lng, lat, altitude),
    } as unknown as GlobeMethods;
    const system = createOceanCurrentParticleSystem(grid, globe, { count: 1, random: () => 0.35 });
    const trailAlpha = system.trails.geometry.getAttribute('aAlpha') as THREE.BufferAttribute;
    const pointAlpha = system.points.geometry.getAttribute('aAlpha') as THREE.BufferAttribute;

    updateOceanCurrentParticleSystem(system, globe, 0);
    updateOceanCurrentParticleSystem(system, globe, 16);
    expect(pointAlpha.getX(0)).toBeGreaterThan(0);
    const initialSeed = { ...system.seeds[0] };
    system.seeds[0].age = 10;

    grid.u.fill(grid.fillValue);
    grid.v.fill(grid.fillValue);
    updateOceanCurrentParticleSystem(system, globe, 32);
    expect(system.respawnCountdown[0]).toBeCloseTo(EARTH_CURRENT_RESPAWN_FADE_SECONDS, 5);
    const startFadeAlpha = trailAlpha.getX(0);

    grid.u.fill(160);
    grid.v.fill(80);
    updateOceanCurrentParticleSystem(system, globe, 300);
    expect(system.respawnCountdown[0]).toBeGreaterThan(0);
    expect(trailAlpha.getX(0)).toBeLessThan(startFadeAlpha);
    expect(system.seeds[0].lat).toBeCloseTo(initialSeed.lat, 6);
    expect(system.seeds[0].lng).toBeCloseTo(initialSeed.lng, 6);

    for (let time = 400; time <= 1000; time += 100) {
      updateOceanCurrentParticleSystem(system, globe, time);
    }
    expect(system.respawnCountdown[0]).toBe(0);
    expect(pointAlpha.getX(0)).toBe(0);

    updateOceanCurrentParticleSystem(system, globe, 1100);
    expect(pointAlpha.getX(0)).toBeGreaterThan(0);

    system.points.geometry.dispose();
    system.trails.geometry.dispose();
    system.fieldTrails.geometry.dispose();
    system.material.dispose();
    system.trailMaterial.dispose();
  });

  it('keeps the system trail clock advancing when a current particle respawns', () => {
    const grid = {
      nx: 4,
      ny: 4,
      lon0: -180,
      lat0: 90,
      dx: 90,
      dy: -60,
      scale: 1000,
      fillValue: -32767,
      u: Array.from({ length: 16 }, () => 160),
      v: Array.from({ length: 16 }, () => 80),
    };
    const globe = {
      getCoords: (lat: number, lng: number, altitude: number) => new THREE.Vector3(lng, lat, altitude),
    } as unknown as GlobeMethods;
    const system = createOceanCurrentParticleSystem(grid, globe, { count: 1, random: () => 0.35 });

    updateOceanCurrentParticleSystem(system, globe, 0);
    updateOceanCurrentParticleSystem(system, globe, 16);
    system.seeds[0].age = 10;
    grid.u.fill(grid.fillValue);
    grid.v.fill(grid.fillValue);
    updateOceanCurrentParticleSystem(system, globe, 32);

    grid.u.fill(160);
    grid.v.fill(80);
    for (let time = 200; time <= 1000; time += 100) {
      updateOceanCurrentParticleSystem(system, globe, time);
    }

    expect(system.respawnCountdown[0]).toBe(0);
    expect(system.trailLastTime).toBe(0);
    const oldestHistoryPoint = [...system.histories[0][0]];

    updateOceanCurrentParticleSystem(system, globe, 8000);
    expect(system.trailLastTime).toBe(8000);
    expect(system.histories[0][0]).not.toEqual(oldestHistoryPoint);

    system.points.geometry.dispose();
    system.trails.geometry.dispose();
    system.fieldTrails.geometry.dispose();
    system.material.dispose();
    system.trailMaterial.dispose();
  });
});

describe('cloud and water path rendering', () => {
  it('uses an expanded invisible snap corridor for interactive water paths', () => {
    expect(EARTH_WATER_PATH_HOVER_PRECISION).toBe(6);

    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -10, 0), new THREE.Vector3(0, 10, 0)]),
      new THREE.LineBasicMaterial(),
    );
    const raycaster = new THREE.Raycaster();
    raycaster.ray.origin.set(5.5, 0, 10);
    raycaster.ray.direction.set(0, 0, -1);
    raycaster.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

    raycaster.params.Line.threshold = EARTH_WATER_PATH_HOVER_PRECISION;
    expect(raycaster.intersectObject(line)).toHaveLength(1);

    raycaster.params.Line.threshold = 0.35;
    expect(raycaster.intersectObject(line)).toHaveLength(0);

    line.geometry.dispose();
    (line.material as THREE.Material).dispose();
  });

  it('uses the same snap threshold for Line2 fat-line picking', () => {
    const geometry = new LineGeometry();
    geometry.setPositions([0, -10, 0, 0, 10, 0]);
    const material = new LineMaterial({ linewidth: 1, resolution: new THREE.Vector2(1180, 628) });
    const line = new Line2(geometry, material);
    line.computeLineDistances();

    const camera = new THREE.PerspectiveCamera(50, 1180 / 628, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const raycaster = new THREE.Raycaster();
    raycaster.camera = camera;
    raycaster.setFromCamera(new THREE.Vector2((3 * 2) / 1180, 0), camera);

    raycaster.params.Line2 = { threshold: EARTH_WATER_PATH_HOVER_PRECISION };
    expect(raycaster.intersectObject(line)).toHaveLength(1);

    raycaster.params.Line2 = { threshold: 0.35 };
    expect(raycaster.intersectObject(line)).toHaveLength(0);

    geometry.dispose();
    material.dispose();
  });

  it('advances the sun through one complete simulated day cycle', () => {
    expect(getEarthSunDirectionAt(0).toArray()).toEqual(
      earthSunDirection.toArray().map((value) => expect.closeTo(value, 6)),
    );

    const quarterCycle = getEarthSunDirectionAt(EARTH_DAY_CYCLE_MS / 4);
    expect(quarterCycle.y).toBeCloseTo(earthSunDirection.y, 6);
    // A negative quarter turn around +Y maps (x, y, z) to (-z, y, x), moving the sun westward.
    expect(quarterCycle.x).toBeCloseTo(-earthSunDirection.z, 6);
    expect(quarterCycle.z).toBeCloseTo(earthSunDirection.x, 6);

    const fullCycle = getEarthSunDirectionAt(EARTH_DAY_CYCLE_MS);
    expect(fullCycle.x).toBeCloseTo(earthSunDirection.x, 6);
    expect(fullCycle.y).toBeCloseTo(earthSunDirection.y, 6);
    expect(fullCycle.z).toBeCloseTo(earthSunDirection.z, 6);
  });

  it('uses the bundled static cloud texture as one coherent layer', () => {
    const texture = new THREE.Texture();
    const material = createCloudMaterial(texture);

    expect(material.blending).toBe(THREE.NormalBlending);
    expect(material.transparent).toBe(true);
    expect(material.depthWrite).toBe(false);
    expect(material.uniforms.layerOpacity.value).toBeCloseTo(0.42);
    expect(material.fragmentShader).not.toContain('cloudWindMap');
    expect(material.fragmentShader).not.toContain('cloudUv');
    expect(material.fragmentShader).not.toContain('cloudSample');
    expect(material.fragmentShader).toContain('float cloud = texture2D(cloudMap, vUv).r');
    expect(material.fragmentShader).toContain('float polarFade');
    expect(material.fragmentShader).toContain(
      `smoothstep(${EARTH_TERMINATOR_START}, ${EARTH_TERMINATOR_END}, dot(normalize(vWorldNormal), normalize(sunDirection)))`,
    );
    expect(material.fragmentShader).not.toContain('float phase0');
    expect(material.fragmentShader).not.toContain('float phase1');
    expect(material.fragmentShader).toContain('float breathing');
    expect(material.fragmentShader).not.toContain('weatherWarp');
    expect(material.fragmentShader).not.toContain('warpedUv');
    expect(material.fragmentShader).not.toContain('time * 0.0000048');

    texture.dispose();
    material.dispose();
  });

  it('keeps lake outlines at the same altitude as the lake fill', () => {
    const altitudes = scienceLayersData.lakes.paths.flatMap((path) => path.points.map((point) => point[2]));
    expect(new Set(altitudes)).toEqual(new Set([0.006]));
  });

  it('keeps rivers and lakes in distinct blue water colors', () => {
    const river = getEarthPathColor({ id: 'river-0', layer: 'rivers', points: [] });
    const riverGlow = getEarthPathColor({ id: 'river-0-glow', layer: 'rivers', points: [] });
    const lake = getEarthPathColor({ id: 'lake-0', layer: 'lakes', points: [] });
    expect(river).toEqual(['rgba(18, 67, 120, 0.46)', 'rgba(44, 133, 196, 0.96)', 'rgba(129, 202, 235, 0.86)']);
    expect(riverGlow).toBe('rgba(40, 112, 178, 0.14)');
    expect(lake).toBe('rgba(58, 146, 177, 0.58)');
    expect(EARTH_LAKE_STROKE_COLOR).toBe('rgba(105, 197, 222, 0.78)');
    expect(getEarthPathColor({ id: 'river-0', layer: 'rivers', points: [] }, 'hovered')).toEqual([
      'rgba(92, 197, 250, 0.38)',
      'rgba(167, 232, 255, 1)',
      'rgba(238, 252, 255, 0.88)',
    ]);
    expect(getEarthPathColor({ id: 'lake-0', layer: 'lakes', points: [] }, 'selected')).toBe(
      'rgba(205, 250, 255, 0.98)',
    );

    const riverPath = { id: 'river-0', layer: 'rivers' as const, points: [] };
    const riverGlowPath = { id: 'river-0-glow', layer: 'rivers' as const, points: [] };
    const riverMotion = getEarthPathMotion(riverPath);
    expect(EARTH_RIVER_STROKE).toBe(0.87);
    expect(EARTH_RIVER_GLOW_STROKE).toBe(1.82);
    expect(riverMotion).toEqual({ stroke: 0.87, dashLength: 0.24, dashGap: 0.16, animationTime: 8400 });
    expect(getEarthPathStrokeWidth(riverPath)).toBe(0.87);
    expect(getEarthPathStrokeWidth(riverPath, 'hovered')).toBeCloseTo(1.305, 6);
    expect(getEarthPathStrokeWidth(riverPath, 'selected')).toBeCloseTo(1.653, 6);
    expect(getEarthPathStrokeWidth(riverGlowPath)).toBe(1.82);
    expect(getEarthPathStrokeWidth(riverGlowPath, 'hovered')).toBeCloseTo(2.73, 6);
    expect(getEarthPathStrokeWidth(riverGlowPath, 'selected')).toBeCloseTo(3.458, 6);
    expect(getEarthPathMotion({ id: 'river-0', layer: 'rivers', points: [] }, true).animationTime).toBe(0);
  });
});
