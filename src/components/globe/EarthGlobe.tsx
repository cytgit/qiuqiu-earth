import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import { Info } from 'lucide-react';
import * as THREE from 'three';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  countries,
  countryPolygons,
  getCountryForPolygon,
  type CountryDatum,
  type CountryPolygon,
} from '../../content/countries';
import { defaultEarthLayerState, type EarthLayerState } from '../../content/earthLayers';
import type { KnowledgeSpot } from '../../content/schema';
import { speakPlaceName, stopPlaceSpeech } from '../../lib/speech';
import { supportsWebGL } from '../../lib/webgl';
import { WorldMapFallback } from './WorldMapFallback';
import {
  getEarthScienceAttributions,
  useEarthScienceData,
  type EarthCityLight,
  type EarthPathDatum,
  type EarthPathPoint,
} from './earthScience';
import {
  createAtmosphereMaterial,
  createCityLightsPoints,
  createCloudMaterial,
  createOceanCurrentParticleSystem,
  createWindParticleSystem,
  EARTH_ATMOSPHERE_LAYER_RENDER_ORDER,
  EARTH_CLOUD_ALTITUDE,
  EARTH_CLOUD_LAYER_RENDER_ORDER,
  EARTH_CURRENT_ALTITUDE,
  EARTH_LAKE_STROKE_COLOR,
  EARTH_ATMOSPHERE_MAX_DPR,
  EARTH_ATMOSPHERE_SCALE,
  EARTH_DAY_CYCLE_MS,
  EARTH_RIVER_GLOW_STROKE,
  EARTH_RIVER_STROKE,
  EARTH_TERMINATOR_END,
  EARTH_TERMINATOR_START,
  EARTH_WIND_ALTITUDE,
  EARTH_WATER_PATH_HOVER_PRECISION,
  getEarthPathColor,
  getEarthPathMotion,
  getEarthPathStrokeWidth,
  getEarthSunDirectionAt,
  earthSunDirection,
  updateOceanCurrentParticleSystem,
  updateWindParticleSystem,
  type EarthPathInteractionState,
  type OceanCurrentParticleSystem,
  type WindParticleSystem,
} from './earthVisuals';

type EarthGlobeProps = {
  spots: KnowledgeSpot[];
  onSelectSpot: (spot: KnowledgeSpot) => void;
  onEnterCountry?: (country: CountryDatum) => void;
  focusSpot: KnowledgeSpot | null;
  autoRotate: boolean;
  soundOn: boolean;
  enableCountrySelection?: boolean;
  layers?: EarthLayerState;
  showScienceLayers?: boolean;
  guideSpotId?: string | null;
  activeSpotId?: string | null;
  cosmosReturnActive?: boolean;
  onCosmosReturnRequest?: () => void;
  onCosmosReturnComplete?: () => void;
};

type HotspotDatum = KnowledgeSpot & { location: NonNullable<KnowledgeSpot['location']> };

const baseLandColors = ['rgba(28, 78, 72, 0.045)', 'rgba(36, 89, 82, 0.04)', 'rgba(23, 70, 65, 0.05)'];
type SurfaceLayerKind = 'atmosphere' | 'cloud';
export const EARTH_SURFACE_LAYER_RENDER_ORDER: Record<SurfaceLayerKind, number> = {
  cloud: EARTH_CLOUD_LAYER_RENDER_ORDER,
  atmosphere: EARTH_ATMOSPHERE_LAYER_RENDER_ORDER,
};
type EarthWaterKind = 'river' | 'lake';
type EarthWaterSelection = { key: string; name: string; kind: EarthWaterKind };
type CountryOrLakePolygon = CountryPolygon & {
  __layer: 'country' | 'lake';
  __waterId?: string;
  __waterName?: string;
};
const customLayerData: Array<{ kind: SurfaceLayerKind }> = [{ kind: 'cloud' }, { kind: 'atmosphere' }];
export const EARTH_COSMOS_RETURN_ALTITUDE = 2.8;
export const EARTH_COSMOS_RETURN_FINAL_ALTITUDE = 5;
export const EARTH_COSMOS_RETURN_MAX_ALTITUDE = 5.2;
export const EARTH_COSMOS_RETURN_SETTLE_MS = 260;
export const EARTH_COSMOS_RETURN_DURATION_MS = 720;
export const EARTH_COSMOS_RETURN_REDUCED_DURATION_MS = 140;

export function getEarthCosmosReturnTargetAltitude(currentAltitude: number) {
  return Math.min(EARTH_COSMOS_RETURN_MAX_ALTITUDE, Math.max(EARTH_COSMOS_RETURN_FINAL_ALTITUDE, currentAltitude));
}

export function shouldArmEarthCosmosReturn(altitude: number, zoomOutObserved: boolean) {
  return zoomOutObserved && altitude >= EARTH_COSMOS_RETURN_ALTITUDE;
}

function getWaterKey(kind: EarthWaterKind, name: string) {
  return `${kind}:${name}`;
}

export function getEarthWaterSelectionFromPath(path: EarthPathDatum | null | undefined): EarthWaterSelection | null {
  if (!path?.name || (path.layer !== 'rivers' && path.layer !== 'lakes')) return null;
  const kind = path.layer === 'rivers' ? 'river' : 'lake';
  return { key: getWaterKey(kind, path.name), name: path.name, kind };
}

export function shouldAutoRotateEarth({
  autoRotate,
  hasFocus,
  hasSelectedCountry,
  hasSelectedWater,
  hasHoveredWater,
  reducedMotion,
}: {
  autoRotate: boolean;
  hasFocus: boolean;
  hasSelectedCountry: boolean;
  hasSelectedWater: boolean;
  hasHoveredWater: boolean;
  reducedMotion: boolean;
}) {
  return autoRotate && !hasFocus && !hasSelectedCountry && !hasSelectedWater && !hasHoveredWater && !reducedMotion;
}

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
  onFailure?: () => void;
};

class GlobeBoundary extends Component<GlobeBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Globe rendering failed; using the 2D fallback.', error, info.componentStack);
    this.props.onFailure?.();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function EarthGlobe({
  spots,
  onSelectSpot,
  onEnterCountry,
  focusSpot,
  autoRotate,
  soundOn,
  enableCountrySelection = true,
  layers = defaultEarthLayerState,
  showScienceLayers = true,
  guideSpotId,
  activeSpotId,
  cosmosReturnActive = false,
  onCosmosReturnRequest,
  onCosmosReturnComplete,
}: EarthGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const cosmosReturnActiveRef = useRef(cosmosReturnActive);
  const onCosmosReturnRequestRef = useRef(onCosmosReturnRequest);
  const onCosmosReturnCompleteRef = useRef(onCosmosReturnComplete);
  const zoomInteractionRef = useRef({
    gestureActive: false,
    zoomOutObserved: false,
    lastAltitude: 1.65,
    currentAltitude: 1.65,
  });
  const returnSettleTimerRef = useRef<number | null>(null);
  const returnCompleteTimerRef = useRef<number | null>(null);
  const size = useElementSize(containerRef);
  const [webglAvailable] = useState(() => supportsWebGL());
  const [globeReady, setGlobeReady] = useState(false);
  const [globeFailed, setGlobeFailed] = useState(false);
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [hoveredCountryId, setHoveredCountryId] = useState<string | null>(null);
  const [hoveredWaterKey, setHoveredWaterKey] = useState<string | null>(null);
  const [selectedWater, setSelectedWater] = useState<EarthWaterSelection | null>(null);
  const [speechHint, setSpeechHint] = useState<string | null>(null);
  const { data: scienceData, error: scienceError } = useEarthScienceData(
    showScienceLayers && Boolean(layers.clouds || layers.currents || layers.rivers || layers.wind || layers.cityLights),
  );
  const entryButtonRef = useRef<HTMLButtonElement>(null);
  const focusEntryAfterSelection = useRef(false);
  const suppressGlobeClickRef = useRef(false);
  const globeTextures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const day = loader.load('/textures/earth-day-2k.jpg');
    const night = loader.load('/textures/earth-lights-2k.png');
    const clouds = loader.load('/textures/earth-clouds-2k.jpg');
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
            float daylight = mix(1.0, smoothstep(${EARTH_TERMINATOR_START}, ${EARTH_TERMINATOR_END}, sunDot), dayNight);
            float softDaylight = mix(1.0, smoothstep(-0.18, 0.78, sunDot), dayNight);
            vec3 dayColor = texture2D(dayMap, vUv).rgb * (0.62 + 0.68 * softDaylight);
            dayColor += vec3(0.008, 0.012, 0.017) * daylight;
            float highlightLuma = dot(dayColor, vec3(0.2126, 0.7152, 0.0722));
            dayColor *= 1.0 / (1.0 + max(highlightLuma - 0.78, 0.0) * 0.9);
            float ocean = texture2D(specularMap, vUv).r;
            vec3 halfDir = normalize(sunDir + viewDir);
            float specular = pow(max(dot(normal, halfDir), 0.0), 145.0) * ocean * daylight;
            dayColor += vec3(0.42, 0.62, 0.82) * specular * 0.055;
            float cloudShadow = texture2D(cloudMap, vUv + vec2(-0.013, -0.006)).r * cloudOpacity;
            dayColor *= 1.0 - cloudShadow * 0.1 * daylight;
            float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
            dayColor += vec3(0.16, 0.44, 0.62) * fresnel * 0.11 * daylight;
            float polar = smoothstep(0.80, 0.985, abs(vUv.y * 2.0 - 1.0));
            vec3 polarIce = dayColor * vec3(0.64, 0.75, 0.88) + vec3(0.008, 0.014, 0.020);
            dayColor = mix(dayColor, polarIce, polar * 0.58);
            vec3 nightColor = dayColor * vec3(0.075, 0.11, 0.135);
            gl_FragColor = vec4(mix(nightColor, dayColor, daylight), 1.0);
          }
        `,
        depthWrite: true,
      }),
    [globeTextures],
  );

  const atmosphereMaterial = useMemo(() => createAtmosphereMaterial(), []);
  const cloudMaterial = useMemo(() => createCloudMaterial(globeTextures.clouds), [globeTextures.clouds]);

  const layerObjectsRef = useRef(new Map<SurfaceLayerKind, THREE.Object3D>());
  const simulatedSunDirectionRef = useRef(new THREE.Vector3());
  const layerStateRef = useRef(layers);
  const layerAmountsRef = useRef({
    atmosphere: layers.atmosphere ? 1 : 0,
    clouds: layers.clouds ? 1 : 0,
    currents: layers.currents ? 1 : 0,
    wind: layers.wind ? 1 : 0,
    cityLights: layers.cityLights ? 1 : 0,
    dayNight: layers.dayNight ? 1 : 0,
  });
  const flowSystemsRef = useRef<{ currents?: OceanCurrentParticleSystem; wind?: WindParticleSystem }>({});
  const cityLightSystemRef = useRef<ReturnType<typeof createCityLightsPoints> | null>(null);
  layerStateRef.current = layers;

  useEffect(() => {
    cosmosReturnActiveRef.current = cosmosReturnActive;
  }, [cosmosReturnActive]);

  useEffect(() => {
    onCosmosReturnRequestRef.current = onCosmosReturnRequest;
    onCosmosReturnCompleteRef.current = onCosmosReturnComplete;
  }, [onCosmosReturnComplete, onCosmosReturnRequest]);

  const sciencePaths = useMemo(() => {
    const paths: EarthPathDatum[] = [];
    if (!showScienceLayers || !layers.rivers) return paths;
    if (layers.rivers && scienceData) {
      for (const path of scienceData.rivers.paths) {
        paths.push({ ...path, id: `${path.id}-glow`, layer: 'rivers' as const });
        paths.push({ ...path, layer: 'rivers' as const });
      }
      paths.push(...scienceData.lakes.paths.map((path) => ({ ...path, layer: 'lakes' as const })));
    }
    return paths;
  }, [layers.currents, layers.rivers, scienceData, showScienceLayers]);

  const scienceAttributions = useMemo(
    () => (scienceData ? getEarthScienceAttributions(scienceData, layers) : []),
    [layers, scienceData],
  );

  useEffect(
    () => () => {
      globeTextures.day.dispose();
      globeTextures.night.dispose();
      globeTextures.clouds.dispose();
      globeTextures.normal.dispose();
      globeTextures.specular.dispose();
    },
    [globeTextures],
  );

  useEffect(
    () => () => {
      globeMaterial.dispose();
      atmosphereMaterial.dispose();
      cloudMaterial.dispose();
    },
    [atmosphereMaterial, cloudMaterial, globeMaterial],
  );

  useEffect(
    () => () => {
      if (returnSettleTimerRef.current !== null) window.clearTimeout(returnSettleTimerRef.current);
      if (returnCompleteTimerRef.current !== null) window.clearTimeout(returnCompleteTimerRef.current);
    },
    [],
  );

  useEffect(
    () => () => {
      for (const system of Object.values(flowSystemsRef.current)) {
        if (!system) continue;
        system.points.geometry.dispose();
        system.material.dispose();
        if ('trails' in system) {
          system.trails.geometry.dispose();
          system.fieldTrails.geometry.dispose();
          system.trailMaterial.dispose();
        }
      }
      if (cityLightSystemRef.current) {
        cityLightSystemRef.current.points.geometry.dispose();
        cityLightSystemRef.current.material.dispose();
      }
    },
    [],
  );

  useEffect(() => {
    let frame = 0;
    const cycleStart = performance.now();
    let last = cycleStart;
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

      const simulatedSunDirection = getEarthSunDirectionAt(
        reducedMotion ? 0 : now - cycleStart,
        simulatedSunDirectionRef.current,
      );
      globeMaterial.uniforms.sunDirection.value.copy(simulatedSunDirection);
      atmosphereMaterial.uniforms.sunDirection.value.copy(simulatedSunDirection);
      cloudMaterial.uniforms.sunDirection.value.copy(simulatedSunDirection);

      atmosphereMaterial.uniforms.intensity.value = amounts.atmosphere;
      atmosphereMaterial.uniforms.dayNight.value = amounts.dayNight;
      cloudMaterial.uniforms.time.value = reducedMotion ? 0 : now;
      cloudMaterial.uniforms.opacity.value = amounts.clouds;
      cloudMaterial.uniforms.dayNight.value = amounts.dayNight;
      globeMaterial.uniforms.cloudOpacity.value = amounts.clouds;
      globeMaterial.uniforms.dayNight.value = amounts.dayNight;

      const atmosphere = layerObjectsRef.current.get('atmosphere');
      const cloud = layerObjectsRef.current.get('cloud');
      if (atmosphere) atmosphere.visible = amounts.atmosphere > 0.004;
      if (cloud) cloud.visible = amounts.clouds > 0.004;

      const globe = globeRef.current;
      if (globe) {
        const currents = flowSystemsRef.current.currents;
        const wind = flowSystemsRef.current.wind;
        if (currents) {
          if (!reducedMotion) updateOceanCurrentParticleSystem(currents, globe, now);
          currents.material.uniforms.time.value = reducedMotion ? 0 : now;
          currents.material.uniforms.opacity.value = amounts.currents * 0.86;
          currents.object.visible = amounts.currents > 0.004;
        }
        if (wind) {
          if (!reducedMotion) updateWindParticleSystem(wind, globe, now);
          wind.material.uniforms.time.value = reducedMotion ? 0 : now;
          wind.material.uniforms.opacity.value = amounts.wind * 0.8;
          wind.object.visible = amounts.wind > 0.004;
        }
      }
      if (cityLightSystemRef.current) {
        cityLightSystemRef.current.material.uniforms.time.value = reducedMotion ? 0 : now;
        cityLightSystemRef.current.material.uniforms.opacity.value = amounts.cityLights;
        cityLightSystemRef.current.material.uniforms.cloudOpacity.value = amounts.clouds;
        cityLightSystemRef.current.material.uniforms.dayNight.value = amounts.dayNight;
        cityLightSystemRef.current.material.uniforms.sunDirection.value.copy(simulatedSunDirection);
        cityLightSystemRef.current.points.visible = amounts.cityLights > 0.004 && amounts.dayNight > 0.004;
      }
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [atmosphereMaterial, cloudMaterial, globeMaterial]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globeReady || !globe || !scienceData || !showScienceLayers) return;
    const scene = globe.scene();

    if (!flowSystemsRef.current.currents) {
      const currents = createOceanCurrentParticleSystem(scienceData.oceanCurrents.grid, globe, {
        animateLifecycle: !reducedMotion,
      });
      flowSystemsRef.current.currents = currents;
      scene.add(currents.object);
      containerRef.current?.setAttribute('data-current-particles', String(currents.seeds.length));
      containerRef.current?.setAttribute(
        'data-current-field-segments',
        String(currents.fieldTrails.geometry.getAttribute('position').count / 2),
      );
      const fieldAlpha = currents.fieldTrails.geometry.getAttribute('aAlpha');
      containerRef.current?.setAttribute(
        'data-current-field-visible-segments',
        String(Array.from(fieldAlpha.array).filter((value) => Number(value) > 0).length / 2),
      );
    }
    if (!flowSystemsRef.current.wind) {
      const wind = createWindParticleSystem(scienceData.windSource.surface10m.grid, globe);
      flowSystemsRef.current.wind = wind;
      scene.add(wind.object);
    }
    if (!cityLightSystemRef.current && scienceData.cityLights?.points.length) {
      const cityLights = createCityLightsPoints(scienceData.cityLights.points, globe, globeTextures.clouds);
      cityLightSystemRef.current = cityLights;
      scene.add(cityLights.points);
    }
  }, [globeReady, globeTextures.clouds, scienceData, showScienceLayers]);

  const createCustomLayerObject = useCallback(
    (rawItem: object) => {
      const kind = (rawItem as { kind: SurfaceLayerKind }).kind;
      const material = kind === 'atmosphere' ? atmosphereMaterial : cloudMaterial;
      const geometry = new THREE.SphereGeometry(100, kind === 'atmosphere' ? 128 : 64, kind === 'atmosphere' ? 64 : 64);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = EARTH_SURFACE_LAYER_RENDER_ORDER[kind];
      mesh.raycast = () => undefined;
      const active = kind === 'atmosphere' ? layerStateRef.current.atmosphere : layerStateRef.current.clouds;
      mesh.visible = active;
      layerObjectsRef.current.set(kind, mesh);
      return mesh;
    },
    [atmosphereMaterial, cloudMaterial],
  );

  const updateCustomLayerObject = useCallback((object: object, rawItem: object) => {
    const kind = (rawItem as { kind: SurfaceLayerKind }).kind;
    const mesh = object as THREE.Mesh;
    const radius = globeRef.current?.getGlobeRadius() ?? 100;
    const scale = kind === 'atmosphere' ? EARTH_ATMOSPHERE_SCALE : 1 + EARTH_CLOUD_ALTITUDE;
    mesh.scale.setScalar((radius * scale) / 100);
    mesh.position.set(0, 0, 0);
    if (kind === 'atmosphere') {
      const material = mesh.material as THREE.ShaderMaterial;
      material.uniforms.planetRadius.value = radius;
      material.uniforms.atmosphereRadius.value = radius * EARTH_ATMOSPHERE_SCALE;
    }
  }, []);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globeReady || !globe) return;
    const composer = globe.postProcessingComposer();
    const renderer = globe.renderer();
    const previousPixelRatio = renderer.getPixelRatio();
    const previousToneMapping = renderer.toneMapping;
    const previousExposure = renderer.toneMappingExposure;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, EARTH_ATMOSPHERE_MAX_DPR));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width || 900, size.height || 700),
      reducedMotion ? 0.08 : 0.14,
      0.12,
      1.0,
    );
    const output = new OutputPass();
    composer.addPass(bloom);
    composer.addPass(output);
    return () => {
      composer.removePass(output);
      composer.removePass(bloom);
      output.dispose();
      bloom.dispose();
      renderer.setPixelRatio(previousPixelRatio);
      renderer.toneMapping = previousToneMapping;
      renderer.toneMappingExposure = previousExposure;
    };
  }, [globeReady, reducedMotion, size.height, size.width]);

  const earthSpots = useMemo(
    () => spots.filter((spot): spot is HotspotDatum => spot.section === 'earth' && spot.location !== null),
    [spots],
  );

  const selectedCountry = useMemo(
    () => countries.find((country) => country.id === selectedCountryId) ?? null,
    [selectedCountryId],
  );
  const canAutoRotate = shouldAutoRotateEarth({
    autoRotate,
    hasFocus: Boolean(focusSpot),
    hasSelectedCountry: Boolean(selectedCountryId),
    hasSelectedWater: Boolean(selectedWater),
    hasHoveredWater: Boolean(hoveredWaterKey),
    reducedMotion,
  });
  const canRequestCosmosReturn = !activeSpotId && !focusSpot && !guideSpotId && !cosmosReturnActive;
  const canRequestCosmosReturnRef = useRef(canRequestCosmosReturn);

  useEffect(() => {
    canRequestCosmosReturnRef.current = canRequestCosmosReturn;
  }, [canRequestCosmosReturn]);

  const clearReturnSettleTimer = useCallback(() => {
    if (returnSettleTimerRef.current === null) return;
    window.clearTimeout(returnSettleTimerRef.current);
    returnSettleTimerRef.current = null;
  }, []);

  const cancelArmedReturn = useCallback(() => {
    clearReturnSettleTimer();
    containerRef.current?.setAttribute('data-cosmos-return-armed', 'false');
  }, [clearReturnSettleTimer]);

  const armReturnAfterSettle = useCallback(() => {
    clearReturnSettleTimer();
    const state = zoomInteractionRef.current;
    if (
      cosmosReturnActiveRef.current ||
      !canRequestCosmosReturnRef.current ||
      !shouldArmEarthCosmosReturn(state.currentAltitude, state.zoomOutObserved)
    ) {
      containerRef.current?.setAttribute('data-cosmos-return-armed', 'false');
      return;
    }

    containerRef.current?.setAttribute('data-cosmos-return-armed', 'true');
    returnSettleTimerRef.current = window.setTimeout(() => {
      returnSettleTimerRef.current = null;
      const latest = zoomInteractionRef.current;
      if (
        cosmosReturnActiveRef.current ||
        !canRequestCosmosReturnRef.current ||
        !shouldArmEarthCosmosReturn(latest.currentAltitude, latest.zoomOutObserved)
      ) {
        containerRef.current?.setAttribute('data-cosmos-return-armed', 'false');
        return;
      }
      containerRef.current?.setAttribute('data-cosmos-return-armed', 'consumed');
      onCosmosReturnRequestRef.current?.();
    }, EARTH_COSMOS_RETURN_SETTLE_MS);
  }, [clearReturnSettleTimer]);

  const handleGlobeZoom = useCallback(
    (point: { altitude: number }) => {
      const state = zoomInteractionRef.current;
      const altitude = Number.isFinite(point.altitude) ? point.altitude : state.currentAltitude;
      state.currentAltitude = altitude;
      containerRef.current?.setAttribute('data-earth-zoom-altitude', altitude.toFixed(2));

      if (cosmosReturnActiveRef.current) return;
      const delta = altitude - state.lastAltitude;
      if (delta > 0.005) {
        state.zoomOutObserved = true;
        armReturnAfterSettle();
      } else if (delta < -0.005) {
        state.zoomOutObserved = false;
        cancelArmedReturn();
      }
      if (altitude < EARTH_COSMOS_RETURN_ALTITUDE) state.zoomOutObserved = false;
      state.lastAltitude = altitude;
    },
    [armReturnAfterSettle, cancelArmedReturn],
  );

  useEffect(() => {
    if (!selectedCountry || !focusEntryAfterSelection.current) return;
    focusEntryAfterSelection.current = false;
    entryButtonRef.current?.focus();
  }, [selectedCountry]);

  useEffect(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = canAutoRotate;
    controls.autoRotateSpeed = 0.55;
    controls.enablePan = false;
    controls.minDistance = 220;
    controls.maxDistance = 620;

    const handleStart = () => {
      if (cosmosReturnActiveRef.current) return;
      cancelArmedReturn();
      const state = zoomInteractionRef.current;
      state.gestureActive = true;
      if (state.currentAltitude < EARTH_COSMOS_RETURN_ALTITUDE) state.zoomOutObserved = false;
      state.lastAltitude = globeRef.current?.pointOfView().altitude ?? state.currentAltitude;
    };
    const handleEnd = () => {
      const state = zoomInteractionRef.current;
      state.gestureActive = false;
      armReturnAfterSettle();
    };

    controls.addEventListener('start', handleStart);
    controls.addEventListener('end', handleEnd);
    return () => {
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('end', handleEnd);
    };
  }, [armReturnAfterSettle, canAutoRotate, cancelArmedReturn, size.width]);

  const handleNativeWheel = useCallback(
    (event: WheelEvent) => {
      if (cosmosReturnActiveRef.current || event.deltaY === 0) return;
      const state = zoomInteractionRef.current;
      if (event.deltaY > 0) {
        state.zoomOutObserved = true;
        armReturnAfterSettle();
        return;
      }
      state.zoomOutObserved = false;
      cancelArmedReturn();
    },
    [armReturnAfterSettle, cancelArmedReturn],
  );

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    element.addEventListener('wheel', handleNativeWheel, { passive: true });
    return () => element.removeEventListener('wheel', handleNativeWheel);
  }, [handleNativeWheel]);

  useEffect(() => {
    if (!cosmosReturnActive) {
      cancelArmedReturn();
      return;
    }

    clearReturnSettleTimer();
    if (returnCompleteTimerRef.current !== null) {
      window.clearTimeout(returnCompleteTimerRef.current);
      returnCompleteTimerRef.current = null;
    }

    const completeReturn = () => {
      onCosmosReturnCompleteRef.current?.();
    };

    if (!webglAvailable || globeFailed) {
      returnCompleteTimerRef.current = window.setTimeout(completeReturn, 0);
      return () => {
        if (returnCompleteTimerRef.current !== null) {
          window.clearTimeout(returnCompleteTimerRef.current);
          returnCompleteTimerRef.current = null;
        }
      };
    }

    const globe = globeRef.current;
    if (!globeReady || !globe) return;
    const controls = globe.controls();
    controls.enabled = false;
    controls.autoRotate = false;
    const currentPoint = globe.pointOfView();
    const targetAltitude = getEarthCosmosReturnTargetAltitude(currentPoint.altitude);
    const duration = reducedMotion ? EARTH_COSMOS_RETURN_REDUCED_DURATION_MS : EARTH_COSMOS_RETURN_DURATION_MS;
    const cameraMoves = targetAltitude > currentPoint.altitude + 0.01;
    if (cameraMoves) {
      globe.pointOfView(
        {
          lat: currentPoint.lat,
          lng: currentPoint.lng,
          altitude: targetAltitude,
        },
        duration,
      );
    }
    returnCompleteTimerRef.current = window.setTimeout(completeReturn, (cameraMoves ? duration : 220) + 30);

    return () => {
      if (returnCompleteTimerRef.current !== null) {
        window.clearTimeout(returnCompleteTimerRef.current);
        returnCompleteTimerRef.current = null;
      }
    };
  }, [
    cancelArmedReturn,
    clearReturnSettleTimer,
    cosmosReturnActive,
    globeFailed,
    globeReady,
    reducedMotion,
    webglAvailable,
  ]);

  useEffect(() => {
    if (!focusSpot?.location || !globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = false;
    globeRef.current.pointOfView(
      { lat: focusSpot.location.lat, lng: focusSpot.location.lng, altitude: 1.55 },
      window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? 900 : 0,
    );
  }, [focusSpot]);

  useEffect(() => {
    if (!soundOn) stopPlaceSpeech();
    return () => stopPlaceSpeech();
  }, [soundOn]);

  useEffect(() => {
    if (layers.rivers) return;
    setHoveredWaterKey(null);
    setSelectedWater(null);
    setSpeechHint(null);
    stopPlaceSpeech();
  }, [layers.rivers]);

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

  const layeredPolygons = useMemo(() => {
    const polygons: CountryOrLakePolygon[] = countryPolygons.map((polygon) => ({
      ...polygon,
      __layer: 'country' as const,
    }));
    if (layers.rivers && scienceData?.lakes.polygons) {
      const lakePathsByName = new Map(
        scienceData.lakes.paths.flatMap((path) => (path.name ? [[path.name, path] as const] : [])),
      );
      scienceData.lakes.polygons.forEach((polygon, index) => {
        const countryPolygon = polygon as CountryPolygon;
        const lakeName = countryPolygon.properties?.name;
        const lakePath = (lakeName ? lakePathsByName.get(lakeName) : undefined) ?? scienceData.lakes.paths[index];
        const resolvedName = lakePath?.name ?? lakeName ?? `湖泊 ${index + 1}`;
        polygons.push({
          ...countryPolygon,
          __layer: 'lake',
          __waterId: getWaterKey('lake', resolvedName),
          __waterName: resolvedName,
        });
      });
    }
    return polygons;
  }, [layers.rivers, scienceData]);

  const speakPlace = (name: string) => {
    setSpeechHint(null);
    const speechResult = speakPlaceName(name, {
      enabled: soundOn,
      onFailure: () => setSpeechHint('语音暂时无法播放'),
    });
    if (speechResult === 'unsupported') setSpeechHint('当前设备暂不支持语音播报');
  };

  const selectCountry = (country: CountryDatum, focusEntry = false) => {
    if (!enableCountrySelection) return;
    cancelArmedReturn();
    zoomInteractionRef.current.zoomOutObserved = false;
    focusEntryAfterSelection.current = focusEntry;
    setHoveredWaterKey(null);
    setSelectedWater(null);
    setSelectedCountryId(country.id);
    speakPlace(country.name);
  };

  const selectWater = (water: EarthWaterSelection) => {
    if (!enableCountrySelection) return;
    cancelArmedReturn();
    zoomInteractionRef.current.zoomOutObserved = false;
    if (selectedWater?.key === water.key) {
      setSelectedWater(null);
      setSpeechHint(null);
      stopPlaceSpeech();
      return;
    }
    setSelectedCountryId(null);
    setHoveredCountryId(null);
    setSelectedWater(water);
    speakPlace(water.name);
  };

  const clearSurfaceSelection = () => {
    cancelArmedReturn();
    zoomInteractionRef.current.zoomOutObserved = false;
    setHoveredCountryId(null);
    setHoveredWaterKey(null);
    setSelectedCountryId(null);
    setSelectedWater(null);
    setSpeechHint(null);
    focusEntryAfterSelection.current = false;
    stopPlaceSpeech();
  };

  const handleGlobeClick = () => {
    if (suppressGlobeClickRef.current) return;
    clearSurfaceSelection();
  };

  const suppressNextGlobeClick = () => {
    suppressGlobeClickRef.current = true;
    window.setTimeout(() => {
      suppressGlobeClickRef.current = false;
    }, 0);
  };

  const countryColor = (polygon: object) => {
    const layer = (polygon as { __layer?: string }).__layer;
    if (layer === 'lake') {
      const waterId = (polygon as CountryOrLakePolygon).__waterId;
      if (waterId && waterId === selectedWater?.key) return 'rgba(104, 241, 248, 0.84)';
      if (waterId && waterId === hoveredWaterKey) return 'rgba(77, 211, 231, 0.72)';
      return 'rgba(54, 190, 196, 0.54)';
    }
    const country = getCountryForPolygon(polygon);
    if (!country) return baseLandColors[0];
    if (country.id === selectedCountryId) return 'rgba(104, 242, 225, 0.34)';
    if (country.id === hoveredCountryId) return 'rgba(59, 157, 145, 0.16)';
    const hash = [...country.atlasName].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return baseLandColors[hash % baseLandColors.length];
  };

  const countryStrokeColor = (polygon: object) => {
    const layer = (polygon as { __layer?: string }).__layer;
    if (layer === 'lake') {
      const waterId = (polygon as CountryOrLakePolygon).__waterId;
      if (waterId && waterId === selectedWater?.key) return '#DFFBFF';
      if (waterId && waterId === hoveredWaterKey) return '#8EE7FF';
      return EARTH_LAKE_STROKE_COLOR;
    }
    const country = getCountryForPolygon(polygon);
    if (country?.id === selectedCountryId) return '#C4FFF0';
    if (country?.id === hoveredCountryId) return '#8EE7D9';
    return 'rgba(92, 164, 157, 0.24)';
  };

  const countryAltitude = (polygon: object) => {
    const layer = (polygon as { __layer?: string }).__layer;
    if (layer === 'lake') {
      // Lake fill and outline share the same altitude, above every country highlight layer.
      return 0.006;
    }
    const country = getCountryForPolygon(polygon);
    // Keep country raycast targets below water so rivers and lakes always win.
    if (country?.id === selectedCountryId) return 0.005;
    if (country?.id === hoveredCountryId) return 0.0045;
    return 0.003;
  };

  const pathMotion = (item: object) => getEarthPathMotion(item as EarthPathDatum, reducedMotion);
  const getPathInteraction = (item: object): EarthPathInteractionState => {
    const water = getEarthWaterSelectionFromPath(item as EarthPathDatum);
    if (!water) return 'default';
    if (selectedWater?.key === water.key) return 'selected';
    if (hoveredWaterKey === water.key) return 'hovered';
    return 'default';
  };
  const pathColor = (item: object) => getEarthPathColor(item as EarthPathDatum, getPathInteraction(item));
  const pathStroke = (item: object) =>
    getEarthPathStrokeWidth(item as EarthPathDatum, getPathInteraction(item), reducedMotion);
  const pathDashLength = (item: object) => pathMotion(item).dashLength;
  const pathDashGap = (item: object) => pathMotion(item).dashGap;
  const pathAnimationTime = (item: object) => pathMotion(item).animationTime;

  const fallback = (
    <>
      <WorldMapFallback
        spots={spots}
        onSelectSpot={onSelectSpot}
        onSelectCountry={selectCountry}
        selectedCountryId={selectedCountryId}
        selectableCountries={enableCountrySelection}
        activeSpotId={activeSpotId}
      />
      {onCosmosReturnRequest ? (
        <button
          type="button"
          className="earth-fallback-return"
          aria-label="返回太阳—地球—月球"
          onClick={onCosmosReturnRequest}
          disabled={cosmosReturnActive}
        >
          {cosmosReturnActive ? '正在返回日地月' : '返回日地月'}
        </button>
      ) : null}
    </>
  );

  return (
    <div
      className="earth-globe"
      ref={containerRef}
      data-testid="earth-globe"
      data-atmosphere={layers.atmosphere ? 'on' : 'off'}
      data-atmosphere-lighting="shared-terminator"
      data-atmosphere-render="single-volume"
      data-atmosphere-scattering="rayleigh-mie"
      data-atmosphere-sampling="adaptive-6-8"
      data-atmosphere-dpr-cap={EARTH_ATMOSPHERE_MAX_DPR}
      data-atmosphere-layer-order="cloud-then-atmosphere"
      data-clouds={layers.clouds ? 'on' : 'off'}
      data-cloud-render="single-layer"
      data-cloud-anchor="globe-surface"
      data-cloud-content="bundled-static"
      data-cloud-motion={reducedMotion ? 'static' : 'globe-rotation'}
      data-currents={layers.currents ? 'on' : 'off'}
      data-currents-render="cmems-vector-field"
      data-currents-source={scienceData?.oceanCurrents.model ?? 'GLORYS12V1'}
      data-currents-grid={scienceData ? `${scienceData.oceanCurrents.resolutionDegrees}deg` : 'unavailable'}
      data-currents-source-date={scienceData?.oceanCurrents.sampleDate ?? 'unavailable'}
      data-current-altitude={EARTH_CURRENT_ALTITUDE}
      data-rivers={layers.rivers ? 'on' : 'off'}
      data-river-motion={layers.rivers && !reducedMotion ? 'flowing' : 'static'}
      data-river-width={EARTH_RIVER_STROKE}
      data-river-glow-width={EARTH_RIVER_GLOW_STROKE}
      data-water-interaction={layers.rivers && enableCountrySelection ? 'enabled' : 'disabled'}
      data-water-snap={EARTH_WATER_PATH_HOVER_PRECISION}
      data-water-hovered={hoveredWaterKey ?? ''}
      data-water-hover-rotation={hoveredWaterKey ? 'paused' : 'running'}
      data-water-selected={selectedWater?.key ?? ''}
      data-globe-auto-rotation={canAutoRotate ? 'running' : 'paused'}
      data-country-hovered={hoveredCountryId ?? ''}
      data-country-selected={selectedCountryId ?? ''}
      data-wind={layers.wind ? 'on' : 'off'}
      data-wind-render="trail-vector-field"
      data-wind-background-lines="hidden"
      data-wind-level="10m"
      data-wind-source="gfs-10m"
      data-wind-motion={layers.wind && !reducedMotion ? 'vector-advection' : 'static'}
      data-wind-source-date={scienceData?.windSource.sampleDate ?? 'unavailable'}
      data-wind-grid={
        scienceData
          ? `${scienceData.windSource.surface10m.grid.nx}x${scienceData.windSource.surface10m.grid.ny}`
          : 'unavailable'
      }
      data-wind-altitude={EARTH_WIND_ALTITUDE}
      data-cloud-altitude={EARTH_CLOUD_ALTITUDE}
      data-city-lights={layers.cityLights ? 'on' : 'off'}
      data-day-night={layers.dayNight ? 'on' : 'off'}
      data-day-night-cycle={`${EARTH_DAY_CYCLE_MS / 1000}s`}
      data-day-night-motion={reducedMotion ? 'static' : 'simulated'}
      data-city-light-motion={reducedMotion ? 'static' : 'breathing'}
      data-earth-zoom-altitude="1.65"
      data-cosmos-return={cosmosReturnActive ? 'active' : 'idle'}
      data-cosmos-return-threshold={EARTH_COSMOS_RETURN_ALTITUDE}
      data-cosmos-return-armed="false"
    >
      {webglAvailable ? (
        <GlobeBoundary fallback={fallback} onFailure={() => setGlobeFailed(true)}>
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
            lineHoverPrecision={EARTH_WATER_PATH_HOVER_PRECISION}
            onPathClick={(item) => {
              if (cosmosReturnActive) return;
              cancelArmedReturn();
              zoomInteractionRef.current.zoomOutObserved = false;
              const water = getEarthWaterSelectionFromPath(item as EarthPathDatum);
              if (water) {
                suppressNextGlobeClick();
                selectWater(water);
              }
            }}
            onPathHover={(item) => {
              if (!enableCountrySelection || cosmosReturnActive) return;
              const water = getEarthWaterSelectionFromPath(item as EarthPathDatum | null);
              setHoveredWaterKey(water?.key ?? null);
              if (water) setHoveredCountryId(null);
            }}
            pointerEventsFilter={(_object, data) => {
              if (cosmosReturnActive) return false;
              if (!data || typeof data !== 'object') return true;
              const datum = data as { layer?: string; kind?: string };
              return (!datum.layer && !datum.kind) || datum.layer === 'rivers' || datum.layer === 'lakes';
            }}
            polygonsData={layeredPolygons}
            polygonAltitude={countryAltitude}
            polygonCapColor={countryColor}
            polygonSideColor={() => '#08262A'}
            polygonStrokeColor={countryStrokeColor}
            polygonLabel={(polygon) => {
              if (!enableCountrySelection) return '';
              if ((polygon as CountryOrLakePolygon).__layer === 'lake') {
                return (polygon as CountryOrLakePolygon).__waterName ?? '';
              }
              return getCountryForPolygon(polygon as CountryPolygon)?.name ?? '';
            }}
            polygonsTransitionDuration={0}
            onPolygonClick={(polygon) => {
              if (!enableCountrySelection || cosmosReturnActive) return;
              cancelArmedReturn();
              zoomInteractionRef.current.zoomOutObserved = false;
              suppressNextGlobeClick();
              const candidate = polygon as CountryOrLakePolygon;
              if (candidate.__layer === 'lake' && candidate.__waterId && candidate.__waterName) {
                selectWater({ key: candidate.__waterId, name: candidate.__waterName, kind: 'lake' });
                return;
              }
              const country = getCountryForPolygon(polygon as CountryPolygon);
              if (country) selectCountry(country);
            }}
            onPolygonHover={(polygon) => {
              if (!enableCountrySelection || cosmosReturnActive) {
                setHoveredCountryId(null);
                setHoveredWaterKey(null);
                return;
              }
              const candidate = polygon as CountryOrLakePolygon | null;
              if (candidate?.__layer === 'lake') {
                setHoveredWaterKey(candidate.__waterId ?? null);
                setHoveredCountryId(null);
                return;
              }
              setHoveredWaterKey(null);
              setHoveredCountryId(getCountryForPolygon(polygon as CountryPolygon | null)?.id ?? null);
            }}
            onGlobeClick={handleGlobeClick}
            onZoom={handleGlobeZoom}
            onGlobeReady={() => {
              if (!globeRef.current) return;
              const controls = globeRef.current.controls();
              controls.autoRotate = canAutoRotate;
              controls.autoRotateSpeed = 0.55;
              controls.enablePan = false;
              globeRef.current.pointOfView({ lat: 18, lng: -25, altitude: 1.65 }, 0);
              zoomInteractionRef.current.lastAltitude = 1.65;
              zoomInteractionRef.current.currentAltitude = 1.65;
              setGlobeReady(true);
            }}
          />
        </GlobeBoundary>
      ) : (
        fallback
      )}

      {showScienceLayers && (layers.clouds || layers.currents || layers.rivers || layers.wind || layers.cityLights) ? (
        scienceError || !scienceData ? (
          <p className={`earth-layer-status ${scienceError ? 'is-error' : ''}`.trim()} role="status">
            {scienceError ?? '正在准备科学图层…'}
          </p>
        ) : scienceAttributions.length ? (
          <details className="earth-science-sources">
            <summary data-testid="earth-science-sources-toggle">
              <Info size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>数据来源</span>
            </summary>
            <div className="earth-science-sources__panel" role="region" aria-label="科学数据来源">
              {scienceAttributions.map((attribution) => (
                <div className="earth-science-sources__item" key={attribution.id}>
                  <span>{attribution.text}</span>
                  {attribution.link ? (
                    <a href={attribution.link.url} target="_blank" rel="noreferrer">
                      {attribution.link.label}
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </details>
        ) : null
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
            disabled={cosmosReturnActive}
            onClick={() => {
              cancelArmedReturn();
              zoomInteractionRef.current.zoomOutObserved = false;
              onSelectSpot(spot);
            }}
            style={
              {
                '--float-delay': `${-([...spot.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 32) / 10}s`,
              } as React.CSSProperties
            }
          >
            <span className="globe-hotspot__glyph" aria-hidden="true">
              {spot.scene.thumbnail ? <img src={spot.scene.thumbnail} alt="" /> : '转'}
            </span>
            <span className="globe-hotspot__label">{spot.shortTitle}</span>
            <span className="globe-hotspot__ripple" aria-hidden="true" />
          </button>
        ))}
      </div>

      {enableCountrySelection && selectedCountry ? (
        <section
          className="country-selection"
          aria-label={`已选择${selectedCountry.name}`}
          data-testid="selected-country"
        >
          <div className="country-selection__copy" role="status" aria-live="polite" aria-atomic="true">
            <span className="country-selection__eyebrow">已选择国家</span>
            <strong>{selectedCountry.name}</strong>
            {speechHint ? <small className="country-selection__hint">{speechHint}</small> : null}
          </div>
          <button
            ref={entryButtonRef}
            type="button"
            className="country-selection__enter"
            aria-label={`进入${selectedCountry.name}`}
            onClick={() => onEnterCountry?.(selectedCountry)}
            disabled={!onEnterCountry || cosmosReturnActive}
          >
            进入
          </button>
        </section>
      ) : null}

      {enableCountrySelection && selectedWater && speechHint ? (
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {speechHint}
        </p>
      ) : null}
    </div>
  );
}
