import * as THREE from 'three';
import type { GlobeMethods } from 'react-globe.gl';
import { advanceWindParticle, sampleWindGrid } from './earthScience';
import type {
  EarthCityLight,
  EarthPathDatum,
  EarthPathPoint,
  EarthWindVectorGrid,
  WindParticleState,
} from './earthScience';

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
  if (path.layer === 'currents') {
    if (glow) return path.kind === 'warm' ? 'rgba(255, 118, 91, 0.2)' : 'rgba(79, 204, 239, 0.18)';
    return path.kind === 'warm'
      ? ['rgba(255, 210, 160, 0.28)', 'rgba(255, 131, 104, 1)', 'rgba(255, 232, 184, 0.78)']
      : ['rgba(102, 190, 222, 0.24)', 'rgba(90, 211, 236, 0.98)', 'rgba(202, 250, 255, 0.68)'];
  }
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
      stroke: path.layer === 'currents' ? 1.45 : path.layer === 'rivers' ? EARTH_RIVER_GLOW_STROKE : 1,
      dashLength: 1,
      dashGap: 0,
      animationTime: 0,
    };
  }
  if (path.layer === 'currents') {
    return { stroke: 0.62, dashLength: 1, dashGap: 0, animationTime: 0 };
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

type FlowSeed = {
  path: EarthPathPoint[];
  offset: number;
  speed: number;
  color: THREE.Color;
};

export type FlowParticleSystem = {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  seeds: FlowSeed[];
  positions: Float32Array;
};

export function createFlowParticleSystem(
  paths: EarthPathDatum[],
  kind: 'currents' | 'wind',
  globe: GlobeMethods,
): FlowParticleSystem {
  const perPath = kind === 'currents' ? 34 : 3;
  const count = Math.max(1, paths.length * perPath);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const seeds: FlowSeed[] = [];
  let index = 0;

  for (const path of paths) {
    const color =
      path.kind === 'warm'
        ? new THREE.Color('#ff9577')
        : path.kind === 'cold'
          ? new THREE.Color('#62d4ed')
          : new THREE.Color(kind === 'wind' ? '#c2fff5' : '#7fe9df');
    for (let particle = 0; particle < perPath; particle += 1) {
      const offset = (particle / perPath + Math.random() * 0.025) % 1;
      seeds.push({ path: path.points, offset, speed: 0.000035 + Math.random() * 0.000045, color });
      color.toArray(colors, index * 3);
      sizes[index] = kind === 'currents' ? 3.4 + Math.random() * 2.1 : 1.75 + Math.random() * 1.0;
      phases[index] = Math.random() * Math.PI * 2;
      index += 1;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      opacity: { value: 0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float time;
      uniform float opacity;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float pulse = 0.72 + 0.28 * sin(time * 0.002 + aPhase);
        vAlpha = opacity * pulse;
        gl_PointSize = aSize * (300.0 / max(90.0, -mvPosition.z));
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
        gl_FragColor = vec4(vColor * (0.8 + glow * 1.5), glow * vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexColors: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.raycast = () => undefined;
  updateFlowParticleSystem({ points, material, seeds, positions }, globe, 0);
  return { points, material, seeds, positions };
}

export function updateFlowParticleSystem(system: FlowParticleSystem, globe: GlobeMethods, time: number) {
  for (let index = 0; index < system.seeds.length; index += 1) {
    const seed = system.seeds[index];
    if (seed.path.length < 2) continue;
    const progress = (seed.offset + time * seed.speed) % 1;
    const cursor = progress * (seed.path.length - 1);
    const start = Math.floor(cursor);
    const end = Math.min(seed.path.length - 1, start + 1);
    const mix = cursor - start;
    const pointA = seed.path[start];
    const pointB = seed.path[end];
    const lat = pointA[0] + (pointB[0] - pointA[0]) * mix;
    const lng = pointA[1] + (pointB[1] - pointA[1]) * mix;
    const coords = globe.getCoords(lat, lng, pointA[2] + 0.006);
    system.positions[index * 3] = coords.x;
    system.positions[index * 3 + 1] = coords.y;
    system.positions[index * 3 + 2] = coords.z;
  }
  system.points.geometry.attributes.position.needsUpdate = true;
}

export type WindParticleSystem = {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  seeds: WindParticleState[];
  positions: Float32Array;
  grid: EarthWindVectorGrid;
  speeds: Float32Array;
  lastTime: number | null;
  random: () => number;
};

const WIND_PARTICLE_COUNT = 1_400;
const WIND_PARTICLE_ALTITUDE = 0.018;

function createWindSeed(random: () => number): WindParticleState {
  const lat = (Math.asin(2 * random() - 1) * 180) / Math.PI;
  return {
    lat: Math.max(-88, Math.min(88, lat)),
    lng: random() * 360 - 180,
    age: 0,
    lifetime: 18 + random() * 28,
    phase: random() * Math.PI * 2,
  };
}

function writeWindPosition(positions: Float32Array, index: number, seed: WindParticleState, globe: GlobeMethods) {
  const coords = globe.getCoords(seed.lat, seed.lng, WIND_PARTICLE_ALTITUDE);
  positions[index * 3] = coords.x;
  positions[index * 3 + 1] = coords.y;
  positions[index * 3 + 2] = coords.z;
}

export function createWindParticleSystem(
  grid: EarthWindVectorGrid,
  globe: GlobeMethods,
  count = WIND_PARTICLE_COUNT,
  random: () => number = Math.random,
): WindParticleSystem {
  const particleCount = Math.max(1, count);
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);
  const sizes = new Float32Array(particleCount);
  const phases = new Float32Array(particleCount);
  const alphas = new Float32Array(particleCount);
  const seeds: WindParticleState[] = [];

  for (let index = 0; index < particleCount; index += 1) {
    const seed = createWindSeed(random);
    const sample = sampleWindGrid(grid, seed.lat, seed.lng);
    seeds.push(seed);
    speeds[index] = sample.speed;
    sizes[index] = 1.35 + random() * 0.85;
    phases[index] = seed.phase;
    alphas[index] = 0.55 + random() * 0.35;
    writeWindPosition(positions, index, seed, globe);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      opacity: { value: 0 },
    },
    vertexShader: `
      attribute float aSpeed;
      attribute float aSize;
      attribute float aPhase;
      attribute float aAlpha;
      uniform float time;
      uniform float opacity;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float speedRatio = clamp(aSpeed / 24.0, 0.0, 1.0);
        vec3 slowColor = vec3(0.36, 0.82, 0.80);
        vec3 mediumColor = vec3(0.72, 0.96, 0.91);
        vec3 fastColor = vec3(0.95, 1.0, 1.0);
        vColor = mix(slowColor, mediumColor, smoothstep(0.0, 8.0, aSpeed));
        vColor = mix(vColor, fastColor, smoothstep(10.0, 24.0, aSpeed));
        float shimmer = 0.92 + 0.08 * sin(time * 0.0011 + aPhase);
        vAlpha = opacity * aAlpha * (0.42 + speedRatio * 0.58) * shimmer;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (0.82 + speedRatio * 0.36) * (300.0 / max(90.0, -mvPosition.z));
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
        gl_FragColor = vec4(vColor * (0.82 + glow * 1.35), glow * vAlpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.raycast = () => undefined;
  return { points, material, seeds, positions, speeds, lastTime: null, random, grid };
}

export function updateWindParticleSystem(system: WindParticleSystem, globe: GlobeMethods, time: number) {
  if (system.lastTime === null) {
    system.lastTime = time;
    return;
  }
  const deltaSeconds = Math.max(0, Math.min(0.12, (time - system.lastTime) / 1000));
  system.lastTime = time;
  if (deltaSeconds === 0) return;

  for (let index = 0; index < system.seeds.length; index += 1) {
    let seed = system.seeds[index];
    const stepped = advanceWindParticle(seed, system.grid, deltaSeconds);
    seed = { lat: stepped.lat, lng: stepped.lng, age: stepped.age, lifetime: seed.lifetime, phase: seed.phase };
    if (stepped.age >= seed.lifetime || stepped.speed < 0.03) {
      seed = createWindSeed(system.random);
    }
    system.seeds[index] = seed;
    const sample = sampleWindGrid(system.grid, seed.lat, seed.lng);
    system.speeds[index] = sample.speed;
    writeWindPosition(system.positions, index, seed, globe);
  }

  system.points.geometry.attributes.position.needsUpdate = true;
  system.points.geometry.attributes.aSpeed.needsUpdate = true;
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
