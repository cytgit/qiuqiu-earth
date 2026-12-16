import { useEffect, useState } from 'react';

export type EarthPathPoint = [lat: number, lng: number, altitude: number];

export type EarthPathDatum = {
  id: string;
  name?: string;
  points: EarthPathPoint[];
  kind?: 'warm' | 'cold';
  layer: 'currents' | 'rivers' | 'lakes' | 'wind';
};

type RawEarthPath = {
  id: string;
  name?: string;
  points: EarthPathPoint[];
  kind?: 'warm' | 'cold';
};

export type EarthWindVectorGrid = {
  nx: number;
  ny: number;
  lon0: number;
  lat0: number;
  dx: number;
  dy: number;
  scale: number;
  u: number[];
  v: number[];
};

export type EarthCityLight = { lat: number; lng: number; brightness: number };

export type EarthScienceData = {
  version: number;
  currents: { sampleDate: string; source: string; paths: RawEarthPath[] };
  wind: { sampleDate: string; source: string; grid: EarthWindVectorGrid; paths: RawEarthPath[] };
  rivers: { source: string; paths: RawEarthPath[] };
  lakes: { source: string; paths: RawEarthPath[]; polygons?: object[] };
  cityLights?: { source: string; sampleDate: string; points: EarthCityLight[] };
};

let scienceDataPromise: Promise<EarthScienceData> | null = null;

function loadScienceData(signal: AbortSignal): Promise<EarthScienceData> {
  scienceDataPromise ??= Promise.all([fetch('/earth/science-layers.json'), fetch('/earth/city-lights.json')]).then(
    async ([scienceResponse, cityResponse]) => {
      if (!scienceResponse.ok) throw new Error(`Earth science layer data failed: ${scienceResponse.status}`);
      if (!cityResponse.ok) throw new Error(`Earth city light data failed: ${cityResponse.status}`);
      const science = (await scienceResponse.json()) as EarthScienceData;
      const cityLights = (await cityResponse.json()) as NonNullable<EarthScienceData['cityLights']>;
      return { ...science, cityLights };
    },
  );
  return scienceDataPromise.then((data) => {
    if (signal.aborted) throw new DOMException('Layer load aborted', 'AbortError');
    return data;
  });
}

export function useEarthScienceData(enabled: boolean) {
  const [data, setData] = useState<EarthScienceData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || data) return;
    const controller = new AbortController();
    loadScienceData(controller.signal)
      .then((next) => {
        setData(next);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return;
        setError('科学图层暂时没有加载出来');
        console.error('Unable to load Earth science layers.', reason);
      });
    return () => controller.abort();
  }, [data, enabled]);

  return { data, error };
}
