import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Keyboard,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../utils/i18n';

function resolveAsset(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

const SPEEDS = [0.25, 0.5, 1] as const;

interface SinglePlayerProps {
  clip: any;
  index: number;
  featuredWide?: boolean;
}

const SingleStage3FramePlayer: React.FC<SinglePlayerProps> = ({ clip, index, featuredWide }) => {
  const { lang, t } = useApp();
  const containerRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const diffCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevPixelsRef = useRef<{ frame: number; data: Uint8ClampedArray; w: number; h: number } | null>(null);

  const fps = Math.max(1, Number(clip.fps || 12));
  const totalFrames = Math.max(1, Number(clip.frameCount || 1));
  const maxFrame = Math.max(0, totalFrames - 1);
  const streamUrl = resolveAsset(clip.streamUrl);
  const posterUrl = resolveAsset(clip.posterPath);
  const keyMoments: any[] = Array.isArray(clip.keyMoments) ? clip.keyMoments : [];

  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(featuredWide ? 0.5 : 1);
  const [videoDuration, setVideoDuration] = useState<number>(Number(clip.durationSec || totalFrames / fps));
  const [streamErr, setStreamErr] = useState<boolean>(false);
  const [showFlowDiff, setShowFlowDiff] = useState<boolean>(false);
  const [frameDiffMean, setFrameDiffMean] = useState<number | null>(null);

  const title = lang === 'zh' ? clip.title_zh : clip.title_en;
  const subtitle = lang === 'zh' ? clip.subtitle_zh : clip.subtitle_en;
  const badge = lang === 'zh' ? clip.badge_zh : clip.badge_en;
  const highlightMetric = lang === 'zh' ? clip.highlightMetric_zh : clip.highlightMetric_en;

  const activeMoment = useMemo(() => {
    if (keyMoments.length === 0) return null;
    let best = keyMoments[0];
    for (const km of keyMoments) {
      if (Number(km.frame ?? 0) <= frameIdx) best = km;
    }
    return best;
  }, [keyMoments, frameIdx]);

  // Compute optional optical-flow / pixel delta overlay |F[t] - F[prev]| on canvas when stepping!
  const captureFlowDiff = useCallback(
    (curFrame: number) => {
      const vid = videoRef.current;
      const cvs = diffCanvasRef.current;
      if (!vid || !cvs || vid.readyState < 2 || !vid.videoWidth || !vid.videoHeight) return;
      const w = 320;
      const h = Math.max(90, Math.round((vid.videoHeight / vid.videoWidth) * w));
      if (cvs.width !== w || cvs.height !== h) {
        cvs.width = w;
        cvs.height = h;
      }
      const ctx = cvs.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      try {
        ctx.drawImage(vid, 0, 0, w, h);
        const curImg = ctx.getImageData(0, 0, w, h);
        const prev = prevPixelsRef.current;
        if (prev && prev.w === w && prev.h === h && prev.frame !== curFrame) {
          const out = ctx.createImageData(w, h);
          let sumAbs = 0;
          const n = curImg.data.length;
          for (let i = 0; i < n; i += 4) {
            const dr = Math.abs(curImg.data[i] - prev.data[i]);
            const dg = Math.abs(curImg.data[i + 1] - prev.data[i + 1]);
            const db = Math.abs(curImg.data[i + 2] - prev.data[i + 2]);
            const mag = Math.min(255, Math.round((dr + dg + db) * 1.45));
            sumAbs += (dr + dg + db) / 3;
            out.data[i] = mag;
            out.data[i + 1] = Math.min(255, Math.round(mag * 0.72));
            out.data[i + 2] = Math.min(255, Math.round(255 - mag * 0.6));
            out.data[i + 3] = mag > 22 ? Math.min(210, Math.round(mag * 0.95)) : 0;
          }
          ctx.putImageData(out, 0, 0);
          setFrameDiffMean(Number((sumAbs / (w * h)).toFixed(1)));
        } else {
          ctx.clearRect(0, 0, w, h);
        }
        prevPixelsRef.current = { frame: curFrame, data: new Uint8ClampedArray(curImg.data), w, h };
      } catch {
        // ignore cross-origin or canvas errors
      }
    },
    []
  );

  const seekToFrame = useCallback(
    (nextIdx: number, pauseFirst = true) => {
      const clamped = Math.max(0, Math.min(maxFrame, Math.round(nextIdx)));
      setFrameIdx(clamped);
      const vid = videoRef.current;
      if (!vid) return;
      if (pauseFirst && !vid.paused) {
        vid.pause();
        setIsPlaying(false);
      }
      // Deterministic exact frame seek: frameIdx / fps (+ tiny sub-frame epsilon for PTS rounding safety)
      const eps = clamped === 0 ? 0 : 0.02 / fps;
      const maxDur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : videoDuration;
      const targetTime = Math.min(Math.max(0, maxDur - 0.002), clamped / fps + eps);
      try {
        vid.currentTime = targetTime;
      } catch {
        // ignore pre-metadata seek
      }
    },
    [maxFrame, fps, videoDuration]
  );

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      if (frameIdx >= maxFrame) {
        vid.currentTime = 0;
        setFrameIdx(0);
      }
      vid.playbackRate = speed;
      vid.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  }, [frameIdx, maxFrame, speed]);

  // Keep frame counter synced during playback
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        const cur = Math.max(0, Math.min(maxFrame, Math.floor(vid.currentTime * fps + 0.05)));
        setFrameIdx(cur);
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, maxFrame, fps]);

  // Auto-pause when scrolled offscreen or tab hidden
  useEffect(() => {
    const el = containerRef.current;
    const pauseNow = () => {
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        vid.pause();
        setIsPlaying(false);
      }
    };
    const onVis = () => {
      if (document.hidden) pauseNow();
    };
    document.addEventListener('visibilitychange', onVis);
    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0] && !entries[0].isIntersecting) pauseNow();
        },
        { threshold: 0.1 }
      );
      io.observe(el);
    }
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekToFrame(frameIdx + (e.shiftKey ? 5 : 1), true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekToFrame(frameIdx - (e.shiftKey ? 5 : 1), true);
    } else if (e.key === ' ') {
      e.preventDefault();
      togglePlay();
    }
  };

  const timestampMs = Math.round((frameIdx / fps) * 1000);
  const totalMs = Math.round((totalFrames / fps) * 1000);

  return (
    <article
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-testid={`stage3-frame-player-${clip.id}`}
      className={`stage3-frame-card ${featuredWide ? 'featured-wide' : ''}`}
      aria-label={`${title} — ${t('聚焦後支援 ← / → 逐幀檢視', 'Focus card for ← / → frame stepping')}`}
    >
      {/* Header Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '11px 14px', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-hairline)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="mono-badge emerald">
            <Sparkles size={11} /> #{index + 1} · {badge}
          </span>
          <span className="mono-badge primary">
            {totalFrames}f @ {fps} FPS · {clip.width}×{clip.height} · All-Intra
          </span>
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Keyboard size={12} /> {t('← / → 逐幀 · Shift+←/→ ±5f · Space 播放', '←/→ step · Shift+←/→ ±5f · Space play')}
        </span>
      </div>

      {/* Video Stage (+ optional Flow Frame-Diff Overlay Canvas on Clip 1) */}
      <div style={{ position: 'relative', background: '#05070c', aspectRatio: '16 / 9', overflow: 'hidden' }}>
        {!streamErr && streamUrl ? (
          <video
            ref={videoRef}
            src={streamUrl}
            poster={posterUrl}
            playsInline
            muted
            preload="auto"
            onLoadedMetadata={() => {
              const vid = videoRef.current;
              if (vid) {
                if (Number.isFinite(vid.duration) && vid.duration > 0) setVideoDuration(vid.duration);
                vid.playbackRate = speed;
              }
            }}
            onSeeked={() => {
              if (showFlowDiff) captureFlowDiff(frameIdx);
            }}
            onEnded={() => setIsPlaying(false)}
            onError={() => setStreamErr(true)}
            onClick={togglePlay}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', cursor: 'pointer' }}
          />
        ) : (
          <img src={posterUrl} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        )}

        {showFlowDiff && (
          <canvas
            ref={diffCanvasRef}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              mixBlendMode: 'screen',
              opacity: 0.85,
            }}
          />
        )}

        {/* Exact Frame Counter + ms Timestamp Overlay */}
        <div
          data-testid={`frame-counter-${clip.id}`}
          style={{
            position: 'absolute',
            top: 9,
            left: 9,
            padding: '4px 10px',
            borderRadius: 6,
            background: 'rgba(8, 12, 20, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.55)',
            color: '#f8fafc',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            fontWeight: 700,
            pointerEvents: 'none',
          }}
        >
          Frame {String(frameIdx + 1).padStart(3, '0')} / {totalFrames} · {timestampMs} ms ({(timestampMs / 1000).toFixed(2)}s / {(totalMs / 1000).toFixed(2)}s)
          {showFlowDiff && frameDiffMean !== null && ` · Δpx=${frameDiffMean}`}
        </div>
      </div>

      {/* Precision Frame-by-Frame Control Deck */}
      <div style={{ padding: '11px 14px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border-hairline)', borderBottom: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 9 }}>
        {/* Scrubber */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)', minWidth: 50 }}>
            F{String(frameIdx + 1).padStart(2, '0')}/{totalFrames}
          </span>
          <input
            type="range"
            className="distill-slider"
            min={0}
            max={maxFrame}
            step={1}
            value={frameIdx}
            aria-label={t(`逐幀時間軸：${title}`, `Frame timeline scrubber: ${title}`)}
            onChange={(e) => seekToFrame(Number(e.target.value), true)}
          />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-primary)', minWidth: 56, textAlign: 'right' }}>
            {timestampMs} ms
          </span>
        </div>

        {/* Transport Step Buttons + Playback Speed + Flow-Diff Toggle */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
            <button
              type="button"
              className="pill-tab"
              style={{ padding: '4px 8px', fontSize: '0.71rem', fontFamily: 'var(--font-mono)' }}
              onClick={() => seekToFrame(frameIdx - 5, true)}
              disabled={frameIdx <= 0}
            >
              <SkipBack size={12} /> −5f
            </button>
            <button
              type="button"
              data-testid={`prev-frame-${clip.id}`}
              className="pill-tab"
              style={{ padding: '4px 9px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
              onClick={() => seekToFrame(frameIdx - 1, true)}
              disabled={frameIdx <= 0}
            >
              <ChevronLeft size={13} /> −1f
            </button>
            <button
              type="button"
              data-testid={`play-pause-${clip.id}`}
              className="pill-tab active"
              style={{ padding: '4px 12px', fontSize: '0.73rem', fontWeight: 700 }}
              onClick={togglePlay}
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              {isPlaying ? t('暫停', 'Pause') : t('播放', 'Play')}
            </button>
            <button
              type="button"
              data-testid={`next-frame-${clip.id}`}
              className="pill-tab"
              style={{ padding: '4px 9px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
              onClick={() => seekToFrame(frameIdx + 1, true)}
              disabled={frameIdx >= maxFrame}
            >
              +1f <ChevronRight size={13} />
            </button>
            <button
              type="button"
              className="pill-tab"
              style={{ padding: '4px 8px', fontSize: '0.71rem', fontFamily: 'var(--font-mono)' }}
              onClick={() => seekToFrame(frameIdx + 5, true)}
              disabled={frameIdx >= maxFrame}
            >
              +5f <SkipForward size={12} />
            </button>
            {featuredWide && (
              <>
                <button
                  type="button"
                  className="pill-tab"
                  style={{ padding: '4px 8px', fontSize: '0.71rem', fontFamily: 'var(--font-mono)', borderColor: 'var(--accent-amber-border)', color: 'var(--accent-amber)' }}
                  onClick={() => seekToFrame(frameIdx + 10, true)}
                  disabled={frameIdx >= maxFrame}
                >
                  +10f
                </button>
                <button
                  type="button"
                  data-testid="flow-diff-toggle"
                  className={`toggle-chip ${showFlowDiff ? 'on-amber' : ''}`}
                  style={{ padding: '4px 9px', fontSize: '0.71rem' }}
                  onClick={() => {
                    const next = !showFlowDiff;
                    setShowFlowDiff(next);
                    if (next) captureFlowDiff(frameIdx);
                  }}
                >
                  <Activity size={12} />
                  {showFlowDiff ? t('光流前後幀差 |ΔF|：開', 'Frame-Diff |ΔF|: ON') : t('疊加光流前後幀差 |ΔF|', 'Overlay Frame-Diff |ΔF|')}
                </button>
              </>
            )}
          </div>

          {/* Speed Selector */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)' }}>
              {t('速度', 'Speed')}:
            </span>
            {SPEEDS.map((r) => (
              <button
                key={r}
                type="button"
                className={`pill-tab ${speed === r ? 'active' : ''}`}
                style={{ padding: '3px 7px', fontSize: '0.69rem', fontFamily: 'var(--font-mono)' }}
                onClick={() => {
                  setSpeed(r);
                  if (videoRef.current) videoRef.current.playbackRate = r;
                }}
              >
                {r}×
              </button>
            ))}
          </div>
        </div>

        {/* Key Moment Jump Chips */}
        {keyMoments.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {keyMoments.map((km: any) => {
                const isActive = activeMoment && activeMoment.frame === km.frame;
                return (
                  <button
                    key={km.frame}
                    type="button"
                    className={`pill-tab ${isActive ? 'active' : ''}`}
                    style={{ padding: '2px 8px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}
                    onClick={() => seekToFrame(Number(km.frame), true)}
                  >
                    F{String(km.frame).padStart(2, '0')} · {lang === 'zh' ? km.tag_zh : km.tag_en}
                  </button>
                );
              })}
            </div>
            {clip.driveViewUrl && (
              <a
                href={clip.driveViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}
              >
                {t('Drive 原檔', 'Drive Mirror')} <ExternalLink size={11} />
              </a>
            )}
          </div>
        )}

        {/* Active Frame Diagnostic Annotation */}
        {activeMoment && (
          <div
            style={{
              padding: '7px 10px',
              borderRadius: 6,
              background: featuredWide ? 'var(--accent-amber-soft)' : 'var(--bg-surface)',
              borderLeft: `3px solid ${featuredWide ? 'var(--accent-amber)' : 'var(--accent-primary)'}`,
              fontSize: '0.76rem',
              color: 'var(--ink-primary)',
              lineHeight: 1.48,
            }}
          >
            <strong style={{ marginRight: 6, color: featuredWide ? 'var(--accent-amber)' : 'var(--accent-primary)' }}>
              [F{String(activeMoment.frame).padStart(2, '0')} · {lang === 'zh' ? activeMoment.tag_zh : activeMoment.tag_en}]
            </strong>
            {lang === 'zh' ? activeMoment.caption_zh : activeMoment.caption_en}
          </div>
        )}
      </div>

      {/* Title, Metric & Summary Footer */}
      <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h4 className="media-card-title" style={{ margin: 0 }}>{title}</h4>
          {highlightMetric && (
            <span className="mono-badge muted" style={{ fontSize: '0.65rem' }}>{highlightMetric}</span>
          )}
        </div>
        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
          {subtitle}
        </p>
      </div>
    </article>
  );
};

interface Props {
  manifest?: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const Stage3FramePlayers: React.FC<Props> = ({
  manifest,
  titleOverride,
  subtitleOverride,
}) => {
  const { t } = useApp();
  const clips: any[] = useMemo(() => (Array.isArray(manifest?.clips) ? manifest.clips : []), [manifest]);

  if (clips.length === 0) {
    return (
      <div className="widget-frame">
        <div className="widget-body" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
          {t('正在載入 Stage 3 全關鍵幀逐幀播放器...', 'Loading Stage 3 all-intra frame-by-frame players...')}
        </div>
      </div>
    );
  }

  const primaryClip = clips[0];
  const secondaryClips = clips.slice(1);

  return (
    <div className="widget-frame" id="widget-stage3-frame-players" data-testid="stage3-frame-players">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Film size={13} />
            <span>
              {t(
                'STAGE 3 全關鍵幀精密逐幀播放器 · ALL-INTRA FRAME-BY-FRAME INSPECTOR',
                'STAGE 3 ALL-INTRA PRECISION FRAME-BY-FRAME BREAKTHROUGH PLAYERS'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                'Stage 3 關鍵突破實證（3 支代表片段）：+1/+5/+10 光流扭曲、實機撬鎖與一條龍偷車',
                'Stage 3 Signature Breakthroughs (3 Clips): +1/+5/+10 Flow-Warp, Live QTE Lockpick & Live Carjack'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '三支代表影片皆為 All-Intra 全關鍵幀編碼：支援 −5f / −1f / +1f / +5f (+10f) 逐幀步進、0.25×/0.5×/1× 慢動作、毫秒計時器、關鍵幀跳轉與鍵盤 ← / →，光流片段更支援即時疊加前後幀差 |ΔF|！',
                'All 3 clips are all-intra encoded for exact deterministic stepping: [-5f] / [-1f] / [+1f] / [+5f] (+10f), 0.25x/0.5x/1x speed, ms timestamps, key-moment jumps, ← / → keys, plus live |ΔF| optical-flow frame-diff overlay on Clip 1!'
              )}
          </p>
        </div>
        <span className="mono-badge primary">
          <Keyboard size={12} /> {t('支援 ← / → 逐幀檢視', '← / → Frame Stepping')}
        </span>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {primaryClip && (
          <SingleStage3FramePlayer clip={primaryClip} index={0} featuredWide={true} />
        )}
        {secondaryClips.length > 0 && (
          <div className="pipeline-two-col">
            {secondaryClips.map((c, idx) => (
              <SingleStage3FramePlayer key={c.id || idx} clip={c} index={idx + 1} featuredWide={false} />
            ))}
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '確定性逐幀定址：video.currentTime = frameIdx / fps（All-Intra H.264，離開視窗自動暫停不耗 CPU）',
            'Deterministic seeking: video.currentTime = frameIdx / fps (All-Intra H.264; auto-pauses offscreen)'
          )}
        </span>
        <span>{t('3 支突破實機片段全部升級為精密逐幀控制台', 'All 3 breakthrough clips upgraded with precision frame-step controls')}</span>
      </div>
    </div>
  );
};
