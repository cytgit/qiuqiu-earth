import { ArrowLeft, MoonStar } from 'lucide-react';
import type { KnowledgeSpot } from '../../content/schema';
import { SpotArtwork } from '../artwork/SpotArtwork';

type SkyModeProps = {
  spots: KnowledgeSpot[];
  onSelect: (spot: KnowledgeSpot) => void;
  onClose: () => void;
};

export function SkyMode({ spots, onSelect, onClose }: SkyModeProps) {
  return (
    <section className="sky-mode" aria-labelledby="sky-mode-title">
      <div className="sky-mode__topbar">
        <button type="button" className="sky-mode__back" onClick={onClose}>
          <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          回到地球
        </button>
        <span className="sky-mode__hint">
          <MoonStar size={18} strokeWidth={1.75} aria-hidden="true" />
          抬头看天空
        </span>
      </div>

      <div className="sky-mode__heading">
        <span>天空入口</span>
        <h2 id="sky-mode-title">地球的好邻居</h2>
        <p>月亮、太阳和行星都在远远的地方陪着我们。</p>
      </div>

      <div className="sky-mode__list">
        {spots.map((spot) => (
          <button
            key={spot.id}
            type="button"
            className="sky-card"
            aria-label={`探索${spot.title}`}
            onClick={() => onSelect(spot)}
          >
            <SpotArtwork spot={spot} />
            <span className="sky-card__copy">
              <strong>{spot.title}</strong>
              <span>{spot.question}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
