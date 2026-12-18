import * as THREE from 'three';
import type { GlobeMethods } from 'react-globe.gl';
import { advanceWindParticle, sampleWindGrid } from './earthScience';
import type {
  EarthCityLight,
  EarthWindSnapshot,
  EarthPathDatum,
  EarthPathPoint,
  EarthWindVectorGrid,
  WindParticleState,
} from './earthScience';

export const earthSunDirection = new THREE.Vector3(-0.95, 0.18, 0.32).normalize();

export function createAtmosphereMaterial(outer = false) {
  return new THREE.ShaderMaterial({
    uniforms: {
      sunDirection: { value: earthSunDirection.clone() },
      time: { value: 0 },
      intensity: { value: 0 },
      dayNight: { value: 1 },
    },
    vertexShader: `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;
      void main() {
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 sunDirection;
      uniform float time;
      uniform float intensity;
      uniform float dayNight;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;
      void main() {
        vec3 normal = normalize(vWorldNormal);
        vec3 sunDir = normalize(sunDirection);
        vec3 viewDir = normalize(cameraPosition - vWorldPosition);
        float rim = pow(1.0 - abs(dot(viewDir, normal)), ${outer ? '1.45' : '2.05'});
        float forward = pow(max(dot(viewDir, -sunDir), 0.0), 2.2);
        float mu = dot(viewDir, sunDir);
        float rayleigh = 0.75 * (1.0 + mu * mu);
        float sunDot = dot(normal, sunDir);
        float sunSideDirectional = smoothstep(-0.4, 0.9, sunDot);
        float sunSide = mix(0.76, sunSideDirectional, dayNight);
        float twilight = (1.0 - smoothstep(0.0, 0.38, abs(sunDot))) * dayNight;
        float waves = 0.96 + 0.04 * sin(vWorldPosition.y * 0.07 + time * 0.00022);
        vec3 deepBlue = vec3(0.045, 0.20, 0.47);
        vec3 cyan = vec3(0.16, 0.62, 0.95);
        vec3 sunset = vec3(1.0, 0.46, 0.20);
        vec3 color = mix(deepBlue, cyan, sunSide * 0.78 + forward * 0.35);
        color = mix(color, sunset, twilight * sunSide * ${outer ? '0.30' : '0.52'});
        float alpha = rim * (${outer ? '0.19' : '0.34'} + sunSide * ${outer ? '0.24' : '0.48'}) * rayleigh * waves * intensity;
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

export function createCloudWindTexture(data: EarthWindSnapshot | null, levelHpa = 700): THREE.DataTexture {
  const layer = data?.levels.find((item) => item.levelHpa === levelHpa);
  if (!layer) {
    const fallback = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1, THREE.RGBAFormat);
    fallback.needsUpdate = true;
    return fallback;
  }

  const { grid } = layer;
  const bytes = new Uint8Array(grid.nx * grid.ny * 4);
  for (let textureY = 0; textureY < grid.ny; textureY += 1) {
    const sourceY = grid.ny - 1 - textureY;
    for (let x = 0; x < grid.nx; x += 1) {
      const sourceIndex = sourceY * grid.nx + x;
      const targetIndex = (textureY * grid.nx + x) * 4;
      const u = grid.u[sourceIndex] / grid.scale;
      const v = grid.v[sourceIndex] / grid.scale;
      bytes[targetIndex] = Math.round((Math.max(-1, Math.min(1, u / 64)) * 0.5 + 0.5) * 255);
      bytes[targetIndex + 1] = Math.round((Math.max(-1, Math.min(1, v / 64)) * 0.5 + 0.5) * 255);
      bytes[targetIndex + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(bytes, grid.nx, grid.ny, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

export function createCloudMaterial(texture: THREE.Texture, cloudWindTexture: THREE.DataTexture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      cloudMap: { value: texture },
      cloudWindMap: { value: cloudWindTexture },
      sunDirection: { value: earthSunDirection.clone() },
      time: { value: 0 },
      opacity: { value: 0 },
      layerOpacity: { value: 0.18 },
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
      uniform sampler2D cloudWindMap;
      uniform vec3 sunDirection;
      uniform float time;
      uniform float opacity;
      uniform float layerOpacity;
      uniform float dayNight;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPosition;

      vec2 decodeCloudWind(vec2 uv) {
        vec2 encoded = texture2D(cloudWindMap, uv).rg;
        return (encoded * 2.0 - 1.0) * 64.0;
      }

      void main() {
        vec2 wind = decodeCloudWind(vec2(vUv.x, clamp(vUv.y, 0.0, 1.0)));
        float windSpeed = length(wind);
        vec2 windDirection = windSpeed > 0.001 ? wind / windSpeed : vec2(0.0);
        float visualSpeed = clamp(windSpeed, 2.0, 25.0) / 25.0;
        float latitude = (vUv.y - 0.5) * 180.0;
        float cosLatitude = max(0.25, cos(radians(latitude)));
        vec2 displacement = (windDirection * visualSpeed * vec2(0.12 / cosLatitude, 0.12));

        float motionPhase = 0.5 - 0.5 * cos(time * 0.0000349066);
        float polarDistance = min(vUv.y, 1.0 - vUv.y);
        float polarDetail = smoothstep(0.04, 0.20, polarDistance);
        float polarOpacity = smoothstep(0.01, 0.16, polarDistance);
        float polarMotion = smoothstep(0.04, 0.22, polarDistance);
        vec2 cloudUv = fract(vUv - displacement * (motionPhase - 0.5) * polarMotion);
        vec4 cloudSample = texture2D(cloudMap, cloudUv);
        float coverage = cloudSample.r;
        float cloudTopHeight = mix(0.42, cloudSample.g, polarDetail);
        float relief = mix(0.5, cloudSample.b, polarDetail);
        float heightMask = smoothstep(0.04, 0.72, cloudTopHeight);
        float cloud = smoothstep(0.30, 0.85, coverage);
        cloud *= mix(0.28, 1.12, heightMask);
        cloud *= 0.72 + relief * 0.4;
        cloud *= mix(0.18, 1.0, polarOpacity);
        cloud = clamp(cloud, 0.0, 1.0);

        float breathing = 0.985 + 0.015 * sin(time * 0.00032 + 1.7);
        float sunSide = smoothstep(-0.34, 0.6, dot(normalize(vWorldNormal), normalize(sunDirection)));
        float silverLining =
          pow(max(dot(normalize(cameraPosition - vWorldPosition), normalize(sunDirection)), 0.0), 10.0) * dayNight;
        float neutralLight = mix(0.68, sunSide, dayNight);
        vec3 color = mix(vec3(0.18, 0.25, 0.32), mix(vec3(0.66, 0.74, 0.84), vec3(0.96, 0.99, 1.0), heightMask), 0.28 + neutralLight * 0.72);
        color *= 0.94 + relief * 0.12;
        color += vec3(1.0, 0.84, 0.64) * silverLining * 0.18;
        float alpha =
          cloud * opacity * layerOpacity * breathing * (0.30 + sunSide * 0.76) * (0.55 + neutralLight * 0.45);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
}

export function getEarthPathColor(path: EarthPathDatum): string | string[] {
  const glow = path.id.endsWith('-glow');
  if (path.layer === 'currents') {
    if (glow) return path.kind === 'warm' ? 'rgba(255, 118, 91, 0.2)' : 'rgba(79, 204, 239, 0.18)';
    return path.kind === 'warm'
      ? ['rgba(255, 210, 160, 0.28)', 'rgba(255, 131, 104, 1)', 'rgba(255, 232, 184, 0.78)']
      : ['rgba(102, 190, 222, 0.24)', 'rgba(90, 211, 236, 0.98)', 'rgba(202, 250, 255, 0.68)'];
  }
  if (path.layer === 'wind') return 'rgba(183, 245, 232, 0.4)';
  if (path.layer === 'lakes') return 'rgba(100, 216, 201, 0.72)';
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
      stroke: path.layer === 'currents' ? 1.45 : path.layer === 'rivers' ? 1.35 : 1,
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
  return { stroke: 0.58, dashLength: 0.18, dashGap: 0.12, animationTime: reducedMotion ? 0 : 8400 };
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
        float night = (1.0 - smoothstep(-0.14, 0.2, dot(normal, normalize(sunDirection)))) * dayNight;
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
