import { describe, expect, it } from 'vitest';
import { playNarration } from './audio';

describe('playNarration', () => {
  it('returns failed state and keeps transcript available when audio throws', async () => {
    const result = await playNarration('/missing.m4a', async () => {
      throw new Error('decode failed');
    });
    expect(result).toEqual({ status: 'failed', showTranscript: true });
  });
});
