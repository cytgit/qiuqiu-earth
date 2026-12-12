import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { skySpots } from '../../content/spots';
import { SkyMode } from './SkyMode';

describe('SkyMode', () => {
  it('opens a sky knowledge point', () => {
    const onSelect = vi.fn();
    render(<SkyMode spots={skySpots} onSelect={onSelect} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /月球/ }));
    expect(onSelect).toHaveBeenCalledWith(skySpots.find((spot) => spot.id === 'moon'));
  });
});
