import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { defaultEarthLayerState, type EarthLayerId } from '../../content/earthLayers';
import { EarthLayerDock } from './EarthLayerDock';

describe('EarthLayerDock', () => {
  it('keeps the science panel and all switches except atmosphere', () => {
    const onToggle = vi.fn<(id: EarthLayerId) => void>();
    render(<EarthLayerDock layers={defaultEarthLayerState} onToggle={onToggle} />);

    expect(screen.getByRole('region', { name: '地球科学图层' })).toBeVisible();
    expect(screen.getAllByRole('switch')).toHaveLength(6);
    expect(screen.getByRole('switch', { name: '昼夜显示开关' })).toBeChecked();
    expect(screen.queryByRole('switch', { name: '大气层图层' })).not.toBeInTheDocument();
    const clouds = screen.getByRole('switch', { name: '云层图层' });
    expect(clouds.tagName).toBe('BUTTON');
    expect(clouds).toHaveAttribute('aria-checked', 'true');
    expect(clouds.querySelector('.earth-layer-switch')).toBeNull();
    expect(screen.getByRole('switch', { name: '河流与湖泊图层' })).not.toBeChecked();

    fireEvent.click(screen.getByRole('switch', { name: '河流与湖泊图层' }));
    expect(onToggle).toHaveBeenCalledWith('rivers');

    fireEvent.click(screen.getByRole('switch', { name: '昼夜显示开关' }));
    expect(onToggle).toHaveBeenCalledWith('dayNight');
  });
});
