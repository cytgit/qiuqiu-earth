import { ArrowLeft, Sparkles } from 'lucide-react';
import type { KnowledgeSpot } from '../../content/schema';

type SkyModeProps = {
  spots: KnowledgeSpot[];
  onSelect: (spot: KnowledgeSpot) => void;
  onBack: () => void;
};

const stars = Array.from({ length: 76 }, (_, index) => ({
  left: `${(index * 47 + 11) % 97}%`,
  top: `${(index * 61 + 7) % 91}%`,
  size: `${1 + (index % 3)}px`,
  delay: `${-((index % 12) * 0.23)}s`,
}));

export function SkyMode({ spots, onSelect, onBack }: SkyModeProps) {
  return (
    <section className="sky-mode" aria-labelledby="sky-mode-title">
      <div className="sky-mode__chrome">
        <button type="button" className="sky-mode__back" onClick={onBack}>
          <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          回到地球
        </button>
        <div className="sky-mode__title">
          <span>
            <Sparkles size={17} strokeWidth={1.75} aria-hidden="true" />
            天空模式
          </span>
          <h2 id="sky-mode-title">今晚的星空</h2>
        </div>
        <p>点一点月亮、太阳或行星，开始天上的探索。</p>
      </div>

      <div className="sky-mode__stars" aria-hidden="true">
        {stars.map((star, index) => (
          <span
            key={index}
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: star.delay,
            }}
          />
        ))}
      </div>

      <div className="sky-mode__orbits" aria-hidden="true">
        <span className="sky-mode__orbit sky-mode__orbit--one" />
        <span className="sky-mode__orbit sky-mode__orbit--two" />
        <span className="sky-mode__orbit sky-mode__orbit--three" />
      </div>

      <div className="sky-mode__objects">
        {spots.map((spot) => (
          <button
            key={spot.id}
            type="button"
            className={`sky-object sky-object--${spot.id}`}
            aria-label={`探索${spot.title}`}
            onClick={() => onSelect(spot)}
          >
            <span className="sky-object__halo" aria-hidden="true" />
            <img src={spot.illustration.src} alt="" draggable={false} />
            <strong>{spot.title}</strong>
            <small>{spot.theme === 'astronomy' ? '点一点看看' : spot.shortTitle}</small>
          </button>
        ))}
      </div>

      <div className="sky-mode__earth" aria-hidden="true">
        <img src="/icons/icon.svg" alt="" />
        <span>地球在脚下</span>
      </div>
    </section>
  );
}
