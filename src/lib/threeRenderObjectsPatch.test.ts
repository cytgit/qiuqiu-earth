import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('three-render-objects Line2 patch', () => {
  it('applies lineHoverPrecision to fat-line raycasting', () => {
    const patch = readFileSync(resolve('patches/three-render-objects@1.46.0.patch'), 'utf8');
    const packageJson = JSON.parse(readFileSync(resolve('package.json'), 'utf8')) as {
      pnpm?: { patchedDependencies?: Record<string, string> };
    };

    expect(packageJson.pnpm?.patchedDependencies?.['three-render-objects@1.46.0']).toBe(
      'patches/three-render-objects@1.46.0.patch',
    );
    expect(patch).toContain('raycaster.params.Line2 = { threshold: state.lineHoverPrecision };');
  });
});
