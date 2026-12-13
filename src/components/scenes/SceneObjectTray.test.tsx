import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { knowledgeSpots } from '../../content/spots';
import { SceneObjectTray } from './SceneObjectTray';

const spot = knowledgeSpots.find((item) => item.id === 'african-elephant')!;

describe('SceneObjectTray', () => {
  it('selects the object as the non-drag alternative', () => {
    const onPickedChange = vi.fn();
    render(
      <SceneObjectTray
        spot={spot}
        picked={false}
        completed={false}
        reviewMode={false}
        onPickedChange={onPickedChange}
        onComplete={vi.fn()}
        onReplay={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('scene-object-african-elephant'));
    expect(onPickedChange).toHaveBeenCalledWith(true);
  });

  it('removes the object and offers replay after completion', () => {
    const onReplay = vi.fn();
    render(
      <SceneObjectTray
        spot={spot}
        picked={false}
        completed
        reviewMode={false}
        onPickedChange={vi.fn()}
        onComplete={vi.fn()}
        onReplay={onReplay}
      />,
    );
    expect(screen.queryByTestId('scene-object-african-elephant')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '再玩互动' }));
    expect(onReplay).toHaveBeenCalledOnce();
  });
});
