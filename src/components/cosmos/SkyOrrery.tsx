import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { supportsWebGL } from '../../lib/webgl';

export type CosmicBody = 'sun' | 'earth' | 'moon';

type SkyOrreryProps = {
  onSelectBody: (body: CosmicBody) => void;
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
  activeBody,
  challengeBody = null,
  objectPicked = false,
  onSceneTargetClick,
}: SkyOrreryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef(new Map<CosmicBody, HTMLButtonElement>());
  const pausedRef = useRef(false);
  const challengeBodyRef = useRef<CosmicBody | null>(challengeBody);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const sceneTargetRef = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [webglAvailable] = useState(() => supportsWebGL());
  const [failed, setFailed] = useState(false);
  const [targetHint, setTargetHint] = useState('');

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
    const sunTexture = textureLoader.load('/textures/sun-2k.jpg', (texture) => {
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
    const activeDirection = new THREE.Vector3(0.46, 0.28, 0.84).normalize();
    sunMaterial.uniforms.flareDirection.value.copy(activeDirection);
    const activeTangentA = new THREE.Vector3(-activeDirection.y, activeDirection.x, 0).normalize();
    const activeTangentB = new THREE.Vector3().crossVectors(activeDirection, activeTangentA).normalize();
    const flareArcs: PlasmaArc[] = [];
    for (let index = 0; index < 4; index += 1) {
      const offset = (index - 1.5) * 0.018;
      const startDirection = activeDirection
        .clone()
        .addScaledVector(activeTangentA, offset)
        .addScaledVector(activeTangentB, (index % 2 === 0 ? -1 : 1) * 0.012)
        .normalize();
      const endDirection = activeDirection
        .clone()
        .addScaledVector(activeTangentA, offset + 0.025)
        .addScaledVector(activeTangentB, 0.022)
        .normalize();
      const arc = createPlasmaArc(
        startDirection,
        endDirection,
        2.03 + index * 0.025,
        0.022 + index * 0.002,
        0.86,
        index * 0.8,
      );
      arc.material.uniforms.activity.value = 0.08;
      flareArcs.push(arc);
      flareGroup.add(arc.mesh);
    }

    const flareTexture = createFlareTexture();
    const flareGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flareTexture,
        color: '#fff1c4',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flareGlow.position.copy(activeDirection).multiplyScalar(2.02);
    flareGlow.scale.setScalar(0.24);
    flareGroup.add(flareGlow);

    const flareCount = 76;
    const flarePositions = new Float32Array(flareCount * 3);
    const flareVelocities: THREE.Vector3[] = [];
    const flareGeometry = new THREE.BufferGeometry();
    flareGeometry.setAttribute('position', new THREE.BufferAttribute(flarePositions, 3));
    const flareMaterial = new THREE.PointsMaterial({
      color: '#FFD27A',
      size: 0.032,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const flareParticles = new THREE.Points(flareGeometry, flareMaterial);
    flareGroup.add(flareParticles);
    const flareRandom = seededRandom(8104);
    let flareAge = 0;
    const resetFlare = () => {
      const activeOrigin = activeDirection.clone().multiplyScalar(1.94);
      flareVelocities.length = 0;
      for (let index = 0; index < flareCount; index += 1) {
        const origin = activeOrigin
          .clone()
          .addScaledVector(activeTangentA, (flareRandom() - 0.5) * 0.18)
          .addScaledVector(activeTangentB, (flareRandom() - 0.5) * 0.14)
          .addScaledVector(activeDirection, flareRandom() * 0.035);
        const velocity = activeDirection
          .clone()
          .multiplyScalar(0.35 + flareRandom() * 0.85)
          .addScaledVector(activeTangentA, (flareRandom() - 0.5) * 0.42)
          .addScaledVector(activeTangentB, (flareRandom() - 0.5) * 0.3);
        flareVelocities.push(velocity);
        flarePositions[index * 3] = origin.x;
        flarePositions[index * 3 + 1] = origin.y;
        flarePositions[index * 3 + 2] = origin.z;
      }
      flareGeometry.attributes.position.needsUpdate = true;
    };
    resetFlare();
    sun.add(flareGroup);

    const earthOrbit = new THREE.Group();
    scene.add(earthOrbit);
    earthOrbit.add(createOrbit(7.4, '#77d6d0', 0.26));

    const earthGroup = new THREE.Group();
    earthGroup.position.x = 7.4;
    earthOrbit.add(earthGroup);

    const earthTilt = new THREE.Group();
    earthTilt.rotation.z = THREE.MathUtils.degToRad(23.4);
    earthGroup.add(earthTilt);

    const earthTexture = textureLoader.load('/textures/earth-2k.jpg');
    earthTexture.colorSpace = THREE.SRGBColorSpace;
    const earthNightTexture = textureLoader.load('/textures/earth-night-2k.jpg');
    earthNightTexture.colorSpace = THREE.SRGBColorSpace;
    const earthSunDirection = new THREE.Vector3(1, 0, 0);
    const earthMaterial = new THREE.ShaderMaterial({
      uniforms: {
        dayMap: { value: earthTexture },
        nightMap: { value: earthNightTexture },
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
        uniform sampler2D dayMap;
        uniform sampler2D nightMap;
        uniform vec3 sunDirection;
        uniform float sunEnergy;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vec3 normal = normalize(vWorldNormal);
          float sunDot = dot(normal, normalize(sunDirection));
          float daylight = smoothstep(-0.16, 0.2, sunDot);
          vec3 dayColor = texture2D(dayMap, vUv).rgb * (0.42 + 0.72 * max(sunDot, 0.0)) * sunEnergy;
          vec3 nightColor = texture2D(nightMap, vUv).rgb;
          gl_FragColor = vec4(mix(nightColor, dayColor, daylight), 1.0);
        }
      `,
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 64), earthMaterial);
    earth.userData.body = 'earth';
    earthTilt.add(earth);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 48, 48),
      new THREE.MeshBasicMaterial({
        color: '#70cbd0',
        transparent: true,
        opacity: 0.17,
        side: THREE.BackSide,
      }),
    );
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
    const moonTexture = textureLoader.load('/textures/moon-2k.jpg');
    moonTexture.colorSpace = THREE.SRGBColorSpace;
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 40, 40),
      new THREE.MeshPhongMaterial({
        map: moonTexture,
        color: '#d8d5ca',
        emissive: '#262622',
        emissiveIntensity: 0.42,
        shininess: 1,
      }),
    );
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
          body === 'earth'
            ? { x: -34, y: 62 }
            : body === 'moon'
              ? { x: 52, y: -52 }
              : { x: 0, y: 76 };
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

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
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
      if (body === 'sun' || body === 'earth' || body === 'moon') onSelectBody(body);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let simulationTime = 0;
    let activeChallenge: CosmicBody | null = null;
    let previousFrameTime = performance.now();
    const animate = (frameTime: number) => {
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
      sunlight.intensity = sunMissing ? 0 : 3.68;
      if (!pausedRef.current && !challenge) {
        simulationTime += delta;
        sunMaterial.uniforms.time.value = simulationTime;
        coronaMaterial.uniforms.time.value = simulationTime;
        earthOrbit.rotation.y += delta * 0.13;
        earth.rotation.y += delta * 0.7;
        moonOrbit.rotation.y += delta * 0.92;
        moon.rotation.y = -moonOrbit.rotation.y;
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

        flareAge += delta;
        if (flareAge > 8.6) {
          flareAge = 0;
          resetFlare();
        }
        const flareVisible = flareAge < 2.8;
        const flareEnvelope = flareVisible ? Math.sin((flareAge / 2.8) * Math.PI) : 0;
        sunMaterial.uniforms.flareIntensity.value = flareEnvelope;
        flareMaterial.opacity = flareEnvelope * 0.72;
        flareGlow.material.opacity = flareEnvelope * 0.8;
        flareGlow.scale.setScalar(0.18 + flareEnvelope * 0.34);
        for (const arc of flareArcs) arc.material.uniforms.activity.value = 0.1 + flareEnvelope * 1.9;
        if (flareVisible) {
          for (let index = 0; index < flareVelocities.length; index += 1) {
            const velocity = flareVelocities[index];
            flarePositions[index * 3] += velocity.x * delta;
            flarePositions[index * 3 + 1] += velocity.y * delta;
            flarePositions[index * 3 + 2] += velocity.z * delta;
            velocity.multiplyScalar(0.986);
          }
          flareGeometry.attributes.position.needsUpdate = true;
        }
      }
      const earthWorldPosition = new THREE.Vector3();
      earth.getWorldPosition(earthWorldPosition);
      earthSunDirection.copy(sun.position).sub(earthWorldPosition).normalize();
      controls.update();
      updateLabels();
      composer.render();
      animationFrame = window.requestAnimationFrame(animate);
    };
    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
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
      moonTexture.dispose();
      sunTexture.dispose();
      flareTexture.dispose();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onSelectBody, webglAvailable]);

  if (!webglAvailable || failed) {
    return <FallbackScene onSelectBody={onSelectBody} />;
  }

  return (
    <section className="cosmos-scene" aria-label="太阳—地球—月球三维场景" data-effects="sun-prominences-flares earth-day-night">
      <div ref={containerRef} className="cosmos-canvas-host" />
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
            onClick={() => onSelectBody(body)}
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
                  ? { backgroundImage: "url('/textures/moon-2k.jpg')" }
                  : { backgroundImage: "url('/textures/sun-2k.jpg')" }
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
            onClick={() => setPaused((value) => !value)}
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
