import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { knowledgeSpots } from './spots';

describe('local assets', () => {
  it('has every referenced audio and illustration source', () => {
    for (const spot of knowledgeSpots) {
      expect(
        existsSync(resolve('public', spot.narration.src.replace(/^\//, ''))),
        spot.narration.src,
      ).toBe(true);
      expect(
        existsSync(resolve('public', spot.illustration.src.replace(/^\//, ''))),
        spot.illustration.src,
      ).toBe(true);
    }
  });

  it('ships the 3d cosmos textures', () => {
    expect(existsSync(resolve('public/textures/earth-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/moon-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-night-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/sun-1k.jpg'))).toBe(true);
  });

  it('ships pwa icons', () => {
    expect(existsSync(resolve('public/icons/icon-192.png'))).toBe(true);
    expect(existsSync(resolve('public/icons/icon-512.png'))).toBe(true);
  });
});
