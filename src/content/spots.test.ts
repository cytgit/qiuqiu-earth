import { describe, expect, it } from 'vitest';
import { earthSpots, knowledgeSpots, parseKnowledgeSpots, skySpots } from './spots';

const animalIds = [
  'african-elephant',
  'lion',
  'giraffe',
  'giant-panda',
  'bengal-tiger',
  'orangutan',
  'kangaroo',
  'koala',
  'polar-bear',
  'emperor-penguin',
  'jaguar',
  'bald-eagle',
  'blue-whale',
  'bottlenose-dolphin',
  'whale-shark',
  'green-sea-turtle',
  'giant-pacific-octopus',
  'clownfish',
];

const removedIds = ['volcano', 'rainforest', 'ocean', 'dinosaur', 'early-human', 'ancient-ocean-life'];

describe('knowledge spots', () => {
  it('contains 18 animals, earth rotation, moon and sun', () => {
    const parsed = parseKnowledgeSpots(knowledgeSpots);
    expect(parsed).toHaveLength(21);
    expect(earthSpots).toHaveLength(19);
    expect(skySpots).toHaveLength(2);
    expect(animalIds.every((id) => parsed.some((spot) => spot.id === id))).toBe(true);
    expect(parsed.some((spot) => spot.id === 'earth-rotation')).toBe(true);
    expect(removedIds.every((id) => parsed.every((spot) => spot.id !== id))).toBe(true);
  });

  it('gives every animal a real scene and a same-shape puzzle target', () => {
    for (const id of animalIds) {
      const spot = knowledgeSpots.find((candidate) => candidate.id === id);
      expect(spot?.scene.kind).toBe('photo-diorama');
      expect(spot?.scene.background?.src).toMatch(/^\/scenes\//);
      expect(spot?.interaction.target.shape).toBeTruthy();
      expect(spot?.interaction.target.shape).toBe(spot?.interaction.object.shape);
    }
  });

  it('keeps astronomy locations optional and uses 3D targets', () => {
    expect(skySpots.every((spot) => spot.location === null)).toBe(true);
    expect(skySpots.every((spot) => spot.scene.kind === 'celestial')).toBe(true);
    expect(knowledgeSpots.find((spot) => spot.id === 'earth-rotation')?.scene.kind).toBe('earth-experiment');
  });

  it('rejects duplicate ids', () => {
    expect(() => parseKnowledgeSpots([knowledgeSpots[0], knowledgeSpots[0]])).toThrow(/duplicate/i);
  });

  it('requires every interaction to be direct manipulation', () => {
    for (const spot of knowledgeSpots) {
      expect(spot.interaction.type).toBe('drag-to-target');
      expect(spot.interaction.object.label).not.toBe(spot.interaction.target.label);
      expect(spot.interaction.object.icon).toBeTruthy();
      expect(spot.interaction).not.toHaveProperty('options');
    }
  });

  it('requires a transcript', () => {
    expect(() =>
      parseKnowledgeSpots([
        {
          ...knowledgeSpots[0],
          narration: { ...knowledgeSpots[0].narration, transcript: '' },
        },
      ]),
    ).toThrow();
  });
});
