import { describe, expect, it } from 'vitest';
import { supportsWebGL } from './webgl';

describe('supportsWebGL', () => {
  it('returns false when canvas context is unavailable', () => {
    const canvas = document.createElement('canvas');
    canvas.getContext = () => null;
    expect(supportsWebGL(() => canvas)).toBe(false);
  });

  it('returns true when a webgl context exists', () => {
    const canvas = document.createElement('canvas');
    canvas.getContext = ((contextId: string) =>
      contextId.startsWith('webgl') ? ({} as WebGLRenderingContext) : null) as typeof canvas.getContext;
    expect(supportsWebGL(() => canvas)).toBe(true);
  });
});
