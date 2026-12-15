import { Check } from 'lucide-react';
import { useState } from 'react';
import type { KnowledgeSpot } from '../../content/schema';
import { EarthGlobe } from '../globe/EarthGlobe';
import { shapeStyle } from './sceneShapes';

type EarthExperimentSceneProps = {
  spot: KnowledgeSpot;
  picked: boolean;
  completed: boolean;
  onTargetClick: () => void;
};

export function EarthExperimentScene({ spot, picked, completed, onTargetClick }: EarthExperimentSceneProps) {
  const [feedback, setFeedback] = useState('');
  return (
    <section className={`earth-experiment ${completed ? 'is-complete' : ''}`} aria-label="地球自转互动场景">
      <EarthGlobe
        spots={[]}
        onSelectSpot={() => undefined}
        focusSpot={null}
        autoRotate={completed}
        soundOn={false}
        enableCountrySelection={false}
        showScienceLayers={false}
        activeSpotId={spot.id}
      />
      <span className="earth-experiment__axis" aria-hidden="true" />
      {!completed ? (
        <button
          type="button"
          className="scene-target earth-experiment__target"
          data-scene-target={spot.id}
          aria-label={`放置到${spot.interaction.target.label}`}
          onClick={() => {
            if (picked) onTargetClick();
            else setFeedback('先拿起旋转环，再放到地球轴线上。');
          }}
        >
          <span className="scene-target__shape" style={shapeStyle(spot.interaction.target.shape)}>
            <span className="earth-experiment__ring" />
          </span>
          <span className="scene-target__label">{spot.interaction.target.label}</span>
        </button>
      ) : (
        <div className="photo-diorama__complete earth-experiment__complete" role="status">
          <Check size={18} strokeWidth={2.2} aria-hidden="true" />
          <span>{spot.interaction.successText}</span>
        </div>
      )}
      <p className="photo-diorama__feedback" aria-live="polite">
        {feedback}
      </p>
    </section>
  );
}
