import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { countries, type CountryDatum } from '../../content/countries';
import { EarthGlobe, getEarthWaterSelectionFromPath, shouldAutoRotateEarth } from './EarthGlobe';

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

    const picker = screen.getByRole('combobox', { name: '选择国家或水体' });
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

    expect(screen.queryByRole('combobox', { name: '选择国家或水体' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /选择国家：/ })).not.toBeInTheDocument();
  });

  it('maps river and lake paths to stable water selection keys', () => {
    expect(
      getEarthWaterSelectionFromPath({
        id: 'river-9',
        name: '尼罗河',
        layer: 'rivers',
        points: [[0, 0, 0.008]],
      }),
    ).toEqual({ key: 'river:尼罗河', name: '尼罗河', kind: 'river' });

    expect(
      getEarthWaterSelectionFromPath({
        id: 'lake-0',
        name: '贝加尔湖',
        layer: 'lakes',
        points: [[51, 103, 0.006]],
      }),
    ).toEqual({ key: 'lake:贝加尔湖', name: '贝加尔湖', kind: 'lake' });

    expect(
      getEarthWaterSelectionFromPath({
        id: 'current-0',
        name: '墨西哥湾暖流',
        layer: 'currents',
        points: [[0, 0, 0.01]],
      }),
    ).toBeNull();
  });

  it('pauses automatic rotation while hovering or selecting a water feature', () => {
    const baseState = {
      autoRotate: true,
      hasFocus: false,
      hasSelectedCountry: false,
      hasSelectedWater: false,
      hasHoveredWater: false,
      reducedMotion: false,
    };

    expect(shouldAutoRotateEarth(baseState)).toBe(true);
    expect(shouldAutoRotateEarth({ ...baseState, hasHoveredWater: true })).toBe(false);
    expect(shouldAutoRotateEarth({ ...baseState, hasSelectedWater: true })).toBe(false);
    expect(shouldAutoRotateEarth({ ...baseState, hasSelectedCountry: true })).toBe(false);
    expect(shouldAutoRotateEarth({ ...baseState, reducedMotion: true })).toBe(false);
  });
});
