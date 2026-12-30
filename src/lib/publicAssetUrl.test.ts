import { describe, expect, it } from 'vitest';
import { joinPublicAssetUrl } from './publicAssetUrl';

describe('publicAssetUrl', () => {
  it('keeps root-hosted assets compatible with local previews', () => {
    expect(joinPublicAssetUrl('/', '/textures/earth.jpg')).toBe('/textures/earth.jpg');
    expect(joinPublicAssetUrl('/', 'earth/science.json')).toBe('/earth/science.json');
  });

  it('prefixes project-page assets for GitHub Pages', () => {
    expect(joinPublicAssetUrl('/qiuqiu-earth/', '/textures/earth.jpg')).toBe('/qiuqiu-earth/textures/earth.jpg');
    expect(joinPublicAssetUrl('/qiuqiu-earth', 'earth/science.json')).toBe('/qiuqiu-earth/earth/science.json');
  });

  it('leaves external, data, and blob URLs unchanged', () => {
    expect(joinPublicAssetUrl('/qiuqiu-earth/', 'https://example.com/earth.jpg')).toBe('https://example.com/earth.jpg');
    expect(joinPublicAssetUrl('/qiuqiu-earth/', 'data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(joinPublicAssetUrl('/qiuqiu-earth/', 'blob:https://example.com/id')).toBe('blob:https://example.com/id');
  });
});
