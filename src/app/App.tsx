import { BookOpen, Settings2, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SkyOrrery, type CosmicBody } from '../components/cosmos/SkyOrrery';
import { EarthGlobe } from '../components/globe/EarthGlobe';
import { EarthLayerDock } from '../components/globe/EarthLayerDock';
import { useEarthLayerState } from '../components/globe/useEarthLayerState';
import { GuideOverlay } from '../components/guide/GuideOverlay';
import { KnowledgePanel } from '../components/knowledge/KnowledgePanel';
import { ParentGate } from '../components/parent/ParentGate';
import { EarthExperimentScene } from '../components/scenes/EarthExperimentScene';
import { PhotoDioramaScene } from '../components/scenes/PhotoDioramaScene';
import { StampBook } from '../components/stamps/StampBook';
import { IconButton } from '../components/ui/IconButton';
import type { CountryDatum } from '../content/countries';
import { earthSpots, knowledgeSpots } from '../content/spots';
import type { KnowledgeSpot } from '../content/schema';

type ThemeIconName = 'life' | 'earth-science' | 'natural-history' | 'astronomy';
import {
  clearProgress,
  completeGuide,
  defaultProgress,
  getProgressStorage,
  loadProgress,
  markDiscovered,
  saveProgress,
} from '../lib/progress';

type ThemeIconProps = {
  theme: ThemeIconName;
  size?: number;
};

function ThemeIcon({ theme, size = 26 }: ThemeIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  if (theme === 'life') {
    return (
      <svg {...common}>
        <ellipse cx="8.4" cy="8.6" rx="2.4" ry="3.1" transform="rotate(-18 8.4 8.6)" />
        <ellipse cx="15.6" cy="8.6" rx="2.4" ry="3.1" transform="rotate(18 15.6 8.6)" />
        <ellipse cx="5.5" cy="13.2" rx="2" ry="2.7" transform="rotate(-32 5.5 13.2)" />
        <ellipse cx="18.5" cy="13.2" rx="2" ry="2.7" transform="rotate(32 18.5 13.2)" />
        <path d="M12 12.2c-3.2 0-6.2 2.1-6.2 5.1 0 2.1 1.5 3.5 3.6 3.5 1.1 0 1.8-.6 2.6-.6s1.5.6 2.6.6c2.1 0 3.6-1.4 3.6-3.5 0-3-3-5.1-6.2-5.1Z" />
      </svg>
    );
  }

  if (theme === 'earth-science') {
    return (
      <svg {...common}>
        <path d="M20.2 4.6C14.9 3.8 9.5 5.2 5.4 8.5c-3.6 2.9-3.2 7.3-.5 9.7 3.1 2.8 8.7 2.1 11.5-.5 3-2.8 3.5-7.8 3.8-13.1Z" />
        <path d="M5.8 18.2C9 12.5 13 8.7 18.8 5.9" />
      </svg>
    );
  }

  if (theme === 'natural-history') {
    return (
      <svg {...common}>
        <path d="M7.3 3.6c2.7-1.5 5.7.3 6.2 3 .2 1.1-.1 2.1-.6 3l4.7 8.2c.8 1.4.2 3.1-1.3 3.8-1.4.6-2.9 0-3.6-1.3l-4.6-8.1c-1.1.1-2.3-.2-3.2-.8-2.2-1.5-2.3-5.2.5-7.2.7-.5 1.3-.8 1.9-.6Z" />
        <path d="M8.9 6.7 15 18.1" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M4.8 12a7.2 7.2 0 1 0 14.4 0A7.2 7.2 0 1 0 4.8 12Z" />
      <path d="M12 4.8c2.1 1.7 3.2 4.1 3.2 7.2S14.1 17.5 12 19.2M12 4.8C9.9 6.5 8.8 8.9 8.8 12s1.1 5.5 3.2 7.2" />
      <circle cx="17.7" cy="6.3" r="2.1" />
    </svg>
  );
}

type AppView = 'cosmos' | 'earth';
type SceneOutcome = 'challenge' | 'complete' | 'review';

export function App() {
  const [view, setView] = useState<AppView>('cosmos');
  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);
  const [sceneOutcome, setSceneOutcome] = useState<SceneOutcome>('challenge');
  const [objectPicked, setObjectPicked] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [progress, setProgress] = useState(() => loadProgress());
  const [stampToast, setStampToast] = useState<string | null>(null);
  const [stampBookOpen, setStampBookOpen] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [guideSpotId, setGuideSpotId] = useState<string | null>(null);
  const [earthTransition, setEarthTransition] = useState(false);
  const { layers: earthLayers, toggleLayer: toggleEarthLayer } = useEarthLayerState();
  const parentHoldTimer = useRef<number | null>(null);
  const earthTransitionTimer = useRef<number | null>(null);

  const activeSpot = useMemo(
    () => knowledgeSpots.find((spot) => spot.id === activeSpotId) ?? null,
    [activeSpotId],
  );

  const activeCosmicBody = useMemo<CosmicBody | null>(() => {
    if (activeSpot?.id === 'sun') return 'sun';
    if (activeSpot?.id === 'moon') return 'moon';
    return null;
  }, [activeSpot]);

  const guideFocusSpot = useMemo(
    () => knowledgeSpots.find((spot) => spot.id === guideSpotId) ?? null,
    [guideSpotId],
  );

  const shellClass =
    view === 'cosmos'
      ? activeSpot
        ? 'explorer-shell--cosmos-detail'
        : 'explorer-shell--cosmos'
      : activeSpot
        ? 'explorer-shell--earth explorer-shell--detail'
        : 'explorer-shell--earth';

  useEffect(() => {
    if (!stampToast) return;
    const timer = window.setTimeout(() => setStampToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [stampToast]);

  useEffect(
    () => () => {
      if (parentHoldTimer.current !== null) window.clearTimeout(parentHoldTimer.current);
      if (earthTransitionTimer.current !== null) window.clearTimeout(earthTransitionTimer.current);
    },
    [],
  );

  const completeSpot = (id: string) => {
    const spot = knowledgeSpots.find((item) => item.id === id);
    if (!spot) return;
    setProgress((current) => {
      let next = markDiscovered(current, id);
      if (guideSpotId === id) next = completeGuide(next);
      saveProgress(getProgressStorage(), next);
      return next;
    });
    if (guideSpotId === id) setGuideSpotId(null);
    setStampToast(`找到${spot.stamp.label}，收进印章册啦！`);
  };

  const openSpot = (spot: KnowledgeSpot) => {
    setActiveSpotId(spot.id);
    setObjectPicked(false);
    setSceneOutcome(progress.discoveredIds.includes(spot.id) ? 'review' : 'challenge');
  };

  const completeScene = () => {
    if (!activeSpot) return;
    completeSpot(activeSpot.id);
    setSceneOutcome('complete');
    setObjectPicked(false);
  };

  const closeKnowledgeCard = () => {
    setActiveSpotId(null);
    setObjectPicked(false);
    setSceneOutcome('challenge');
  };

  const replayScene = () => {
    setObjectPicked(false);
    setSceneOutcome('challenge');
  };

  const enterEarth = () => {
    if (earthTransition) return;
    setActiveSpotId(null);
    setEarthTransition(true);
    earthTransitionTimer.current = window.setTimeout(() => {
      setView('earth');
      setEarthTransition(false);
      earthTransitionTimer.current = null;
    }, 560);
  };

  const handleCosmicBody = (body: CosmicBody) => {
    if (body === 'earth') {
      enterEarth();
      return;
    }
    const spot = knowledgeSpots.find((item) => item.id === body);
    if (spot) openSpot(spot);
  };

  const returnToCosmos = () => {
    setActiveSpotId(null);
    setGuideSpotId(null);
    setObjectPicked(false);
    setSceneOutcome('challenge');
    setView('cosmos');
  };

  const enterCountry = (country: CountryDatum) => {
    setStampToast(`${country.name}内容正在准备中`);
  };

  const startGuide = () => {
    setView('earth');
    setActiveSpotId(null);
    setGuideSpotId('african-elephant');
  };

  const skipGuide = () => {
    setProgress((current) => {
      const next = completeGuide(current);
      saveProgress(getProgressStorage(), next);
      return next;
    });
    setGuideSpotId(null);
  };

  const cancelParentHold = () => {
    if (parentHoldTimer.current !== null) {
      window.clearTimeout(parentHoldTimer.current);
      parentHoldTimer.current = null;
    }
  };

  const startParentHold = () => {
    cancelParentHold();
    parentHoldTimer.current = window.setTimeout(() => {
      setParentOpen(true);
      parentHoldTimer.current = null;
    }, 2000);
  };

  const clearAllProgress = () => {
    clearProgress(getProgressStorage());
    setProgress(defaultProgress());
    setGuideSpotId(null);
    setActiveSpotId(null);
    setObjectPicked(false);
    setSceneOutcome('challenge');
    setView('cosmos');
    setStampToast('探索进度已清除');
  };

  return (
    <main className={`explorer-shell ${shellClass}`.trim()}>
      <header className="explorer-header">
        <div className="brand-lockup brand-lockup--compact">
          <span className="brand-kicker">亲子探索</span>
          <h1 className="brand-title">地球转转</h1>
        </div>

        <div className="header-actions">
          <IconButton
            label={soundOn ? '关闭声音' : '打开声音'}
            visualLabel={soundOn ? '声音' : '静音'}
            onClick={() => setSoundOn((value) => !value)}
          >
            {soundOn ? <Volume2 size={23} strokeWidth={1.75} /> : <VolumeX size={23} strokeWidth={1.75} />}
          </IconButton>
          <IconButton
            label="打开印章册"
            visualLabel={`印章 ${progress.discoveredIds.length}/${knowledgeSpots.length}`}
            onClick={() => setStampBookOpen(true)}
          >
            <BookOpen size={23} strokeWidth={1.75} />
          </IconButton>
          <IconButton
            label="长按进入家长设置"
            visualLabel="家长"
            aria-description="长按两秒进入家长设置"
            onPointerDown={startParentHold}
            onPointerUp={cancelParentHold}
            onPointerLeave={cancelParentHold}
            onPointerCancel={cancelParentHold}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') startParentHold();
            }}
            onKeyUp={cancelParentHold}
            onContextMenu={(event) => event.preventDefault()}
          >
            <Settings2 size={23} strokeWidth={1.75} />
          </IconButton>
        </div>
      </header>

      <section
        className={`globe-stage ${view === 'earth' && activeSpot && !activeSpot.scene.background ? 'globe-stage--dimmed' : ''}`.trim()}
        aria-label={view === 'cosmos' ? '太阳—地球—月球探索区' : '可转动的地球探索区'}
      >
        {view === 'cosmos' ? (
          <SkyOrrery
            onSelectBody={handleCosmicBody}
            activeBody={activeCosmicBody}
            challengeBody={sceneOutcome === 'challenge' ? activeCosmicBody : null}
            objectPicked={objectPicked}
            onSceneTargetClick={completeScene}
          />
        ) : activeSpot?.scene.kind === 'photo-diorama' ? (
          <PhotoDioramaScene
            spot={activeSpot}
            picked={objectPicked}
            completed={sceneOutcome !== 'challenge'}
            onTargetClick={completeScene}
          />
        ) : activeSpot?.scene.kind === 'earth-experiment' ? (
          <EarthExperimentScene
            spot={activeSpot}
            picked={objectPicked}
            completed={sceneOutcome !== 'challenge'}
            onTargetClick={completeScene}
          />
        ) : (
          <>
            <div className="globe-stage__halo" aria-hidden="true" />
            <div className="globe-stage__label">
              <span className="globe-stage__eyebrow">现在探索</span>
              <strong>地球生物</strong>
            </div>
            <EarthGlobe
              spots={earthSpots}
              onSelectSpot={openSpot}
              onEnterCountry={enterCountry}
              focusSpot={activeSpot ?? (guideSpotId ? guideFocusSpot : null)}
              autoRotate={!activeSpot && !guideSpotId}
              soundOn={soundOn}
              layers={earthLayers}
              guideSpotId={guideSpotId}
              activeSpotId={activeSpotId}
            />
            {!activeSpot && !guideSpotId ? (
              <EarthLayerDock layers={earthLayers} onToggle={toggleEarthLayer} />
            ) : null}
          </>
        )}
      </section>

      {view === 'earth' ? (
        <nav className="theme-dock" aria-label="地球探索主题">
          <button
            type="button"
            className="theme-dock__item theme-dock__item--portal"
            aria-label="返回太阳—地球—月球"
            onClick={returnToCosmos}
          >
            <ThemeIcon theme="astronomy" />
            <span>宇宙</span>
          </button>
        </nav>
      ) : null}

      {activeSpot ? (
        <KnowledgePanel
          key={activeSpot.id}
          spot={activeSpot}
          soundOn={soundOn}
          isCompleted={progress.discoveredIds.includes(activeSpot.id)}
          sceneCompleted={sceneOutcome !== 'challenge'}
          reviewMode={sceneOutcome === 'review'}
          objectPicked={objectPicked}
          onPickedChange={setObjectPicked}
          onReplay={replayScene}
          onClose={closeKnowledgeCard}
          onComplete={completeScene}
          className={view === 'cosmos' ? 'knowledge-panel--sky knowledge-panel--cosmos' : ''}
        />
      ) : null}

      {earthTransition ? (
        <div className="earth-portal-transition" role="status" aria-live="polite">
          <div className="earth-portal-transition__globe">
            <img src="/icons/icon.svg" alt="" />
          </div>
          <strong>正在进入地球家园</strong>
        </div>
      ) : null}

      {!progress.guideCompleted && !activeSpot ? (
        <GuideOverlay
          mode={guideSpotId ? 'search' : 'intro'}
          onFindElephant={startGuide}
          onSkip={skipGuide}
        />
      ) : null}

      <StampBook
        open={stampBookOpen}
        onOpenChange={setStampBookOpen}
        discoveredIds={progress.discoveredIds}
      />

      <ParentGate
        open={parentOpen}
        onOpenChange={setParentOpen}
        soundOn={soundOn}
        onSoundChange={setSoundOn}
        onClearProgress={clearAllProgress}
      />

      {stampToast ? (
        <div className="stamp-toast" role="status" aria-live="polite">
          {stampToast}
        </div>
      ) : null}
    </main>
  );
}
