import { Check } from 'lucide-react';
import { useState } from 'react';
import type { KnowledgeSpot } from '../../content/schema';
import { InteractionIcon } from '../knowledge/InteractionIcon';
import { shapeStyle } from './sceneShapes';

type PhotoDioramaSceneProps = {
  spot: KnowledgeSpot;
  picked: boolean;
  completed: boolean;
  onTargetClick: () => void;
};

export function PhotoDioramaScene({ spot, picked, completed, onTargetClick }: PhotoDioramaSceneProps) {
  const [feedback, setFeedback] = useState('');
  const background = spot.scene.background;
  const visibleBackground = completed && spot.scene.successBackground ? spot.scene.successBackground : background;
  const showPlacedObject = completed && !spot.scene.successBackground;
  const target = spot.interaction.target;
  const object = spot.interaction.object;
  const hasAlphaPhoto = /\.(png|webp)$/i.test(object.imageSrc ?? '');
  if (!background) return null;

  const triggerTarget = () => {
    if (completed) return;
    if (picked) {
      setFeedback('');
      onTargetClick();
      return;
    }
    setFeedback(`先拿起${spot.interaction.object.label}，再放到这里。`);
  };

  return (
    <section
      className={`photo-diorama ${completed ? 'is-complete' : ''} ${picked ? 'is-ready' : ''}`}
      aria-label={`${spot.title}互动场景`}
    >
      <img
        className="photo-diorama__background"
        src={visibleBackground?.src}
        alt={visibleBackground?.alt}
        draggable={false}
      />
      <div className="photo-diorama__shade" aria-hidden="true" />
      <span className="photo-diorama__label">真实场景 · 2.5D</span>

      {showPlacedObject ? (
        <div
          className="photo-diorama__placed-object"
          data-testid={`scene-placed-${spot.id}`}
          style={{
            left: `${target.x ?? 50}%`,
            top: `${target.y ?? 48}%`,
            width: `${target.width ?? 12}%`,
            height: `${target.height ?? 16}%`,
          }}
          aria-hidden="true"
        >
          <span
            className={`scene-target__shape ${hasAlphaPhoto ? 'has-transparent-photo' : ''}`.trim()}
            style={hasAlphaPhoto ? undefined : shapeStyle(target.shape)}
          >
            {object.imageSrc ? (
              <img
                className={hasAlphaPhoto ? 'is-transparent' : 'is-masked'}
                src={object.imageSrc}
                alt=""
                draggable={false}
              />
            ) : (
              <InteractionIcon icon={object.icon} size={28} />
            )}
          </span>
        </div>
      ) : null}

      {!completed ? (
        <button
          type="button"
          className="scene-target"
          style={{
            left: `${target.x ?? 50}%`,
            top: `${target.y ?? 48}%`,
            width: `${target.width ?? 12}%`,
            height: `${target.height ?? 16}%`,
          }}
          data-scene-target={spot.id}
          aria-label={`放置到${target.label}`}
          data-testid={`scene-target-${spot.id}`}
          onClick={triggerTarget}
        >
          <span
            className={`scene-target__shape ${hasAlphaPhoto ? 'has-transparent-photo' : ''}`.trim()}
            style={hasAlphaPhoto ? undefined : shapeStyle(target.shape)}
          >
            {object.imageSrc ? (
              <img
                className={hasAlphaPhoto ? 'is-transparent' : 'is-masked'}
                src={object.imageSrc}
                alt=""
                draggable={false}
              />
            ) : (
              <InteractionIcon icon={object.icon} size={28} />
            )}
          </span>
          <span className="scene-target__label">{target.label}</span>
        </button>
      ) : (
        <div className="photo-diorama__complete" role="status">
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
