import { GuideMascot } from '../artwork/GuideMascot';

type GuideOverlayProps = {
  mode: 'intro' | 'search';
  onFindElephant: () => void;
  onSkip: () => void;
};

export function GuideOverlay({ mode, onFindElephant, onSkip }: GuideOverlayProps) {
  const isSearching = mode === 'search';

  return (
    <section className="guide-overlay" role="region" aria-label="第一次探索引导">
      <GuideMascot mood={isSearching ? 'pointing' : 'hello'} className="guide-overlay__mascot" />
      <div className="guide-overlay__bubble">
        <span className="guide-overlay__kicker">{isSearching ? '我在这里等你' : '第一次见面'}</span>
        <p>
          {isSearching
            ? '找到一闪一闪的非洲象光点，点一下它！'
            : '地球转起来啦，帮我找找非洲象吧！'}
        </p>
        <div className="guide-overlay__actions">
          {isSearching ? (
            <button type="button" className="guide-overlay__primary" onClick={onFindElephant}>
              我看到了
            </button>
          ) : (
            <button type="button" className="guide-overlay__primary" onClick={onFindElephant}>
              帮我找非洲象
            </button>
          )}
          <button type="button" className="guide-overlay__skip" onClick={onSkip}>
            跳过引导
          </button>
        </div>
      </div>
    </section>
  );
}
