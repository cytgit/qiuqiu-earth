import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { knowledgeSpots } from '../../content/spots';
import { KnowledgePanel } from './KnowledgePanel';

describe('KnowledgePanel', () => {
  it('gives gentle retry feedback for a wrong answer', () => {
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

    fireEvent.click(screen.getByRole('button', { name: '云朵' }));
    expect(screen.getByText(/再找找看/)).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('completes the spot with the correct answer', () => {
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

    fireEvent.click(screen.getByRole('button', { name: '小河' }));
    expect(screen.getByText(/找到啦/)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledWith('african-elephant');
  });
});
