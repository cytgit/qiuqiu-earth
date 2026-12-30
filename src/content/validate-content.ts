import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { KnowledgeSpot } from './schema';
import { parseKnowledgeSpots } from './spots';

function assertAsset(source: string, label: string) {
  if (!source.startsWith('/')) {
    throw new Error(`${label} must use a root-relative public path: ${source}`);
  }
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const relativePath = source.startsWith(`${base}/`) ? source.slice(base.length + 1) : source.replace(/^\//, '');
  if (!existsSync(resolve('public', relativePath))) {
    throw new Error(`${label} asset is missing: ${source}`);
  }
}

export function validateContent(input: unknown): KnowledgeSpot[] {
  const spots = parseKnowledgeSpots(input);
  for (const spot of spots) {
    if (spot.scene.background) assertAsset(spot.scene.background.src, spot.id);
    if (spot.interaction.object.imageSrc) assertAsset(spot.interaction.object.imageSrc, spot.id);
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
