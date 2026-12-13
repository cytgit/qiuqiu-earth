import { describe, expect, it } from 'vitest';
import { knowledgeSpots } from './spots';
import { validateContent } from './validate-content';

describe('validateContent', () => {
  it('accepts all shipped content and assets', () => {
    expect(validateContent(knowledgeSpots)).toHaveLength(21);
  });

  it('rejects a spot without a transcript', () => {
    expect(() =>
      validateContent(
        knowledgeSpots.map((spot) =>
          spot.id === 'african-elephant'
            ? { ...spot, narration: { ...spot.narration, transcript: '' } }
            : spot,
        ),
      ),
    ).toThrow();
  });

  it('rejects missing asset files', () => {
    expect(() =>
      validateContent(
        knowledgeSpots.map((spot) =>
          spot.id === 'african-elephant'
            ? { ...spot, scene: { ...spot.scene, background: { src: '/scenes/missing.jpg', alt: 'missing' } } }
            : spot,
        ),
      ),
    ).toThrow(/missing/);
  });
});
