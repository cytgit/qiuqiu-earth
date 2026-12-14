import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { defaultEarthLayerState, type EarthLayerState } from '../../content/earthLayers';
import type { KnowledgeSpot } from '../../content/schema';
import { feature } from 'topojson-client';
import countriesTopology from 'world-atlas/countries-110m.json';
import { supportsWebGL } from '../../lib/webgl';
import { WorldMapFallback } from './WorldMapFallback';
import { useEarthScienceData, type EarthCityLight, type EarthPathDatum, type EarthPathPoint } from './earthScience';
import {
  createAtmosphereMaterial,
  createCityLightsPoints,
  createCloudMaterial,
  createFlowParticleSystem,
  earthSunDirection,
  updateFlowParticleSystem,
  type FlowParticleSystem,
} from './earthVisuals';

type EarthGlobeProps = {
  spots: KnowledgeSpot[];
  onSelectSpot: (spot: KnowledgeSpot) => void;
  focusSpot: KnowledgeSpot | null;
  autoRotate: boolean;
  layers?: EarthLayerState;
  showScienceLayers?: boolean;
  guideSpotId?: string | null;
  activeSpotId?: string | null;
};

type HotspotDatum = KnowledgeSpot & { location: NonNullable<KnowledgeSpot['location']> };

const baseLandColors = ['rgba(28, 78, 72, 0.045)', 'rgba(36, 89, 82, 0.04)', 'rgba(23, 70, 65, 0.05)'];
type SurfaceLayerKind = 'atmosphereLow' | 'atmosphereHigh' | 'cloudLow' | 'cloudHigh';
const customLayerData: Array<{ kind: SurfaceLayerKind }> = [
  { kind: 'atmosphereHigh' },
  { kind: 'atmosphereLow' },
  { kind: 'cloudLow' },
  { kind: 'cloudHigh' },
];
const landData = feature(
  countriesTopology as never,
  (countriesTopology as { objects: { countries: unknown } }).objects.countries as never,
) as unknown as { features: object[] };

function useElementSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const rect = element.getBoundingClientRect();
      setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [ref]);

  return size;
}

type GlobeBoundaryProps = {
  fallback: ReactNode;
  children: ReactNode;
};

class GlobeBoundary extends Component<GlobeBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Globe rendering failed; using the 2D fallback.', error, info.componentStack);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function EarthGlobe({
  spots,
  onSelectSpot,
  focusSpot,
  autoRotate,
  layers = defaultEarthLayerState,
  showScienceLayers = true,
  guideSpotId,
  activeSpotId,
}: EarthGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const size = useElementSize(containerRef);
  const [webglAvailable] = useState(() => supportsWebGL());
  const [globeReady, setGlobeReady] = useState(false);
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const { data: scienceData, error: scienceError } = useEarthScienceData(
    showScienceLayers && Boolean(layers.currents || layers.rivers || layers.wind || layers.cityLights),
  );
  const globeTextures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const day = loader.load('/textures/earth-day-2k.jpg');
    const night = loader.load('/textures/earth-lights-2k.png');
    const clouds = loader.load('/textures/earth-clouds-2k.png');
    const normal = loader.load('/textures/earth-normal-2k.jpg');
    const specular = loader.load('/textures/earth-specular-2k.jpg');
    for (const texture of [day, night, clouds, normal, specular]) texture.anisotropy = 8;
    day.colorSpace = THREE.SRGBColorSpace;
    night.colorSpace = THREE.SRGBColorSpace;
    clouds.colorSpace = THREE.NoColorSpace;
    normal.colorSpace = THREE.NoColorSpace;
    specular.colorSpace = THREE.NoColorSpace;
    clouds.wrapS = THREE.RepeatWrapping;
    return { day, night, clouds, normal, specular };
  }, []);

  const globeMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          dayMap: { value: globeTextures.day },
          nightMap: { value: globeTextures.night },
          normalMap: { value: globeTextures.normal },
          specularMap: { value: globeTextures.specular },
          cloudMap: { value: globeTextures.clouds },
          sunDirection: { value: earthSunDirection.clone() },
          cityLights: { value: layers.cityLights ? 1 : 0 },
          cloudOpacity: { value: layers.clouds ? 1 : 0 },
          dayNight: { value: layers.dayNight ? 1 : 0 },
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
          uniform sampler2D specularMap;
          uniform sampler2D cloudMap;
          uniform vec3 sunDirection;
          uniform float cityLights;
          uniform float cloudOpacity;
          uniform float dayNight;
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPosition;
          void main() {
            vec3 geometryNormal = normalize(vWorldNormal);
            vec3 sunDir = normalize(sunDirection);
            vec3 viewDir = normalize(cameraPosition - vWorldPosition);
            vec3 lightingDirection = normalize(mix(viewDir, sunDir, dayNight));
            vec3 positionDx = dFdx(vWorldPosition);
            vec3 positionDy = dFdy(vWorldPosition);
            vec2 uvDx = dFdx(vUv);
            vec2 uvDy = dFdy(vUv);
            vec3 tangent = normalize(cross(positionDy, geometryNormal) * uvDx.x + cross(geometryNormal, positionDx) * uvDy.x);
            vec3 bitangent = normalize(cross(positionDy, geometryNormal) * uvDx.y + cross(geometryNormal, positionDx) * uvDy.y);
            vec3 normalSample = texture2D(normalMap, vUv).xyz * 2.0 - 1.0;
            normalSample.xy *= 0.22;
            vec3 normal = normalize(mat3(tangent, bitangent, geometryNormal) * normalSample);
            float sunDot = dot(normal, lightingDirection);
            float daylight = mix(1.0, smoothstep(-0.14, 0.22, sunDot), dayNight);
            float softDaylight = mix(1.0, smoothstep(-0.18, 0.78, sunDot), dayNight);
            vec3 dayColor = texture2D(dayMap, vUv).rgb * (0.62 + 0.68 * softDaylight);
            dayColor += vec3(0.008, 0.012, 0.017) * daylight;
            float highlightLuma = dot(dayColor, vec3(0.2126, 0.7152, 0.0722));
            dayColor *= 1.0 / (1.0 + max(highlightLuma - 0.78, 0.0) * 0.9);
            float ocean = texture2D(specularMap, vUv).r;
            vec3 halfDir = normalize(sunDir + viewDir);
            float specular = pow(max(dot(normal, halfDir), 0.0), 145.0) * ocean * daylight;
            dayColor += vec3(0.42, 0.62, 0.82) * specular * 0.055;
            float cloudShadow = texture2D(cloudMap, vUv + vec2(-0.013, -0.006)).a * cloudOpacity;
            dayColor *= 1.0 - cloudShadow * 0.2 * daylight;
            float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
            dayColor += vec3(0.16, 0.44, 0.62) * fresnel * 0.11 * daylight;
            float polar = smoothstep(0.80, 0.985, abs(vUv.y * 2.0 - 1.0));
            vec3 polarIce = dayColor * vec3(0.64, 0.75, 0.88) + vec3(0.008, 0.014, 0.020);
            dayColor = mix(dayColor, polarIce, polar * 0.58);
            vec3 nightColor = dayColor * vec3(0.075, 0.11, 0.135);
            vec2 texel = vec2(1.0 / 2048.0, 1.0 / 1024.0);
            vec3 lights = texture2D(nightMap, vUv).rgb;
            vec3 glow = texture2D(nightMap, vUv + vec2(4.0, 0.0) * texel).rgb * 0.22
                      + texture2D(nightMap, vUv - vec2(4.0, 0.0) * texel).rgb * 0.22
                      + texture2D(nightMap, vUv + vec2(0.0, 4.0) * texel).rgb * 0.22
                      + texture2D(nightMap, vUv - vec2(0.0, 4.0) * texel).rgb * 0.22
                      + texture2D(nightMap, vUv + vec2(3.0, 3.0) * texel).rgb * 0.16
                      + texture2D(nightMap, vUv - vec2(3.0, 3.0) * texel).rgb * 0.16
                      + texture2D(nightMap, vUv + vec2(3.0, -3.0) * texel).rgb * 0.16
                      + texture2D(nightMap, vUv - vec2(3.0, -3.0) * texel).rgb * 0.16;
            lights = max(lights, glow);
            float lightMask = smoothstep(0.03, 0.28, max(lights.r, max(lights.g, lights.b)));
            nightColor += lights * vec3(1.0, 0.88, 0.65) * lightMask * cityLights * 2.4;
            gl_FragColor = vec4(mix(nightColor, dayColor, daylight), 1.0);
          }
        `,
        depthWrite: true,
      }),
    [globeTextures],
  );

  const atmosphereLowMaterial = useMemo(() => createAtmosphereMaterial(false), []);
  const atmosphereHighMaterial = useMemo(() => createAtmosphereMaterial(true), []);
  const cloudLowMaterial = useMemo(() => createCloudMaterial(globeTextures.clouds, 'low'), [globeTextures.clouds]);
  const cloudHighMaterial = useMemo(() => createCloudMaterial(globeTextures.clouds, 'high'), [globeTextures.clouds]);

  const layerObjectsRef = useRef(new Map<SurfaceLayerKind, THREE.Object3D>());
  const layerStateRef = useRef(layers);
  const layerAmountsRef = useRef({
    atmosphere: layers.atmosphere ? 1 : 0,
    clouds: layers.clouds ? 1 : 0,
    currents: layers.currents ? 1 : 0,
    wind: layers.wind ? 1 : 0,
    cityLights: layers.cityLights ? 1 : 0,
    dayNight: layers.dayNight ? 1 : 0,
  });
  const flowSystemsRef = useRef<{ currents?: FlowParticleSystem; wind?: FlowParticleSystem }>({});
  const cityLightSystemRef = useRef<ReturnType<typeof createCityLightsPoints> | null>(null);
  layerStateRef.current = layers;

  const sciencePaths = useMemo(() => {
    const paths: EarthPathDatum[] = [];
    if (!showScienceLayers || (!layers.currents && !layers.rivers && !layers.wind)) return paths;
    if (layers.currents && scienceData) {
      for (const path of scienceData.currents.paths) {
        paths.push({ ...path, id: `${path.id}-glow`, layer: 'currents' as const });
        paths.push({ ...path, layer: 'currents' as const });
      }
    }
    if (layers.rivers && scienceData) {
      for (const path of scienceData.rivers.paths) {
        paths.push({ ...path, id: `${path.id}-glow`, layer: 'rivers' as const });
        paths.push({ ...path, layer: 'rivers' as const });
      }
      paths.push(...scienceData.lakes.paths.map((path) => ({ ...path, layer: 'lakes' as const })));
    }
    if (layers.wind && scienceData) {
      paths.push(...scienceData.wind.paths.map((path) => ({ ...path, layer: 'wind' as const })));
    }
    return paths;
  }, [layers.currents, layers.rivers, layers.wind, scienceData, showScienceLayers]);

  useEffect(() => {
    return () => {
      globeTextures.day.dispose();
      globeTextures.night.dispose();
      globeTextures.clouds.dispose();
      globeTextures.normal.dispose();
      globeTextures.specular.dispose();
      globeMaterial.dispose();
      atmosphereLowMaterial.dispose();
      atmosphereHighMaterial.dispose();
      cloudLowMaterial.dispose();
      cloudHighMaterial.dispose();
      for (const system of Object.values(flowSystemsRef.current)) {
        if (!system) continue;
        system.points.geometry.dispose();
        system.material.dispose();
      }
      if (cityLightSystemRef.current) {
        cityLightSystemRef.current.points.geometry.dispose();
        cityLightSystemRef.current.material.dispose();
      }
    };
  }, [
    atmosphereHighMaterial,
    atmosphereLowMaterial,
    cloudHighMaterial,
    cloudLowMaterial,
    globeMaterial,
    globeTextures,
  ]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const animate = (now: number) => {
      const delta = Math.min(64, now - last);
      last = now;
      const target = layerStateRef.current;
      const amounts = layerAmountsRef.current;
      const easing = reducedMotion ? 1 : 1 - Math.exp(-delta / 110);
      amounts.atmosphere += ((target.atmosphere ? 1 : 0) - amounts.atmosphere) * easing;
      amounts.clouds += ((target.clouds ? 1 : 0) - amounts.clouds) * easing;
      amounts.currents += ((target.currents ? 1 : 0) - amounts.currents) * easing;
      amounts.wind += ((target.wind ? 1 : 0) - amounts.wind) * easing;
      amounts.cityLights += ((target.cityLights ? 1 : 0) - amounts.cityLights) * easing;
      amounts.dayNight += ((target.dayNight ? 1 : 0) - amounts.dayNight) * easing;

      atmosphereLowMaterial.uniforms.time.value = reducedMotion ? 0 : now;
      atmosphereHighMaterial.uniforms.time.value = reducedMotion ? 0 : now;
      atmosphereLowMaterial.uniforms.intensity.value = amounts.atmosphere;
      atmosphereHighMaterial.uniforms.intensity.value = amounts.atmosphere;
      atmosphereLowMaterial.uniforms.dayNight.value = amounts.dayNight;
      atmosphereHighMaterial.uniforms.dayNight.value = amounts.dayNight;
      cloudLowMaterial.uniforms.time.value = reducedMotion ? 0 : now;
      cloudHighMaterial.uniforms.time.value = reducedMotion ? 0 : now;
      cloudLowMaterial.uniforms.opacity.value = amounts.clouds;
      cloudHighMaterial.uniforms.opacity.value = amounts.clouds;
      cloudLowMaterial.uniforms.dayNight.value = amounts.dayNight;
      cloudHighMaterial.uniforms.dayNight.value = amounts.dayNight;
      globeMaterial.uniforms.cityLights.value = amounts.cityLights;
      globeMaterial.uniforms.cloudOpacity.value = amounts.clouds;
      globeMaterial.uniforms.dayNight.value = amounts.dayNight;

      const atmosphereLow = layerObjectsRef.current.get('atmosphereLow');
      const atmosphereHigh = layerObjectsRef.current.get('atmosphereHigh');
      const cloudLow = layerObjectsRef.current.get('cloudLow');
      const cloudHigh = layerObjectsRef.current.get('cloudHigh');
      if (atmosphereLow) atmosphereLow.visible = amounts.atmosphere > 0.004;
      if (atmosphereHigh) atmosphereHigh.visible = amounts.atmosphere > 0.004;
      if (cloudLow) cloudLow.visible = amounts.clouds > 0.004;
      if (cloudHigh) cloudHigh.visible = amounts.clouds > 0.004;
      if (!reducedMotion && amounts.clouds > 0.02) {
        if (cloudLow) cloudLow.rotation.y += delta * 0.000009;
        if (cloudHigh) cloudHigh.rotation.y -= delta * 0.000014;
      }

      const globe = globeRef.current;
      if (globe) {
        const currents = flowSystemsRef.current.currents;
        const wind = flowSystemsRef.current.wind;
        if (currents) {
          updateFlowParticleSystem(currents, globe, reducedMotion ? 0 : now);
          currents.material.uniforms.time.value = reducedMotion ? 0 : now;
          currents.material.uniforms.opacity.value = amounts.currents;
          currents.points.visible = amounts.currents > 0.004;
        }
        if (wind) {
          updateFlowParticleSystem(wind, globe, reducedMotion ? 0 : now);
          wind.material.uniforms.time.value = reducedMotion ? 0 : now;
          wind.material.uniforms.opacity.value = amounts.wind * 0.8;
          wind.points.visible = amounts.wind > 0.004;
        }
      }
      if (cityLightSystemRef.current) {
        cityLightSystemRef.current.material.uniforms.time.value = reducedMotion ? 0 : now;
        cityLightSystemRef.current.material.uniforms.opacity.value = amounts.cityLights;
        cityLightSystemRef.current.material.uniforms.cloudOpacity.value = amounts.clouds;
        cityLightSystemRef.current.material.uniforms.dayNight.value = amounts.dayNight;
        cityLightSystemRef.current.points.visible = amounts.cityLights > 0.004 && amounts.dayNight > 0.004;
      }
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [
    atmosphereHighMaterial,
    atmosphereLowMaterial,
    cloudHighMaterial,
    cloudLowMaterial,
    globeMaterial,
  ]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globeReady || !globe || !scienceData || !showScienceLayers) return;
    const scene = globe.scene();

    if (!flowSystemsRef.current.currents) {
      const currents = createFlowParticleSystem(
        scienceData.currents.paths.map((path) => ({ ...path, layer: 'currents' as const })),
        'currents',
        globe,
      );
      flowSystemsRef.current.currents = currents;
      scene.add(currents.points);
    }
    if (!flowSystemsRef.current.wind) {
      const wind = createFlowParticleSystem(
        scienceData.wind.paths.map((path) => ({ ...path, layer: 'wind' as const })),
        'wind',
        globe,
      );
      flowSystemsRef.current.wind = wind;
      scene.add(wind.points);
    }
    if (!cityLightSystemRef.current && scienceData.cityLights?.points.length) {
      const cityLights = createCityLightsPoints(scienceData.cityLights.points, globe, globeTextures.clouds);
      cityLightSystemRef.current = cityLights;
      scene.add(cityLights.points);
    }
  }, [globeReady, globeTextures.clouds, scienceData, showScienceLayers]);

  const createCustomLayerObject = useCallback((rawItem: object) => {
    const kind = (rawItem as { kind: SurfaceLayerKind }).kind;
    const material = kind === 'atmosphereLow'
      ? atmosphereLowMaterial
      : kind === 'atmosphereHigh'
        ? atmosphereHighMaterial
        : kind === 'cloudLow'
          ? cloudLowMaterial
          : cloudHighMaterial;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 64), material);
    mesh.renderOrder = kind === 'atmosphereHigh' ? 1 : kind === 'atmosphereLow' ? 2 : kind === 'cloudLow' ? 3 : 4;
    mesh.raycast = () => undefined;
    const active = kind.startsWith('atmosphere') ? layerStateRef.current.atmosphere : layerStateRef.current.clouds;
    mesh.visible = active;
    layerObjectsRef.current.set(kind, mesh);
    return mesh;
  }, [atmosphereHighMaterial, atmosphereLowMaterial, cloudHighMaterial, cloudLowMaterial]);

  const updateCustomLayerObject = useCallback((object: object, rawItem: object) => {
    const kind = (rawItem as { kind: SurfaceLayerKind }).kind;
    const mesh = object as THREE.Mesh;
    const radius = globeRef.current?.getGlobeRadius() ?? 100;
    const scale = kind === 'atmosphereHigh'
      ? 1.075
      : kind === 'atmosphereLow'
        ? 1.018
        : kind === 'cloudLow'
          ? 1.008
          : 1.028;
    mesh.scale.setScalar(radius * scale / 100);
    mesh.position.set(0, 0, 0);
  }, []);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globeReady || !globe) return;
    const composer = globe.postProcessingComposer();
    const renderer = globe.renderer();
    const previousToneMapping = renderer.toneMapping;
    const previousExposure = renderer.toneMappingExposure;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width || 900, size.height || 700),
      reducedMotion ? 0.2 : 0.46,
      0.42,
      0.82,
    );
    const output = new OutputPass();
    composer.addPass(bloom);
    composer.addPass(output);
    return () => {
      composer.removePass(output);
      composer.removePass(bloom);
      output.dispose();
      bloom.dispose();
      renderer.toneMapping = previousToneMapping;
      renderer.toneMappingExposure = previousExposure;
    };
  }, [globeReady, reducedMotion, size.height, size.width]);

  const earthSpots = useMemo(
    () => spots.filter((spot): spot is HotspotDatum => spot.section === 'earth' && spot.location !== null),
    [spots],
  );

  useEffect(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate =
      autoRotate && !focusSpot && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    controls.autoRotateSpeed = 0.55;
    controls.enablePan = false;
    controls.minDistance = 220;
    controls.maxDistance = 620;
  }, [autoRotate, focusSpot, size.width]);

  useEffect(() => {
    if (!focusSpot?.location || !globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = false;
    globeRef.current.pointOfView(
      { lat: focusSpot.location.lat, lng: focusSpot.location.lng, altitude: 1.55 },
      window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? 900 : 0,
    );
  }, [focusSpot]);

  const hotspotRefs = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    let frame = 0;
    const cameraPosition = new THREE.Vector3();
    const point = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const towardCamera = new THREE.Vector3();

    const updateHotspots = () => {
      const globe = globeRef.current;
      if (!globe || earthSpots.length === 0) {
        frame = window.requestAnimationFrame(updateHotspots);
        return;
      }

      globe.camera().getWorldPosition(cameraPosition);
      for (const spot of earthSpots) {
        const element = hotspotRefs.current.get(spot.id);
        if (!element) continue;
        const screen = globe.getScreenCoords(spot.location.lat, spot.location.lng, 0.045);
        const coords = globe.getCoords(spot.location.lat, spot.location.lng, 0);
        point.set(coords.x, coords.y, coords.z);
        normal.copy(point).normalize();
        towardCamera.copy(cameraPosition).sub(point).normalize();
        const visible = normal.dot(towardCamera) > 0.025;
        element.style.left = `${screen.x}px`;
        element.style.top = `${screen.y}px`;
        element.classList.add('is-positioned');
        element.classList.toggle('is-behind-globe', !visible);
        element.setAttribute('aria-hidden', String(!visible));
        element.tabIndex = visible ? 0 : -1;
      }
      frame = window.requestAnimationFrame(updateHotspots);
    };

    frame = window.requestAnimationFrame(updateHotspots);
    return () => window.cancelAnimationFrame(frame);
  }, [earthSpots, size.width, size.height]);

  const polygonColor = (polygon: object) => {
    const name = (polygon as { properties?: { name?: string } }).properties?.name ?? '';
    const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return hash % 3 === 0 ? 'rgba(28, 78, 72, 0.045)' : hash % 3 === 1 ? 'rgba(36, 89, 82, 0.04)' : 'rgba(23, 70, 65, 0.05)';
  };

  const pathColor = (item: object) => {
    const path = item as EarthPathDatum;
    const glow = path.id.endsWith('-glow');
    if (path.layer === 'currents') {
      if (glow) return path.kind === 'warm' ? 'rgba(255, 118, 91, 0.2)' : 'rgba(79, 204, 239, 0.18)';
      return path.kind === 'warm'
        ? ['rgba(255, 210, 160, 0.28)', 'rgba(255, 131, 104, 1)', 'rgba(255, 232, 184, 0.78)']
        : ['rgba(102, 190, 222, 0.24)', 'rgba(90, 211, 236, 0.98)', 'rgba(202, 250, 255, 0.68)'];
    }
    if (path.layer === 'wind') return 'rgba(183, 245, 232, 0.4)';
    if (path.layer === 'lakes') return 'rgba(100, 216, 201, 0.72)';
    if (glow) return 'rgba(88, 232, 220, 0.2)';
    return ['rgba(71, 212, 200, 0.24)', 'rgba(157, 255, 239, 0.9)'];
  };

  const pathStroke = (item: object) => {
    const path = item as EarthPathDatum;
    if (path.id.endsWith('-glow')) return path.layer === 'currents' ? 1.45 : 1.0;
    if (path.layer === 'currents') return 0.62;
    if (path.layer === 'wind') return 0.36;
    if (path.layer === 'lakes') return 0.34;
    return 0.42;
  };

  const pathDashLength = (item: object) => {
    const path = item as EarthPathDatum;
    if (path.id.endsWith('-glow')) return 1;
    if (path.layer === 'currents') return 1;
    if (path.layer === 'wind') return 0.08;
    return 1;
  };

  const pathDashGap = (item: object) => {
    const path = item as EarthPathDatum;
    if (path.id.endsWith('-glow')) return 0;
    if (path.layer === 'currents') return 0;
    if (path.layer === 'wind') return 0.2;
    return 0;
  };

  const pathAnimationTime = (item: object) => {
    if (reducedMotion) return 0;
    const path = item as EarthPathDatum;
    if (path.id.endsWith('-glow')) return 0;
    if (path.layer === 'currents') return 0;
    if (path.layer === 'wind') return 7200;
    return 0;
  };

  const fallback = (
    <WorldMapFallback spots={spots} onSelectSpot={onSelectSpot} activeSpotId={activeSpotId} />
  );

  return (
    <div
      className="earth-globe"
      ref={containerRef}
      data-testid="earth-globe"
      data-atmosphere={layers.atmosphere ? 'on' : 'off'}
      data-clouds={layers.clouds ? 'on' : 'off'}
      data-currents={layers.currents ? 'on' : 'off'}
      data-rivers={layers.rivers ? 'on' : 'off'}
      data-wind={layers.wind ? 'on' : 'off'}
      data-city-lights={layers.cityLights ? 'on' : 'off'}
      data-day-night={layers.dayNight ? 'on' : 'off'}
    >
      {webglAvailable ? (
        <GlobeBoundary fallback={fallback}>
          <Globe
            ref={globeRef}
            width={size.width || 900}
            height={size.height || 700}
            backgroundColor="rgba(0,0,0,0)"
            globeMaterial={globeMaterial}
            animateIn
            showAtmosphere={false}
            customLayerData={showScienceLayers ? customLayerData : []}
            customThreeObject={createCustomLayerObject}
            customThreeObjectUpdate={updateCustomLayerObject}
            pathsData={sciencePaths}
            pathPoints={(item) => (item as EarthPathDatum).points}
            pathPointLat={(point) => (point as EarthPathPoint)[0]}
            pathPointLng={(point) => (point as EarthPathPoint)[1]}
            pathPointAlt={(point) => (point as EarthPathPoint)[2]}
            pathColor={pathColor}
            pathStroke={pathStroke}
            pathDashLength={pathDashLength}
            pathDashGap={pathDashGap}
            pathDashAnimateTime={pathAnimationTime}
            pathTransitionDuration={0}
            pathLabel={(item) => (item as EarthPathDatum).name ?? ''}
            pointerEventsFilter={(_object, data) => {
              if (!data || typeof data !== 'object') return true;
              const datum = data as { layer?: string; kind?: string };
              return !datum.layer && !datum.kind;
            }}
            polygonsData={landData.features}
            polygonAltitude={0.003}
            polygonCapColor={polygonColor}
            polygonSideColor={() => '#08262A'}
            polygonStrokeColor={() => 'rgba(92, 164, 157, 0.24)'}
            polygonsTransitionDuration={0}
            onGlobeReady={() => {
              if (!globeRef.current) return;
              const controls = globeRef.current.controls();
              controls.autoRotate = autoRotate && !focusSpot;
              controls.autoRotateSpeed = 0.55;
              controls.enablePan = false;
              globeRef.current.pointOfView({ lat: 18, lng: -25, altitude: 1.65 }, 0);
              setGlobeReady(true);
            }}
          />
        </GlobeBoundary>
      ) : (
        fallback
      )}

      {showScienceLayers && (layers.currents || layers.rivers || layers.wind || layers.cityLights) ? (
        <p className={`earth-layer-status ${scienceError ? 'is-error' : ''}`.trim()} role="status">
          {scienceError ?? (scienceData ? `洋流与风场教学数据 · ${scienceData.currents.sampleDate}` : '正在准备科学图层…')}
        </p>
      ) : null}

      <div className="globe-hotspot-overlay" aria-label="地球知识点">
        {earthSpots.map((spot) => (
          <button
            key={spot.id}
            ref={(element) => {
              if (element) hotspotRefs.current.set(spot.id, element);
              else hotspotRefs.current.delete(spot.id);
            }}
            type="button"
            className={`globe-hotspot globe-hotspot--${spot.section} ${guideSpotId === spot.id ? 'is-guided' : ''} ${activeSpotId === spot.id ? 'is-active' : ''}`.trim()}
            aria-label={`探索${spot.title}`}
            onClick={() => onSelectSpot(spot)}
            style={{ '--float-delay': `${-([...spot.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 32) / 10}s` } as React.CSSProperties}
          >
            <span className="globe-hotspot__glyph" aria-hidden="true">
              {spot.scene.thumbnail ? <img src={spot.scene.thumbnail} alt="" /> : '转'}
            </span>
            <span className="globe-hotspot__label">{spot.shortTitle}</span>
            <span className="globe-hotspot__ripple" aria-hidden="true" />
          </button>
        ))}
      </div>

    </div>
  );
}
