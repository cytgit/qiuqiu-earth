import { BookOpen, Info, Minimize2, Settings2, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SkyOrrery, type CosmicBody } from '../components/cosmos/SkyOrrery';
import { EarthGlobe } from '../components/globe/EarthGlobe';
import { EarthLayerDock } from '../components/globe/EarthLayerDock';
import { useEarthLayerState } from '../components/globe/useEarthLayerState';
import type { EarthScienceAttribution } from '../components/globe/earthScience';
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

import {
  clearProgress,
  completeGuide,
  defaultProgress,
  getProgressStorage,
  loadProgress,
  markDiscovered,
  saveProgress,
} from '../lib/progress';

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
  const [cosmosReturnActive, setCosmosReturnActive] = useState(false);
  const [scienceAttributions, setScienceAttributions] = useState<EarthScienceAttribution[]>([]);
  const { layers: earthLayers, toggleLayer: toggleEarthLayer } = useEarthLayerState();
  const parentHoldTimer = useRef<number | null>(null);

  const activeSpot = useMemo(() => knowledgeSpots.find((spot) => spot.id === activeSpotId) ?? null, [activeSpotId]);

  const activeCosmicBody = useMemo<CosmicBody | null>(() => {
    if (activeSpot?.id === 'sun') return 'sun';
    if (activeSpot?.id === 'moon') return 'moon';
    return null;
  }, [activeSpot]);
  const cosmicChallengeActive = sceneOutcome === 'challenge' && activeCosmicBody !== null;

  const guideFocusSpot = useMemo(() => knowledgeSpots.find((spot) => spot.id === guideSpotId) ?? null, [guideSpotId]);

  const shellClass =
    view === 'cosmos'
      ? activeSpot
        ? 'explorer-shell--cosmos-detail'
        : 'explorer-shell--cosmos'
      : activeSpot
        ? 'explorer-shell--earth explorer-shell--detail'
        : `explorer-shell--earth${cosmosReturnActive ? ' explorer-shell--earth-returning' : ''}`;

  useEffect(() => {
    if (!stampToast) return;
    const timer = window.setTimeout(() => setStampToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [stampToast]);

  useEffect(
    () => () => {
      if (parentHoldTimer.current !== null) window.clearTimeout(parentHoldTimer.current);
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
    setCosmosReturnActive(false);
    setActiveSpotId(null);
    setView('earth');
  };

  const handleCosmicBody = (body: CosmicBody) => {
    if (body === 'earth') {
      if (cosmicChallengeActive) return;
      enterEarth();
      return;
    }
    const spot = knowledgeSpots.find((item) => item.id === body);
    if (spot) openSpot(spot);
  };

  const returnToCosmos = () => {
    setCosmosReturnActive(false);
    setActiveSpotId(null);
    setGuideSpotId(null);
    setObjectPicked(false);
    setSceneOutcome('challenge');
    setView('cosmos');
  };

  const requestEarthReturn = () => {
    if (view !== 'earth' || cosmosReturnActive || activeSpot || guideSpotId || stampBookOpen || parentOpen) return;
    setCosmosReturnActive(true);
  };

  const completeEarthReturn = () => {
    returnToCosmos();
  };

  const enterCountry = (country: CountryDatum) => {
    setStampToast(`${country.name}内容正在准备中`);
  };

  const startGuide = () => {
    setCosmosReturnActive(false);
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
    setCosmosReturnActive(false);
    setView('cosmos');
    setStampToast('探索进度已清除');
  };

  useEffect(() => {
    if (view !== 'earth' || cosmosReturnActive || activeSpot || guideSpotId || stampBookOpen || parentOpen) return;
    if (!progress.guideCompleted) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setCosmosReturnActive(true);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSpot, cosmosReturnActive, guideSpotId, parentOpen, progress.guideCompleted, stampBookOpen, view]);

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
        <div
          className={`globe-stage__cosmos ${view === 'cosmos' ? 'is-active' : 'is-hidden'}`}
          aria-hidden={view !== 'cosmos'}
        >
          <SkyOrrery
            isActive={view === 'cosmos'}
            onSelectBody={handleCosmicBody}
            activeBody={activeCosmicBody}
            challengeBody={cosmicChallengeActive ? activeCosmicBody : null}
            objectPicked={objectPicked}
            onSceneTargetClick={completeScene}
          />
        </div>

        {view === 'earth' ? (
          activeSpot?.scene.kind === 'photo-diorama' ? (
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
                cosmosReturnActive={cosmosReturnActive}
                onCosmosReturnRequest={requestEarthReturn}
                onCosmosReturnComplete={completeEarthReturn}
                onScienceAttributionsChange={setScienceAttributions}
              />
            </>
          )
        ) : null}
      </section>

      {view === 'earth' ? (
        <div className="earth-bottom-stack" data-testid="earth-bottom-stack">
          <button
            type="button"
            className={`earth-return-hint ${cosmosReturnActive ? 'is-active' : ''}`.trim()}
            onClick={requestEarthReturn}
            disabled={cosmosReturnActive || Boolean(activeSpot) || Boolean(guideSpotId) || stampBookOpen || parentOpen}
            aria-live="polite"
            aria-busy={cosmosReturnActive}
            data-testid="earth-return-hint"
          >
            <Minimize2 size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{cosmosReturnActive ? '正在返回日地月' : '缩小地球返回日地月'}</span>
          </button>
          {scienceAttributions.length ? (
            <details className="earth-science-sources earth-science-sources--dock">
              <summary data-testid="earth-science-sources-toggle">
                <Info size={12} strokeWidth={1.75} aria-hidden="true" />
                <span>数据来源</span>
              </summary>
              <div className="earth-science-sources__panel" role="region" aria-label="科学数据来源">
                {scienceAttributions.map((attribution) => (
                  <div className="earth-science-sources__item" key={attribution.id}>
                    <span>{attribution.text}</span>
                    {attribution.link ? (
                      <a href={attribution.link.url} target="_blank" rel="noreferrer">
                        {attribution.link.label}
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            </details>
          ) : null}
          {!activeSpot && !guideSpotId ? <EarthLayerDock layers={earthLayers} onToggle={toggleEarthLayer} /> : null}
        </div>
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

      {!progress.guideCompleted && !activeSpot ? (
        <GuideOverlay mode={guideSpotId ? 'search' : 'intro'} onFindElephant={startGuide} onSkip={skipGuide} />
      ) : null}

      <StampBook open={stampBookOpen} onOpenChange={setStampBookOpen} discoveredIds={progress.discoveredIds} />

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
