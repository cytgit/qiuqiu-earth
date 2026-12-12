import type { KnowledgeSpot } from '../../content/schema';

type SpotArtworkProps = {
  spot: KnowledgeSpot;
  className?: string;
};

export function SpotArtwork({ spot, className = '' }: SpotArtworkProps) {
  return (
    <figure className={`spot-artwork ${className}`.trim()}>
      <img src={spot.illustration.src} alt={spot.illustration.alt} draggable={false} />
      <span className="spot-artwork__corner spot-artwork__corner--tl" aria-hidden="true" />
      <span className="spot-artwork__corner spot-artwork__corner--br" aria-hidden="true" />
    </figure>
  );
}
