import { ArrowLeft, Captions, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { KnowledgeSpot } from '../../content/schema';
import { SceneObjectTray } from '../scenes/SceneObjectTray';

type KnowledgePanelProps = {
  spot: KnowledgeSpot;
  soundOn: boolean;
  isCompleted: boolean;
  sceneCompleted: boolean;
  reviewMode: boolean;
  objectPicked: boolean;
  onPickedChange: (picked: boolean) => void;
  onReplay: () => void;
  onClose: () => void;
  onComplete: (id: string) => void;
  className?: string;
};

type AudioStatus = 'idle' | 'playing' | 'paused' | 'failed';

export function KnowledgePanel({
  spot,
  soundOn,
  isCompleted,
  sceneCompleted,
  reviewMode,
  objectPicked,
  onPickedChange,
  onReplay,
  onClose,
  onComplete,
  className = '',
}: KnowledgePanelProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioStatus, setAudioStatus] = useState<AudioStatus>('idle');
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setAudioStatus('idle');
    setShowTranscript(false);
  }, [spot.id]);

  const toggleAudio = async () => {
    if (!soundOn) {
      setShowTranscript(true);
      return;
    }

    const audio = audioRef.current;
    if (!audio) {
      setAudioStatus('failed');
      setShowTranscript(true);
      return;
    }

    if (audioStatus === 'playing') {
      audio.pause();
      setAudioStatus('paused');
      return;
    }

    try {
      if (audio.ended) audio.currentTime = 0;
      await audio.play();
      setAudioStatus('playing');
    } catch {
      setAudioStatus('failed');
      setShowTranscript(true);
    }
  };

  return (
    <aside className={`knowledge-panel ${className}`.trim()} aria-label={`${spot.title}知识卡`}>
      <div className="knowledge-panel__topbar">
        <button type="button" className="knowledge-panel__back" onClick={onClose}>
          <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          回到地球
        </button>
        <span className="knowledge-panel__theme">{spot.section === 'sky' ? '太阳系' : '地球生物'}</span>
      </div>

      <div className="knowledge-panel__heading">
        <div>
          <span className="knowledge-panel__kicker">发现</span>
          <h2>{spot.title}</h2>
        </div>
        {isCompleted ? (
          <span className="knowledge-panel__stamp" aria-label={`已获得${spot.stamp.label}`}>
            <span aria-hidden="true">{spot.stamp.icon === 'paw' ? '印' : '章'}</span>
            {spot.stamp.label}
          </span>
        ) : null}
      </div>

      <div className="narration-box">
        <button
          type="button"
          className="narration-box__play"
          aria-label={audioStatus === 'playing' ? '暂停讲解' : '播放讲解'}
          onClick={toggleAudio}
        >
          {audioStatus === 'playing' ? <Pause size={26} /> : <Play size={26} fill="currentColor" />}
        </button>
        <div className="narration-box__copy">
          <span className="narration-box__eyebrow">
            <Volume2 size={16} strokeWidth={1.75} aria-hidden="true" /> 听一听
          </span>
          <p>{spot.question}</p>
          {audioStatus === 'failed' ? (
            <span className="narration-box__warning">声音没有播放出来，可以看下面的文字。</span>
          ) : null}
        </div>
        <button
          type="button"
          className="narration-box__utility"
          aria-label={showTranscript ? '收起文字稿' : '显示文字稿'}
          aria-pressed={showTranscript}
          onClick={() => setShowTranscript((value) => !value)}
        >
          <Captions size={20} strokeWidth={1.75} />
        </button>
      </div>

      {showTranscript || audioStatus === 'failed' ? (
        <div className="narration-transcript">
          <span className="narration-transcript__label">文字稿</span>
          <p>{spot.narration.transcript}</p>
        </div>
      ) : null}

      <SceneObjectTray
        key={`${spot.id}-${reviewMode ? 'review' : sceneCompleted ? 'complete' : 'challenge'}`}
        spot={spot}
        picked={objectPicked}
        completed={sceneCompleted}
        reviewMode={reviewMode}
        onPickedChange={onPickedChange}
        onComplete={() => onComplete(spot.id)}
        onReplay={onReplay}
      />

      <ul className="fact-list">
        {spot.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>

      <footer className="knowledge-panel__footer">
        <span>内容来源</span>
        {spot.sources.map((source) => (
          <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
            {source.title}
          </a>
        ))}
      </footer>

      <audio
        ref={audioRef}
        src={spot.narration.src}
        preload="metadata"
        onPlay={() => setAudioStatus('playing')}
        onPause={() => setAudioStatus((status) => (status === 'failed' ? status : 'paused'))}
        onEnded={() => setAudioStatus('idle')}
        onError={() => {
          setAudioStatus('failed');
          setShowTranscript(true);
        }}
      />

      <button type="button" className="knowledge-panel__replay" onClick={toggleAudio}>
        <RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />
        再听一次
      </button>
    </aside>
  );
}
