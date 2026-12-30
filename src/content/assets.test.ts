import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { knowledgeSpots } from './spots';

function assetPath(source: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return source.startsWith(`${base}/`) ? source.slice(base.length + 1) : source.replace(/^\//, '');
}

describe('local assets', () => {
  it('has narration, scene backgrounds and object images for every spot', () => {
    for (const spot of knowledgeSpots) {
      expect(existsSync(resolve('public', assetPath(spot.narration.src))), spot.narration.src).toBe(true);
      if (spot.scene.background) {
        expect(existsSync(resolve('public', assetPath(spot.scene.background.src))), spot.scene.background.src).toBe(
          true,
        );
        if (spot.scene.successBackground) {
          expect(
            existsSync(resolve('public', assetPath(spot.scene.successBackground.src))),
            spot.scene.successBackground.src,
          ).toBe(true);
        }
      }
      if (spot.interaction.object.imageSrc) {
        expect(
          existsSync(resolve('public', assetPath(spot.interaction.object.imageSrc))),
          spot.interaction.object.imageSrc,
        ).toBe(true);
      }
    }
  });

  it('ships a photographic object cutout for every animal card', () => {
    const animals = knowledgeSpots.filter((spot) => spot.section === 'earth' && spot.id !== 'earth-rotation');
    expect(animals).toHaveLength(18);
    for (const spot of animals) {
      expect(spot.interaction.object.imageSrc).toMatch(/\/cutouts\//);
      expect(
        existsSync(resolve('public', assetPath(spot.interaction.object.imageSrc!))),
        spot.interaction.object.imageSrc,
      ).toBe(true);
    }
  });

  it('ships the 3d cosmos textures', () => {
    expect(existsSync(resolve('public/textures/earth-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/moon-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/moon-albedo-1k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-night-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/sun-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-day-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-lights-2k.png'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-clouds-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-normal-2k.jpg'))).toBe(true);
  });

  it('ships pwa icons', () => {
    expect(existsSync(resolve('public/icons/icon-192.png'))).toBe(true);
    expect(existsSync(resolve('public/icons/icon-512.png'))).toBe(true);
  });
});

describe('Earth science layer assets', () => {
  it('ships local cloud and science layer data', () => {
    expect(existsSync(resolve('public/earth/science-layers.json'))).toBe(true);
    expect(existsSync(resolve('public/earth/city-lights.json'))).toBe(true);
    expect(existsSync(resolve('public/earth/gfs-wind-snapshot.json'))).toBe(true);
    expect(existsSync(resolve('public/earth/ocean-currents.json'))).toBe(true);
    expect(existsSync(resolve('public/earth/visual-wind-field.json'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-day-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-lights-2k.png'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-clouds-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-normal-2k.jpg'))).toBe(true);
    expect(existsSync(resolve('public/textures/earth-specular-2k.jpg'))).toBe(true);
  });
});
