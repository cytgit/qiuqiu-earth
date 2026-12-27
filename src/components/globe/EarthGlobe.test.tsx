import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { CountryDatum } from '../../content/countries';
import {
  EARTH_SURFACE_LAYER_RENDER_ORDER,
  EarthGlobe,
  getEarthWaterSelectionFromPath,
  shouldAutoRotateEarth,
} from './EarthGlobe';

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
  it('renders one atmosphere volume after the cloud layer', () => {
    expect(EARTH_SURFACE_LAYER_RENDER_ORDER).toEqual({
      cloud: 1,
      atmosphere: 2,
    });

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

    const globe = screen.getByTestId('earth-globe');
    expect(globe).toHaveAttribute('data-atmosphere-lighting', 'shared-terminator');
    expect(globe).toHaveAttribute('data-atmosphere-render', 'single-volume');
    expect(globe).toHaveAttribute('data-atmosphere-scattering', 'rayleigh-mie');
    expect(globe).toHaveAttribute('data-atmosphere-sampling', 'adaptive-6-8');
    expect(globe).toHaveAttribute('data-atmosphere-dpr-cap', '1.5');
    expect(globe).toHaveAttribute('data-atmosphere-layer-order', 'cloud-then-atmosphere');
  });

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

  it('does not render the compact country or water picker', () => {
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

    expect(screen.queryByRole('combobox', { name: '选择国家或水体' })).not.toBeInTheDocument();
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
    ).toEqual({ key: 'current:墨西哥湾暖流', name: '墨西哥湾暖流', kind: 'current' });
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
