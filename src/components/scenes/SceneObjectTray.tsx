import { Check, Hand, RotateCcw } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { KnowledgeSpot } from '../../content/schema';
import { InteractionIcon } from '../knowledge/InteractionIcon';
import { shapeStyle } from './sceneShapes';

type SceneObjectTrayProps = {
  spot: KnowledgeSpot;
  picked: boolean;
  completed: boolean;
  reviewMode: boolean;
  onPickedChange: (picked: boolean) => void;
  onComplete: () => void;
  onReplay: () => void;
};

type Ghost = { x: number; y: number; over: boolean } | null;

export function SceneObjectVisual({ spot, size = 58 }: { spot: KnowledgeSpot; size?: number }) {
  const object = spot.interaction.object;
  const hasAlphaPhoto = /\.(png|webp)$/i.test(object.imageSrc ?? '');
  return (
    <span
      className={`scene-object-visual ${hasAlphaPhoto ? 'is-transparent-photo' : ''}`.trim()}
      style={hasAlphaPhoto ? undefined : shapeStyle(object.shape)}
      aria-hidden="true"
    >
      {object.imageSrc ? (
        <img
          className={hasAlphaPhoto ? 'is-transparent' : 'is-masked'}
          src={object.imageSrc}
          alt=""
          draggable={false}
        />
      ) : (
        <InteractionIcon icon={object.icon} size={size} />
      )}
    </span>
  );
}

export function SceneObjectTray({
  spot,
  picked,
  completed,
  reviewMode,
  onPickedChange,
  onComplete,
  onReplay,
}: SceneObjectTrayProps) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  const overTarget = useRef(false);
  const [ghost, setGhost] = useState<Ghost>(null);

  const finishDrop = () => {
    setGhost(null);
    onPickedChange(false);
    onComplete();
  };

  const updateTargetState = (clientX: number, clientY: number) => {
    const target = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-scene-target]');
    const matches = target?.dataset.sceneTarget === spot.id;
    overTarget.current = matches;
    document.querySelectorAll<HTMLElement>('[data-scene-target].is-over').forEach((element) => {
      if (!matches || element !== target) element.classList.remove('is-over');
    });
    if (matches) target?.classList.add('is-over');
    setGhost({ x: clientX, y: clientY, over: matches });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
    moved.current = false;
    overTarget.current = false;
    setGhost({ x: event.clientX, y: event.clientY, over: false });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!start.current) return;
    if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 6) {
      moved.current = true;
      if (!picked) onPickedChange(true);
    }
    updateTargetState(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!start.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const shouldComplete = overTarget.current;
    start.current = null;
    document.querySelectorAll('[data-scene-target].is-over').forEach((element) => element.classList.remove('is-over'));
    if (shouldComplete) {
      finishDrop();
      return;
    }
    setGhost(null);
    if (moved.current) onPickedChange(false);
  };

  if (completed || reviewMode) {
    return (
      <section className="scene-object-tray scene-object-tray--complete" aria-live="polite">
        <div className="scene-object-tray__complete">
          <Check size={20} strokeWidth={2} aria-hidden="true" />
          <strong>{reviewMode ? '已完成观察' : '已拼好'}</strong>
        </div>
        <p>{spot.interaction.successText}</p>
        <button type="button" className="scene-object-tray__replay" onClick={onReplay}>
          <RotateCcw size={17} strokeWidth={1.8} aria-hidden="true" />
          再玩互动
        </button>
      </section>
    );
  }

  return (
    <section className="scene-object-tray" aria-labelledby={`scene-prompt-${spot.id}`}>
      <div className="scene-object-tray__heading">
        <span>动动手</span>
        <h3 id={`scene-prompt-${spot.id}`}>{spot.interaction.prompt}</h3>
      </div>
      <button
        type="button"
        className={`scene-object-token ${picked ? 'is-picked' : ''}`}
        aria-label={`${spot.interaction.object.label}，拖到${spot.interaction.target.label}`}
        aria-pressed={picked}
        data-testid={`scene-object-${spot.id}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          start.current = null;
          setGhost(null);
          onPickedChange(false);
        }}
        onClick={(event) => {
          if (moved.current) {
            moved.current = false;
            return;
          }
          onPickedChange(!picked);
        }}
      >
        <SceneObjectVisual spot={spot} />
        <strong>{spot.interaction.object.label}</strong>
        <span>
          <Hand size={14} strokeWidth={1.75} aria-hidden="true" />
          拖一拖
        </span>
      </button>
      <p className="scene-object-tray__hint">拖到场景里的同形缺口，或者先点物体再点缺口。</p>
      {ghost && typeof document !== 'undefined'
        ? createPortal(
            <span
              className={`scene-drag-ghost ${ghost.over ? 'is-over' : ''}`}
              style={{ left: ghost.x, top: ghost.y }}
              aria-hidden="true"
            >
              <SceneObjectVisual spot={spot} size={52} />
            </span>,
            document.body,
          )
        : null}
    </section>
  );
}
