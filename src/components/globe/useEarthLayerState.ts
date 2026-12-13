import { useCallback, useEffect, useState } from 'react';
import {
  readEarthLayerState,
  toggleEarthLayer,
  writeEarthLayerState,
  type EarthLayerId,
  type EarthLayerState,
} from '../../content/earthLayers';

export function useEarthLayerState() {
  const [layers, setLayers] = useState<EarthLayerState>(() => readEarthLayerState());

  useEffect(() => {
    writeEarthLayerState(layers);
  }, [layers]);

  const toggleLayer = useCallback((id: EarthLayerId) => {
    setLayers((current) => toggleEarthLayer(current, id));
  }, []);

  return { layers, toggleLayer };
}
