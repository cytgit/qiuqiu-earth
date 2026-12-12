import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countriesTopology from 'world-atlas/countries-110m.json';
import type { KnowledgeSpot } from '../../content/schema';

type VisiblePoint = KnowledgeSpot & { location: NonNullable<KnowledgeSpot['location']> };

type WorldMapFallbackProps = {
  spots: KnowledgeSpot[];
  onSelectSpot: (spot: KnowledgeSpot) => void;
  activeSpotId?: string | null;
};

const width = 1000;
const height = 620;
const countries = feature(
  countriesTopology as never,
  (countriesTopology as { objects: { countries: unknown } }).objects.countries as never,
) as unknown as { type: 'FeatureCollection'; features: unknown[] };

export function WorldMapFallback({ spots, onSelectSpot, activeSpotId }: WorldMapFallbackProps) {
  const projection = geoMercator().fitExtent(
    [
      [36, 54],
      [width - 36, height - 54],
    ],
    countries as never,
  );
  const path = geoPath(projection);

  const visiblePoints = spots.filter(
    (spot): spot is VisiblePoint => spot.location !== null && spot.theme !== 'astronomy',
  );

  return (
    <div className="world-map-fallback">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="可以点击知识点的世界地图">
        <rect width={width} height={height} rx="18" fill="transparent" />
        {countries.features.map((country, index) => (
          <path
            key={index}
            d={path(country as never) ?? undefined}
            fill={index % 3 === 0 ? '#D8B875' : '#E3C98F'}
            stroke="#8A7553"
            strokeWidth="1.4"
          />
        ))}
        {visiblePoints.map((spot) => {
          const point = projection([spot.location.lng, spot.location.lat]);
          if (!point) return null;
          return (
            <g key={spot.id} transform={`translate(${point[0]} ${point[1]})`}>
              <circle
                className={activeSpotId === spot.id ? 'world-map-fallback__halo is-active' : 'world-map-fallback__halo'}
                r="29"
              />
              <circle className={`world-map-fallback__dot world-map-fallback__dot--${spot.theme}`} r="18" />
              <text textAnchor="middle" y="5" className="world-map-fallback__glyph">
                {spot.shortTitle.slice(0, 1)}
              </text>
              <foreignObject x="-54" y="25" width="108" height="40">
                <button
                  type="button"
                  className="world-map-fallback__label"
                  aria-label={`探索${spot.title}`}
                  onClick={() => onSelectSpot(spot)}
                >
                  {spot.shortTitle}
                </button>
              </foreignObject>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
