import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getTidalLockedMoonRotation, SkyOrrery } from './SkyOrrery';

const skyOrrerySource = readFileSync(resolve('src/components/cosmos/SkyOrrery.tsx'), 'utf8');

describe('SkyOrrery', () => {
  it('offers sun, earth and moon in the static fallback', () => {
    render(<SkyOrrery onSelectBody={vi.fn()} />);
    expect(screen.getByRole('region', { name: '太阳—地球—月球场景' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '探索恒星：太阳' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '进入家园：地球' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '探索卫星：月球' })).toBeInTheDocument();
  });

  it('reports the selected body', () => {
    const onSelectBody = vi.fn();
    render(<SkyOrrery onSelectBody={onSelectBody} />);
    fireEvent.click(screen.getByRole('button', { name: '进入家园：地球' }));
    expect(onSelectBody).toHaveBeenCalledWith('earth');
  });

  it('keeps the Moon tidally locked while applying only small libration offsets', () => {
    const start = getTidalLockedMoonRotation(0);
    const later = getTidalLockedMoonRotation(4.2);
    const rightAngle = Math.PI / 2;

    expect(start.y).toBeCloseTo(Math.PI);
    expect(Math.abs(later.y - Math.PI)).toBeLessThanOrEqual((1.5 * Math.PI) / 180);
    expect(Math.abs(later.x)).toBeLessThanOrEqual((0.8 * Math.PI) / 180);
    expect(start.y - rightAngle).toBeGreaterThan(1);
  });

  it('samples cloud luminance instead of the JPEG alpha channel', () => {
    expect(skyOrrerySource).toContain('texture2D(cloudMap, vUv).r');
    expect(skyOrrerySource).not.toContain('cloudSample.a');
  });
});
