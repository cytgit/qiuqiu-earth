import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { skySpots } from '../../content/spots';
import { SkyMode } from './SkyMode';

describe('SkyMode', () => {
  it('renders all celestial entries as one immersive scene', () => {
    render(<SkyMode spots={skySpots} onSelect={vi.fn()} onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: '今晚的星空' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '探索月球' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '探索太阳' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '探索太阳系' })).toBeInTheDocument();
  });

  it('opens a sky knowledge point', () => {
    const onSelect = vi.fn();
    render(<SkyMode spots={skySpots} onSelect={onSelect} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '探索月球' }));
    expect(onSelect).toHaveBeenCalledWith(skySpots.find((spot) => spot.id === 'moon'));
  });
});
