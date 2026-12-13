import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { knowledgeSpots } from '../../content/spots';
import { PhotoDioramaScene } from './PhotoDioramaScene';

const spot = knowledgeSpots.find((item) => item.id === 'african-elephant')!;

describe('PhotoDioramaScene', () => {
  it('completes when the picked object targets the same-shape gap', () => {
    const onTargetClick = vi.fn();
    render(<PhotoDioramaScene spot={spot} picked completed={false} onTargetClick={onTargetClick} />);
    fireEvent.click(screen.getByTestId('scene-target-african-elephant'));
    expect(onTargetClick).toHaveBeenCalledOnce();
  });

  it('gives a gentle prompt when the target is tapped first', () => {
    render(<PhotoDioramaScene spot={spot} picked={false} completed={false} onTargetClick={vi.fn()} />);
    fireEvent.click(screen.getByTestId('scene-target-african-elephant'));
    expect(screen.getByText(/先拿起清水/)).toBeInTheDocument();
  });

  it('hides the gap and shows the completed scene after success', () => {
    render(<PhotoDioramaScene spot={spot} picked={false} completed onTargetClick={vi.fn()} />);
    expect(screen.queryByTestId('scene-target-african-elephant')).not.toBeInTheDocument();
    expect(screen.getByText(spot.interaction.successText)).toBeInTheDocument();
  });
});
