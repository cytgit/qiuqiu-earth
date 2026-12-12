import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { KnowledgeSpot } from './schema';
import { parseKnowledgeSpots } from './spots';

function assertAsset(source: string, label: string) {
  if (!source.startsWith('/')) {
    throw new Error(`${label} must use a root-relative public path: ${source}`);
  }
  const relativePath = source.replace(/^\//, '');
  if (!existsSync(resolve('public', relativePath))) {
    throw new Error(`${label} asset is missing: ${source}`);
  }
}

export function validateContent(input: unknown): KnowledgeSpot[] {
  const spots = parseKnowledgeSpots(input);
  for (const spot of spots) {
    assertAsset(spot.illustration.src, spot.id);
    assertAsset(spot.narration.src, spot.id);
    if (!spot.narration.transcript.trim()) {
      throw new Error(`${spot.id} is missing a narration transcript`);
    }
    if (!spot.sources.length) {
      throw new Error(`${spot.id} is missing a source`);
    }
  }
  return spots;
}
