import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { countries, type CountryDatum } from '../../content/countries';
import { EarthGlobe } from './EarthGlobe';

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});

describe('EarthGlobe country selection', () => {
  it('selects a country, exposes its highlight and keeps the country entry action', () => {
    const onEnterCountry = vi.fn<(country: CountryDatum) => void>();

    render(
      <EarthGlobe
        spots={[]}
        onSelectSpot={() => undefined}
        onEnterCountry={onEnterCountry}
        focusSpot={null}
        autoRotate={false}
        soundOn={false}
      />,
    );

    const china = screen.getByRole('button', { name: '选择国家：中国' });
    fireEvent.click(china);

    expect(china).toHaveAttribute('aria-pressed', 'true');
    expect(china).toHaveClass('is-selected');
    expect(screen.getByTestId('selected-country')).toHaveTextContent('中国');

    fireEvent.click(screen.getByRole('button', { name: '进入中国' }));
    expect(onEnterCountry).toHaveBeenCalledOnce();
    expect(onEnterCountry.mock.calls[0][0].name).toBe('中国');
  });

  it('supports keyboard selection from the non-WebGL country map', () => {
    render(
      <EarthGlobe
        spots={[]}
        onSelectSpot={() => undefined}
        onEnterCountry={() => undefined}
        focusSpot={null}
        autoRotate={false}
        soundOn={false}
      />,
    );

    const japan = screen.getByRole('button', { name: '选择国家：日本' });
    fireEvent.keyDown(japan, { key: 'Enter' });

    expect(japan).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('selected-country')).toHaveTextContent('日本');
  });

  it('offers an accessible picker containing every country', async () => {
    const onEnterCountry = vi.fn<(country: CountryDatum) => void>();
    render(
      <EarthGlobe
        spots={[]}
        onSelectSpot={() => undefined}
        onEnterCountry={onEnterCountry}
        focusSpot={null}
        autoRotate={false}
        soundOn={false}
      />,
    );

    const picker = screen.getByRole('combobox', { name: '选择国家' });
    expect(picker.querySelectorAll('option')).toHaveLength(countries.length + 1);

    const japan = countries.find((country) => country.atlasName === 'Japan');
    fireEvent.change(picker, { target: { value: japan!.id } });

    await waitFor(() => expect(screen.getByRole('button', { name: '进入日本' })).toHaveFocus());
    expect(screen.getByTestId('selected-country')).toHaveTextContent('日本');
  });

  it('does not expose country selection controls in focused experiment scenes', () => {
    render(
      <EarthGlobe
        spots={[]}
        onSelectSpot={() => undefined}
        focusSpot={null}
        autoRotate={false}
        soundOn={false}
        enableCountrySelection={false}
      />,
    );

    expect(screen.queryByRole('combobox', { name: '选择国家' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /选择国家：/ })).not.toBeInTheDocument();
  });
});
