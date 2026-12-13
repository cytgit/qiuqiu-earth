import { knowledgeSpots } from '../content/spots';

export const PROGRESS_STORAGE_KEY = 'earth-spin:progress:v1';
const currentKnowledgeIds = new Set(knowledgeSpots.map((spot) => spot.id));

export type ProgressState = {
  version: 1;
  discoveredIds: string[];
  guideCompleted: boolean;
};

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function defaultProgress(): ProgressState {
  return { version: 1, discoveredIds: [], guideCompleted: false };
}

function isProgressState(value: unknown): value is ProgressState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ProgressState>;
  return (
    candidate.version === 1 &&
    Array.isArray(candidate.discoveredIds) &&
    candidate.discoveredIds.every((id) => typeof id === 'string') &&
    typeof candidate.guideCompleted === 'boolean'
  );
}

export function getProgressStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadProgress(storage: StorageLike | null = getProgressStorage()): ProgressState {
  if (!storage) return defaultProgress();
  try {
    const raw = storage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed: unknown = JSON.parse(raw);
    if (!isProgressState(parsed)) return defaultProgress();
    return {
      ...parsed,
      discoveredIds: parsed.discoveredIds.filter((id) => currentKnowledgeIds.has(id)),
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(storage: StorageLike | null, progress: ProgressState): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function markDiscovered(progress: ProgressState, id: string): ProgressState {
  if (progress.discoveredIds.includes(id)) return progress;
  return { ...progress, discoveredIds: [...progress.discoveredIds, id] };
}

export function completeGuide(progress: ProgressState): ProgressState {
  if (progress.guideCompleted) return progress;
  return { ...progress, guideCompleted: true };
}

export function clearProgress(storage: StorageLike | null = getProgressStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Local progress is non-critical; the UI can continue without persistence.
  }
}
