import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('shows the earth explorer heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: '地球转转' })).toBeInTheDocument();
  });
});
