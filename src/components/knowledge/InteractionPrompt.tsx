import { Check, Hand, Sparkles } from 'lucide-react';
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { KnowledgeSpot } from '../../content/schema';
import { InteractionIcon } from './InteractionIcon';

type InteractionPromptProps = {
  spot: KnowledgeSpot;
  isCompleted: boolean;
  variant?: 'earth' | 'sky';
  onComplete: (id: string) => void;
};

type Point = { x: number; y: number };

const skyStars = Array.from({ length: 28 }, (_, index) => ({
  left: `${(index * 37 + 8) % 94}%`,
  top: `${(index * 53 + 9) % 88}%`,
  delay: `${-((index % 8) * 0.27)}s`,
}));

export function InteractionPrompt({
  spot,
  isCompleted,
  variant = 'earth',
  onComplete,
}: InteractionPromptProps) {
  const objectRef = useRef<HTMLButtonElement>(null);
  const targetRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<Point | null>(null);
  const offsetRef = useRef<Point>({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const overTargetRef = useRef(false);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [overTarget, setOverTarget] = useState(false);
  const [selected, setSelected] = useState(false);
  const [feedback, setFeedback] = useState<'idle' | 'retry' | 'picked' | 'success'>(
    isCompleted ? 'success' : 'idle',
  );

  const updateOffset = (next: Point) => {
    offsetRef.current = next;
    setOffset(next);
  };

  const finish = () => {
    if (feedback === 'success') return;
    const objectRect = objectRef.current?.getBoundingClientRect();
    const targetRect = targetRef.current?.getBoundingClientRect();
    if (objectRect && targetRect) {
      const dx = targetRect.left + targetRect.width / 2 - (objectRect.left + objectRect.width / 2);
      const dy = targetRect.top + targetRect.height / 2 - (objectRect.top + objectRect.height / 2);
      updateOffset({ x: offsetRef.current.x + dx, y: offsetRef.current.y + dy });
    }
    setDragging(false);
    setSelected(false);
    overTargetRef.current = false;
    setOverTarget(false);
    setFeedback('success');
    onComplete(spot.id);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (feedback === 'success') return;
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    startRef.current = { x: event.clientX, y: event.clientY };
    updateOffset({ x: 0, y: 0 });
    movedRef.current = false;
    setDragging(true);
    setFeedback('idle');
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragging || !startRef.current) return;
    const dx = event.clientX - startRef.current.x;
    const dy = event.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > 6) movedRef.current = true;
    updateOffset({ x: dx, y: dy });

    const targetRect = targetRef.current?.getBoundingClientRect();
    const isOver = Boolean(
      targetRect &&
        event.clientX >= targetRect.left &&
        event.clientX <= targetRect.right &&
        event.clientY >= targetRect.top &&
        event.clientY <= targetRect.bottom,
    );
    overTargetRef.current = isOver;
    setOverTarget(isOver);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerIdRef.current = null;
    setDragging(false);

    if (overTargetRef.current) {
      finish();
      return;
    }

    updateOffset({ x: 0, y: 0 });
    overTargetRef.current = false;
    setOverTarget(false);
    if (!movedRef.current) {
      setSelected((value) => !value);
      setFeedback((current) => (current === 'picked' ? 'idle' : 'picked'));
    } else {
      setFeedback('retry');
    }
  };

  const handleObjectClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.detail !== 0 || feedback === 'success') return;
    setSelected((value) => !value);
    setFeedback((current) => (current === 'picked' ? 'idle' : 'picked'));
  };

  const handleTargetClick = () => {
    if (feedback === 'success') return;
    if (selected) {
      finish();
      return;
    }
    setFeedback('retry');
  };

  return (
    <section
      className={`interaction-card interaction-card--${variant} ${overTarget ? 'is-over-target' : ''} ${feedback === 'success' ? 'is-success' : ''}`.trim()}
      aria-labelledby={`interaction-${spot.id}`}
      data-testid={`direct-challenge-${spot.id}`}
    >
      <div className="interaction-card__heading">
        <span className="interaction-card__number">动动手</span>
        <h3 id={`interaction-${spot.id}`}>{spot.interaction.prompt}</h3>
      </div>

      <div className="direct-challenge__stage">
        <button
          ref={objectRef}
          type="button"
          className={`drag-object ${dragging ? 'is-dragging' : ''} ${selected ? 'is-picked' : ''}`.trim()}
          style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
          aria-label={`${spot.interaction.object.label}，拖动到${spot.interaction.target.label}`}
          aria-pressed={selected}
          data-testid={`drag-object-${spot.id}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            setDragging(false);
            setOverTarget(false);
            updateOffset({ x: 0, y: 0 });
          }}
          onClick={handleObjectClick}
        >
          <span className="drag-object__icon">
            <InteractionIcon icon={spot.interaction.object.icon} />
          </span>
          <strong>{spot.interaction.object.label}</strong>
          <span className="drag-object__hint">
            <Hand size={14} strokeWidth={1.75} aria-hidden="true" />
            拖一拖
          </span>
        </button>

        <button
          ref={targetRef}
          type="button"
          className={`drag-target ${overTarget ? 'is-over' : ''} ${selected ? 'is-ready' : ''}`.trim()}
          aria-label={`放置到${spot.interaction.target.label}`}
          data-testid={`drop-target-${spot.id}`}
          onClick={handleTargetClick}
        >
          {variant === 'sky' ? (
            <span className="drag-target__sky" aria-hidden="true">
              {skyStars.map((star, index) => (
                <span
                  key={index}
                  style={{ left: star.left, top: star.top, animationDelay: star.delay }}
                />
              ))}
              <Sparkles size={48} strokeWidth={1.4} />
            </span>
          ) : (
            <img src={spot.illustration.src} alt="" draggable={false} />
          )}
          <span className="drag-target__ring" aria-hidden="true" />
          {feedback === 'success' ? (
            <span className="drag-target__success">
              <Check size={18} strokeWidth={2.2} aria-hidden="true" />
              完成
            </span>
          ) : null}
          <span className="drag-target__label">{spot.interaction.target.label}</span>
        </button>
      </div>

      <p
        className={`interaction-card__feedback interaction-card__feedback--${feedback}`}
        aria-live="polite"
      >
        {feedback === 'retry' ? spot.interaction.retryText : null}
        {feedback === 'picked' ? `拿起${spot.interaction.object.label}啦，再点一下${spot.interaction.target.label}。` : null}
        {feedback === 'success' ? (
          <>
            <Check size={18} strokeWidth={2} aria-hidden="true" />
            {spot.interaction.successText}
          </>
        ) : null}
        {feedback === 'idle' ? '拖动过去，或者先点一下再点目标。' : null}
      </p>

      {feedback === 'success' ? (
        <div className="drag-success__burst" aria-hidden="true">
          {Array.from({ length: 10 }, (_, index) => (
            <span key={index} style={{ '--burst-index': index } as React.CSSProperties} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
