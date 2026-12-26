import React, { useState } from 'react';
import { Play, ExternalLink, Tv, Clock, Headphones, Sparkles, User } from 'lucide-react';
import type { MediaItem, VideoExplainerConfig } from '../types/paper';
import { useApp } from '../utils/i18n';

function resolvePoster(path?: string): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface Props {
  config: VideoExplainerConfig;
  mediaItem?: MediaItem;
}

export const FeaturedVideoExplainer: React.FC<Props> = ({ config, mediaItem }) => {
  const { t } = useApp();
  const [playing, setPlaying] = useState(false);
  const [posterErr, setPosterErr] = useState(false);

  const isLiveReady = Boolean(mediaItem && mediaItem.embedUrl);
  const posterUrl = !posterErr
    ? resolvePoster(mediaItem?.fallbackLocalPath) || mediaItem?.imageUrl
    : mediaItem?.imageUrl;

  return (
    <section
      className="widget-frame"
      id={config.id || 'sec-video-explainer'}
      style={{ margin: '0 auto 36px', maxWidth: 'var(--rail-max)' }}
      aria-label={config.title}
    >
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Tv size={13} />
            <span>
              {config.eyebrow ||
                t('FEATURED DEEP-DIVE · 15 分鐘雙男聲繁中動畫深度導讀', 'FEATURED DEEP-DIVE · 15-MIN ANIMATED RESEARCH EXPLAINER')}
            </span>
          </div>
          <h2 className="widget-title" style={{ fontSize: '1.34rem' }}>
            {config.title}
          </h2>
          <p className="widget-subtitle">{config.subtitle}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span className="mono-badge primary">
            <Clock size={12} />
            {mediaItem?.duration_or_dims || config.durationLabel}
          </span>
          <span className="mono-badge amber">
            <Headphones size={12} />
            {config.formatLabel}
          </span>
          {isLiveReady && mediaItem?.viewUrl && (
            <a
              href={mediaItem.viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-tab"
              style={{ textDecoration: 'none' }}
            >
              {t('Google Drive 原畫質開啟', 'Open in Drive')}
              <ExternalLink size={12} />
            </a>
          )}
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
              {isLiveReady && playing && mediaItem?.embedUrl ? (
                <iframe
                  className="media-iframe"
                  src={mediaItem.embedUrl}
                  title={config.title}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                />
              ) : isLiveReady ? (
                <>
                  {posterUrl ? (
                    <img
                      src={posterUrl}
                      alt={config.title}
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
                    aria-label={`${t('播放 15 分鐘深度導讀影片', 'Play 15-min explainer video')}: ${config.title}`}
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
                        background: 'rgba(10, 14, 22, 0.78)',
                        padding: '5px 12px',
                        borderRadius: '999px',
                      }}
                    >
                      {t('點擊站內播放 1080p 繁中雙人深度導讀', 'CLICK TO WATCH 1080P EXPLAINER VIDEO')}
                    </span>
                  </button>
                </>
              ) : (
                /* Graceful Track A preview card before Track B uploads vid_explainer_15min_zh */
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
                    {t('15 分鐘 1080p 動畫導讀渲染上傳中 · 上架後自動啟用播放', '15-MIN 1080P ANIMATED EXPLAINER RENDERING · AUTO-BINDS ON UPLOAD')}
                  </span>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.22rem', fontWeight: 600, maxWidth: 480, lineHeight: 1.38 }}>
                    {config.title}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1', maxWidth: 480, lineHeight: 1.58 }}>
                    {config.pendingNote ||
                      t(
                        '兩位台灣中文男聲搭配實機 GTA VI 片段、互動物理動畫與 Vic 關鍵思考聚光燈，15 分鐘講透十天五階段全脈絡。',
                        'Two Mandarin male hosts walk through all 5 stages, real PS5 GTA VI clips, animated telemetry, and Vic’s decisive pivots in 15 minutes.'
                      )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: 9-Chapter Outline */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', letterSpacing: '0.07em' }}>
              {t(`導讀章節大綱 (${config.chapters.length} CHAPTERS)`, `EXPLAINER CHAPTER OUTLINE (${config.chapters.length} CHAPTERS)`)}
            </div>
            <div className="featured-chapters-list">
              {config.chapters.map((ch, idx) => (
                <div
                  key={ch.id || idx}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 'var(--radius-sm)',
                    background: ch.vicHighlight ? 'var(--accent-amber-soft)' : 'var(--bg-elevated)',
                    border: `1px solid ${ch.vicHighlight ? 'var(--accent-amber-border)' : 'var(--border-hairline)'}`,
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-start',
                  }}
                >
                  <span className={`mono-badge ${ch.vicHighlight ? 'amber' : 'primary'}`} style={{ flexShrink: 0, marginTop: 1 }}>
                    {ch.timeLabel || String(idx + 1).padStart(2, '0')}
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>{ch.title}</strong>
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
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
