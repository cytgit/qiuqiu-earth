import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ParentGate } from './ParentGate';

describe('ParentGate', () => {
  it('requires a second confirmation before clearing progress', () => {
    const onClearProgress = vi.fn();
    render(
      <ParentGate
        open
        onOpenChange={vi.fn()}
        soundOn
        onSoundChange={vi.fn()}
        onClearProgress={onClearProgress}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '清除探索进度' }));
    expect(onClearProgress).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '确认清除进度' }));
    expect(onClearProgress).toHaveBeenCalledOnce();
  });
});
