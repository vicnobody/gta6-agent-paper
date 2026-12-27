import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import type { MediaItem } from '../types/paper';

function resolveAsset(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface ClipMetaSpec {
  id: string;
  fps: number;
  totalFrames: number;
  width: number;
  height: number;
  featuredWide?: boolean;
  stepGuideZh: string;
  stepGuideEn: string;
  quickJumps: { frame: number; labelZh: string; labelEn: string }[];
}

const STAGE3_CLIPS: ClipMetaSpec[] = [
  {
    id: 'vid_s3_v33_flow_warp_demo',
    fps: 12,
    totalFrames: 100,
    width: 1280,
    height: 720,
    featuredWide: true,
    stepGuideZh:
      '💡 逐幀光流檢查技巧：先暫停，點「+1f / −1f」或鍵盤 ← / → 逐幀比對左上 (T*−10)、右上 (T*−5)、左下 (T*−1) 與右下真實目標 T* 的黃色 DIS 光流箭頭與車尾輪廓——觀察 +1f/+5f/+10f 如何同步收斂而無灰霧模糊！',
    stepGuideEn:
      '💡 Optical Flow Frame-Step Tip: Pause and press [-1f] / [+1f] (or ← / → keys) to compare top-left (T*-10), top-right (T*-5), bottom-left (T*-1), and bottom-right Ground Truth T* yellow DIS flow vectors & taillights frame-by-frame!',
    quickJumps: [
      { frame: 0, labelZh: 'F00 起點', labelEn: 'F00 Start' },
      { frame: 24, labelZh: 'F24 夜間彎道', labelEn: 'F24 Night Curve' },
      { frame: 48, labelZh: 'F48 尾燈光流收斂', labelEn: 'F48 Flow Converge' },
      { frame: 75, labelZh: 'F75 高速跟車', labelEn: 'F75 High-Speed' },
    ],
  },
  {
    id: 'vid_s3_fsm_qte_lockpick',
    fps: 4,
    totalFrames: 14,
    width: 426,
    height: 240,
    stepGuideZh: '4 FPS 全關鍵幀（14 幀）：逐幀檢查粉色 R-Ring 開鎖熱區出現 → 命中解鎖 → 上車起步！',
    stepGuideEn: '4 FPS All-Intra (14 frames): step frame-by-frame from pink R-ring detection -> lockpick hit -> boarding!',
    quickJumps: [
      { frame: 1, labelZh: 'F01 R-Ring 現身', labelEn: 'F01 R-Ring' },
      { frame: 5, labelZh: 'F05 命中開鎖', labelEn: 'F05 Unlocked' },
      { frame: 9, labelZh: 'F09 登車起步', labelEn: 'F09 Boarding' },
    ],
  },
  {
    id: 'vid_s3_fsm_steal_car_live',
    fps: 4,
    totalFrames: 48,
    width: 426,
    height: 240,
    stepGuideZh: '4 FPS 全關鍵幀（48 幀）：逐幀檢視鎖定車輛 → 靠近車門 → 拉出駕駛 → 接管加速駛離！',
    stepGuideEn: '4 FPS All-Intra (48 frames): step frame-by-frame through car lock -> door dock -> extraction -> getaway!',
    quickJumps: [
      { frame: 0, labelZh: 'F00 鎖定目標車', labelEn: 'F00 Target Lock' },
      { frame: 16, labelZh: 'F16 貼門觸發 △', labelEn: 'F16 Door △' },
      { frame: 32, labelZh: 'F32 上車接管', labelEn: 'F32 Takeover' },
      { frame: 44, labelZh: 'F44 加速駛離', labelEn: 'F44 Drive Away' },
    ],
  },
];

const SPEEDS = [0.25, 0.5, 1] as const;

interface SinglePlayerProps {
  spec: ClipMetaSpec;
  item: MediaItem;
  index: number;
}

const SingleFramePlayerCard: React.FC<SinglePlayerProps> = ({ spec, item, index }) => {
  const { lang, t } = useApp();
  const containerRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(spec.featuredWide ? 0.5 : 1);
  const [videoDuration, setVideoDuration] = useState<number>(spec.totalFrames / spec.fps);
  const [streamErr, setStreamErr] = useState<boolean>(false);

  const maxFrame = Math.max(0, spec.totalFrames - 1);
  const streamUrl = resolveAsset(item.streamUrl);
  const posterUrl = resolveAsset(item.fallbackLocalPath) || item.imageUrl;

  const title = lang === 'zh' ? item.title_zh : item.title_en;
  const keyProblem = lang === 'zh' ? item.keyProblem_zh : item.keyProblem_en;
  const highlightMoment = lang === 'zh' ? item.highlightMoment_zh : item.highlightMoment_en;
  const takeaway = lang === 'zh' ? item.takeaway_zh : item.takeaway_en;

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
      // Deterministic exact frame seek: +0.02 frame epsilon avoids PTS rounding snapping to frameIdx-1 on Safari/Chrome
      const eps = clamped === 0 ? 0 : 0.02 / spec.fps;
      const maxDur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : videoDuration;
      const targetTime = Math.min(Math.max(0, maxDur - 0.002), clamped / spec.fps + eps);
      try {
        vid.currentTime = targetTime;
      } catch {
        // ignore seek before metadata load
      }
    },
    [maxFrame, spec.fps, videoDuration]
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

  // Sync frame counter cleanly while playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        const cur = Math.max(0, Math.min(maxFrame, Math.floor(vid.currentTime * spec.fps + 0.05)));
        setFrameIdx(cur);
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, maxFrame, spec.fps]);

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

  const timestampMs = Math.round((frameIdx / spec.fps) * 1000);
  const totalMs = Math.round((spec.totalFrames / spec.fps) * 1000);

  return (
    <article
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-testid={`stage3-frame-player-${spec.id}`}
      className={`stage3-frame-card ${spec.featuredWide ? 'featured-wide' : ''}`}
      aria-label={`${title} — ${t('支援鍵盤左右鍵逐幀檢視', 'Use Left/Right arrow keys for frame stepping')}`}
    >
      {/* Top Header Strip */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '12px 15px', borderBottom: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <span className="mono-badge emerald">
            <Sparkles size={11} />
            {t(`代表片段 #${index + 1}`, `CLIP #${index + 1}`)}
          </span>
          <span className="mono-badge primary">
            {spec.totalFrames} frames @ {spec.fps} FPS · {spec.width}×{spec.height}
          </span>
          {spec.featuredWide && (
            <span className="mono-badge amber">
              {t('4 象限 +1f / +5f / +10f 光流逐幀檢驗', '4-Quad +1/+5/+10 Flow Frame Inspector')}
            </span>
          )}
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Keyboard size={12} /> {t('聚焦卡片可用 ← / → 逐幀 · Space 播放', 'Focus card: ← / → step · Space play')}
        </span>
      </div>

      {/* Video Viewport */}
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
            onEnded={() => setIsPlaying(false)}
            onError={() => setStreamErr(true)}
            onClick={togglePlay}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', cursor: 'pointer' }}
          />
        ) : (
          <img src={posterUrl} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        )}

        {/* Crisp Frame Counter & Timestamp HUD Pill */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            padding: '4px 10px',
            borderRadius: 6,
            background: 'rgba(8, 12, 20, 0.86)',
            border: '1px solid rgba(56, 189, 248, 0.5)',
            color: '#f8fafc',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.73rem',
            fontWeight: 700,
            pointerEvents: 'none',
          }}
          data-testid={`frame-counter-${spec.id}`}
        >
          Frame {String(frameIdx + 1).padStart(3, '0')} / {spec.totalFrames} · {timestampMs} ms ({(timestampMs / 1000).toFixed(2)}s / {(totalMs / 1000).toFixed(2)}s)
        </div>
      </div>

      {/* Precision Frame-by-Frame Control Deck */}
      <div style={{ padding: '11px 14px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border-hairline)', borderBottom: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 9 }}>
        {/* Scrubber */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)', minWidth: 52 }}>
            F{String(frameIdx + 1).padStart(2, '0')}/{spec.totalFrames}
          </span>
          <input
            type="range"
            className="distill-slider"
            min={0}
            max={maxFrame}
            step={1}
            value={frameIdx}
            aria-label={t(`拖曳逐幀時間軸：${title}`, `Frame timeline scrubber: ${title}`)}
            onChange={(e) => seekToFrame(Number(e.target.value), true)}
          />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-primary)', minWidth: 58, textAlign: 'right' }}>
            {timestampMs} ms
          </span>
        </div>

        {/* Transport & Step Buttons + Speed Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
            <button
              type="button"
              className="pill-tab"
              style={{ padding: '4px 8px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}
              onClick={() => seekToFrame(frameIdx - 5, true)}
              disabled={frameIdx <= 0}
            >
              <SkipBack size={12} /> −5f
            </button>
            <button
              type="button"
              data-testid={`prev-frame-${spec.id}`}
              className="pill-tab"
              style={{ padding: '4px 9px', fontSize: '0.73rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
              onClick={() => seekToFrame(frameIdx - 1, true)}
              disabled={frameIdx <= 0}
            >
              <ChevronLeft size={13} /> −1f
            </button>
            <button
              type="button"
              data-testid={`play-pause-${spec.id}`}
              className="pill-tab active"
              style={{ padding: '4px 12px', fontSize: '0.74rem', fontWeight: 700 }}
              onClick={togglePlay}
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              {isPlaying ? t('暫停', 'Pause') : t('播放', 'Play')}
            </button>
            <button
              type="button"
              data-testid={`next-frame-${spec.id}`}
              className="pill-tab"
              style={{ padding: '4px 9px', fontSize: '0.73rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}
              onClick={() => seekToFrame(frameIdx + 1, true)}
              disabled={frameIdx >= maxFrame}
            >
              +1f <ChevronRight size={13} />
            </button>
            <button
              type="button"
              className="pill-tab"
              style={{ padding: '4px 8px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}
              onClick={() => seekToFrame(frameIdx + 5, true)}
              disabled={frameIdx >= maxFrame}
            >
              +5f <SkipForward size={12} />
            </button>
            {spec.featuredWide && (
              <button
                type="button"
                className="pill-tab"
                style={{ padding: '4px 8px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', borderColor: 'var(--accent-amber-border)', color: 'var(--accent-amber)' }}
                onClick={() => seekToFrame(frameIdx + 10, true)}
                disabled={frameIdx >= maxFrame}
              >
                +10f
              </button>
            )}
          </div>

          {/* Playback Speeds */}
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

        {/* Keyframe Quick-Jump Chips + Optical Flow Stepper Callout */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {spec.quickJumps.map((qj) => (
              <button
                key={qj.frame}
                type="button"
                className={`pill-tab ${Math.abs(frameIdx - qj.frame) <= 1 ? 'active' : ''}`}
                style={{ padding: '2px 8px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}
                onClick={() => seekToFrame(qj.frame, true)}
              >
                {t(qj.labelZh, qj.labelEn)}
              </button>
            ))}
          </div>
          {item.viewUrl && (
            <a
              href={item.viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}
            >
              {t('Drive 原檔', 'Drive Mirror')} <ExternalLink size={11} />
            </a>
          )}
        </div>

        <div
          style={{
            padding: '7px 10px',
            borderRadius: 6,
            background: spec.featuredWide ? 'var(--accent-amber-soft)' : 'var(--bg-surface)',
            borderLeft: `3px solid ${spec.featuredWide ? 'var(--accent-amber)' : 'var(--accent-primary)'}`,
            fontSize: '0.75rem',
            color: 'var(--ink-primary)',
            lineHeight: 1.48,
          }}
        >
          {t(spec.stepGuideZh, spec.stepGuideEn)}
        </div>
      </div>

      {/* Narrative Story Beats */}
      <div style={{ padding: '12px 15px 14px', display: 'flex', flexDirection: 'column', gap: 7, flex: 1 }}>
        <h4 className="media-card-title">{title}</h4>
        {keyProblem && (
          <div style={{ padding: '6px 9px', borderRadius: 5, background: 'var(--accent-crimson-soft)', borderLeft: '3px solid var(--accent-crimson)', fontSize: '0.78rem', lineHeight: 1.46 }}>
            <strong style={{ color: 'var(--accent-crimson)', marginRight: 5 }}>{t('關鍵問題點：', 'Key Problem:')}</strong>
            {keyProblem}
          </div>
        )}
        {highlightMoment && (
          <div style={{ padding: '6px 9px', borderRadius: 5, background: 'var(--accent-primary-soft)', borderLeft: '3px solid var(--accent-primary)', fontSize: '0.78rem', lineHeight: 1.46 }}>
            <strong style={{ color: 'var(--accent-primary)', marginRight: 5 }}>{t('必看亮點：', 'Watch For:')}</strong>
            {highlightMoment}
          </div>
        )}
        {takeaway && (
          <div style={{ marginTop: 'auto', padding: '6px 9px', borderRadius: 5, background: 'var(--accent-emerald-soft)', borderLeft: '3px solid var(--accent-emerald)', fontSize: '0.78rem', lineHeight: 1.46 }}>
            <strong style={{ color: 'var(--accent-emerald)', marginRight: 5 }}>{t('突破成果：', 'Takeaway:')}</strong>
            {takeaway}
          </div>
        )}
      </div>
    </article>
  );
};

interface Props {
  mediaMap: Map<string, MediaItem>;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const Stage3FramePlayers: React.FC<Props> = ({
  mediaMap,
  titleOverride,
  subtitleOverride,
}) => {
  const { t } = useApp();

  const resolvedClips = useMemo(
    () =>
      STAGE3_CLIPS.map((spec) => {
        const item = mediaMap.get(spec.id);
        return item ? { spec, item } : null;
      }).filter((x): x is { spec: ClipMetaSpec; item: MediaItem } => Boolean(x)),
    [mediaMap]
  );

  if (resolvedClips.length === 0) return null;

  const primaryClip = resolvedClips[0];
  const secondaryClips = resolvedClips.slice(1);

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
                'Stage 3 Signature Breakthroughs (3 Clips): +1/+5/+10 Flow-Warp, Live QTE Lockpick & End-to-End Carjack'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '三支代表影片均已重編為全關鍵幀（All-Intra）精準可定址串流：支援 −5f / −1f / +1f / +5f (+10f) 逐幀單步、0.25×/0.5×/1× 慢動作、毫秒計時器與鍵盤 ← / → 細看光流箭頭與 QTE 判定時機！',
                'All 3 signature clips are encoded all-intra for exact deterministic seeking: step [-5f] / [-1f] / [+1f] / [+5f] (+10f), toggle 0.25x/0.5x/1x speed, inspect exact ms timestamps, or press ← / → when focused!'
              )}
          </p>
        </div>
        <span className="mono-badge primary">
          <Keyboard size={12} /> {t('支援 ← / → 逐幀檢視', '← / → Frame Stepping')}
        </span>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Clip 1: Full-Width Spotlight for 1280x720 4-Quadrant Optical Flow Warp Inspection */}
        {primaryClip && (
          <SingleFramePlayerCard spec={primaryClip.spec} item={primaryClip.item} index={0} />
        )}

        {/* Clips 2 & 3: Balanced 2-Column Precision Frame Players */}
        {secondaryClips.length > 0 && (
          <div className="pipeline-two-col">
            {secondaryClips.map((entry, idx) => (
              <SingleFramePlayerCard
                key={entry.spec.id}
                spec={entry.spec}
                item={entry.item}
                index={idx + 1}
              />
            ))}
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '確定性逐幀定址：video.currentTime = frameIdx / fps（全關鍵幀 H.264，離開視窗自動暫停不佔 CPU）',
            'Deterministic frame seek: video.currentTime = frameIdx / fps (all-intra H.264; auto-pauses off-screen)'
          )}
        </span>
        <span>{t('3 支代表實機突破片段皆具獨立逐幀控制台', 'Independent precision frame decks on all 3 breakthrough clips')}</span>
      </div>
    </div>
  );
};
