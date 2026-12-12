import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import { MeshPhongMaterial } from 'three';
import { feature } from 'topojson-client';
import countriesTopology from 'world-atlas/countries-110m.json';
import type { KnowledgeSpot, Theme } from '../../content/schema';
import { supportsWebGL } from '../../lib/webgl';
import { WorldMapFallback } from './WorldMapFallback';

type EarthGlobeProps = {
  spots: KnowledgeSpot[];
  onSelectSpot: (spot: KnowledgeSpot) => void;
  focusSpot: KnowledgeSpot | null;
  autoRotate: boolean;
  guideSpotId?: string | null;
  activeSpotId?: string | null;
};

type HotspotDatum = KnowledgeSpot & { location: NonNullable<KnowledgeSpot['location']> };

const themeGlyph: Record<Theme, string> = {
  life: '爪',
  'earth-science': '叶',
  'natural-history': '石',
  astronomy: '月',
};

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

function createHotspotElement(
  spot: HotspotDatum,
  onSelectSpot: (spot: KnowledgeSpot) => void,
  guideSpotId?: string | null,
) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `globe-hotspot globe-hotspot--${spot.theme}`;
  if (guideSpotId === spot.id) button.classList.add('is-guided');
  button.setAttribute('aria-label', `探索${spot.title}`);
  button.addEventListener('click', () => onSelectSpot(spot));

  const glyph = document.createElement('span');
  glyph.className = 'globe-hotspot__glyph';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = themeGlyph[spot.theme];
  button.append(glyph);

  const label = document.createElement('span');
  label.className = 'globe-hotspot__label';
  label.textContent = spot.shortTitle;
  button.append(label);
  return button;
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
  guideSpotId,
  activeSpotId,
}: EarthGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const size = useElementSize(containerRef);
  const [webglAvailable] = useState(() => supportsWebGL());
  const globeMaterial = useMemo(
    () =>
      new MeshPhongMaterial({
        color: '#0F514D',
        emissive: '#062C2B',
        emissiveIntensity: 0.22,
        shininess: 0.35,
      }),
    [],
  );

  const earthSpots = useMemo(
    () => spots.filter((spot): spot is HotspotDatum => spot.theme !== 'astronomy' && spot.location !== null),
    [spots],
  );

  useEffect(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = autoRotate && !focusSpot && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    controls.autoRotateSpeed = 0.28;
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

  const fallback = (
    <WorldMapFallback spots={spots} onSelectSpot={onSelectSpot} activeSpotId={activeSpotId} />
  );

  if (!webglAvailable) return fallback;

  return (
    <div className="earth-globe" ref={containerRef}>
      <GlobeBoundary fallback={fallback}>
        <Globe
          ref={globeRef}
          width={size.width || 900}
          height={size.height || 700}
          backgroundColor="rgba(0,0,0,0)"
          globeMaterial={globeMaterial}
          showAtmosphere
          atmosphereColor="#7FA9A1"
          atmosphereAltitude={0.14}
          polygonsData={landData.features}
          polygonAltitude={0.006}
          polygonCapColor={(polygon) => {
            const name = (polygon as { properties?: { name?: string } }).properties?.name ?? '';
            const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
            return hash % 3 === 0 ? '#E5CB91' : hash % 3 === 1 ? '#D9B876' : '#E9D4A8';
          }}
          polygonSideColor={() => 'rgba(115, 88, 54, .45)'}
          polygonStrokeColor={() => '#7A6847'}
          polygonsTransitionDuration={0}
          htmlElementsData={earthSpots}
          htmlLat={(spot) => (spot as HotspotDatum).location.lat}
          htmlLng={(spot) => (spot as HotspotDatum).location.lng}
          htmlAltitude={0.045}
          htmlElement={(spot) => createHotspotElement(spot as HotspotDatum, onSelectSpot, guideSpotId)}
          htmlElementVisibilityModifier={(element, isVisible) => {
            element.classList.toggle('is-behind-globe', !isVisible);
          }}
          onGlobeReady={() => {
            if (!globeRef.current) return;
            const controls = globeRef.current.controls();
            controls.autoRotate = autoRotate && !focusSpot;
            controls.autoRotateSpeed = 0.28;
            controls.enablePan = false;
            globeRef.current.pointOfView({ lat: 18, lng: 20, altitude: 2.15 }, 0);
          }}
        />
      </GlobeBoundary>
    </div>
  );
}
