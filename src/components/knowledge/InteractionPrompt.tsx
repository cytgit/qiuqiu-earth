import { Check, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { KnowledgeSpot } from '../../content/schema';

type InteractionPromptProps = {
  spot: KnowledgeSpot;
  onComplete: (id: string) => void;
};

export function InteractionPrompt({ spot, onComplete }: InteractionPromptProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'idle' | 'wrong' | 'correct'>('idle');

  const choose = (optionId: string, correct: boolean) => {
    setSelectedId(optionId);
    if (!correct) {
      setFeedback('wrong');
      return;
    }
    setFeedback('correct');
    onComplete(spot.id);
  };

  return (
    <section className="interaction-card" aria-labelledby={`interaction-${spot.id}`}>
      <div className="interaction-card__heading">
        <span className="interaction-card__number">动动手</span>
        <h3 id={`interaction-${spot.id}`}>{spot.interaction.prompt}</h3>
      </div>

      <div className="interaction-card__options">
        {spot.interaction.options.map((option) => {
          const isSelected = selectedId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={`interaction-option ${isSelected ? 'is-selected' : ''}`}
              disabled={feedback === 'correct'}
              onClick={() => choose(option.id, option.correct)}
            >
              <span>{option.label}</span>
              {feedback === 'correct' && isSelected ? <Check size={22} strokeWidth={2} /> : null}
            </button>
          );
        })}
      </div>

      <p
        className={`interaction-card__feedback interaction-card__feedback--${feedback}`}
        aria-live="polite"
      >
        {feedback === 'wrong' ? (
          <>
            <RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />
            {spot.interaction.retryText}
          </>
        ) : null}
        {feedback === 'correct' ? (
          <>
            <Check size={18} strokeWidth={2} aria-hidden="true" />
            {spot.interaction.successText}
          </>
        ) : null}
        {feedback === 'idle' ? '选一个你喜欢的答案吧。' : null}
      </p>
    </section>
  );
}
