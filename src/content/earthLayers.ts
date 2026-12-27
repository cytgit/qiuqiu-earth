export const earthLayerIds = ['dayNight', 'atmosphere', 'clouds', 'currents', 'rivers', 'wind', 'cityLights'] as const;

export type EarthLayerId = (typeof earthLayerIds)[number];
export type EarthLayerState = Record<EarthLayerId, boolean>;

export type EarthLayerDefinition = {
  id: EarthLayerId;
  label: string;
  shortLabel: string;
  description: string;
  accent: string;
};

export const dayNightLayerDefinition: EarthLayerDefinition = {
  id: 'dayNight',
  label: '昼夜',
  shortLabel: '昼夜',
  description: '开启后显示太阳照射、晨昏线、夜面和城市灯光；关闭后地球均匀照亮。',
  accent: '#ffd27d',
};

export const earthLayerDefinitions: EarthLayerDefinition[] = [
  {
    id: 'atmosphere',
    label: '大气层',
    shortLabel: '大气',
    description: '一层会散射阳光的薄薄空气，让地球边缘发出柔和的蓝光。',
    accent: '#72d6ff',
  },
  {
    id: 'clouds',
    label: '云层',
    shortLabel: '云层',
    description: '云层使用本地高分辨率自然云图，随地球一起自转，保留昼夜受光和轻微呼吸。',
    accent: '#f2fbff',
  },
  {
    id: 'currents',
    label: '洋流',
    shortLabel: '洋流',
    description: '来自 GLORYS12V1 的真实表层流场。暖色表示向极地流动的暖流，青色表示向赤道流动的寒流。',
    accent: '#eb826d',
  },
  {
    id: 'rivers',
    label: '河流与湖泊',
    shortLabel: '河流',
    description: '陆地上的水汇成江河，最后流向湖泊和海洋。',
    accent: '#56b5ff',
  },
  {
    id: 'wind',
    label: '风场',
    shortLabel: '风场',
    description: '来自 GFS 10m 风场的短拖尾流线；颜色越亮、拖尾越明显，表示风速越快。',
    accent: '#b7f5e8',
  },
  {
    id: 'cityLights',
    label: '城市灯光',
    shortLabel: '灯光',
    description: '地球的夜面亮起人类城市的灯光，白天的一面不会显示。',
    accent: '#f4e8c1',
  },
];

export const defaultEarthLayerState: EarthLayerState = {
  dayNight: true,
  atmosphere: true,
  clouds: true,
  currents: true,
  rivers: false,
  wind: false,
  cityLights: true,
};

const STORAGE_KEY = 'earth-spin:science-layers:v2';
const LEGACY_STORAGE_KEY = 'earth-spin:science-layers:v1';

function sanitizeLayers(value: unknown): EarthLayerState {
  if (!value || typeof value !== 'object') return { ...defaultEarthLayerState };
  const input = value as Partial<Record<EarthLayerId, unknown>>;
  return Object.fromEntries(
    earthLayerIds.map((id) => [id, typeof input[id] === 'boolean' ? input[id] : defaultEarthLayerState[id]]),
  ) as EarthLayerState;
}

export function readEarthLayerState(): EarthLayerState {
  if (typeof window === 'undefined') return { ...defaultEarthLayerState };
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_STORAGE_KEY);
    return sanitizeLayers(JSON.parse(stored ?? 'null'));
  } catch {
    return { ...defaultEarthLayerState };
  }
}

export function writeEarthLayerState(state: EarthLayerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // A full or blocked localStorage must not break the globe.
  }
}

export function toggleEarthLayer(state: EarthLayerState, id: EarthLayerId): EarthLayerState {
  return { ...state, [id]: !state[id] };
}
