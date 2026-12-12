import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SkyOrrery } from './SkyOrrery';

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
});
