import { describe, expect, it } from 'vitest';
import { knowledgeSpots, parseKnowledgeSpots } from './spots';
import { themeOrder } from './schema';

describe('knowledge spots', () => {
  it('contains 12 valid spots, three per theme', () => {
    const parsed = parseKnowledgeSpots(knowledgeSpots);
    expect(parsed).toHaveLength(12);
    expect(new Set(parsed.map((spot) => spot.theme))).toEqual(new Set(themeOrder));
    const expectedCounts = { life: 3, 'earth-science': 4, 'natural-history': 3, astronomy: 2 } as const;
    for (const theme of themeOrder) {
      expect(parsed.filter((spot) => spot.theme === theme)).toHaveLength(expectedCounts[theme]);
    }
  });

  it('keeps astronomy locations optional', () => {
    expect(
      parseKnowledgeSpots(knowledgeSpots)
        .filter((spot) => spot.theme === 'astronomy')
        .every((spot) => spot.location === null),
    ).toBe(true);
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
