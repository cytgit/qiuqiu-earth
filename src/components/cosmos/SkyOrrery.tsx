import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { publicAssetUrl } from '../../lib/publicAssetUrl';
import { supportsWebGL } from '../../lib/webgl';

export type CosmicBody = 'sun' | 'earth' | 'moon';

type SkyOrreryProps = {
  onSelectBody: (body: CosmicBody) => void;
  isActive?: boolean;
  activeBody?: CosmicBody | null;
  challengeBody?: CosmicBody | null;
  objectPicked?: boolean;
  onSceneTargetClick?: () => void;
};

const bodyLabels: Record<CosmicBody, { label: string; hint: string }> = {
  sun: { label: '太阳', hint: '探索恒星' },
  earth: { label: '地球', hint: '进入家园' },
  moon: { label: '月球', hint: '探索卫星' },
};

const SOLAR_FLARE_SLOT_COUNT = 6;
const SOLAR_FLARE_LATITUDE_LIMIT_DEG = 60;
const SOLAR_FLARE_BURST_INTERVAL = 1.433;
const SOLAR_FLARE_BURST_DURATION = 4.2;
const SOLAR_FLARE_PARTICLES_PER_BURST = 76;
const EARTH_ENTRY_DURATION_MS = 1600;
const EARTH_ENTRY_REDUCED_DURATION_MS = 180;
const EARTH_ENTRY_TARGET_DISTANCE = 3.2;
const EARTH_ENTRY_END_FOV = 36;

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createStarLayer(count: number, radiusMin: number, radiusMax: number, size: number, seed: number) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const warm = new THREE.Color('#fff4d6');
  const cool = new THREE.Color('#9dd9d7');
  const color = new THREE.Color();

  for (let index = 0; index < count; index += 1) {
    const radius = radiusMin + random() * (radiusMax - radiusMin);
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[index * 3 + 1] = radius * Math.cos(phi);
    positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    color.copy(warm).lerp(cool, random() * 0.35);
    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    sizeAttenuation: true,
  });
  return new THREE.Points(geometry, material);
}

function createMilkyWay(count: number) {
  const random = seededRandom(8128);
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 44 + random() * 24;
    const spread = (random() - 0.5) * 16;
    positions[index * 3] = Math.cos(angle) * radius;
    positions[index * 3 + 1] = spread;
    positions[index * 3 + 2] = Math.sin(angle) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: '#d5e4dc',
    size: 0.12,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.rotation.z = 0.58;
  points.rotation.x = 0.34;
  return points;
}

function createOrbit(radius: number, color: string, opacity: number) {
  const points: THREE.Vector3[] = [];
  for (let index = 0; index <= 160; index += 1) {
    const angle = (index / 160) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineLoop(geometry, material);
}

function createFlareTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return new THREE.CanvasTexture(canvas);
  const gradient = context.createRadialGradient(128, 128, 5, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255, 255, 248, 1)');
  gradient.addColorStop(0.08, 'rgba(255, 244, 196, .96)');
  gradient.addColorStop(0.22, 'rgba(255, 184, 81, .58)');
  gradient.addColorStop(0.58, 'rgba(255, 98, 31, .14)');
  gradient.addColorStop(1, 'rgba(255, 70, 20, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function estimateTextureLuminance(texture: THREE.Texture, target: { value: number }) {
  const image = texture.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!image || !image.width || typeof document === 'undefined') return;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 32;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let total = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      total +=
        0.2126 * Math.pow(pixels[index] / 255, 2.2) +
        0.7152 * Math.pow(pixels[index + 1] / 255, 2.2) +
        0.0722 * Math.pow(pixels[index + 2] / 255, 2.2);
    }
    const mean = total / (pixels.length / 4);
    if (mean > 1e-4) target.value = mean;
  } catch (error) {
    console.warn('Unable to estimate solar texture luminance; using the calibrated default.', error);
  }
}

type PlasmaArc = {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  phase: number;
};

type SolarFlareBurst = {
  direction: THREE.Vector3;
  tangentA: THREE.Vector3;
  tangentB: THREE.Vector3;
  group: THREE.Group;
  arcs: PlasmaArc[];
  glow: THREE.Sprite;
  positions: Float32Array;
  velocities: THREE.Vector3[];
  particleGeometry: THREE.BufferGeometry;
  particleMaterial: THREE.PointsMaterial;
  random: () => number;
  age: number;
};

type EarthEntryTransition = {
  startedAt: number;
  duration: number;
  startCameraPosition: THREE.Vector3;
  startTarget: THREE.Vector3;
  approachDirection: THREE.Vector3;
  startFov: number;
  completed: boolean;
};

type EarthReturnSnapshot = {
  cameraPosition: THREE.Vector3;
  controlsTarget: THREE.Vector3;
  fov: number;
  paused: boolean;
  pauseSource: 'user' | 'reduced-motion' | null;
};

export function getTidalLockedMoonRotation(simulationTime: number) {
  return {
    x: Math.sin(simulationTime * 0.53) * THREE.MathUtils.degToRad(0.8),
    y: Math.PI + Math.sin(simulationTime * 0.7) * THREE.MathUtils.degToRad(1.5),
  };
}

function createPlasmaArc(
  startDirection: THREE.Vector3,
  endDirection: THREE.Vector3,
  height: number,
  width: number,
  hot: number,
  phase: number,
): PlasmaArc {
  const start = startDirection.clone().normalize();
  const end = endDirection.clone().normalize();
  const middle = start.clone().add(end).normalize();
  const bend = new THREE.Vector3().crossVectors(start, end).normalize();
  const surfaceRadius = 1.9;
  const points = [
    start.clone().multiplyScalar(surfaceRadius),
    start
      .clone()
      .lerp(middle, 0.44)
      .normalize()
      .multiplyScalar(surfaceRadius + (height - surfaceRadius) * 0.48)
      .addScaledVector(bend, width * 1.4),
    middle.clone().multiplyScalar(height),
    end
      .clone()
      .lerp(middle, 0.44)
      .normalize()
      .multiplyScalar(surfaceRadius + (height - surfaceRadius) * 0.58)
      .addScaledVector(bend, width * 0.35),
    end.clone().multiplyScalar(surfaceRadius),
  ];
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const segments = 42;
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const radial = center.clone().normalize();
    const side = new THREE.Vector3().crossVectors(tangent, radial).normalize();
    const taper = Math.pow(Math.sin(Math.PI * t), 0.62) * width;
    const left = center.clone().addScaledVector(side, taper);
    const right = center.clone().addScaledVector(side, -taper);
    positions.set([left.x, left.y, left.z, right.x, right.y, right.z], index * 6);
    uvs.set([0, t, 1, t], index * 4);
    if (index < segments) {
      const offset = index * 2;
      indices.push(offset, offset + 1, offset + 2, offset + 1, offset + 3, offset + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();

  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      activity: { value: 0.8 },
      hot: { value: hot },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float activity;
      uniform float hot;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float value = 0.0;
        float amplitude = 0.55;
        for (int index = 0; index < 4; index += 1) {
          value += amplitude * noise(p);
          p = p * 2.03 + vec2(7.1, 11.7);
          amplitude *= 0.48;
        }
        return value;
      }

      void main() {
        float widthFade = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
        float endFade = smoothstep(0.0, 0.09, vUv.y) * smoothstep(1.0, 0.91, vUv.y);
        float flow = fbm(vec2(vUv.y * 12.0 - time * 0.34, vUv.x * 4.0 + time * 0.08));
        float core = exp(-pow((vUv.x - 0.5) * 7.5, 2.0));
        float filaments = pow(flow, 1.7);
        float alpha = widthFade * endFade * (0.035 + filaments * 0.34 + core * 0.16) * activity;
        vec3 deep = mix(vec3(0.75, 0.035, 0.008), vec3(1.7, 0.31, 0.025), hot);
        vec3 plasma = mix(vec3(1.45, 0.22, 0.018), vec3(2.7, 1.15, 0.36), hot);
        vec3 color = mix(deep, plasma, filaments + core * 0.55);
        gl_FragColor = vec4(color * (0.82 + filaments * 0.9), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 2;
  return { mesh, material, phase };
}

function FallbackScene({ onSelectBody }: Pick<SkyOrreryProps, 'onSelectBody'>) {
  return (
    <div className="cosmos-fallback" role="region" aria-label="太阳—地球—月球场景">
      <div className="cosmos-fallback__stars" aria-hidden="true" />
      <div className="cosmos-fallback__sun" aria-hidden="true" />
      <div className="cosmos-fallback__earth" aria-hidden="true" />
      <div className="cosmos-fallback__moon" aria-hidden="true" />
      {(['sun', 'earth', 'moon'] as CosmicBody[]).map((body) => (
        <button
          key={body}
          type="button"
          className={`cosmos-fallback__body cosmos-fallback__body--${body}`}
          aria-label={`${bodyLabels[body].hint}：${bodyLabels[body].label}`}
          onClick={() => onSelectBody(body)}
        >
          <strong>{bodyLabels[body].label}</strong>
          <span>{bodyLabels[body].hint}</span>
        </button>
      ))}
      <p className="cosmos-fallback__note">当前设备使用静态星空预览。</p>
    </div>
  );
}

export function SkyOrrery({
  onSelectBody,
  isActive = true,
  activeBody,
  challengeBody = null,
  objectPicked = false,
  onSceneTargetClick,
}: SkyOrreryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef(new Map<CosmicBody, HTMLButtonElement>());
  const onSelectBodyRef = useRef(onSelectBody);
  const pausedRef = useRef(false);
  const challengeBodyRef = useRef<CosmicBody | null>(challengeBody);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const beginEarthTransitionRef = useRef<(() => void) | null>(null);
  const earthTransitionRef = useRef<EarthEntryTransition | null>(null);
  const earthTransitionLockedRef = useRef(false);
  const earthReturnSnapshotRef = useRef<EarthReturnSnapshot | null>(null);
  const sceneActivityRef = useRef<(active: boolean) => void>(() => undefined);
  const isActiveRef = useRef(isActive);
  const prefersReducedMotionRef = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const pauseSourceRef = useRef<'user' | 'reduced-motion' | null>(
    prefersReducedMotionRef.current ? 'reduced-motion' : null,
  );
  const sceneTargetRef = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(() => prefersReducedMotionRef.current);
  const [webglAvailable] = useState(() => supportsWebGL());
  const [failed, setFailed] = useState(false);
  const [targetHint, setTargetHint] = useState('');
  const [earthTransitioning, setEarthTransitioning] = useState(false);
  const [earthTransitionDuration, setEarthTransitionDuration] = useState(EARTH_ENTRY_DURATION_MS);
  const earthEntryLocked = Boolean(challengeBody);

  const selectBody = (body: CosmicBody) => {
    if (earthTransitionLockedRef.current) return;
    if (body === 'earth' && challengeBodyRef.current) return;
    if (body !== 'earth' || !webglAvailable || failed || !beginEarthTransitionRef.current) {
      onSelectBody(body);
      return;
    }
    beginEarthTransitionRef.current();
  };

  const togglePaused = () => {
    setPaused((value) => {
      const next = !value;
      if (next) pauseSourceRef.current = 'user';
      else pauseSourceRef.current = null;
      return next;
    });
  };

  useEffect(() => {
    onSelectBodyRef.current = onSelectBody;
  }, [onSelectBody]);

  useEffect(() => {
    isActiveRef.current = isActive;
    sceneActivityRef.current(isActive);
  }, [isActive]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    challengeBodyRef.current = challengeBody;
    setTargetHint('');
  }, [challengeBody]);

  useEffect(() => {
    if (!webglAvailable || !containerRef.current) return;
    const container = containerRef.current;
    let animationFrame = 0;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (error) {
      console.error('Orrery WebGL initialization failed; using static fallback.', error);
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = 'cosmos-canvas';
    container.append(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x071a20, 0.0045);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 180);
    const homeCamera = new THREE.Vector3(0, 6.6, 17);
    camera.position.copy(homeCamera);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.22, 0.92);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 30;
    controls.rotateSpeed = 0.42;
    controls.zoomSpeed = 0.55;
    controls.target.set(2.3, 0.8, 0);

    resetCameraRef.current = () => {
      if (earthTransitionRef.current) return;
      camera.position.copy(homeCamera);
      controls.target.set(challengeBodyRef.current === 'sun' ? -1.2 : 2.3, 0.8, 0);
      controls.update();
    };

    const starField = createStarLayer(2200, 38, 88, 0.11, 73);
    const farStars = createStarLayer(900, 90, 130, 0.18, 941);
    const milkyWay = createMilkyWay(1300);
    scene.add(starField, farStars, milkyWay);

    const textureLoader = new THREE.TextureLoader();
    // Photosphere and K-corona response adapted from Solar Wanderer (MIT).
    // Source and license: docs/delivery/space-assets.md.
    const mapMean = { value: 0.34 };
    const sunTexture = textureLoader.load(publicAssetUrl('/textures/sun-2k.jpg'), (texture) => {
      estimateTextureLuminance(texture, mapMean);
    });
    sunTexture.colorSpace = THREE.SRGBColorSpace;
    sunTexture.wrapS = THREE.RepeatWrapping;
    sunTexture.wrapT = THREE.ClampToEdgeWrapping;
    sunTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const sunMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        sunMap: { value: sunTexture },
        mapMean,
        flareDirection: { value: new THREE.Vector3(0.46, 0.28, 0.84).normalize() },
        flareIntensity: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vPos;
        varying vec3 vNormalV;
        varying vec3 vViewV;
        void main() {
          vUv = uv;
          vPos = position;
          vec4 modelViewPosition = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewV = -modelViewPosition.xyz;
          gl_Position = projectionMatrix * modelViewPosition;
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform sampler2D sunMap;
        uniform float mapMean;
        uniform vec3 flareDirection;
        uniform float flareIntensity;
        varying vec2 vUv;
        varying vec3 vPos;
        varying vec3 vNormalV;
        varying vec3 vViewV;

        float hash(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
                mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
            mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
                mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
            f.z
          );
        }

        float fbm(vec3 p) {
          float value = 0.0;
          float amplitude = 0.5;
          for (int index = 0; index < 5; index += 1) {
            value += amplitude * noise3(p);
            p = p * 2.07 + vec3(13.7, 7.1, 5.3);
            amplitude *= 0.5;
          }
          return value;
        }

        void main() {
          vec3 p = normalize(vPos);
          vec3 sampled = texture2D(sunMap, vUv).rgb;
          vec3 base = sampled * (0.85 / max(mapMean, 0.001));

          float granule = 1.0 + (noise3(p * 92.0 + vec3(time * 0.001)) - 0.5) * 0.045;

          float spotThreshold = 0.19 + 0.02 * sin(time * 0.002);
          float spots = 1.0 - smoothstep(
            spotThreshold - 0.018,
            spotThreshold + 0.026,
            fbm(p * 39.0 + 13.7 + time * 0.003)
          );
          vec3 color = base * granule * (1.0 - spots * 0.45);
          color *= vec3(1.0, 0.975, 0.93);

          float flareMask = pow(max(dot(p, normalize(flareDirection)), 0.0), 130.0);
          color = mix(color, vec3(3.4, 2.7, 1.7), flareMask * flareIntensity * 0.42);

          float mu = clamp(dot(normalize(vNormalV), normalize(vViewV)), 0.0, 1.0);
          float limbDarkening = 0.30 + 0.93 * mu - 0.23 * mu * mu + 0.14 * mu * mu * mu
                              - 0.16 * mu * mu * mu * mu + 0.02 * mu * mu * mu * mu * mu;
          color *= vec3(limbDarkening, pow(limbDarkening, 1.1), pow(limbDarkening, 1.3));
          gl_FragColor = vec4(color * 0.85, 1.0);
        }
      `,
    });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.9, 96, 96), sunMaterial);
    sun.userData.body = 'sun';
    scene.add(sun);
    const sunlight = new THREE.PointLight('#fff0cf', 3.8, 72, 1.15);
    scene.add(sunlight);
    scene.add(new THREE.AmbientLight('#7ca4a1', 0.82));

    const coronaMaterial = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `
        varying vec2 vUvC;
        void main() {
          vUvC = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 vUvC;
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
        }
        void main() {
          float radius = length(vUvC) * 6.0;
          if (radius < 0.995) discard;
          float attenuation = pow(radius, -2.5);
          float angle = atan(vUvC.y, vUvC.x);
          float streamer = 0.65 + 0.35 * (0.5 + 0.5 * sin(angle * 4.0 + time * 0.02))
                         * (0.7 + 0.6 * noise(vec2(angle * 2.0, radius * 1.5 - time * 0.03)));
          float polarDim = 0.55 + 0.45 * abs(cos(angle));
          float intensity = attenuation * streamer * polarDim;
          vec3 color = mix(vec3(1.0, 0.93, 0.78), vec3(0.85, 0.9, 1.0), smoothstep(1.0, 4.0, radius));
          float alpha = clamp(intensity * 0.85 * 0.55, 0.0, 1.0);
          gl_FragColor = vec4(color * intensity * 0.0025, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });
    const corona = new THREE.Mesh(new THREE.PlaneGeometry(22.8, 22.8), coronaMaterial);
    corona.renderOrder = 4;
    corona.frustumCulled = false;
    corona.onBeforeRender = (_renderer, _scene, activeCamera) => {
      corona.quaternion.copy(activeCamera.quaternion);
    };
    scene.add(corona);

    const prominences: PlasmaArc[] = [];
    const prominenceGroup = new THREE.Group();
    const prominenceRandom = seededRandom(4119);
    for (let index = 0; index < 9; index += 1) {
      const startDirection = new THREE.Vector3(
        (prominenceRandom() - 0.5) * 1.55,
        (prominenceRandom() - 0.5) * 1.0,
        0.32 + prominenceRandom() * 0.68,
      ).normalize();
      const side = new THREE.Vector3(-startDirection.y, startDirection.x, 0.2).normalize();
      const lift = new THREE.Vector3(0, prominenceRandom() - 0.5, 0);
      const endDirection = startDirection
        .clone()
        .addScaledVector(side, 0.12 + prominenceRandom() * 0.22)
        .addScaledVector(lift, 0.08)
        .normalize();
      const arc = createPlasmaArc(
        startDirection,
        endDirection,
        1.99 + prominenceRandom() * 0.28,
        0.024 + prominenceRandom() * 0.032,
        0.22 + prominenceRandom() * 0.34,
        prominenceRandom() * Math.PI * 2,
      );
      prominenceGroup.add(arc.mesh);
      prominences.push(arc);
    }
    sun.add(prominenceGroup);

    const flareGroup = new THREE.Group();
    const flareTexture = createFlareTexture();
    const sceneRoot = containerRef.current?.closest<HTMLElement>('.cosmos-scene') ?? null;
    const sunWorldQuaternion = new THREE.Quaternion();
    const cameraDirection = new THREE.Vector3();
    const regionWorldDirection = new THREE.Vector3();
    let nextBurstRegionCursor = 0;
    let burstClock = 0;
    let lastActiveBurstCount = -1;

    const createSolarFlareBurst = (direction: THREE.Vector3, index: number): SolarFlareBurst => {
      const tangentA = new THREE.Vector3(-direction.y, direction.x, 0).normalize();
      const tangentB = new THREE.Vector3().crossVectors(direction, tangentA).normalize();
      const group = new THREE.Group();
      group.visible = false;

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: flareTexture,
          color: '#fff1c4',
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      glow.position.copy(direction).multiplyScalar(2.02);
      glow.scale.setScalar(0.2);
      group.add(glow);

      const positions = new Float32Array(SOLAR_FLARE_PARTICLES_PER_BURST * 3);
      const particleGeometry = new THREE.BufferGeometry();
      particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particleMaterial = new THREE.PointsMaterial({
        color: '#FFD27A',
        size: 0.038,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      });
      group.add(new THREE.Points(particleGeometry, particleMaterial));
      flareGroup.add(group);

      return {
        direction,
        tangentA,
        tangentB,
        group,
        arcs: [],
        glow,
        positions,
        velocities: [],
        particleGeometry,
        particleMaterial,
        random: seededRandom(8104 + index * 137),
        age: Number.POSITIVE_INFINITY,
      };
    };

    const flareBursts = Array.from({ length: SOLAR_FLARE_SLOT_COUNT }, (_, index) =>
      createSolarFlareBurst(new THREE.Vector3(0, 0, 1), index),
    );
    sun.add(flareGroup);

    const resetBurstParticles = (burst: SolarFlareBurst) => {
      const activeOrigin = burst.direction.clone().multiplyScalar(1.94);
      burst.velocities.length = 0;
      for (let index = 0; index < SOLAR_FLARE_PARTICLES_PER_BURST; index += 1) {
        const origin = activeOrigin
          .clone()
          .addScaledVector(burst.tangentA, (burst.random() - 0.5) * 0.18)
          .addScaledVector(burst.tangentB, (burst.random() - 0.5) * 0.14)
          .addScaledVector(burst.direction, burst.random() * 0.035);
        const velocity = burst.direction
          .clone()
          .multiplyScalar(0.35 + burst.random() * 0.85)
          .addScaledVector(burst.tangentA, (burst.random() - 0.5) * 0.42)
          .addScaledVector(burst.tangentB, (burst.random() - 0.5) * 0.3);
        burst.velocities.push(velocity);
        burst.positions[index * 3] = origin.x;
        burst.positions[index * 3 + 1] = origin.y;
        burst.positions[index * 3 + 2] = origin.z;
      }
      burst.particleGeometry.attributes.position.needsUpdate = true;
    };

    const rebuildBurstArcs = (burst: SolarFlareBurst) => {
      for (const arc of burst.arcs) {
        burst.group.remove(arc.mesh);
        arc.mesh.geometry.dispose();
        arc.material.dispose();
      }
      burst.arcs = [];
      for (let arcIndex = 0; arcIndex < 3; arcIndex += 1) {
        const offset = (arcIndex - 1) * 0.022;
        const startDirection = burst.direction
          .clone()
          .addScaledVector(burst.tangentA, offset)
          .addScaledVector(burst.tangentB, (arcIndex % 2 === 0 ? -1 : 1) * 0.012)
          .normalize();
        const endDirection = burst.direction
          .clone()
          .addScaledVector(burst.tangentA, offset + 0.028)
          .addScaledVector(burst.tangentB, 0.02)
          .normalize();
        const arc = createPlasmaArc(
          startDirection,
          endDirection,
          2.02 + arcIndex * 0.03,
          0.02 + arcIndex * 0.002,
          0.78,
          arcIndex * 0.8,
        );
        arc.material.uniforms.activity.value = 0;
        burst.arcs.push(arc);
        burst.group.add(arc.mesh);
      }
    };

    const flareRegionRandom = seededRandom((Date.now() ^ 0x9e3779b9) >>> 0);
    const sunInverseQuaternion = new THREE.Quaternion();
    const localRegionDirection = new THREE.Vector3();
    const latitudeLimitRadians = THREE.MathUtils.degToRad(SOLAR_FLARE_LATITUDE_LIMIT_DEG);

    const generateRandomVisibleRegion = () => {
      sun.getWorldQuaternion(sunWorldQuaternion);
      sunInverseQuaternion.copy(sunWorldQuaternion).invert();
      cameraDirection.copy(camera.position).sub(sun.position).normalize();
      let fallback: { direction: THREE.Vector3; facing: number; latitude: number; longitude: number } | null = null;

      for (let attempt = 0; attempt < 48; attempt += 1) {
        const latitude = (flareRegionRandom() * 2 - 1) * latitudeLimitRadians;
        const longitude = flareRegionRandom() * Math.PI * 2;
        const cosLatitude = Math.cos(latitude);
        localRegionDirection.set(
          cosLatitude * Math.cos(longitude),
          Math.sin(latitude),
          cosLatitude * Math.sin(longitude),
        );
        regionWorldDirection.copy(localRegionDirection).applyQuaternion(sunWorldQuaternion).normalize();
        const facing = regionWorldDirection.dot(cameraDirection);
        if (facing <= 0.08) continue;

        const candidate = {
          direction: localRegionDirection.clone(),
          facing,
          latitude: THREE.MathUtils.radToDeg(latitude),
          longitude: THREE.MathUtils.radToDeg(longitude),
        };
        if (!fallback) fallback = candidate;
        const overlapsActiveBurst = flareBursts.some(
          (burst) => Number.isFinite(burst.age) && burst.direction.dot(candidate.direction) > 0.9,
        );
        if (!overlapsActiveBurst) return candidate;
      }

      if (fallback) return fallback;

      localRegionDirection.copy(cameraDirection).applyQuaternion(sunInverseQuaternion).normalize();
      if (Math.abs(localRegionDirection.y) > Math.sin(latitudeLimitRadians)) {
        localRegionDirection.y = Math.sign(localRegionDirection.y || 1) * Math.sin(latitudeLimitRadians);
        localRegionDirection.normalize();
      }
      const latitude = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(localRegionDirection.y, -1, 1)));
      const longitude = THREE.MathUtils.radToDeg(Math.atan2(localRegionDirection.z, localRegionDirection.x));
      return { direction: localRegionDirection.clone(), facing: 1, latitude, longitude };
    };

    const triggerNextVisibleBurst = () => {
      let selectedIndex = nextBurstRegionCursor;
      for (let step = 0; step < flareBursts.length; step += 1) {
        const candidateIndex = (nextBurstRegionCursor + step) % flareBursts.length;
        if (!Number.isFinite(flareBursts[candidateIndex].age)) {
          selectedIndex = candidateIndex;
          break;
        }
      }

      const region = generateRandomVisibleRegion();
      const burst = flareBursts[selectedIndex];
      burst.direction.copy(region.direction);
      burst.tangentA.set(-burst.direction.y, burst.direction.x, 0).normalize();
      burst.tangentB.crossVectors(burst.direction, burst.tangentA).normalize();
      burst.glow.position.copy(burst.direction).multiplyScalar(2.02);
      rebuildBurstArcs(burst);
      burst.age = 0;
      resetBurstParticles(burst);
      nextBurstRegionCursor = (selectedIndex + 1) % flareBursts.length;
      sceneRoot?.setAttribute('data-solar-active-region', String(selectedIndex));
      sceneRoot?.setAttribute('data-solar-active-facing', region.facing.toFixed(3));
      sceneRoot?.setAttribute('data-solar-active-latitude', region.latitude.toFixed(1));
      sceneRoot?.setAttribute('data-solar-active-longitude', region.longitude.toFixed(1));
    };

    triggerNextVisibleBurst();
    sceneRoot?.setAttribute('data-flare-active-bursts', '1');

    const earthOrbit = new THREE.Group();
    scene.add(earthOrbit);
    earthOrbit.add(createOrbit(7.4, '#77d6d0', 0.26));

    const earthGroup = new THREE.Group();
    earthGroup.position.x = 7.4;
    earthOrbit.add(earthGroup);

    const earthTilt = new THREE.Group();
    earthTilt.rotation.z = THREE.MathUtils.degToRad(23.4);
    earthGroup.add(earthTilt);

    const earthTexture = textureLoader.load(publicAssetUrl('/textures/earth-day-2k.jpg'));
    earthTexture.colorSpace = THREE.SRGBColorSpace;
    const earthNightTexture = textureLoader.load(publicAssetUrl('/textures/earth-lights-2k.png'));
    earthNightTexture.colorSpace = THREE.SRGBColorSpace;
    const earthCloudTexture = textureLoader.load(publicAssetUrl('/textures/earth-clouds-2k.jpg'));
    earthCloudTexture.colorSpace = THREE.NoColorSpace;
    const earthNormalTexture = textureLoader.load(publicAssetUrl('/textures/earth-normal-2k.jpg'));
    const textureAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    for (const texture of [earthTexture, earthNightTexture, earthCloudTexture, earthNormalTexture]) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.anisotropy = textureAnisotropy;
    }
    const earthSunDirection = new THREE.Vector3(1, 0, 0);
    const earthMaterial = new THREE.ShaderMaterial({
      uniforms: {
        dayMap: { value: earthTexture },
        nightMap: { value: earthNightTexture },
        normalMap: { value: earthNormalTexture },
        sunDirection: { value: earthSunDirection },
        sunEnergy: { value: 1 },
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
        uniform sampler2D dayMap;
        uniform sampler2D nightMap;
        uniform sampler2D normalMap;
        uniform vec3 sunDirection;
        uniform float sunEnergy;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPosition;
        void main() {
          vec3 geometryNormal = normalize(vWorldNormal);
          vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
          vec3 lightDirection = normalize(sunDirection);

          vec3 positionDx = dFdx(vWorldPosition);
          vec3 positionDy = dFdy(vWorldPosition);
          vec2 uvDx = dFdx(vUv);
          vec2 uvDy = dFdy(vUv);
          vec3 tangent = normalize(cross(positionDy, geometryNormal) * uvDx.x + cross(geometryNormal, positionDx) * uvDy.x);
          vec3 bitangent = normalize(cross(positionDy, geometryNormal) * uvDx.y + cross(geometryNormal, positionDx) * uvDy.y);
          vec3 normalSample = texture2D(normalMap, vUv).xyz * 2.0 - 1.0;
          normalSample.xy *= 0.22;
          vec3 normal = normalize(mat3(tangent, bitangent, geometryNormal) * normalSample);

          float sunDot = dot(normal, lightDirection);
          float daylight = smoothstep(-0.14, 0.22, sunDot);
          float softDaylight = smoothstep(-0.18, 0.78, sunDot);
          vec3 dayColor = texture2D(dayMap, vUv).rgb * (0.62 + 0.68 * softDaylight) * sunEnergy;
          dayColor += vec3(0.008, 0.012, 0.017) * daylight;
          float highlightLuma = dot(dayColor, vec3(0.2126, 0.7152, 0.0722));
          float highlightCompression = 1.0 / (1.0 + max(highlightLuma - 0.78, 0.0) * 0.9);
          dayColor *= highlightCompression;
          float polar = smoothstep(0.80, 0.985, abs(vUv.y * 2.0 - 1.0));
          vec3 polarIce = dayColor * vec3(0.64, 0.75, 0.88) + vec3(0.008, 0.014, 0.020);
          dayColor = mix(dayColor, polarIce, polar * 0.58);
          vec3 nightColor = texture2D(nightMap, vUv).rgb;
          gl_FragColor = vec4(mix(nightColor, dayColor, daylight), 1.0);
        }
      `,
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 64), earthMaterial);
    earth.userData.body = 'earth';
    earthTilt.add(earth);

    const cloudMaterial = new THREE.ShaderMaterial({
      uniforms: {
        cloudMap: { value: earthCloudTexture },
        sunDirection: { value: earthSunDirection },
        sunEnergy: { value: 1 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D cloudMap;
        uniform vec3 sunDirection;
        uniform float sunEnergy;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          float cloudCoverage = smoothstep(0.035, 0.82, texture2D(cloudMap, vUv).r);
          float lightAmount = smoothstep(-0.18, 0.28, dot(normalize(vWorldNormal), normalize(sunDirection)));
          vec3 cloudColor = mix(vec3(0.10, 0.15, 0.22), vec3(0.82, 0.88, 0.95), lightAmount);
          float polarCloudFade = 1.0 - smoothstep(0.80, 0.985, abs(vUv.y * 2.0 - 1.0)) * 0.78;
          float alpha = cloudCoverage * (0.04 + lightAmount * 0.38) * (0.35 + sunEnergy * 0.65) * polarCloudFade;
          gl_FragColor = vec4(cloudColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.057, 64, 64), cloudMaterial);
    clouds.rotation.y = 0.27;
    clouds.renderOrder = 1;
    earth.add(clouds);

    const atmosphereMaterial = new THREE.ShaderMaterial({
      uniforms: {
        sunDirection: { value: earthSunDirection },
        sunEnergy: { value: 1 },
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
        uniform float sunEnergy;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPosition;
        void main() {
          vec3 normal = normalize(vWorldNormal);
          vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
          vec3 lightDirection = normalize(sunDirection);
          float rim = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.8);
          float sunFacing = smoothstep(-0.35, 0.55, dot(normal, lightDirection));
          vec3 shadowColor = vec3(0.055, 0.16, 0.32);
          vec3 sunlitColor = vec3(0.30, 0.62, 0.98);
          vec3 color = mix(shadowColor, sunlitColor, sunFacing);
          float alpha = rim * (0.035 + sunFacing * 0.34) * sunEnergy;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      side: THREE.FrontSide,
    });
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.085, 64, 64), atmosphereMaterial);
    atmosphere.renderOrder = 2;
    earthTilt.add(atmosphere);

    const axisGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -1.42, 0),
      new THREE.Vector3(0, 1.42, 0),
    ]);
    earthTilt.add(
      new THREE.Line(axisGeometry, new THREE.LineBasicMaterial({ color: '#79d7d0', transparent: true, opacity: 0.36 })),
    );

    const moonOrbit = new THREE.Group();
    moonOrbit.rotation.y = -0.65;
    earthGroup.add(moonOrbit);
    moonOrbit.add(createOrbit(2.15, '#c2ddd5', 0.28));
    const moonTexture = textureLoader.load(publicAssetUrl('/textures/moon-albedo-1k.jpg'));
    moonTexture.colorSpace = THREE.SRGBColorSpace;
    moonTexture.wrapS = THREE.RepeatWrapping;
    moonTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const moonSunDirection = new THREE.Vector3(1, 0, 0);
    const moonEarthDirection = new THREE.Vector3(-1, 0, 0);
    const moonMaterial = new THREE.ShaderMaterial({
      uniforms: {
        moonMap: { value: moonTexture },
        sunDirection: { value: moonSunDirection },
        earthDirection: { value: moonEarthDirection },
        sunEnergy: { value: 1 },
        reliefStrength: { value: 0.32 },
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
        uniform sampler2D moonMap;
        uniform vec3 sunDirection;
        uniform vec3 earthDirection;
        uniform float sunEnergy;
        uniform float reliefStrength;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPosition;
        void main() {
          vec3 geometryNormal = normalize(vWorldNormal);
          vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
          vec3 lightDirection = normalize(sunDirection);
          vec3 earthLightDirection = normalize(earthDirection);

          vec3 positionDx = dFdx(vWorldPosition);
          vec3 positionDy = dFdy(vWorldPosition);
          vec2 uvDx = dFdx(vUv);
          vec2 uvDy = dFdy(vUv);
          vec3 tangent = normalize(cross(positionDy, geometryNormal) * uvDx.x + cross(geometryNormal, positionDx) * uvDy.x);
          vec3 bitangent = normalize(cross(positionDy, geometryNormal) * uvDx.y + cross(geometryNormal, positionDx) * uvDy.y);

          vec3 albedo = texture2D(moonMap, vUv).rgb;
          float albedoLuma = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
          float mareMask = 1.0 - smoothstep(0.28, 0.58, albedoLuma);
          albedo = pow(albedo, vec3(1.25)) * mix(1.0, 0.66, mareMask * 0.45);
          float albedoHeight = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
          vec3 reliefOffset =
            tangent * clamp(-dFdx(albedoHeight) * reliefStrength, -0.45, 0.45)
            + bitangent * clamp(-dFdy(albedoHeight) * reliefStrength, -0.45, 0.45);
          vec3 reliefNormal = normalize(
            geometryNormal + reliefOffset
          );

          float mu0 = max(dot(reliefNormal, lightDirection), 0.0);
          float mu = max(dot(reliefNormal, viewDirection), 0.0);
          float lommelSeeliger = mu0 / max(mu0 + mu, 0.001);
          float lambert = mu0;
          float reflectance = mix(lommelSeeliger, lambert, 0.2);
          float phaseAngle = acos(clamp(dot(-lightDirection, viewDirection), -1.0, 1.0));
          float oppositionSurge = 1.0 + 0.16 * exp(-(phaseAngle * phaseAngle) / 0.025);
          vec3 sunlit = albedo * reflectance * 1.65 * oppositionSurge * sunEnergy;

          float nightSide = 1.0 - smoothstep(-0.06, 0.14, mu0);
          float earthFacing = max(dot(geometryNormal, earthLightDirection), 0.0);
          vec3 earthshine = vec3(0.035, 0.052, 0.075) * earthFacing * nightSide;
          gl_FragColor = vec4(sunlit + earthshine + albedo * 0.004, 1.0);
        }
      `,
      side: THREE.FrontSide,
    });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.33, 64, 64), moonMaterial);
    moon.position.x = 2.15;
    moon.userData.body = 'moon';
    moonOrbit.add(moon);

    const labelTargets: Array<{ body: CosmicBody; object: THREE.Object3D }> = [
      { body: 'sun', object: sun },
      { body: 'earth', object: earth },
      { body: 'moon', object: moon },
    ];
    const projection = new THREE.Vector3();
    const worldPosition = new THREE.Vector3();
    const updateLabels = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      const challenge = challengeBodyRef.current;
      for (const { body, object } of labelTargets) {
        const element = labelRefs.current.get(body);
        if (!element) continue;
        object.getWorldPosition(worldPosition);
        projection.copy(worldPosition).project(camera);
        const visible = projection.z > -1 && projection.z < 1 && body !== challenge;
        const labelOffset =
          body === 'earth' ? { x: -34, y: 62 } : body === 'moon' ? { x: 52, y: -52 } : { x: 0, y: 76 };
        element.style.left = `${(projection.x * 0.5 + 0.5) * width + labelOffset.x}px`;
        element.style.top = `${(-projection.y * 0.5 + 0.5) * height + labelOffset.y}px`;
        element.style.opacity = visible ? '1' : '0';
        element.style.pointerEvents = visible ? 'auto' : 'none';
        element.tabIndex = visible ? 0 : -1;
      }

      const targetElement = sceneTargetRef.current;
      if (targetElement && challenge && challenge !== 'earth') {
        const targetObject = challenge === 'sun' ? sun : moon;
        targetObject.getWorldPosition(worldPosition);
        projection.copy(worldPosition).project(camera);
        const visible = projection.z > -1 && projection.z < 1;
        targetElement.style.left = `${(projection.x * 0.5 + 0.5) * width}px`;
        targetElement.style.top = `${(-projection.y * 0.5 + 0.5) * height}px`;
        targetElement.style.opacity = visible ? '1' : '0';
        targetElement.style.pointerEvents = visible ? 'auto' : 'none';
        targetElement.tabIndex = visible ? 0 : -1;
      }
    };

    const beginEarthTransition = () => {
      if (earthTransitionRef.current || challengeBodyRef.current) return;

      earthTransitionLockedRef.current = true;
      earthReturnSnapshotRef.current = {
        cameraPosition: camera.position.clone(),
        controlsTarget: controls.target.clone(),
        fov: camera.fov,
        paused: pausedRef.current,
        pauseSource: pauseSourceRef.current,
      };
      const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? EARTH_ENTRY_REDUCED_DURATION_MS
        : EARTH_ENTRY_DURATION_MS;
      const earthCenter = new THREE.Vector3();
      earth.getWorldPosition(earthCenter);
      const approachDirection = camera.position.clone().sub(earthCenter);
      if (approachDirection.lengthSq() < 1e-4) approachDirection.set(0, 0, 1);
      approachDirection.normalize();

      earthTransitionRef.current = {
        startedAt: performance.now(),
        duration,
        startCameraPosition: camera.position.clone(),
        startTarget: controls.target.clone(),
        approachDirection,
        startFov: camera.fov,
        completed: false,
      };
      controls.enabled = false;
      controls.enableDamping = false;
      pointerStart = null;
      setEarthTransitionDuration(duration);
      setEarthTransitioning(true);
      sceneRoot?.setAttribute('data-earth-transition', 'active');
      sceneRoot?.setAttribute('data-earth-transition-duration', String(duration));
      sceneRoot?.setAttribute('data-earth-entry-motion', 'frozen');
      sceneRoot?.setAttribute('aria-busy', 'true');
    };
    beginEarthTransitionRef.current = beginEarthTransition;

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width <= 0 || height <= 0) return;
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      pointerStart = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!pointerStart) return;
      const moved = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y);
      pointerStart = null;
      if (moved > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects([sun, earth, moon], false)[0];
      const body = hit?.object.userData.body;
      if (body === 'sun' || body === 'earth' || body === 'moon') selectBody(body);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let simulationTime = 0;
    let activeChallenge: CosmicBody | null = null;
    let previousFrameTime = performance.now();
    let animationRunning = false;
    const earthWorldPosition = new THREE.Vector3();
    const moonWorldPosition = new THREE.Vector3();
    const transitionEarthPosition = new THREE.Vector3();
    const transitionEndPosition = new THREE.Vector3();
    const animate = (frameTime: number) => {
      if (!animationRunning) return;
      const delta = Math.min((frameTime - previousFrameTime) / 1000, 0.05);
      previousFrameTime = frameTime;
      const challenge = challengeBodyRef.current;
      if (challenge !== activeChallenge) {
        activeChallenge = challenge;
        controls.target.set(challenge === 'sun' ? -1.2 : 2.3, 0.8, 0);
        controls.update();
      }
      const sunMissing = challenge === 'sun';
      const moonMissing = challenge === 'moon';
      sun.visible = !sunMissing;
      corona.visible = !sunMissing;
      moon.visible = !moonMissing;
      earthMaterial.uniforms.sunEnergy.value = sunMissing ? 0.14 : 1;
      atmosphereMaterial.uniforms.sunEnergy.value = sunMissing ? 0.12 : 1;
      cloudMaterial.uniforms.sunEnergy.value = sunMissing ? 0.12 : 1;
      moonMaterial.uniforms.sunEnergy.value = sunMissing ? 0.08 : 1;
      sunlight.intensity = sunMissing ? 0 : 3.68;
      const earthTransition = earthTransitionRef.current;
      if (!pausedRef.current && !challenge && !earthTransition) {
        simulationTime += delta;
        sunMaterial.uniforms.time.value = simulationTime;
        coronaMaterial.uniforms.time.value = simulationTime;
        earthOrbit.rotation.y += delta * 0.13;
        earth.rotation.y += delta * 0.7;
        clouds.rotation.y -= delta * 0.008;
        moonOrbit.rotation.y += delta * 0.92;
        const moonRotation = getTidalLockedMoonRotation(simulationTime);
        moon.rotation.y = moonRotation.y;
        moon.rotation.x = moonRotation.x;
        sun.rotation.y += delta * 0.08;
        starField.rotation.y += delta * 0.003;
        farStars.rotation.y -= delta * 0.0015;
        milkyWay.rotation.y += delta * 0.001;

        const pulse = 0.5 + 0.5 * Math.sin(simulationTime * 1.6);
        sunlight.intensity = 3.68 + pulse * 0.2;
        for (const prominence of prominences) {
          const wave = 0.5 + 0.5 * Math.sin(simulationTime * 1.25 + prominence.phase);
          prominence.material.uniforms.time.value = simulationTime;
          prominence.material.uniforms.activity.value = 0.36 + wave * 0.54;
        }

        burstClock += delta;
        if (burstClock >= SOLAR_FLARE_BURST_INTERVAL) {
          burstClock -= SOLAR_FLARE_BURST_INTERVAL;
          triggerNextVisibleBurst();
        }

        let strongestEnvelope = 0;
        let strongestBurst: SolarFlareBurst | null = null;
        let activeBurstCount = 0;
        for (const burst of flareBursts) {
          if (!Number.isFinite(burst.age)) {
            burst.group.visible = false;
            continue;
          }

          burst.age += delta;
          if (burst.age >= SOLAR_FLARE_BURST_DURATION) {
            burst.age = Number.POSITIVE_INFINITY;
            burst.group.visible = false;
            burst.particleMaterial.opacity = 0;
            burst.glow.material.opacity = 0;
            for (const arc of burst.arcs) arc.material.uniforms.activity.value = 0;
            continue;
          }

          const progress = burst.age / SOLAR_FLARE_BURST_DURATION;
          const attack = Math.min(progress / 0.1, 1);
          const release = Math.min((1 - progress) / 0.32, 1);
          const envelope = Math.min(attack, release);
          burst.group.visible = envelope > 0.005;
          if (!burst.group.visible) continue;
          activeBurstCount += 1;
          burst.particleMaterial.opacity = envelope * 0.82;
          burst.glow.material.opacity = envelope * 0.72;
          burst.glow.scale.setScalar(0.16 + envelope * 0.3);
          for (const arc of burst.arcs) arc.material.uniforms.activity.value = 0.04 + envelope * 1.55;

          for (let index = 0; index < burst.velocities.length; index += 1) {
            const velocity = burst.velocities[index];
            burst.positions[index * 3] += velocity.x * delta;
            burst.positions[index * 3 + 1] += velocity.y * delta;
            burst.positions[index * 3 + 2] += velocity.z * delta;
            velocity.multiplyScalar(0.986);
          }
          burst.particleGeometry.attributes.position.needsUpdate = true;

          if (envelope > strongestEnvelope) {
            strongestEnvelope = envelope;
            strongestBurst = burst;
          }
        }

        sunMaterial.uniforms.flareIntensity.value = strongestEnvelope;
        if (strongestBurst) sunMaterial.uniforms.flareDirection.value.copy(strongestBurst.direction);
        if (activeBurstCount !== lastActiveBurstCount) {
          lastActiveBurstCount = activeBurstCount;
          sceneRoot?.setAttribute('data-flare-active-bursts', String(activeBurstCount));
        }
      }
      earth.getWorldPosition(earthWorldPosition);
      moon.getWorldPosition(moonWorldPosition);
      earthSunDirection.copy(sun.position).sub(earthWorldPosition).normalize();
      moonSunDirection.copy(sun.position).sub(moonWorldPosition).normalize();
      moonEarthDirection.copy(earthWorldPosition).sub(moonWorldPosition).normalize();

      if (earthTransition && !earthTransition.completed) {
        const progress = THREE.MathUtils.clamp(
          (frameTime - earthTransition.startedAt) / earthTransition.duration,
          0,
          1,
        );
        const easedProgress =
          progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        transitionEarthPosition.copy(earthWorldPosition);
        transitionEndPosition
          .copy(transitionEarthPosition)
          .addScaledVector(earthTransition.approachDirection, EARTH_ENTRY_TARGET_DISTANCE);
        camera.position.lerpVectors(earthTransition.startCameraPosition, transitionEndPosition, easedProgress);
        controls.target.lerpVectors(earthTransition.startTarget, transitionEarthPosition, easedProgress);
        camera.fov = THREE.MathUtils.lerp(earthTransition.startFov, EARTH_ENTRY_END_FOV, easedProgress);
        camera.updateProjectionMatrix();

        if (progress >= 1) {
          earthTransition.completed = true;
          onSelectBodyRef.current('earth');
        }
      }
      controls.update();
      updateLabels();
      composer.render();
      animationFrame = window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (animationRunning) return;
      animationRunning = true;
      previousFrameTime = performance.now();
      animationFrame = window.requestAnimationFrame(animate);
    };

    const stopAnimation = () => {
      animationRunning = false;
      window.cancelAnimationFrame(animationFrame);
    };

    const restoreEarthReturnSnapshot = () => {
      const snapshot = earthReturnSnapshotRef.current;
      if (!snapshot) return;

      earthReturnSnapshotRef.current = null;
      camera.position.copy(snapshot.cameraPosition);
      controls.target.copy(snapshot.controlsTarget);
      camera.fov = snapshot.fov;
      camera.updateProjectionMatrix();
      controls.enabled = true;
      controls.enableDamping = true;
      controls.update();
      pausedRef.current = snapshot.paused;
      pauseSourceRef.current = snapshot.pauseSource;
      setPaused(snapshot.paused);
      earthTransitionRef.current = null;
      earthTransitionLockedRef.current = false;
      pointerStart = null;
      setEarthTransitioning(false);
      sceneRoot?.removeAttribute('data-earth-transition');
      sceneRoot?.removeAttribute('data-earth-transition-duration');
      sceneRoot?.removeAttribute('data-earth-entry-motion');
      sceneRoot?.removeAttribute('aria-busy');
    };

    sceneActivityRef.current = (active) => {
      if (active) {
        restoreEarthReturnSnapshot();
        startAnimation();
        return;
      }
      stopAnimation();
    };

    if (isActiveRef.current) startAnimation();

    return () => {
      stopAnimation();
      sceneActivityRef.current = () => undefined;
      beginEarthTransitionRef.current = null;
      earthTransitionRef.current = null;
      earthReturnSnapshotRef.current = null;
      earthTransitionLockedRef.current = false;
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      composer.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
          object.geometry.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material.dispose();
        }
      });
      earthTexture.dispose();
      earthNightTexture.dispose();
      earthCloudTexture.dispose();
      earthNormalTexture.dispose();
      moonTexture.dispose();
      sunTexture.dispose();
      flareTexture.dispose();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [webglAvailable]);

  if (!webglAvailable || failed) {
    return <FallbackScene onSelectBody={selectBody} />;
  }

  return (
    <section
      className="cosmos-scene"
      aria-label="太阳—地球—月球三维场景"
      data-effects="sun-prominences-flares sun-multi-region-rotation earth-day-night earth-clouds-normal fresnel-atmosphere moon-real-albedo lommel-seeliger relief earthshine libration"
      data-solar-active-region="0"
      data-flare-region-count={SOLAR_FLARE_SLOT_COUNT}
      data-flare-region-mode="random-low-latitude"
      data-flare-latitude-limit={SOLAR_FLARE_LATITUDE_LIMIT_DEG}
      data-flare-burst-interval={SOLAR_FLARE_BURST_INTERVAL}
      data-flare-burst-duration={SOLAR_FLARE_BURST_DURATION}
      data-flare-particles-per-burst={SOLAR_FLARE_PARTICLES_PER_BURST}
      data-moon-lock="tidal"
      data-moon-libration-deg="1.5,0.8"
      data-motion-state={challengeBody ? 'challenge-paused' : paused ? 'paused' : 'running'}
      data-pause-source={paused ? (pauseSourceRef.current ?? 'paused') : 'none'}
      data-earth-entry-locked={earthEntryLocked ? 'true' : 'false'}
      data-scene-active={isActive ? 'true' : 'false'}
      data-earth-entry-motion={earthTransitioning ? 'frozen' : undefined}
      data-earth-transition={earthTransitioning ? 'active' : undefined}
      data-earth-transition-duration={earthTransitioning ? earthTransitionDuration : undefined}
      aria-busy={earthTransitioning || undefined}
    >
      <div ref={containerRef} className="cosmos-canvas-host" />
      <p className="sr-only" role="status" aria-live="polite">
        {earthTransitioning ? '正在靠近地球，即将进入地球场景。' : ''}
      </p>
      <div className="cosmos-title">
        <span>天体运行系统</span>
        <strong>太阳 · 地球 · 月球</strong>
      </div>

      <div className="cosmos-label-layer">
        {(['sun', 'earth', 'moon'] as CosmicBody[]).map((body) => (
          <button
            key={body}
            ref={(element) => {
              if (element) labelRefs.current.set(body, element);
              else labelRefs.current.delete(body);
            }}
            type="button"
            className={`cosmos-body-label cosmos-body-label--${body} ${activeBody === body ? 'is-active' : ''}`.trim()}
            aria-label={`${bodyLabels[body].hint}：${bodyLabels[body].label}`}
            disabled={earthTransitioning || (body === 'earth' && earthEntryLocked)}
            onClick={() => selectBody(body)}
          >
            <strong>{bodyLabels[body].label}</strong>
            <span>{bodyLabels[body].hint}</span>
          </button>
        ))}
      </div>

      {challengeBody && challengeBody !== 'earth' ? (
        <div className="celestial-target-layer">
          <button
            ref={sceneTargetRef}
            type="button"
            className={`celestial-target celestial-target--${challengeBody} ${objectPicked ? 'is-ready' : ''}`.trim()}
            data-scene-target={challengeBody}
            aria-label={`放置到${challengeBody === 'moon' ? '地月轨道缺口' : '太阳中心缺口'}`}
            onClick={() => {
              if (objectPicked) onSceneTargetClick?.();
              else setTargetHint('先拿起左边的物体，再放到这里。');
            }}
          >
            <span
              className="celestial-target__shape"
              style={
                challengeBody === 'moon'
                  ? { backgroundImage: `url('${publicAssetUrl('/textures/moon-albedo-1k.jpg')}')` }
                  : { backgroundImage: `url('${publicAssetUrl('/textures/sun-2k.jpg')}')` }
              }
              aria-hidden="true"
            />
            <span className="celestial-target__label">{challengeBody === 'moon' ? '月球缺口' : '太阳缺口'}</span>
          </button>
          <p className="celestial-target__hint" aria-live="polite">
            {targetHint || (objectPicked ? '把物体拖到这里，或再点一下缺口。' : '同形缺口会等你把物体补进去。')}
          </p>
        </div>
      ) : null}

      <div className="cosmos-hud">
        <div className="cosmos-hud__status">
          <span className="cosmos-hud__dot" />
          <span>{challengeBody ? '任务观察中 · 运动已暂停' : paused ? '运动已暂停' : '自转 · 公转 · 昼夜演示中'}</span>
        </div>
        <div className="cosmos-hud__actions">
          <button
            type="button"
            aria-label={paused ? '继续运动' : '暂停运动'}
            disabled={Boolean(challengeBody)}
            onClick={togglePaused}
          >
            {paused ? <Play size={17} strokeWidth={1.8} /> : <Pause size={17} strokeWidth={1.8} />}
          </button>
          <button type="button" aria-label="重置观察视角" onClick={() => resetCameraRef.current?.()}>
            <RotateCcw size={17} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      <div className="cosmos-hint">
        <strong>拖动观察</strong>
        <span>点击太阳、地球或月球</span>
        <small>天体大小、距离与速度为演示比例</small>
      </div>
    </section>
  );
}
