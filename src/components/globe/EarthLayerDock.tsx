import * as Switch from '@radix-ui/react-switch';
import { Building2, Cloud, CloudSun, Droplets, Waves, Wind, type LucideIcon } from 'lucide-react';
import {
  earthLayerDefinitions,
  type EarthLayerId,
  type EarthLayerState,
} from '../../content/earthLayers';

type EarthLayerDockProps = {
  layers: EarthLayerState;
  onToggle: (id: EarthLayerId) => void;
};

const layerIcons: Record<EarthLayerId, LucideIcon> = {
  atmosphere: CloudSun,
  clouds: Cloud,
  currents: Waves,
  rivers: Droplets,
  wind: Wind,
  cityLights: Building2,
};

export function EarthLayerDock({ layers, onToggle }: EarthLayerDockProps) {
  const activeCount = earthLayerDefinitions.filter((layer) => layers[layer.id]).length;

  return (
    <section className="earth-layer-dock" aria-label="地球科学图层" data-testid="earth-layer-dock">
      <div className="earth-layer-dock__heading" aria-hidden="true">
        <span>科学图层</span>
        <small>{activeCount}/6</small>
      </div>
      <div className="earth-layer-dock__items">
        {earthLayerDefinitions.map((layer) => {
          const Icon = layerIcons[layer.id];
          const switchId = `earth-layer-${layer.id}`;
          return (
            <div
              className={`earth-layer-item ${layers[layer.id] ? 'is-active' : ''}`.trim()}
              key={layer.id}
              style={{ '--layer-accent': layer.accent } as React.CSSProperties}
              title={layer.description}
            >
              <label className="earth-layer-item__label" htmlFor={switchId}>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{layer.label}</span>
              </label>
              <Switch.Root
                id={switchId}
                className="earth-layer-switch"
                checked={layers[layer.id]}
                onCheckedChange={() => onToggle(layer.id)}
                aria-label={`${layer.label}图层`}
                data-testid={`earth-layer-toggle-${layer.id}`}
              >
                <Switch.Thumb className="earth-layer-switch__thumb" />
              </Switch.Root>
            </div>
          );
        })}
      </div>
      <div className="earth-layer-dock__legend" aria-live="polite">
        {layers.currents ? <span className="is-warm">暖流</span> : null}
        {layers.currents ? <span className="is-cold">寒流</span> : null}
        {layers.rivers ? <span className="is-water">河流湖泊</span> : null}
        {layers.wind ? <span className="is-wind">风速越高，拖尾越长</span> : null}
        {layers.cityLights ? <span className="is-city">城市灯光只在夜面</span> : null}
      </div>
    </section>
  );
}
