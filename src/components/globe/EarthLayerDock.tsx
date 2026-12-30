import * as Switch from '@radix-ui/react-switch';
import { Building2, Cloud, Droplets, SunMoon, Waves, Wind, type LucideIcon } from 'lucide-react';
import {
  dayNightLayerDefinition,
  earthLayerDefinitions,
  type EarthLayerId,
  type EarthLayerState,
} from '../../content/earthLayers';

type EarthLayerDockProps = {
  layers: EarthLayerState;
  onToggle: (id: EarthLayerId) => void;
};

const layerIcons: Record<Exclude<EarthLayerId, 'dayNight' | 'atmosphere'>, LucideIcon> = {
  clouds: Cloud,
  currents: Waves,
  rivers: Droplets,
  wind: Wind,
  cityLights: Building2,
};

export function EarthLayerDock({ layers, onToggle }: EarthLayerDockProps) {
  const activeCount = earthLayerDefinitions.filter(
    (layer) => layers[layer.id] && (layer.id !== 'cityLights' || layers.dayNight),
  ).length;

  return (
    <section className="earth-layer-dock" aria-label="地球科学图层" data-testid="earth-layer-dock">
      <div className="earth-layer-dock__heading">
        <span className="earth-layer-dock__heading-label">
          <span>科学图层</span>
          <small>
            {activeCount}/{earthLayerDefinitions.length}
          </small>
        </span>
        <label className="earth-day-night" htmlFor="earth-layer-dayNight" title={dayNightLayerDefinition.description}>
          <SunMoon size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>昼夜</span>
          <Switch.Root
            id="earth-layer-dayNight"
            className="earth-layer-switch earth-layer-switch--global"
            checked={layers.dayNight}
            onCheckedChange={() => onToggle('dayNight')}
            aria-label="昼夜显示开关"
            data-testid="earth-layer-toggle-dayNight"
          >
            <Switch.Thumb className="earth-layer-switch__thumb" />
          </Switch.Root>
        </label>
      </div>
      <div className="earth-layer-dock__items">
        {earthLayerDefinitions.map((layer) => {
          const Icon = layerIcons[layer.id as Exclude<EarthLayerId, 'dayNight' | 'atmosphere'>];
          const switchId = `earth-layer-${layer.id}`;
          return (
            <div
              className={`earth-layer-item ${layers[layer.id] ? 'is-active' : ''}`.trim()}
              key={layer.id}
              style={{ '--layer-accent': layer.accent } as React.CSSProperties}
              title={layer.description}
            >
              <label className="earth-layer-item__label" htmlFor={switchId}>
                <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{layer.shortLabel}</span>
              </label>
              <Switch.Root
                id={switchId}
                className="earth-layer-switch"
                checked={layers[layer.id]}
                onCheckedChange={() => onToggle(layer.id)}
                aria-label={`${layer.label}图层`}
                aria-description={layer.id === 'cityLights' && !layers.dayNight ? '需要先开启昼夜显示' : undefined}
                disabled={layer.id === 'cityLights' && !layers.dayNight}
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
        {layers.wind ? (
          <span className="is-wind is-wind-slow" data-testid="wind-speed-legend-slow">
            ≤5 m/s
          </span>
        ) : null}
        {layers.wind ? (
          <span className="is-wind is-wind-medium" data-testid="wind-speed-legend-medium">
            5–10 m/s
          </span>
        ) : null}
        {layers.wind ? (
          <span className="is-wind is-wind-fast" data-testid="wind-speed-legend-fast">
            &gt;10 m/s
          </span>
        ) : null}
        {!layers.dayNight ? <span className="is-day">均匀照明 · 城市灯光暂不显示</span> : null}
        {layers.dayNight && layers.cityLights ? <span className="is-city">城市灯光只在夜面</span> : null}
      </div>
    </section>
  );
}
