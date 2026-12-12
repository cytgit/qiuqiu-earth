export type NarrationResult = {
  status: 'played' | 'failed';
  showTranscript: boolean;
};

export type NarrationPlayer = (src: string) => Promise<void>;

async function browserPlayer(src: string): Promise<void> {
  const audio = new Audio(src);
  audio.preload = 'metadata';
  await audio.play();
}

export async function playNarration(
  src: string,
  player: NarrationPlayer = browserPlayer,
): Promise<NarrationResult> {
  try {
    await player(src);
    return { status: 'played', showTranscript: false };
  } catch {
    return { status: 'failed', showTranscript: true };
  }
}
