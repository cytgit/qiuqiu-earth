import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { knowledgeSpots } from '../../content/spots';
import { KnowledgePanel } from './KnowledgePanel';

const defaultProps = {
  spot: knowledgeSpots[0],
  soundOn: true,
  isCompleted: false,
  sceneCompleted: false,
  reviewMode: false,
  objectPicked: false,
  onPickedChange: vi.fn(),
  onReplay: vi.fn(),
  onClose: vi.fn(),
  onComplete: vi.fn(),
};

describe('KnowledgePanel', () => {
  it('shows the draggable object in the card while the target lives in the scene', () => {
    render(<KnowledgePanel {...defaultProps} />);
    expect(screen.getByTestId('scene-object-african-elephant')).toBeInTheDocument();
    expect(screen.queryByTestId('drop-target-african-elephant')).not.toBeInTheDocument();
  });

  it('hides the object and offers replay after completion', () => {
    const onReplay = vi.fn();
    render(<KnowledgePanel {...defaultProps} isCompleted sceneCompleted onReplay={onReplay} />);
    expect(screen.queryByTestId('scene-object-african-elephant')).not.toBeInTheDocument();
    expect(screen.getByText('已拼好')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '再玩互动' }));
    expect(onReplay).toHaveBeenCalledOnce();
  });

  it('uses observation mode for a previously completed card', () => {
    render(<KnowledgePanel {...defaultProps} isCompleted sceneCompleted reviewMode />);
    expect(screen.getByText('已完成观察')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '再玩互动' })).toBeInTheDocument();
  });
});
