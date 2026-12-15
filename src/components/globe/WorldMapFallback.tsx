import { geoMercator, geoPath } from 'd3-geo';
import { countries, type CountryDatum } from '../../content/countries';
import type { KnowledgeSpot } from '../../content/schema';

type VisiblePoint = KnowledgeSpot & { location: NonNullable<KnowledgeSpot['location']> };

type WorldMapFallbackProps = {
  spots: KnowledgeSpot[];
  onSelectSpot: (spot: KnowledgeSpot) => void;
  onSelectCountry: (country: CountryDatum) => void;
  selectedCountryId?: string | null;
  selectableCountries?: boolean;
  activeSpotId?: string | null;
};

const width = 1000;
const height = 620;

export function WorldMapFallback({
  spots,
  onSelectSpot,
  onSelectCountry,
  selectedCountryId,
  selectableCountries = true,
  activeSpotId,
}: WorldMapFallbackProps) {
  const countryFeatures = countries.map((country) => country.polygon);
  const projection = geoMercator().fitExtent(
    [
      [36, 54],
      [width - 36, height - 54],
    ],
    { type: 'FeatureCollection', features: countryFeatures } as never,
  );
  const path = geoPath(projection);

  const visiblePoints = spots.filter(
    (spot): spot is VisiblePoint => spot.location !== null && spot.section === 'earth',
  );

  return (
    <div className="world-map-fallback">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={selectableCountries ? '可以点击国家和知识点的世界地图' : '世界地图'}
      >
        <rect width={width} height={height} rx="18" fill="transparent" />
        {countries.map((country) => {
          const selected = selectedCountryId === country.id;
          return selectableCountries ? (
            <path
              key={country.id}
              d={path(country.polygon as never) ?? undefined}
              role="button"
              tabIndex={0}
              aria-label={`选择国家：${country.name}`}
              aria-pressed={selected}
              className={`world-map-fallback__country ${selected ? 'is-selected' : ''}`.trim()}
              onClick={() => onSelectCountry(country)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onSelectCountry(country);
              }}
            />
          ) : (
            <path
              key={country.id}
              d={path(country.polygon as never) ?? undefined}
              aria-hidden="true"
              className="world-map-fallback__country is-static"
            />
          );
        })}
        {visiblePoints.map((spot) => {
          const point = projection([spot.location.lng, spot.location.lat]);
          if (!point) return null;
          return (
            <g key={spot.id} transform={`translate(${point[0]} ${point[1]})`}>
              <circle
                className={activeSpotId === spot.id ? 'world-map-fallback__halo is-active' : 'world-map-fallback__halo'}
                r="29"
              />
              <circle className={`world-map-fallback__dot world-map-fallback__dot--${spot.section}`} r="18" />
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
