export type CountrySpeechResult = 'spoken' | 'muted' | 'unsupported';

type SpeechSynthesisLike = Pick<SpeechSynthesis, 'cancel' | 'getVoices' | 'speak'>;

type SpeakCountryNameOptions = {
  enabled?: boolean;
  synthesis?: SpeechSynthesisLike | null;
  createUtterance?: (name: string) => SpeechSynthesisUtterance;
  onFailure?: () => void;
};

function getDefaultSynthesis(): SpeechSynthesisLike | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  return window.speechSynthesis ?? null;
}

function cancelSpeech(synthesis: SpeechSynthesisLike | null) {
  if (!synthesis) return;
  try {
    synthesis.cancel();
  } catch (error) {
    console.warn('Unable to cancel country speech.', error);
  }
}

function selectChineseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return voices.find((voice) => /^zh(-|_)/i.test(voice.lang)) ?? voices.find((voice) => /\bChinese\b/i.test(voice.name));
}

export function stopCountrySpeech(synthesis: SpeechSynthesisLike | null = getDefaultSynthesis()) {
  cancelSpeech(synthesis);
}

export function speakCountryName(
  name: string,
  {
    enabled = true,
    synthesis = getDefaultSynthesis(),
    createUtterance,
    onFailure,
  }: SpeakCountryNameOptions = {},
): CountrySpeechResult {
  if (!enabled) {
    cancelSpeech(synthesis);
    return 'muted';
  }

  if (!synthesis) return 'unsupported';

  const utteranceFactory =
    createUtterance ??
    (typeof SpeechSynthesisUtterance === 'undefined'
      ? undefined
      : (text: string) => new SpeechSynthesisUtterance(text));

  if (!utteranceFactory) return 'unsupported';

  try {
    synthesis.cancel();
    const utterance = utteranceFactory(name);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.86;
    utterance.pitch = 1.03;
    utterance.volume = 1;
    utterance.onerror = () => onFailure?.();

    const chineseVoice = selectChineseVoice(synthesis.getVoices());
    if (chineseVoice) utterance.voice = chineseVoice;

    synthesis.speak(utterance);
    return 'spoken';
  } catch (error) {
    onFailure?.();
    console.warn('Unable to speak the selected country name.', error);
    return 'unsupported';
  }
}
