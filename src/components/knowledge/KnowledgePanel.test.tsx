import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { knowledgeSpots } from '../../content/spots';
import { KnowledgePanel } from './KnowledgePanel';

describe('KnowledgePanel', () => {
  it('uses one direct object and one target instead of option buttons', () => {
    render(
      <KnowledgePanel
        spot={knowledgeSpots[0]}
        soundOn
        isCompleted={false}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />,
    );

    expect(screen.getByTestId('drag-object-african-elephant')).toBeInTheDocument();
    expect(screen.getByTestId('drop-target-african-elephant')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '云朵' })).not.toBeInTheDocument();
  });

  it('gives retry feedback when the target is tapped before the object is picked up', () => {
    const onComplete = vi.fn();
    render(
      <KnowledgePanel
        spot={knowledgeSpots[0]}
        soundOn
        isCompleted={false}
        onClose={vi.fn()}
        onComplete={onComplete}
      />,
    );

    fireEvent.click(screen.getByTestId('drop-target-african-elephant'));
    expect(screen.getByText(/再试一次/)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('supports pick-up-then-target as the keyboard and touch alternative', () => {
    const onComplete = vi.fn();
    render(
      <KnowledgePanel
        spot={knowledgeSpots[0]}
        soundOn
        isCompleted={false}
        onClose={vi.fn()}
        onComplete={onComplete}
      />,
    );

    fireEvent.click(screen.getByTestId('drag-object-african-elephant'));
    fireEvent.click(screen.getByTestId('drop-target-african-elephant'));
    expect(screen.getByText(/大象喝到水啦/)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledWith('african-elephant');
  });
});
