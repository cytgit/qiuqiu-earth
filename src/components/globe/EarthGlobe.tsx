import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { defaultEarthLayerState, type EarthLayerState } from '../../content/earthLayers';
import type { KnowledgeSpot } from '../../content/schema';
import { feature } from 'topojson-client';
import countriesTopology from 'world-atlas/countries-110m.json';
import { supportsWebGL } from '../../lib/webgl';
import { WorldMapFallback } from './WorldMapFallback';
import { useEarthScienceData, type EarthPathDatum, type EarthPathPoint } from './earthScience';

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

const baseLandColors = ['rgba(42, 104, 98, 0.28)', 'rgba(49, 117, 109, 0.24)', 'rgba(36, 97, 92, 0.26)'];
type SurfaceLayerKind = 'atmosphere' | 'clouds' | 'cityLights';
const customLayerData: Array<{ kind: SurfaceLayerKind }> = [{ kind: 'atmosphere' }, { kind: 'cityLights' }, { kind: 'clouds' }];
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
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const { data: scienceData, error: scienceError } = useEarthScienceData(
    showScienceLayers && Boolean(layers.currents || layers.rivers || layers.wind),
  );
  const globeTextures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const day = loader.load('/textures/earth-2k.jpg');
    const night = loader.load('/textures/earth-night-2k.jpg');
    const clouds = loader.load('/earth/clouds.webp');
    for (const texture of [day, night, clouds]) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
    }
    clouds.wrapS = THREE.RepeatWrapping;
    return { day, night, clouds };
  }, []);

  const globeMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          dayMap: { value: globeTextures.day },
          nightMap: { value: globeTextures.night },
          sunDirection: { value: new THREE.Vector3(-0.95, 0.18, 0.32).normalize() },
          cityLights: { value: layers.cityLights ? 1 : 0 },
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
          uniform float cityLights;
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          void main() {
            vec3 normal = normalize(vWorldNormal);
            float sunDot = dot(normal, normalize(sunDirection));
            float daylight = smoothstep(-0.18, 0.24, sunDot);
            vec3 dayColor = texture2D(dayMap, vUv).rgb;
            dayColor *= 0.42 + 1.08 * max(sunDot, 0.0);
            dayColor = mix(dayColor, dayColor * vec3(1.04, 1.0, 0.94), 0.2);
            vec3 nightColor = dayColor * vec3(0.07, 0.105, 0.125);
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
            nightColor += lights * vec3(1.0, 0.9, 0.7) * lightMask * cityLights * 4.0;
            gl_FragColor = vec4(mix(nightColor, dayColor, daylight), 1.0);
          }
        `,
        depthWrite: true,
      }),
    [globeTextures],
  );

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          sunDirection: { value: new THREE.Vector3(-0.95, 0.18, 0.32).normalize() },
          time: { value: 0 },
          intensity: { value: 1 },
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
          varying vec3 vWorldNormal;
          varying vec3 vWorldPosition;
          void main() {
            vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
            float rim = pow(1.0 - abs(dot(viewDirection, normalize(vWorldNormal))), 2.35);
            float sunSide = smoothstep(-0.42, 0.82, dot(normalize(vWorldNormal), normalize(sunDirection)));
            float wave = 0.92 + 0.08 * sin(vWorldPosition.y * 0.09 + time * 0.00035);
            vec3 cool = vec3(0.20, 0.62, 0.92);
            vec3 warm = vec3(0.95, 0.66, 0.42);
            vec3 color = mix(cool, warm, sunSide * 0.38);
            float alpha = rim * (0.22 + sunSide * 0.62) * 0.54 * wave * intensity;
            gl_FragColor = vec4(color, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );

  const cloudMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          cloudMap: { value: globeTextures.clouds },
          sunDirection: { value: new THREE.Vector3(-0.95, 0.18, 0.32).normalize() },
          opacity: { value: layers.clouds ? 1 : 0 },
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
          uniform float opacity;
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          void main() {
            float cloud = texture2D(cloudMap, vUv).a;
            float sunSide = smoothstep(-0.3, 0.55, dot(normalize(vWorldNormal), normalize(sunDirection)));
            vec3 color = mix(vec3(0.18, 0.29, 0.33), vec3(0.89, 0.97, 1.0), 0.35 + sunSide * 0.65);
            float alpha = cloud * opacity * (0.16 + sunSide * 0.28);
            gl_FragColor = vec4(color, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [globeTextures],
  );

  const cityLightsMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          nightMap: { value: globeTextures.night },
          sunDirection: { value: new THREE.Vector3(-0.95, 0.18, 0.32).normalize() },
          opacity: { value: layers.cityLights ? 1 : 0 },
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
          uniform sampler2D nightMap;
          uniform vec3 sunDirection;
          uniform float opacity;
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          void main() {
            vec3 lights = texture2D(nightMap, vUv).rgb;
            float brightness = max(lights.r, max(lights.g, lights.b));
            float cityMask = smoothstep(0.06, 0.48, brightness);
            float nightSide = 1.0 - smoothstep(-0.12, 0.22, dot(normalize(vWorldNormal), normalize(sunDirection)));
            vec3 color = lights * vec3(1.0, 0.9, 0.7) * 2.4;
            float alpha = cityMask * nightSide * opacity;
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(color, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [globeTextures],
  );

  const layerObjectsRef = useRef(new Map<SurfaceLayerKind, THREE.Object3D>());
  const layerStateRef = useRef(layers);
  const layerAmountsRef = useRef({ atmosphere: layers.atmosphere ? 1 : 0, clouds: layers.clouds ? 1 : 0, cityLights: layers.cityLights ? 1 : 0 });
  layerStateRef.current = layers;

  const sciencePaths = useMemo(() => {
    const paths: EarthPathDatum[] = [];
    if (!showScienceLayers || (!layers.currents && !layers.rivers && !layers.wind)) return paths;
    if (layers.currents && scienceData) {
      paths.push(...scienceData.currents.paths.map((path) => ({ ...path, layer: 'currents' as const })));
    }
    if (layers.rivers && scienceData) {
      paths.push(...scienceData.rivers.paths.map((path) => ({ ...path, layer: 'rivers' as const })));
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
      globeMaterial.dispose();
      atmosphereMaterial.dispose();
      cloudMaterial.dispose();
      cityLightsMaterial.dispose();
    };
  }, [atmosphereMaterial, cityLightsMaterial, cloudMaterial, globeMaterial, globeTextures]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = (now: number) => {
      const delta = Math.min(64, now - last);
      last = now;
      const target = layerStateRef.current;
      const amounts = layerAmountsRef.current;
      const easing = reducedMotion ? 1 : 1 - Math.exp(-delta / 110);
      amounts.atmosphere += ((target.atmosphere ? 1 : 0) - amounts.atmosphere) * easing;
      amounts.clouds += ((target.clouds ? 1 : 0) - amounts.clouds) * easing;
      amounts.cityLights += ((target.cityLights ? 1 : 0) - amounts.cityLights) * easing;

      atmosphereMaterial.uniforms.time.value = reducedMotion ? 0 : now;
      atmosphereMaterial.uniforms.intensity.value = amounts.atmosphere;
      cloudMaterial.uniforms.opacity.value = amounts.clouds;
      cityLightsMaterial.uniforms.opacity.value = amounts.cityLights;
      globeMaterial.uniforms.cityLights.value = amounts.cityLights;

      const atmosphere = layerObjectsRef.current.get('atmosphere');
      const clouds = layerObjectsRef.current.get('clouds');
      const cityLights = layerObjectsRef.current.get('cityLights');
      if (atmosphere) atmosphere.visible = amounts.atmosphere > 0.004;
      if (clouds) clouds.visible = amounts.clouds > 0.004;
      if (cityLights) cityLights.visible = amounts.cityLights > 0.004;
      if (!reducedMotion && clouds && amounts.clouds > 0.02) clouds.rotation.y += delta * 0.000008;
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [atmosphereMaterial, cloudMaterial, cityLightsMaterial, globeMaterial]);

  const createCustomLayerObject = useCallback((rawItem: object) => {
    const kind = (rawItem as { kind: SurfaceLayerKind }).kind;
    const material = kind === 'atmosphere'
      ? atmosphereMaterial
      : kind === 'clouds'
        ? cloudMaterial
        : cityLightsMaterial;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 64), material);
    mesh.renderOrder = kind === 'cityLights' ? 1 : kind === 'atmosphere' ? 2 : 3;
    mesh.raycast = () => undefined;
    mesh.visible = kind === 'atmosphere'
      ? layerStateRef.current.atmosphere
      : kind === 'clouds'
        ? layerStateRef.current.clouds
        : layerStateRef.current.cityLights;
    layerObjectsRef.current.set(kind, mesh);
    return mesh;
  }, [atmosphereMaterial, cityLightsMaterial, cloudMaterial]);

  const updateCustomLayerObject = useCallback((object: object, rawItem: object) => {
    const kind = (rawItem as { kind: SurfaceLayerKind }).kind;
    const mesh = object as THREE.Mesh;
    const radius = globeRef.current?.getGlobeRadius() ?? 100;
    const scale = kind === 'atmosphere' ? 1.055 : kind === 'clouds' ? 1.012 : 1.007;
    mesh.scale.setScalar(radius * scale / 100);
    mesh.position.set(0, 0, 0);
  }, []);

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
    return hash % 3 === 0 ? 'rgba(42, 104, 98, 0.3)' : hash % 3 === 1 ? 'rgba(49, 117, 109, 0.26)' : 'rgba(36, 97, 92, 0.28)';
  };

  const pathColor = (item: object) => {
    const path = item as EarthPathDatum;
    if (path.layer === 'currents') {
      return path.kind === 'warm'
        ? ['rgba(255, 210, 160, 0.28)', 'rgba(255, 131, 104, 1)', 'rgba(255, 232, 184, 0.78)']
        : ['rgba(102, 190, 222, 0.24)', 'rgba(90, 211, 236, 0.98)', 'rgba(202, 250, 255, 0.68)'];
    }
    if (path.layer === 'wind') return 'rgba(183, 245, 232, 0.26)';
    if (path.layer === 'lakes') return 'rgba(100, 216, 201, 0.72)';
    return ['rgba(71, 212, 200, 0.24)', 'rgba(157, 255, 239, 0.9)'];
  };

  const pathStroke = (item: object) => {
    const path = item as EarthPathDatum;
    if (path.layer === 'currents') return 0.95;
    if (path.layer === 'wind') return 0.3;
    if (path.layer === 'lakes') return 0.34;
    return 0.48;
  };

  const pathDashLength = (item: object) => {
    const path = item as EarthPathDatum;
    if (path.layer === 'currents') return 0.22;
    if (path.layer === 'wind') return 0.12;
    return 1;
  };

  const pathDashGap = (item: object) => {
    const path = item as EarthPathDatum;
    if (path.layer === 'currents') return 0.09;
    if (path.layer === 'wind') return 0.16;
    return 0;
  };

  const pathAnimationTime = (item: object) => {
    if (reducedMotion) return 0;
    const path = item as EarthPathDatum;
    if (path.layer === 'currents') return 6200;
    if (path.layer === 'wind') return 9200;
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
            polygonAltitude={0.006}
            polygonCapColor={polygonColor}
            polygonSideColor={() => '#08262A'}
            polygonStrokeColor={() => '#67AEA5'}
            polygonsTransitionDuration={0}
            onGlobeReady={() => {
              if (!globeRef.current) return;
              const controls = globeRef.current.controls();
              controls.autoRotate = autoRotate && !focusSpot;
              controls.autoRotateSpeed = 0.55;
              controls.enablePan = false;
              globeRef.current.pointOfView({ lat: 18, lng: -25, altitude: 1.65 }, 0);
            }}
          />
        </GlobeBoundary>
      ) : (
        fallback
      )}

      {showScienceLayers && (layers.currents || layers.rivers || layers.wind) ? (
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
