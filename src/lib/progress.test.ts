import { describe, expect, it } from 'vitest';
import {
  completeGuide,
  defaultProgress,
  loadProgress,
  markDiscovered,
  saveProgress,
  type StorageLike,
} from './progress';

function memoryStorage() {
  const storage = new Map<string, string>();
  const adapter: StorageLike = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => {
      storage.set(key, value);
    },
    removeItem: (key) => {
      storage.delete(key);
    },
  };
  return adapter;
}

describe('progress store', () => {
  it('persists discovered ids and guide completion', () => {
    const adapter = memoryStorage();
    const next = markDiscovered(defaultProgress(), 'african-elephant');
    saveProgress(adapter, next);
    expect(loadProgress(adapter)).toEqual({
      version: 1,
      discoveredIds: ['african-elephant'],
      guideCompleted: false,
    });

    saveProgress(adapter, completeGuide(next));
    expect(loadProgress(adapter).guideCompleted).toBe(true);
  });

  it('returns an empty state when data is malformed', () => {
    const adapter = memoryStorage();
    adapter.setItem('earth-spin:progress:v1', '{not-json');
    expect(loadProgress(adapter)).toEqual(defaultProgress());
  });

  it('does not duplicate stamps', () => {
    const discovered = markDiscovered(defaultProgress(), 'moon');
    expect(markDiscovered(discovered, 'moon').discoveredIds).toEqual(['moon']);
  });

  it('filters retired knowledge ids while keeping current ids', () => {
    const adapter = memoryStorage();
    adapter.setItem(
      'earth-spin:progress:v1',
      JSON.stringify({ version: 1, discoveredIds: ['african-elephant', 'volcano', 'moon'], guideCompleted: true }),
    );
    expect(loadProgress(adapter)).toEqual({
      version: 1,
      discoveredIds: ['african-elephant', 'moon'],
      guideCompleted: true,
    });
  });
});
