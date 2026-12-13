import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { defaultEarthLayerState, type EarthLayerId } from '../../content/earthLayers';
import { EarthLayerDock } from './EarthLayerDock';

describe('EarthLayerDock', () => {
  it('exposes six accessible switches and sends toggle changes', () => {
    const onToggle = vi.fn<(id: EarthLayerId) => void>();
    render(<EarthLayerDock layers={defaultEarthLayerState} onToggle={onToggle} />);

    expect(screen.getByRole('region', { name: '地球科学图层' })).toBeVisible();
    expect(screen.getAllByRole('switch')).toHaveLength(6);
    expect(screen.getByRole('switch', { name: '大气层图层' })).toBeChecked();
    expect(screen.getByRole('switch', { name: '河流与湖泊图层' })).not.toBeChecked();

    fireEvent.click(screen.getByRole('switch', { name: '河流与湖泊图层' }));
    expect(onToggle).toHaveBeenCalledWith('rivers');
  });
});
