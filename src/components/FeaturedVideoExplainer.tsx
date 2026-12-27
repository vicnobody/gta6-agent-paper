import React, { useEffect, useRef, useState } from 'react';
import { Play, ExternalLink, Tv, Clock, Headphones, Sparkles, User, Film, Gauge } from 'lucide-react';
import type {
  MediaItem,
  VideoChapter,
  VideoEditionId,
  VideoExplainerConfig,
  VideoExplainerEdition,
} from '../types/paper';
import { useApp } from '../utils/i18n';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;

function resolvePoster(path?: string): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

function getChapterStartSec(ch: VideoChapter): number {
  if (typeof ch.startSec === 'number' && Number.isFinite(ch.startSec)) {
    return Math.max(0, ch.startSec);
  }
  if (ch.timeLabel) {
    const m = /(\d{1,2}):(\d{2})/.exec(ch.timeLabel);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
  }
  return 0;
}

interface Props {
  config: VideoExplainerConfig;
  mediaMap: Map<string, MediaItem>;
}

export const FeaturedVideoExplainer: React.FC<Props> = ({ config, mediaMap }) => {
  const { t } = useApp();

  const editions: VideoExplainerEdition[] =
    config.editions && config.editions.length > 0
      ? config.editions
      : [
          {
            id: config.defaultEdition || 'deep15m',
            mediaId: config.mediaId,
            tabLabel: config.durationLabel,
            badge: config.formatLabel,
            title: config.title,
            subtitle: config.subtitle,
            durationLabel: config.durationLabel,
            formatLabel: config.formatLabel,
            pendingNote: config.pendingNote,
            chapters: config.chapters,
          },
        ];

  const defaultId: VideoEditionId =
    config.defaultEdition && editions.some((e) => e.id === config.defaultEdition)
      ? config.defaultEdition
      : editions[0].id;

  const [selectedEditionId, setSelectedEditionId] = useState<VideoEditionId>(defaultId);
  const [playing, setPlaying] = useState(false);
  const [posterErr, setPosterErr] = useState(false);
  const [streamFailed, setStreamFailed] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pendingSeekRef = useRef<number | null>(null);

  useEffect(() => {
    if (!editions.some((e) => e.id === selectedEditionId)) {
      setSelectedEditionId(defaultId);
    }
  }, [defaultId, editions, selectedEditionId]);

  const activeEdition = editions.find((e) => e.id === selectedEditionId) ?? editions[0];
  const mediaItem = mediaMap.get(activeEdition.mediaId);

  const resolvedStreamUrl = resolvePoster(mediaItem?.streamUrl);
  const useNativeStream = Boolean(resolvedStreamUrl && !streamFailed);
  const isLiveReady = Boolean(mediaItem && (resolvedStreamUrl || mediaItem.embedUrl));
  const posterUrl = !posterErr
    ? resolvePoster(mediaItem?.fallbackLocalPath) || mediaItem?.imageUrl
    : mediaItem?.imageUrl;

  const handleSelectEdition = (id: VideoEditionId) => {
    if (id === selectedEditionId) return;
    setSelectedEditionId(id);
    setPlaying(false);
    setPosterErr(false);
    setStreamFailed(false);
    setCurrentTimeSec(0);
    pendingSeekRef.current = null;
  };

  const applyPlaybackRate = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handleSeekToChapter = (ch: VideoChapter) => {
    if (!isLiveReady) return;
    const targetSec = getChapterStartSec(ch);
    setCurrentTimeSec(targetSec);

    if (useNativeStream) {
      if (playing && videoRef.current && videoRef.current.readyState >= 1) {
        videoRef.current.currentTime = targetSec;
        videoRef.current.playbackRate = playbackRate;
        videoRef.current.play().catch(() => {});
      } else {
        pendingSeekRef.current = targetSec;
        setPlaying(true);
      }
    } else {
      setPlaying(true);
    }
  };

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el) return;
    el.playbackRate = playbackRate;
    if (pendingSeekRef.current !== null) {
      el.currentTime = pendingSeekRef.current;
      pendingSeekRef.current = null;
    }
    el.play().catch(() => {});
  };

  // Determine currently active chapter index during playback
  let activeChapterIdx = -1;
  if (playing && useNativeStream && activeEdition.chapters.length > 0) {
    activeChapterIdx = 0;
    for (let i = 0; i < activeEdition.chapters.length; i++) {
      if (currentTimeSec >= getChapterStartSec(activeEdition.chapters[i]) - 0.35) {
        activeChapterIdx = i;
      }
    }
  }

  const hasMultipleEditions = editions.length > 1;

  return (
    <section
      className="widget-frame"
      id={config.id || 'sec-video-explainer'}
      style={{ margin: '0 auto 36px', maxWidth: 'var(--rail-max)' }}
      aria-label={activeEdition.title}
    >
      <div className="widget-header" style={{ alignItems: 'flex-start' }}>
        <div className="widget-header-left" style={{ flex: 1, minWidth: 260 }}>
          <div className="widget-eyebrow">
            <Tv size={13} />
            <span>
              {config.eyebrow ||
                t('FEATURED EXPLAINER · 論文精選導讀影片', 'FEATURED EXPLAINER · VIDEO WALKTHROUGH')}
            </span>
          </div>
          <h2 className="widget-title" style={{ fontSize: '1.34rem', marginTop: 2 }}>
            {activeEdition.title}
          </h2>
          <p className="widget-subtitle" style={{ marginTop: 3 }}>
            {activeEdition.subtitle}
          </p>
        </div>

        {/* Edition Switcher Tabs (5-min Plain-Language Default + 15-min Deep Dive) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          {hasMultipleEditions && (
            <div
              className="pill-tabs"
              role="tablist"
              aria-label={t('切換導讀影片版本', 'Switch Explainer Video Edition')}
            >
              {editions.map((ed) => {
                const isAct = ed.id === activeEdition.id;
                return (
                  <button
                    key={ed.id}
                    type="button"
                    role="tab"
                    aria-selected={isAct}
                    className={`pill-tab ${isAct ? 'active' : ''}`}
                    onClick={() => handleSelectEdition(ed.id)}
                    style={{ fontWeight: isAct ? 700 : 600 }}
                  >
                    {ed.id === 'story5m' ? <Film size={13} /> : <Headphones size={13} />}
                    <span>{ed.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', alignItems: 'center', justifyContent: 'flex-end' }}>
            <span className="mono-badge primary">
              <Clock size={12} />
              {mediaItem?.duration_or_dims || activeEdition.durationLabel}
            </span>
            <span className="mono-badge amber">{activeEdition.badge || activeEdition.formatLabel}</span>
            {isLiveReady && mediaItem?.viewUrl && (
              <a
                href={mediaItem.viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-tab"
                style={{ textDecoration: 'none', padding: '4px 10px', fontSize: '0.76rem' }}
              >
                {t('Google Drive 備份開啟', 'Drive Mirror')}
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="widget-body">
        <div className="featured-video-grid">
          {/* Left: 16:9 Cinema Stage */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              className="media-poster-wrap"
              style={{
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-medium)',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              {isLiveReady && playing ? (
                useNativeStream && resolvedStreamUrl ? (
                  <video
                    key={resolvedStreamUrl}
                    ref={videoRef}
                    className="media-iframe"
                    controls
                    playsInline
                    autoPlay
                    preload="metadata"
                    poster={posterUrl}
                    src={resolvedStreamUrl}
                    onLoadedMetadata={handleLoadedMetadata}
                    onTimeUpdate={() => {
                      if (videoRef.current) setCurrentTimeSec(videoRef.current.currentTime);
                    }}
                    onError={() => setStreamFailed(true)}
                    style={{ background: '#05070c', objectFit: 'contain' }}
                  />
                ) : mediaItem?.embedUrl ? (
                  <iframe
                    key={mediaItem.embedUrl}
                    className="media-iframe"
                    src={mediaItem.embedUrl}
                    title={activeEdition.title}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                  />
                ) : null
              ) : isLiveReady ? (
                <>
                  {posterUrl ? (
                    <img
                      src={posterUrl}
                      alt={activeEdition.title}
                      className="media-poster-img"
                      onError={() => setPosterErr(true)}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #78350f 100%)',
                      }}
                    />
                  )}
                  <button
                    type="button"
                    className="media-play-overlay"
                    onClick={() => setPlaying(true)}
                    aria-label={`${t('播放導讀影片', 'Play explainer video')}: ${activeEdition.title}`}
                  >
                    <div className="media-play-circle" style={{ width: 68, height: 68 }}>
                      <Play size={28} fill="#ffffff" style={{ marginLeft: 3 }} />
                    </div>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        letterSpacing: '0.05em',
                        background: 'rgba(10, 14, 22, 0.80)',
                        padding: '5px 13px',
                        borderRadius: '999px',
                      }}
                    >
                      {activeEdition.id === 'story5m'
                        ? t('點擊立即播放 5 分鐘白話實機導讀 (1080p)', 'PLAY 5-MIN PLAIN-LANGUAGE STORY (1080P)')
                        : t('點擊立即播放 15 分鐘技術深度導讀 (1080p)', 'PLAY 15-MIN TECHNICAL DEEP DIVE (1080P)')}
                    </span>
                  </button>
                </>
              ) : (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(135deg, #0f172a 0%, #172554 58%, #451a03 100%)',
                    padding: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '12px',
                    color: '#f8fafc',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '999px',
                      background: 'rgba(251, 191, 36, 0.18)',
                      border: '1px solid rgba(251, 191, 36, 0.5)',
                      color: '#fbbf24',
                    }}
                  >
                    <Sparkles size={13} />
                    {t('1080p 影片渲染上傳中 · 上架後自動啟用播放', '1080P VIDEO RENDERING · AUTO-BINDS ON UPLOAD')}
                  </span>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.22rem', fontWeight: 600, maxWidth: 480, lineHeight: 1.38 }}>
                    {activeEdition.title}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1', maxWidth: 480, lineHeight: 1.58 }}>
                    {activeEdition.pendingNote || config.pendingNote}
                  </div>
                </div>
              )}
            </div>

            {/* Native Playback Speed & Status Bar */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.79rem',
                color: 'var(--ink-secondary)',
                background: 'var(--bg-elevated)',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Gauge size={13} style={{ color: 'var(--accent-primary)' }} />
                {useNativeStream
                  ? t('原生 HTML5 串流（支援即時拖曳、章節跳轉、倍速）', 'Native HTML5 Player (Instant Scrub · Chapter Seek · Speed)')
                  : activeEdition.formatLabel}
              </span>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                {useNativeStream &&
                  PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      className={`pill-tab ${playbackRate === rate ? 'active' : ''}`}
                      style={{ padding: '2px 8px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}
                      onClick={() => applyPlaybackRate(rate)}
                      aria-label={`Playback speed ${rate}x`}
                    >
                      {rate}×
                    </button>
                  ))}
                {playing && (
                  <button
                    type="button"
                    className="pill-tab"
                    style={{ padding: '2px 8px', fontSize: '0.72rem', marginLeft: 4 }}
                    onClick={() => setPlaying(false)}
                  >
                    {t('返回封面', 'Poster')}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Interactive Click-to-Seek Chapter Outline */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', letterSpacing: '0.07em' }}>
                {t(
                  `點擊章節直接跳轉播放 (${activeEdition.chapters.length} CHAPTERS)`,
                  `CLICK CHAPTER TO SEEK (${activeEdition.chapters.length} CHAPTERS)`
                )}
              </span>
            </div>
            <div className="featured-chapters-list">
              {activeEdition.chapters.map((ch, idx) => {
                const isCurrent = idx === activeChapterIdx;
                return (
                  <button
                    key={ch.id || idx}
                    type="button"
                    onClick={() => handleSeekToChapter(ch)}
                    disabled={!isLiveReady}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      cursor: isLiveReady ? 'pointer' : 'default',
                      padding: '9px 11px',
                      borderRadius: 'var(--radius-sm)',
                      background: isCurrent
                        ? 'var(--accent-primary-soft)'
                        : ch.vicHighlight
                        ? 'var(--accent-amber-soft)'
                        : 'var(--bg-elevated)',
                      border: `1.5px solid ${
                        isCurrent
                          ? 'var(--accent-primary)'
                          : ch.vicHighlight
                          ? 'var(--accent-amber-border)'
                          : 'var(--border-hairline)'
                      }`,
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start',
                      transition: 'border-color 0.15s ease, background 0.15s ease',
                    }}
                  >
                    <span
                      className={`mono-badge ${isCurrent ? 'primary' : ch.vicHighlight ? 'amber' : 'primary'}`}
                      style={{ flexShrink: 0, marginTop: 1 }}
                    >
                      {ch.timeLabel || String(idx + 1).padStart(2, '0')}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>{ch.title}</strong>
                        {isCurrent && (
                          <span className="mono-badge primary" style={{ fontSize: '0.64rem', padding: '1px 5px' }}>
                            {t('● 播放中', '● PLAYING')}
                          </span>
                        )}
                        {ch.beatTag && (
                          <span className="mono-badge muted" style={{ fontSize: '0.66rem', padding: '1px 5px' }}>
                            {ch.beatTag}
                          </span>
                        )}
                        {ch.vicHighlight && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.66rem',
                              fontWeight: 700,
                              color: 'var(--accent-amber)',
                            }}
                          >
                            <User size={10} />
                            {t('Vic 關鍵思考', "Vic's Pivot")}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', lineHeight: 1.46, marginTop: 2 }}>
                        {ch.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
