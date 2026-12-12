import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GuideOverlay } from './GuideOverlay';

describe('GuideOverlay', () => {
  it('starts the elephant discovery and can be skipped', () => {
    const onFindElephant = vi.fn();
    const onSkip = vi.fn();
    render(<GuideOverlay mode="intro" onFindElephant={onFindElephant} onSkip={onSkip} />);
    fireEvent.click(screen.getByRole('button', { name: /帮我找非洲象/ }));
    fireEvent.click(screen.getByRole('button', { name: /跳过引导/ }));
    expect(onFindElephant).toHaveBeenCalledOnce();
    expect(onSkip).toHaveBeenCalledOnce();
  });
});
