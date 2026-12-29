import * as THREE from 'three';
import type { GlobeMethods } from 'react-globe.gl';
import {
  advanceOceanCurrentParticle,
  advanceWindParticle,
  isOceanCurrentSegmentValid,
  sampleOceanCurrentGrid,
  sampleWindGrid,
} from './earthScience';
import type { EarthCityLight, EarthPathDatum, EarthWindVectorGrid, WindParticleState } from './earthScience';

export const earthSunDirection = new THREE.Vector3(-0.95, 0.18, 0.32).normalize();
export const EARTH_DAY_CYCLE_MS = 50_000;
export const EARTH_WATER_PATH_HOVER_PRECISION = 6;
export const EARTH_RIVER_STROKE = 0.87;
export const EARTH_RIVER_GLOW_STROKE = 1.82;
export const EARTH_LAKE_STROKE_COLOR = 'rgba(105, 197, 222, 0.78)';
export const EARTH_TERMINATOR_START = -0.14;
export const EARTH_TERMINATOR_END = 0.22;
export const EARTH_ATMOSPHERE_SCALE = 1.075;
export const EARTH_ATMOSPHERE_MAX_DPR = 1.5;
export const EARTH_CURRENT_ALTITUDE = 0.013;
export const EARTH_WIND_ALTITUDE = 0.014;
export const EARTH_CLOUD_ALTITUDE = 0.016;
export const EARTH_CURRENT_MIN_SPEED = 0.05;
export const EARTH_CURRENT_PARTICLE_COUNT = 2_400;
export const EARTH_CURRENT_FIELD_SEED_COUNT = 1_600;
export const EARTH_CURRENT_SEED_WEIGHT_REFERENCE = 0.65;
export const EARTH_CURRENT_EQUATOR_DENSITY_FACTOR = 0.65;
export const EARTH_CURRENT_TRAIL_SEGMENTS = 6;
export const EARTH_CURRENT_TRAIL_SAMPLE_SECONDS = 8;
export const EARTH_CURRENT_FIELD_SEGMENTS = 12;
export const EARTH_CURRENT_FIELD_STEP_SECONDS = 11;
export const EARTH_CURRENT_TRAIL_FADE_IN_SECONDS = 2.5;
export const EARTH_CURRENT_TRAIL_FADE_OUT_SECONDS = 5;
export const EARTH_CURRENT_RESPAWN_FADE_SECONDS = 0.75;
export const EARTH_CLOUD_LAYER_RENDER_ORDER = 1;
export const EARTH_ATMOSPHERE_LAYER_RENDER_ORDER = 2;
export const EARTH_FLOW_FIELD_RENDER_ORDER = { field: 0.2, trails: 0.3, heads: 0.4 } as const;
const earthSunAxis = new THREE.Vector3(0, 1, 0);

export function getEarthSunDirectionAt(elapsedMs: number, target = new THREE.Vector3()): THREE.Vector3 {
  const normalizedTime = ((elapsedMs % EARTH_DAY_CYCLE_MS) + EARTH_DAY_CYCLE_MS) % EARTH_DAY_CYCLE_MS;
  const angle = -((normalizedTime / EARTH_DAY_CYCLE_MS) * Math.PI * 2);
  return target.copy(earthSunDirection).applyAxisAngle(earthSunAxis, angle).normalize();
}

export function createAtmosphereMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      sunDirection: { value: earthSunDirection.clone() },
      intensity: { value: 0 },
      dayNight: { value: 1 },
      planetRadius: { value: 100 },
      atmosphereRadius: { value: 100 * EARTH_ATMOSPHERE_SCALE },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      varying vec3 vWorldCenter;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        vWorldCenter = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirection;
      uniform float intensity;
      uniform float dayNight;
      uniform float planetRadius;
      uniform float atmosphereRadius;
      varying vec3 vWorldPosition;
      varying vec3 vWorldCenter;

      const int MIN_PRIMARY_STEPS = 6;
      const int MAX_PRIMARY_STEPS = 8;
      const int LIGHT_STEPS = 4;
      const float PI = 3.14159265359;

      vec2 intersectSphere(vec3 origin, vec3 direction, vec3 center, float radius) {
        vec3 offset = origin - center;
        float b = dot(offset, direction);
        float c = dot(offset, offset) - radius * radius;
        float discriminant = b * b - c;
        if (discriminant < 0.0) return vec2(-1.0);
        float root = sqrt(discriminant);
        return vec2(-b - root, -b + root);
      }

      float rayleighPhase(float mu) {
        return (3.0 / (16.0 * PI)) * (1.0 + mu * mu);
      }

      float miePhase(float mu, float g) {
        float g2 = g * g;
        float numerator = (1.0 - g2) * (1.0 + mu * mu);
        float denominator = (2.0 + g2) * pow(1.0 + g2 - 2.0 * g * mu, 1.5);
        return (3.0 / (8.0 * PI)) * numerator / denominator;
      }

      float atmosphereDensity(vec3 position, vec3 center, float scaleHeight) {
        float height = max(length(position - center) - planetRadius, 0.0);
        return exp(-height / scaleHeight);
      }

      void main() {
        vec3 rayOrigin = cameraPosition;
        vec3 rayDirection = normalize(vWorldPosition - rayOrigin);
        vec3 planetCenter = vWorldCenter;
        vec3 sunDir = normalize(sunDirection);

        vec2 atmosphereHit = intersectSphere(rayOrigin, rayDirection, planetCenter, atmosphereRadius);
        if (atmosphereHit.y <= 0.0) discard;

        float marchStart = max(atmosphereHit.x, 0.0);
        float marchEnd = atmosphereHit.y;
        vec2 planetHit = intersectSphere(rayOrigin, rayDirection, planetCenter, planetRadius);
        if (planetHit.x > marchStart) marchEnd = min(marchEnd, planetHit.x);

        vec3 rayOffset = rayOrigin - planetCenter;
        float rayImpact = length(rayOffset - rayDirection * dot(rayOffset, rayDirection));
        float limbRatio = clamp(rayImpact / atmosphereRadius, 0.0, 1.0);
        int primarySteps = limbRatio > 0.35 ? MAX_PRIMARY_STEPS : MIN_PRIMARY_STEPS;
        float segmentLength = (marchEnd - marchStart) / float(primarySteps);
        if (segmentLength <= 0.0) discard;

        float atmosphereThickness = atmosphereRadius - planetRadius;
        float scaleHeight = atmosphereThickness * 0.16;
        float mu = dot(-rayDirection, sunDir);
        float phaseR = rayleighPhase(mu);
        float phaseM = miePhase(mu, 0.76);
        vec3 betaR = vec3(0.0058, 0.0135, 0.0331);
        float betaM = 0.0048;

        vec3 opticalDepthR = vec3(0.0);
        float opticalDepthM = 0.0;
        vec3 rayleighScattering = vec3(0.0);
        float mieScattering = 0.0;
        vec3 airglowScattering = vec3(0.0);
        vec3 twilightScattering = vec3(0.0);
        float pixelNoise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float sampleJitter = pixelNoise - 0.5;

        for (int primaryStep = 0; primaryStep < MAX_PRIMARY_STEPS; primaryStep++) {
          if (primaryStep >= primarySteps) break;
          float sampleOffset = clamp(float(primaryStep) + 0.5 + sampleJitter, 0.02, 0.98);
          float sampleDistance = marchStart + sampleOffset * segmentLength;
          vec3 samplePosition = rayOrigin + rayDirection * sampleDistance;
          float density = atmosphereDensity(samplePosition, planetCenter, scaleHeight);
          float densityLength = density * segmentLength;

          opticalDepthR += betaR * densityLength;
          opticalDepthM += betaM * densityLength;
          vec3 transmittanceToCamera = exp(-(opticalDepthR + vec3(opticalDepthM)));

          vec2 lightAtmosphereHit = intersectSphere(samplePosition, sunDir, planetCenter, atmosphereRadius);
          float lightDistance = max(lightAtmosphereHit.y, 0.0);
          float lightStepLength = lightDistance / float(LIGHT_STEPS);
          vec3 lightOpticalDepthR = vec3(0.0);
          float lightOpticalDepthM = 0.0;

          for (int lightStep = 0; lightStep < LIGHT_STEPS; lightStep++) {
            vec3 lightPosition = samplePosition + sunDir * ((float(lightStep) + 0.5) * lightStepLength);
            float lightDensityLength =
              atmosphereDensity(lightPosition, planetCenter, scaleHeight) * lightStepLength;
            lightOpticalDepthR += betaR * lightDensityLength;
            lightOpticalDepthM += betaM * lightDensityLength;
          }

          float sunFacing = dot(normalize(samplePosition - planetCenter), sunDir);
          float sunVisibility = smoothstep(${EARTH_TERMINATOR_START}, ${EARTH_TERMINATOR_END}, sunFacing);
          vec3 sunTransmittance = exp(-(lightOpticalDepthR + vec3(lightOpticalDepthM)));
          vec3 sunlight = mix(vec3(1.0), sunTransmittance * sunVisibility, dayNight);

          rayleighScattering += transmittanceToCamera * sunlight * densityLength;
          mieScattering += dot(transmittanceToCamera * sunlight, vec3(1.0 / 3.0)) * densityLength;
          float nightSide = 1.0 - smoothstep(-0.18, 0.18, sunFacing);
          airglowScattering += transmittanceToCamera * nightSide * densityLength;
          float twilight = sunVisibility * (1.0 - smoothstep(0.22, 0.55, sunFacing)) * dayNight;
          twilightScattering += transmittanceToCamera * twilight * densityLength;
        }

        vec3 extinction = opticalDepthR + vec3(opticalDepthM);
        vec3 transmittance = exp(-extinction);
        vec3 rayleighContribution = rayleighScattering * betaR * phaseR * 26.0;
        vec3 mieContribution = vec3(betaM * mieScattering * phaseM * 10.0);
        vec3 scattering =
          rayleighContribution +
          mieContribution +
          airglowScattering * vec3(0.0025, 0.008, 0.022) * dayNight +
          twilightScattering * vec3(0.016, 0.004, 0.0008);
        float alpha = (1.0 - transmittance.b) * 0.88;
        float dither = pixelNoise - 0.5;
        alpha = clamp(alpha * intensity + dither * 0.004 * intensity, 0.0, 0.62);
        vec3 color = scattering / max(alpha, 0.002);
        color = color / (1.0 + color * 0.35);
        gl_FragColor = vec4(color * alpha, alpha);
      }
    `,
    transparent: true,
    blending: THREE.NormalBlending,
    premultipliedAlpha: true,
    side: THREE.FrontSide,
    depthWrite: false,
  });
}

export function createCloudMaterial(texture: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      cloudMap: { value: texture },
      sunDirection: { value: earthSunDirection.clone() },
      time: { value: 0 },
      opacity: { value: 0 },
      layerOpacity: { value: 0.42 },
      dayNight: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D cloudMap;
      uniform vec3 sunDirection;
      uniform float time;
      uniform float opacity;
      uniform float layerOpacity;
      uniform float dayNight;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;

      void main() {
        float cloud = texture2D(cloudMap, vUv).r;
        cloud = smoothstep(0.035, 0.82, cloud);
        float polarFade = smoothstep(0.015, 0.075, min(vUv.y, 1.0 - vUv.y));
        float breathing = 0.985 + 0.015 * sin(time * 0.00032 + 1.7);
        float sunSide = smoothstep(${EARTH_TERMINATOR_START}, ${EARTH_TERMINATOR_END}, dot(normalize(vWorldNormal), normalize(sunDirection)));
        float silverLining =
          pow(max(dot(normalize(cameraPosition - vWorldPosition), normalize(sunDirection)), 0.0), 10.0) * dayNight;
        float neutralLight = mix(0.68, sunSide, dayNight);
        vec3 color = mix(vec3(0.16, 0.23, 0.30), vec3(0.90, 0.96, 1.0), 0.28 + neutralLight * 0.72);
        color += vec3(1.0, 0.84, 0.64) * silverLining * 0.18;
        float alpha =
          cloud * opacity * layerOpacity * polarFade * breathing * (0.30 + sunSide * 0.76) * (0.55 + neutralLight * 0.45);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
}

export type EarthPathInteractionState = 'default' | 'hovered' | 'selected';

export function getEarthPathColor(
  path: EarthPathDatum,
  interaction: EarthPathInteractionState = 'default',
): string | string[] {
  const glow = path.id.endsWith('-glow');
  if (path.layer === 'wind') return 'rgba(183, 245, 232, 0.4)';
  if (path.layer === 'rivers') {
    if (interaction === 'selected') {
      return glow
        ? 'rgba(156, 231, 255, 0.48)'
        : ['rgba(127, 221, 255, 0.48)', 'rgba(223, 249, 255, 1)', 'rgba(255, 255, 255, 0.94)'];
    }
    if (interaction === 'hovered') {
      return glow
        ? 'rgba(116, 210, 255, 0.36)'
        : ['rgba(92, 197, 250, 0.38)', 'rgba(167, 232, 255, 1)', 'rgba(238, 252, 255, 0.88)'];
    }
    return glow
      ? 'rgba(40, 112, 178, 0.14)'
      : ['rgba(18, 67, 120, 0.46)', 'rgba(44, 133, 196, 0.96)', 'rgba(129, 202, 235, 0.86)'];
  }
  if (path.layer === 'lakes') {
    if (interaction === 'selected') return 'rgba(205, 250, 255, 0.98)';
    if (interaction === 'hovered') return 'rgba(151, 235, 250, 0.92)';
    return 'rgba(58, 146, 177, 0.58)';
  }
  if (glow) return 'rgba(56, 146, 255, 0.22)';
  return ['rgba(38, 116, 220, 0.3)', 'rgba(92, 190, 255, 1)', 'rgba(230, 249, 255, 0.82)'];
}

export type EarthPathMotion = {
  stroke: number;
  dashLength: number;
  dashGap: number;
  animationTime: number;
};

export function getEarthPathMotion(path: EarthPathDatum, reducedMotion = false): EarthPathMotion {
  const glow = path.id.endsWith('-glow');
  if (glow) {
    return {
      stroke: path.layer === 'rivers' ? EARTH_RIVER_GLOW_STROKE : 1,
      dashLength: 1,
      dashGap: 0,
      animationTime: 0,
    };
  }
  if (path.layer === 'wind') {
    return { stroke: 0.36, dashLength: 0.08, dashGap: 0.2, animationTime: reducedMotion ? 0 : 7200 };
  }
  if (path.layer === 'lakes') {
    return { stroke: 0.34, dashLength: 1, dashGap: 0, animationTime: 0 };
  }
  return { stroke: EARTH_RIVER_STROKE, dashLength: 0.24, dashGap: 0.16, animationTime: reducedMotion ? 0 : 8400 };
}

export function getEarthPathStrokeWidth(
  path: EarthPathDatum,
  interaction: EarthPathInteractionState = 'default',
  reducedMotion = false,
): number {
  const baseStroke = getEarthPathMotion(path, reducedMotion).stroke;
  if (path.layer !== 'rivers' && path.layer !== 'lakes') return baseStroke;
  if (interaction === 'selected') return baseStroke * 1.9;
  if (interaction === 'hovered') return baseStroke * 1.5;
  return baseStroke;
}

export type FlowFieldMode = 'wind' | 'current';

type FlowFieldConfig = {
  particleCount: number;
  altitude: number;
  trailSegments: number;
  trailSampleSeconds: number;
  fieldSeedCount: number;
  fieldSegments: number;
  fieldStepSeconds: number;
  timeScale: number;
  minimumSpeed: number;
  pointSizeMin: number;
  pointSizeMax: number;
  pointScale: number;
  speedNormalization: number;
};

type FlowFieldParticleSystemBase = {
  mode: FlowFieldMode;
  object: THREE.Group;
  points: THREE.Points;
  trails: THREE.LineSegments;
  fieldTrails: THREE.LineSegments;
  material: THREE.ShaderMaterial;
  trailMaterial: THREE.ShaderMaterial;
  seeds: WindParticleState[];
  positions: Float32Array;
  colors: Float32Array;
  trailPositions: Float32Array;
  trailColors: Float32Array;
  trailOpacities: Float32Array;
  alphas: Float32Array;
  baseAlphas: Float32Array;
  respawnCountdown: Float32Array;
  previousHistories: Array<Array<[number, number]>>;
  histories: Array<Array<[number, number]>>;
  grid: EarthWindVectorGrid;
  speeds: Float32Array;
  vs: Float32Array;
  trailValidity: Uint8Array;
  lastTime: number | null;
  trailLastTime: number | null;
  random: () => number;
  config: FlowFieldConfig;
};

export type WindParticleSystem = FlowFieldParticleSystemBase & { mode: 'wind' };
export type OceanCurrentParticleSystem = FlowFieldParticleSystemBase & { mode: 'current' };
export type FlowFieldParticleSystem = WindParticleSystem | OceanCurrentParticleSystem;

const WIND_CONFIG: FlowFieldConfig = {
  particleCount: 1_800,
  altitude: EARTH_WIND_ALTITUDE,
  trailSegments: 6,
  trailSampleSeconds: 0.95,
  fieldSeedCount: 900,
  fieldSegments: 9,
  fieldStepSeconds: 1.05,
  timeScale: 10_800,
  minimumSpeed: 0.03,
  pointSizeMin: 1.0,
  pointSizeMax: 1.45,
  pointScale: 1,
  speedNormalization: 22,
};
const CURRENT_CONFIG: FlowFieldConfig = {
  particleCount: EARTH_CURRENT_PARTICLE_COUNT,
  altitude: EARTH_CURRENT_ALTITUDE,
  trailSegments: EARTH_CURRENT_TRAIL_SEGMENTS,
  trailSampleSeconds: EARTH_CURRENT_TRAIL_SAMPLE_SECONDS,
  fieldSeedCount: EARTH_CURRENT_FIELD_SEED_COUNT,
  fieldSegments: EARTH_CURRENT_FIELD_SEGMENTS,
  fieldStepSeconds: EARTH_CURRENT_FIELD_STEP_SECONDS,
  timeScale: 42_000,
  minimumSpeed: EARTH_CURRENT_MIN_SPEED,
  pointSizeMin: 0.95,
  pointSizeMax: 1.35,
  pointScale: 1.24,
  speedNormalization: 0.8,
};
const WIND_FIELD_GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const WIND_SLOW_COLOR = new THREE.Color('#5cd1cc');
const WIND_MEDIUM_COLOR = new THREE.Color('#b8f5e8');
const WIND_FAST_COLOR = new THREE.Color('#f2ffff');
const CURRENT_COLD_COLOR = new THREE.Color('#53d8eb');
const CURRENT_WARM_COLOR = new THREE.Color('#ff896f');
const CURRENT_FAST_COLOR = new THREE.Color('#fff1dc');

function sampleFlowGrid(mode: FlowFieldMode, grid: EarthWindVectorGrid, lat: number, lng: number) {
  return mode === 'current' ? sampleOceanCurrentGrid(grid, lat, lng) : sampleWindGrid(grid, lat, lng);
}

function advanceFlowParticle(
  mode: FlowFieldMode,
  particle: WindParticleState,
  grid: EarthWindVectorGrid,
  deltaSeconds: number,
  timeScale: number,
) {
  return mode === 'current'
    ? advanceOceanCurrentParticle(particle, grid, deltaSeconds, timeScale)
    : advanceWindParticle(particle, grid, deltaSeconds, timeScale);
}

function createDeterministicRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

export function getCurrentLatitudeDensityFactor(lat: number) {
  const transition = THREE.MathUtils.smoothstep(Math.abs(lat), 6, 24);
  return THREE.MathUtils.lerp(EARTH_CURRENT_EQUATOR_DENSITY_FACTOR, 1, transition);
}

export function getCurrentSeedWeight(speed: number, lat: number) {
  const speedWeight = Math.min(1, Math.max(0, speed / EARTH_CURRENT_SEED_WEIGHT_REFERENCE) ** 1.25);
  return speedWeight * getCurrentLatitudeDensityFactor(lat);
}

export function getCurrentTrailLifecycleAlpha(age: number, lifetime: number) {
  if (!Number.isFinite(age) || !Number.isFinite(lifetime) || lifetime <= 0) return 0;
  const clampedAge = Math.max(0, Math.min(lifetime, age));
  const fadeInEnd = Math.min(EARTH_CURRENT_TRAIL_FADE_IN_SECONDS, lifetime);
  const fadeOutStart = Math.max(fadeInEnd, lifetime - EARTH_CURRENT_TRAIL_FADE_OUT_SECONDS);
  const fadeIn = THREE.MathUtils.smoothstep(clampedAge, 0, fadeInEnd);
  const fadeOut = 1 - THREE.MathUtils.smoothstep(clampedAge, fadeOutStart, lifetime);
  return Math.min(fadeIn, fadeOut);
}

export function getCurrentRespawnAlpha(remainingSeconds: number) {
  if (remainingSeconds <= 0) return 0;
  if (remainingSeconds >= EARTH_CURRENT_RESPAWN_FADE_SECONDS) return 1;
  const remainingRatio = remainingSeconds / EARTH_CURRENT_RESPAWN_FADE_SECONDS;
  return THREE.MathUtils.smoothstep(remainingRatio, 0, 1);
}

function createFlowSeed(mode: FlowFieldMode, grid: EarthWindVectorGrid, random: () => number): WindParticleState {
  let seed: WindParticleState = { lat: 0, lng: 0, age: 0, lifetime: 18, phase: 0 };
  const minimumSpeed = mode === 'current' ? EARTH_CURRENT_MIN_SPEED : 0.03;
  for (let attempt = 0; attempt < 160; attempt += 1) {
    const lat = (Math.asin(2 * random() - 1) * 180) / Math.PI;
    seed = {
      lat: Math.max(-88, Math.min(88, lat)),
      lng: random() * 360 - 180,
      age: 0,
      lifetime: mode === 'current' ? 24 + random() * 34 : 18 + random() * 28,
      phase: random() * Math.PI * 2,
    };
    const speed = sampleFlowGrid(mode, grid, seed.lat, seed.lng).speed;
    if (speed < minimumSpeed) continue;
    if (mode === 'wind' || random() <= getCurrentSeedWeight(speed, seed.lat)) break;
  }
  return seed;
}

function getWindColor(speed: number, target = new THREE.Color()) {
  const mediumMix = THREE.MathUtils.smoothstep(speed, 2, 10);
  const fastMix = THREE.MathUtils.smoothstep(speed, 10, 22);
  return target.copy(WIND_SLOW_COLOR).lerp(WIND_MEDIUM_COLOR, mediumMix).lerp(WIND_FAST_COLOR, fastMix);
}

function getCurrentColor(lat: number, v: number, speed: number, target = new THREE.Color()) {
  const hemisphere = lat < 0 ? -1 : 1;
  const meridionalFraction = speed > 0.01 ? (v * hemisphere) / speed : 0;
  const warmMix = THREE.MathUtils.smoothstep(meridionalFraction, 0.12, 0.55);
  target.copy(CURRENT_COLD_COLOR).lerp(CURRENT_WARM_COLOR, warmMix);
  return target.lerp(CURRENT_FAST_COLOR, Math.min(speed / 1.2, 1) * 0.16);
}

function getFlowColor(mode: FlowFieldMode, speed: number, lat: number, v: number, target = new THREE.Color()) {
  return mode === 'current' ? getCurrentColor(lat, v, speed, target) : getWindColor(speed, target);
}

const FLOW_RADIANS_PER_DEGREE = Math.PI / 180;

function writeFlowCartesian(positions: Float32Array, offset: number, lat: number, lng: number, radius: number) {
  const phi = (90 - lat) * FLOW_RADIANS_PER_DEGREE;
  const theta = (90 - lng) * FLOW_RADIANS_PER_DEGREE;
  const phiSin = Math.sin(phi);
  positions[offset] = radius * phiSin * Math.cos(theta);
  positions[offset + 1] = radius * Math.cos(phi);
  positions[offset + 2] = radius * phiSin * Math.sin(theta);
}

function writeFlowPosition(
  system: FlowFieldParticleSystem,
  index: number,
  seed: WindParticleState,
  globe: GlobeMethods,
  renderLat = seed.lat,
  renderLng = seed.lng,
) {
  const radius = (globe.getGlobeRadius?.() ?? 100) * (1 + system.config.altitude);
  writeFlowCartesian(system.positions, index * 3, renderLat, renderLng, radius);
  getFlowColor(system.mode, system.speeds[index], seed.lat, system.vs[index]).toArray(system.colors, index * 3);
}

export function interpolateFlowTrailPoint(
  from: [number, number],
  to: [number, number],
  progress: number,
): [number, number] {
  const longitudeDelta = ((((to[1] - from[1] + 540) % 360) + 360) % 360) - 180;
  const longitude = ((((from[1] + longitudeDelta * progress + 180) % 360) + 360) % 360) - 180;
  return [from[0] + (to[0] - from[0]) * progress, longitude];
}

function traceFlowHistory(
  mode: FlowFieldMode,
  seed: WindParticleState,
  grid: EarthWindVectorGrid,
  trailSegments: number,
  sampleSeconds: number,
  timeScale: number,
): Array<[number, number]> {
  const history: Array<[number, number]> = [];
  let state = { ...seed, age: 0 };
  for (let index = 0; index < trailSegments + 1; index += 1) {
    history.unshift([state.lat, state.lng]);
    state = advanceFlowParticle(mode, state, grid, -sampleSeconds, timeScale);
  }
  return history;
}

function writeFlowTrail(
  system: FlowFieldParticleSystem,
  index: number,
  globe: GlobeMethods,
  progress: number,
  updateColors: boolean,
  lifecycleAlpha: number,
  transitionAlpha: number,
) {
  const previous = system.previousHistories[index];
  const current = system.histories[index];
  const seed = system.seeds[index];
  const speed = system.speeds[index];
  const color = getFlowColor(system.mode, speed, seed.lat, system.vs[index]);
  const speedBrightness =
    system.mode === 'current' ? 0.35 + Math.min(speed / 0.8, 1) ** 0.7 * 0.65 : 0.7 + Math.min(speed / 24, 1) * 0.3;
  const radius = (globe.getGlobeRadius?.() ?? 100) * (1 + system.config.altitude);
  for (let segment = 0; segment < system.config.trailSegments; segment += 1) {
    const offset = (index * system.config.trailSegments + segment) * 2;
    const trailIndex = index * system.config.trailSegments + segment;
    const [startLat, startLng] = interpolateFlowTrailPoint(previous[segment], current[segment], progress);
    const [endLat, endLng] = interpolateFlowTrailPoint(previous[segment + 1], current[segment + 1], progress);
    const valid = system.trailValidity[trailIndex] === 1;
    writeFlowCartesian(system.trailPositions, offset * 3, startLat, startLng, radius);
    writeFlowCartesian(system.trailPositions, offset * 3 + 3, endLat, endLng, radius);
    if (updateColors) {
      color.toArray(system.trailColors, offset * 3);
      color.toArray(system.trailColors, (offset + 1) * 3);
    }
    const tailProgress = segment / system.config.trailSegments;
    const headProgress = (segment + 1) / system.config.trailSegments;
    const trailScale = system.mode === 'current' ? 1.55 : 1;
    const alphaScale = valid ? lifecycleAlpha * transitionAlpha : 0;
    system.trailOpacities[offset] = (0.015 + tailProgress ** 1.7 * 0.48) * speedBrightness * trailScale * alphaScale;
    system.trailOpacities[offset + 1] =
      (0.025 + headProgress ** 1.7 * 0.66) * speedBrightness * trailScale * alphaScale;
  }
}

function createFlowTrailMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: `
      attribute float aAlpha;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(vColor, vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexColors: true,
  });
}

function createFlowFieldTrails(
  mode: FlowFieldMode,
  grid: EarthWindVectorGrid,
  globe: GlobeMethods,
  config: FlowFieldConfig,
) {
  const seeds: WindParticleState[] = [];
  if (mode === 'wind') {
    const latitudeExtent = 0.975;
    for (let index = 0; index < config.fieldSeedCount; index += 1) {
      const z = -latitudeExtent + (2 * latitudeExtent * (index + 0.5)) / config.fieldSeedCount;
      const lat = (Math.asin(z) * 180) / Math.PI;
      const lng = (((((index * WIND_FIELD_GOLDEN_ANGLE * 180) / Math.PI + 180) % 360) + 360) % 360) - 180;
      seeds.push({ lat, lng, age: 0, lifetime: 999, phase: 0 });
    }
  } else {
    let candidate = 0;
    while (seeds.length < config.fieldSeedCount && candidate < config.fieldSeedCount * 24) {
      const seed = createFlowSeed(mode, grid, createDeterministicRandom(candidate + 1));
      if (sampleFlowGrid(mode, grid, seed.lat, seed.lng).speed >= config.minimumSpeed) seeds.push(seed);
      candidate += 1;
    }
  }

  const positions = new Float32Array(seeds.length * config.fieldSegments * 2 * 3);
  const colors = new Float32Array(seeds.length * config.fieldSegments * 2 * 3);
  const alphas = new Float32Array(seeds.length * config.fieldSegments * 2);

  for (let index = 0; index < seeds.length; index += 1) {
    let state = seeds[index];
    for (let segment = 0; segment < config.fieldSegments; segment += 1) {
      const sample = sampleFlowGrid(mode, grid, state.lat, state.lng);
      if (sample.speed < config.minimumSpeed) break;
      const next = advanceFlowParticle(mode, state, grid, config.fieldStepSeconds, config.timeScale);
      if (mode === 'current' && !isOceanCurrentSegmentValid(grid, state.lat, state.lng, next.lat, next.lng)) {
        break;
      }
      const start = globe.getCoords(state.lat, state.lng, config.altitude);
      const end = globe.getCoords(next.lat, next.lng, config.altitude);
      const offset = (index * config.fieldSegments + segment) * 2;
      positions.set([start.x, start.y, start.z, end.x, end.y, end.z], offset * 3);
      const color = getFlowColor(mode, sample.speed, state.lat, sample.v);
      color.toArray(colors, offset * 3);
      color.toArray(colors, (offset + 1) * 3);
      const tailProgress = segment / config.fieldSegments;
      const headProgress = (segment + 1) / config.fieldSegments;
      const trailScale = mode === 'current' ? 2.15 : 1;
      const speedBrightness = mode === 'current' ? 0.35 + Math.min(sample.speed / 0.8, 1) ** 0.7 * 0.65 : 1;
      alphas[offset] = (0.022 + tailProgress ** 1.4 * 0.11) * trailScale * speedBrightness;
      alphas[offset + 1] = (0.034 + headProgress ** 1.4 * 0.15) * trailScale * speedBrightness;
      state = next;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  return geometry;
}

function createFlowFieldParticleSystem(
  mode: FlowFieldMode,
  grid: EarthWindVectorGrid,
  globe: GlobeMethods,
  config: FlowFieldConfig,
  count: number,
  random: () => number,
  animateLifecycle = true,
): FlowFieldParticleSystem {
  const particleCount = Math.max(1, count);
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const trailPositions = new Float32Array(particleCount * config.trailSegments * 2 * 3);
  const trailColors = new Float32Array(particleCount * config.trailSegments * 2 * 3);
  const trailOpacities = new Float32Array(particleCount * config.trailSegments * 2);
  const trailValidity = new Uint8Array(particleCount * config.trailSegments);
  const speeds = new Float32Array(particleCount);
  const vs = new Float32Array(particleCount);
  const sizes = new Float32Array(particleCount);
  const phases = new Float32Array(particleCount);
  const alphas = new Float32Array(particleCount);
  const baseAlphas = new Float32Array(particleCount);
  const respawnCountdown = new Float32Array(particleCount);
  const seeds: WindParticleState[] = [];
  const previousHistories: Array<Array<[number, number]>> = [];
  const histories: Array<Array<[number, number]>> = [];

  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeometry.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  trailGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(trailOpacities, 1));

  const trailMaterial = createFlowTrailMaterial();
  const fieldTrails = new THREE.LineSegments(createFlowFieldTrails(mode, grid, globe, config), trailMaterial);
  fieldTrails.frustumCulled = false;
  fieldTrails.renderOrder = EARTH_FLOW_FIELD_RENDER_ORDER.field;
  fieldTrails.raycast = () => undefined;

  for (let index = 0; index < particleCount; index += 1) {
    const seed = createFlowSeed(mode, grid, random);
    const sample = sampleFlowGrid(mode, grid, seed.lat, seed.lng);
    seeds.push(seed);
    speeds[index] = sample.speed;
    vs[index] = sample.v;
    sizes[index] = config.pointSizeMin + random() * (config.pointSizeMax - config.pointSizeMin);
    phases[index] = seed.phase;
    baseAlphas[index] = 0.45 + random() * 0.3;
    alphas[index] =
      baseAlphas[index] *
      (mode === 'current' && animateLifecycle ? getCurrentTrailLifecycleAlpha(seed.age, seed.lifetime) : 1);
    histories[index] = traceFlowHistory(
      mode,
      seed,
      grid,
      config.trailSegments,
      config.trailSampleSeconds,
      config.timeScale,
    );
    previousHistories[index] = histories[index].map(([lat, lng]) => [lat, lng]);
    for (let segment = 0; segment < config.trailSegments; segment += 1) {
      const [startLat, startLng] = histories[index][segment];
      const [endLat, endLng] = histories[index][segment + 1];
      trailValidity[index * config.trailSegments + segment] =
        mode === 'wind' || isOceanCurrentSegmentValid(grid, startLat, startLng, endLat, endLng) ? 1 : 0;
    }
    writeFlowPosition(
      { mode, grid, seeds, speeds, vs, positions, colors, config } as FlowFieldParticleSystem,
      index,
      seed,
      globe,
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      opacity: { value: 0 },
      pointScale: { value: config.pointScale },
      speedNormalization: { value: config.speedNormalization },
    },
    vertexShader: `
      attribute float aSpeed;
      attribute float aSize;
      attribute float aPhase;
      attribute float aAlpha;
      uniform float time;
      uniform float opacity;
      uniform float pointScale;
      uniform float speedNormalization;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float speedRatio = clamp(aSpeed / speedNormalization, 0.0, 1.0);
        vColor = color;
        float shimmer = 0.92 + 0.08 * sin(time * 0.0011 + aPhase);
        vAlpha = opacity * aAlpha * (0.30 + speedRatio * 0.50) * shimmer;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (0.82 + speedRatio * 0.36) * pointScale * (300.0 / max(90.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float distanceToCenter = length(gl_PointCoord - vec2(0.5));
        if (distanceToCenter > 0.5) discard;
        float glow = pow(1.0 - distanceToCenter * 2.0, 2.2);
        gl_FragColor = vec4(vColor * (0.55 + glow * 1.0), glow * vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexColors: true,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = EARTH_FLOW_FIELD_RENDER_ORDER.heads;
  points.raycast = () => undefined;
  const trails = new THREE.LineSegments(trailGeometry, trailMaterial);
  trails.frustumCulled = false;
  trails.renderOrder = EARTH_FLOW_FIELD_RENDER_ORDER.trails;
  trails.raycast = () => undefined;
  const object = new THREE.Group();
  object.add(fieldTrails, trails, points);

  const system = {
    mode,
    object,
    points,
    trails,
    fieldTrails,
    material,
    trailMaterial,
    seeds,
    positions,
    colors,
    trailPositions,
    trailColors,
    trailOpacities,
    alphas,
    baseAlphas,
    respawnCountdown,
    previousHistories,
    histories,
    speeds,
    vs,
    trailValidity,
    lastTime: null,
    trailLastTime: null,
    random,
    grid,
    config,
  } as FlowFieldParticleSystem;
  for (let index = 0; index < particleCount; index += 1) {
    writeFlowTrail(
      system,
      index,
      globe,
      0,
      true,
      mode === 'current' && animateLifecycle
        ? getCurrentTrailLifecycleAlpha(seeds[index].age, seeds[index].lifetime)
        : 1,
      1,
    );
  }
  return system;
}

export function createWindParticleSystem(
  grid: EarthWindVectorGrid,
  globe: GlobeMethods,
  count = WIND_CONFIG.particleCount,
  random: () => number = Math.random,
): WindParticleSystem {
  return createFlowFieldParticleSystem('wind', grid, globe, WIND_CONFIG, count, random) as WindParticleSystem;
}

export function createOceanCurrentParticleSystem(
  grid: EarthWindVectorGrid,
  globe: GlobeMethods,
  {
    count = CURRENT_CONFIG.particleCount,
    random = Math.random,
    animateLifecycle = true,
  }: { count?: number; random?: () => number; animateLifecycle?: boolean } = {},
): OceanCurrentParticleSystem {
  return createFlowFieldParticleSystem(
    'current',
    grid,
    globe,
    CURRENT_CONFIG,
    count,
    random,
    animateLifecycle,
  ) as OceanCurrentParticleSystem;
}

function respawnFlowParticle(system: FlowFieldParticleSystem, index: number) {
  const seed = createFlowSeed(system.mode, system.grid, system.random);
  const sample = sampleFlowGrid(system.mode, system.grid, seed.lat, seed.lng);
  system.seeds[index] = seed;
  system.speeds[index] = sample.speed;
  system.vs[index] = sample.v;
  system.histories[index] = traceFlowHistory(
    system.mode,
    seed,
    system.grid,
    system.config.trailSegments,
    system.config.trailSampleSeconds,
    system.config.timeScale,
  );
  system.previousHistories[index] = system.histories[index].map(([lat, lng]) => [lat, lng]);
  const validityOffset = index * system.config.trailSegments;
  for (let segment = 0; segment < system.config.trailSegments; segment += 1) {
    system.trailValidity[validityOffset + segment] =
      system.mode === 'wind' ||
      isOceanCurrentSegmentValid(
        system.grid,
        system.histories[index][segment][0],
        system.histories[index][segment][1],
        system.histories[index][segment + 1][0],
        system.histories[index][segment + 1][1],
      )
        ? 1
        : 0;
  }
  system.respawnCountdown[index] = 0;
  return { seed, sample };
}

export function updateFlowFieldParticleSystem(system: FlowFieldParticleSystem, globe: GlobeMethods, time: number) {
  if (system.lastTime === null) {
    system.lastTime = time;
    system.trailLastTime = time;
    return;
  }
  const deltaSeconds = Math.max(0, Math.min(0.12, (time - system.lastTime) / 1000));
  system.lastTime = time;
  if (deltaSeconds === 0) return;

  const sampleMilliseconds = system.config.trailSampleSeconds * 1000;
  const updateTrails = system.trailLastTime === null || time - system.trailLastTime >= sampleMilliseconds;
  const trailProgress = updateTrails
    ? 0
    : Math.min(1, Math.max(0, (time - (system.trailLastTime ?? time)) / sampleMilliseconds));
  let styleDirty = false;

  for (let index = 0; index < system.seeds.length; index += 1) {
    let seed = system.seeds[index];
    let lifecycleAlpha = system.mode === 'current' ? getCurrentTrailLifecycleAlpha(seed.age, seed.lifetime) : 1;
    let transitionAlpha = 1;

    if (system.mode === 'current' && system.respawnCountdown[index] > 0) {
      const remaining = Math.max(0, system.respawnCountdown[index] - deltaSeconds);
      system.respawnCountdown[index] = remaining;
      if (remaining <= 0) {
        ({ seed } = respawnFlowParticle(system, index));
        system.trailLastTime = time;
        system.alphas[index] = 0;
        writeFlowPosition(system, index, seed, globe);
        writeFlowTrail(system, index, globe, 0, true, 0, 1);
        styleDirty = true;
        continue;
      } else {
        transitionAlpha = getCurrentRespawnAlpha(remaining);
        const renderedHead = interpolateFlowTrailPoint(
          system.previousHistories[index][system.config.trailSegments],
          system.histories[index][system.config.trailSegments],
          trailProgress,
        );
        system.alphas[index] = system.baseAlphas[index] * lifecycleAlpha * transitionAlpha;
        writeFlowPosition(system, index, seed, globe, renderedHead[0], renderedHead[1]);
        writeFlowTrail(system, index, globe, trailProgress, false, lifecycleAlpha, transitionAlpha);
        continue;
      }
    }

    const stepped = advanceFlowParticle(system.mode, seed, system.grid, deltaSeconds, system.config.timeScale);
    let sample = sampleFlowGrid(system.mode, system.grid, stepped.lat, stepped.lng);
    const invalidSpeed = sample.speed < system.config.minimumSpeed;
    const expired = stepped.age >= seed.lifetime;
    if (system.mode === 'current' && invalidSpeed && !expired && lifecycleAlpha > 0.02) {
      system.respawnCountdown[index] = EARTH_CURRENT_RESPAWN_FADE_SECONDS;
      transitionAlpha = getCurrentRespawnAlpha(EARTH_CURRENT_RESPAWN_FADE_SECONDS);
      const renderedHead = interpolateFlowTrailPoint(
        system.previousHistories[index][system.config.trailSegments],
        system.histories[index][system.config.trailSegments],
        trailProgress,
      );
      system.alphas[index] = system.baseAlphas[index] * lifecycleAlpha * transitionAlpha;
      writeFlowPosition(system, index, seed, globe, renderedHead[0], renderedHead[1]);
      writeFlowTrail(system, index, globe, trailProgress, false, lifecycleAlpha, transitionAlpha);
      continue;
    }

    let reset = expired || invalidSpeed;
    if (reset) {
      ({ seed, sample } = respawnFlowParticle(system, index));
      lifecycleAlpha = system.mode === 'current' ? 0 : 1;
      system.trailLastTime = time;
    } else {
      seed = { lat: stepped.lat, lng: stepped.lng, age: stepped.age, lifetime: seed.lifetime, phase: seed.phase };
      lifecycleAlpha = system.mode === 'current' ? getCurrentTrailLifecycleAlpha(seed.age, seed.lifetime) : 1;
      if (updateTrails) {
        system.previousHistories[index] = system.histories[index].map(([lat, lng]) => [lat, lng]);
        system.histories[index].shift();
        system.histories[index].push([seed.lat, seed.lng]);
        const validityOffset = index * system.config.trailSegments;
        system.trailValidity.copyWithin(
          validityOffset,
          validityOffset + 1,
          validityOffset + system.config.trailSegments,
        );
        const lastSegment = system.config.trailSegments - 1;
        const start = system.histories[index][lastSegment];
        system.trailValidity[validityOffset + lastSegment] =
          system.mode === 'wind' || isOceanCurrentSegmentValid(system.grid, start[0], start[1], seed.lat, seed.lng)
            ? 1
            : 0;
        styleDirty = true;
      }
    }

    system.seeds[index] = seed;
    system.speeds[index] = sample.speed;
    system.vs[index] = sample.v;
    system.alphas[index] = system.baseAlphas[index] * lifecycleAlpha * transitionAlpha;
    const particleProgress = reset ? 0 : trailProgress;
    const renderedHead = interpolateFlowTrailPoint(
      system.previousHistories[index][system.config.trailSegments],
      system.histories[index][system.config.trailSegments],
      particleProgress,
    );
    writeFlowPosition(system, index, seed, globe, renderedHead[0], renderedHead[1]);
    writeFlowTrail(system, index, globe, particleProgress, reset || updateTrails, lifecycleAlpha, transitionAlpha);
    if (reset) styleDirty = true;
  }

  system.points.geometry.attributes.position.needsUpdate = true;
  system.points.geometry.attributes.color.needsUpdate = true;
  system.points.geometry.attributes.aSpeed.needsUpdate = true;
  system.points.geometry.attributes.aAlpha.needsUpdate = true;
  system.trails.geometry.attributes.position.needsUpdate = true;
  system.trails.geometry.attributes.aAlpha.needsUpdate = true;
  if (styleDirty) {
    system.trails.geometry.attributes.color.needsUpdate = true;
  }
  if (updateTrails) system.trailLastTime = time;
}

export function updateWindParticleSystem(system: WindParticleSystem, globe: GlobeMethods, time: number) {
  updateFlowFieldParticleSystem(system, globe, time);
}

export function updateOceanCurrentParticleSystem(
  system: OceanCurrentParticleSystem,
  globe: GlobeMethods,
  time: number,
) {
  updateFlowFieldParticleSystem(system, globe, time);
}

export function cityLightSeed(point: EarthCityLight): number {
  const value = Math.sin(point.lat * 127.1 + point.lng * 311.7 + point.brightness * 74.7) * 43758.5453123;
  return value - Math.floor(value);
}

export function createCityLightsPoints(points: EarthCityLight[], globe: GlobeMethods, cloudTexture: THREE.Texture) {
  const count = points.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const brightness = new Float32Array(count);
  const seeds = new Float32Array(count);
  const uvs = new Float32Array(count * 2);
  for (let index = 0; index < count; index += 1) {
    const point = points[index];
    const coords = globe.getCoords(point.lat, point.lng, 0.012);
    positions[index * 3] = coords.x;
    positions[index * 3 + 1] = coords.y;
    positions[index * 3 + 2] = coords.z;
    const seed = cityLightSeed(point);
    const color = new THREE.Color(
      point.brightness >= 0.88 ? '#ffe0a0' : point.brightness >= 0.68 ? '#ffc970' : '#e9a94f',
    );
    color.toArray(colors, index * 3);
    sizes[index] = (0.7 + point.brightness * 1.55) * (0.84 + seed * 0.32);
    phases[index] = seed * Math.PI * 2;
    brightness[index] = point.brightness;
    seeds[index] = seed;
    uvs[index * 2] = (point.lng + 180) / 360;
    uvs[index * 2 + 1] = (point.lat + 90) / 180;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aUv', new THREE.BufferAttribute(uvs, 2));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      opacity: { value: 0 },
      sunDirection: { value: earthSunDirection.clone() },
      dayNight: { value: 1 },
      cloudMap: { value: cloudTexture },
      cloudOpacity: { value: 1 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute float aBrightness;
      attribute float aSeed;
      attribute vec2 aUv;
      varying vec2 vUv;
      uniform float time;
      uniform float opacity;
      uniform vec3 sunDirection;
      uniform float dayNight;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 normal = normalize(mat3(modelMatrix) * position);
        float night = (1.0 - smoothstep(${EARTH_TERMINATOR_START}, ${EARTH_TERMINATOR_END}, dot(normal, normalize(sunDirection)))) * dayNight;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float breathDepth = mix(0.012, 0.072, smoothstep(0.52, 0.92, aSeed));
        float breathWave = 0.5 + 0.5 * sin(time * (0.0009 + aSeed * 0.00055) + aPhase);
        float breathing = 1.0 - breathDepth * (1.0 - breathWave);
        vUv = aUv;
        vColor = color;
        vAlpha = opacity * night * (0.60 + aBrightness * 0.40) * breathing;
        gl_PointSize = max(1.50, aSize * (160.0 / max(90.0, -mvPosition.z)));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      varying vec2 vUv;
      uniform sampler2D cloudMap;
      uniform float cloudOpacity;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float radial = length(p);
        if (radial > 0.5) discard;

        float core = 1.0 - smoothstep(0.30, 0.50, radial);
        float cloud = texture2D(cloudMap, vUv).r;
        float cloudOcclusion = 1.0 - cloud * 0.42 * cloudOpacity;
        gl_FragColor = vec4(vColor, core * vAlpha * cloudOcclusion * 0.72);
      }
    `,
    transparent: true,
    blending: THREE.NormalBlending,
    depthWrite: false,
    vertexColors: true,
  });
  const cityPoints = new THREE.Points(geometry, material);
  cityPoints.frustumCulled = false;
  cityPoints.renderOrder = 4;
  cityPoints.raycast = () => undefined;
  return { points: cityPoints, material };
}
