import { describe, expect, it, vi } from 'vitest';
import { speakCountryName } from './speech';

function createUtterance(name: string) {
  return {
    text: name,
    lang: '',
    rate: 1,
    pitch: 1,
    volume: 1,
    voice: null,
  } as unknown as SpeechSynthesisUtterance;
}

describe('speakCountryName', () => {
  it('speaks a Chinese country name with a Chinese voice', () => {
    const chineseVoice = { lang: 'zh-CN', name: 'Chinese Mainland' } as SpeechSynthesisVoice;
    const speak = vi.fn();
    const cancel = vi.fn();
    const synthesis = {
      cancel,
      getVoices: () => [chineseVoice],
      speak,
    };

    const result = speakCountryName('中国', { synthesis, createUtterance });

    expect(result).toBe('spoken');
    expect(cancel).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledOnce();
    const utterance = speak.mock.calls[0][0] as SpeechSynthesisUtterance;
    expect(utterance.text).toBe('中国');
    expect(utterance.lang).toBe('zh-CN');
    expect(utterance.voice).toBe(chineseVoice);
  });

  it('cancels speech when sound is muted', () => {
    const synthesis = {
      cancel: vi.fn(),
      getVoices: () => [],
      speak: vi.fn(),
    };

    expect(speakCountryName('日本', { enabled: false, synthesis })).toBe('muted');
    expect(synthesis.cancel).toHaveBeenCalledOnce();
    expect(synthesis.speak).not.toHaveBeenCalled();
  });

  it('reports unsupported speech without throwing', () => {
    expect(speakCountryName('法国', { synthesis: null })).toBe('unsupported');
  });

  it('reports asynchronous utterance failures', () => {
    const onFailure = vi.fn();
    const utterance = createUtterance('德国');
    const synthesis = {
      cancel: vi.fn(),
      getVoices: () => [],
      speak: vi.fn(),
    };

    speakCountryName('德国', { synthesis, createUtterance: () => utterance, onFailure });
    utterance.onerror?.(new Event('error') as SpeechSynthesisErrorEvent);

    expect(onFailure).toHaveBeenCalledOnce();
  });
});
