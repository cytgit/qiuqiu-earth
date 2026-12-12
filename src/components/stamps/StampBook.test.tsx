import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StampBook } from './StampBook';

describe('StampBook', () => {
  it('shows all twelve stamp slots and discovered state', () => {
    render(
      <StampBook
        open
        onOpenChange={vi.fn()}
        discoveredIds={['african-elephant', 'moon']}
      />,
    );
    expect(screen.getAllByTestId(/^stamp-slot-/)).toHaveLength(12);
    expect(screen.getByTestId('stamp-slot-african-elephant')).toHaveAttribute('data-discovered', 'true');
    expect(screen.getByTestId('stamp-slot-moon')).toHaveAttribute('data-discovered', 'true');
  });
});
