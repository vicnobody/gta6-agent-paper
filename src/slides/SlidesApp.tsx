import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Grid,
  FileText,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Clock,
  Sparkles,
  User,
  X,
  ExternalLink,
  Printer,
  EyeOff,
  Gamepad2,
  Cpu,
  ShieldCheck,
  ShieldAlert,
  Database,
  Layers,
  Zap,
  Compass,
  Award,
  Repeat,
} from 'lucide-react';
import slidesDeckRaw from '@data/slides_deck.json';
import { useApp, type Lang } from '../utils/i18n';
import { getSiteRootPrefix, resolvePublicAsset } from '../utils/assetUrl';
import {
  loadAppendixDatasetSpec,
  loadExplorableChartsData,
  loadJepaLitAddendum,
  loadMediaManifest,
  loadPhase9ExamplesManifest,
  loadV41V50ChapterSpec,
  loadV41V50MediaManifest,
} from '../utils/researchData';
import { ModelParadigmRace } from '../widgets/ModelParadigmRace';
import { ModularAssemblyAnimator } from '../widgets/ModularAssemblyAnimator';
import { AppendixDatasetPlayer } from '../widgets/AppendixDatasetPlayer';
import { RewardHackingSimulator } from '../widgets/RewardHackingSimulator';
import { V50JepaAblationLab } from '../widgets/V50JepaAblationLab';

const deck = slidesDeckRaw as any;

interface BilingualText {
  zh: string;
  en: string;
}

function pickBi(val: BilingualText | string | undefined | null, lang: Lang): string {
  if (!val) return '';
  if (typeof val === 'string') return localizeMetric(val, lang);
  if (typeof val === 'object') {
    const picked = lang === 'zh' ? (val as any).zh : (val as any).en;
    if (typeof picked === 'string') return picked;
    const fallback = (val as any).zh ?? (val as any).en;
    return typeof fallback === 'string' ? fallback : '';
  }
  return '';
}

const EN_METRIC_MAP: [RegExp, string][] = [
  [/13 天 · 247 輪/g, '13d · 247 ep'],
  [/6\/6 賣車/g, '6/6 Sells'],
  [/57\.9 天/g, '57.9 days'],
  [/0\.1 秒/g, '0.1 sec'],
  [/5 大階段/g, '5 Stages'],
  [/12 次轉折/g, '12 Pivots'],
  [/404K 幀/g, '404K Frames'],
  [/2,693 ms → 停損/g, '2,693 ms -> Halt'],
  [/4\.42 ms · 24 節點/g, '4.42 ms · 24 Nodes'],
  [/49\.27% 神經 · 6\/6 賣車/g, '49.27% Neural · 6/6 Sells'],
  [/6 步驟/g, '6 Steps'],
  [/24 節點/g, '24 Nodes'],
  [/0 秒重編/g, '0s Recompile'],
  [/42,692 幀/g, '42,692 Frames'],
  [/34 支/g, '34 Clips'],
  [/5× 暴擊/g, '5x Boost'],
  [/0 洩漏/g, '0 Leaks'],
  [/353 檔/g, '353 Files'],
  [/357,452 幀/g, '357,452 Frames'],
  [/雙踏板常互踩/g, 'Frequent R2+L2'],
  [/Shadow 輔佐/g, 'Shadow Assist'],
  [/10–13% 幽靈 L2/g, '10-13% Ghost L2'],
  [/6–12% \(E222 賣車\)/g, '6-12% (E222 Sells)'],
  [/連 23 輪 0\.0000%/g, '23 Rds 0.0000%'],
  [/49\.27% \(中彎 78\.1%\)/g, '49.27% (78.1% Turns)'],
  [/15\.4× 相關/g, '15.4x Corr r'],
  [/1\.54× 誤差 · 1\.94× 大/g, '1.54x MAE · 1.94x Params'],
  [/50 幀 · 5 類/g, '50 Frames · 5 Cats'],
  [/35 篇/g, '35 Papers'],
  [/0 開箱解/g, '0 Plug-and-Play'],
  [/8 條捷徑/g, '8 Shortcuts'],
  [/天/g, 'd'],
  [/輪/g, 'ep'],
  [/幀/g, 'f'],
  [/秒/g, 's'],
];

function localizeMetric(raw: string, lang: Lang): string {
  if (!raw || lang === 'zh') return raw;
  let out = raw;
  for (const [re, rep] of EN_METRIC_MAP) {
    out = out.replace(re, rep);
  }
  return out.replace(/[\u4e00-\u9fff]+/g, '').replace(/\s{2,}/g, ' ').trim();
}

function formatMMSS(totalSec: number): string {
  const neg = totalSec < 0;
  const s = Math.abs(Math.floor(totalSec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${neg ? '-' : ''}${mm}:${ss}`;
}

function resolvePaperHref(rawHref: string, lang: Lang): string {
  const root = getSiteRootPrefix(); // '../' inside /slides/
  let target = rawHref || './';
  target = target
    .replace('#v41-v50-ablation', '#sec-6-stage5-v41-v50')
    .replace('#sec-7-literature', '#sec-7-related-work');
  const hashIdx = target.indexOf('#');
  const hash = hashIdx >= 0 ? target.slice(hashIdx) : '';
  const langQuery = lang === 'en' ? '?lang=en' : '';
  return `${root}${langQuery}${hash}`;
}

function renderCardIcon(name?: string) {
  switch (name) {
    case 'clock': return <Clock size={18} />;
    case 'eye-off': return <EyeOff size={18} />;
    case 'gamepad': return <Gamepad2 size={18} />;
    case 'cpu': return <Cpu size={18} />;
    case 'shield-check': return <ShieldCheck size={18} />;
    case 'shield-alert': return <ShieldAlert size={18} />;
    case 'database': return <Database size={18} />;
    case 'layers': return <Layers size={18} />;
    case 'zap': return <Zap size={18} />;
    case 'compass': return <Compass size={18} />;
    case 'award': return <Award size={18} />;
    default: return <Sparkles size={18} />;
  }
}

const ALL_INTRA_FPS: Record<string, number> = {
  vid_s3_v33_flow_warp_demo: 12,
  vid_s3_fsm_qte_lockpick: 4,
  vid_s3_fsm_steal_car_live: 4,
  vid_v40_gate_e_dream_5col: 8,
};

interface CinemaVideoProps {
  video: { id: string; src: string; poster?: string; label?: BilingualText; cueSec?: number };
  isSlideActive: boolean;
  accent?: string;
  compact?: boolean;
  externalVideoRef?: React.MutableRefObject<HTMLVideoElement | null>;
  lang: Lang;
  t: (zh: string, en: string) => string;
}

const CinemaVideoPlayer: React.FC<CinemaVideoProps> = ({
  video,
  isSlideActive,
  accent = 'var(--sl-cyan)',
  compact = false,
  externalVideoRef,
  lang,
  t,
}) => {
  const internalRef = useRef<HTMLVideoElement | null>(null);
  const vRef = externalVideoRef ?? internalRef;

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [loop, setLoop] = useState(true);
  const [rate, setRate] = useState<number>(1);
  const [curTime, setCurTime] = useState<number>(video.cueSec || 0);
  const [duration, setDuration] = useState<number>(0);

  const intraFps = ALL_INTRA_FPS[video.id];

  // Auto-pause whenever leaving this slide
  useEffect(() => {
    const v = vRef.current;
    if (!v) return;
    if (!isSlideActive && !v.paused) {
      v.pause();
      setPlaying(false);
    }
  }, [isSlideActive, vRef]);

  useEffect(() => {
    const v = vRef.current;
    if (!v) return;
    setPlaying(false);
    setRate(1);
    const onMeta = () => {
      setDuration(v.duration || 0);
      if (typeof video.cueSec === 'number' && video.cueSec > 0 && video.cueSec < (v.duration || 999)) {
        v.currentTime = video.cueSec;
        setCurTime(video.cueSec);
      } else {
        setCurTime(0);
      }
    };
    const onTime = () => setCurTime(v.currentTime || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    if (v.readyState >= 1) onMeta();
    return () => {
      v.removeEventListener('loadedmetadata', onMeta);
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
    };
  }, [video.src, video.cueSec, vRef]);

  const togglePlay = () => {
    const v = vRef.current;
    if (!v) return;
    if (v.paused) {
      v.playbackRate = rate;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const stepFrame = (delta: number) => {
    const v = vRef.current;
    if (!v || !intraFps) return;
    if (!v.paused) v.pause();
    const next = Math.max(0, Math.min(duration || 999, v.currentTime + delta / intraFps));
    v.currentTime = next;
    setCurTime(next);
  };

  const changeRate = (nextRate: number) => {
    setRate(nextRate);
    if (vRef.current) vRef.current.playbackRate = nextRate;
  };

  const enterFs = () => {
    const v = vRef.current;
    if (v && v.requestFullscreen) v.requestFullscreen().catch(() => {});
  };

  return (
    <div className="sl-cinema-card" data-testid={`slide-video-card-${video.id}`}>
      {video.label && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: compact ? '0.68rem' : '0.74rem',
              fontWeight: 700,
              color: accent,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {pickBi(video.label, lang)}
          </span>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-ink-muted)', flexShrink: 0 }}>
            {intraFps ? `F${String(Math.round(curTime * intraFps) + 1).padStart(3, '0')} · ` : ''}
            {curTime.toFixed(1)}s / {duration > 0 ? `${duration.toFixed(1)}s` : '--'}
          </span>
        </div>
      )}

      <div className="sl-video-frame" onClick={togglePlay} style={{ cursor: 'pointer' }}>
        <video
          ref={vRef}
          src={resolvePublicAsset(video.src)}
          poster={resolvePublicAsset(video.poster)}
          muted={muted}
          loop={loop}
          playsInline
          preload="metadata"
          className="sl-video-el"
          data-testid={`slide-video-${video.id}`}
        />
      </div>

      <input
        type="range"
        className="distill-slider"
        min={0}
        max={Math.max(0.1, duration || 10)}
        step={intraFps ? 1 / intraFps : 0.1}
        value={Math.min(curTime, duration || 10)}
        aria-label={t('影片進度', 'Video timeline')}
        onChange={(e) => {
          const val = Number(e.target.value);
          setCurTime(val);
          if (vRef.current) vRef.current.currentTime = val;
        }}
      />

      <div className="sl-video-controls">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <button type="button" className="sl-vbtn primary" onClick={togglePlay} data-testid={`slide-play-${video.id}`}>
            {playing ? <Pause size={12} /> : <Play size={12} />}
            {playing ? t('暫停', 'Pause') : t('播放', 'Play')}
          </button>
          {intraFps && (
            <>
              <button type="button" className="sl-vbtn" onClick={() => stepFrame(-1)} data-testid={`slide-step-prev-${video.id}`}>
                <SkipBack size={11} /> -1f
              </button>
              <button type="button" className="sl-vbtn" onClick={() => stepFrame(1)} data-testid={`slide-step-next-${video.id}`}>
                +1f <SkipForward size={11} />
              </button>
            </>
          )}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {[0.25, 0.5, 1].map((r) => (
            <button
              key={r}
              type="button"
              className={`sl-vbtn ${rate === r ? 'active' : ''}`}
              onClick={() => changeRate(r)}
            >
              {r}×
            </button>
          ))}
          <button
            type="button"
            className={`sl-vbtn ${loop ? 'active' : ''}`}
            onClick={() => setLoop((l) => !l)}
            title={t('循環播放', 'Loop')}
            aria-label={t('循環播放', 'Loop')}
          >
            <Repeat size={11} />
          </button>
          <button
            type="button"
            className="sl-vbtn"
            onClick={() => setMuted((m) => !m)}
            title={muted ? t('取消靜音', 'Unmute') : t('靜音', 'Mute')}
            aria-label={t('靜音切換', 'Toggle mute')}
          >
            {muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
          </button>
          <button
            type="button"
            className="sl-vbtn"
            onClick={enterFs}
            title={t('全螢幕影片', 'Fullscreen video')}
            aria-label={t('全螢幕影片', 'Fullscreen video')}
          >
            <Maximize2 size={11} />
          </button>
        </div>
      </div>
    </div>
  );
};

export const SlidesApp: React.FC = () => {
  const { lang, setLang, theme, toggleTheme, t } = useApp();
  const slides: any[] = deck.slides || [];
  const acts: any[] = deck.acts || [];
  const totalSec: number = deck.totalDurationSec || 1800;

  // Hydrate datasets for the 5 live embedded interactive widgets
  const explorableChartsData = useMemo(() => loadExplorableChartsData(), []);
  const phase9ExamplesManifest = useMemo(() => loadPhase9ExamplesManifest(), []);
  const appendixDatasetSpec = useMemo(() => loadAppendixDatasetSpec(), []);
  const mediaData = useMemo(() => loadMediaManifest(), []);
  const v41V50ChapterSpec = useMemo(() => loadV41V50ChapterSpec(), []);
  const v41V50MediaManifest = useMemo(() => loadV41V50MediaManifest(), []);
  const jepaLitAddendum = useMemo(() => loadJepaLitAddendum(), []);

  // Read initial slide from #slide-NN hash
  const parseSlideHash = useCallback((): number => {
    if (typeof window === 'undefined') return 0;
    const m = /slide-(\d+)/i.exec(window.location.hash || '');
    if (m) {
      const n = Number(m[1]) - 1;
      if (n >= 0 && n < slides.length) return n;
    }
    return 0;
  }, [slides.length]);

  const [slideIdx, setSlideIdx] = useState<number>(parseSlideHash);
  const [gridOpen, setGridOpen] = useState<boolean>(false);
  const [notesOpen, setNotesOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [lightboxImg, setLightboxImg] = useState<{ src: string; title: string; badge?: string } | null>(null);
  const [selectedQuadId, setSelectedQuadId] = useState<string>('ours');

  // Dual-video refs for Synced Play-Both
  const dualLeftRef = useRef<HTMLVideoElement | null>(null);
  const dualRightRef = useRef<HTMLVideoElement | null>(null);

  // Live 30:00 Presenter Timer
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Sync URL hash <-> slideIdx
  const goToSlide = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, nextIdx));
      setSlideIdx(clamped);
      const slug = slides[clamped]?.slug || `slide-${String(clamped + 1).padStart(2, '0')}`;
      try {
        const url = new URL(window.location.href);
        url.hash = slug;
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore
      }
    },
    [slides]
  );

  useEffect(() => {
    const onHash = () => setSlideIdx(parseSlideHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [parseSlideHash]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard & Clicker Navigation (respecting focused inputs/sliders/videos!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() || '';
      const isInteractiveControl =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'video' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        if (lightboxImg) setLightboxImg(null);
        else if (gridOpen) setGridOpen(false);
        else if (notesOpen) setNotesOpen(false);
        return;
      }

      if (isInteractiveControl) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && tag !== 'button')) {
        if (!gridOpen && !lightboxImg) {
          e.preventDefault();
          goToSlide(slideIdx + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (!gridOpen && !lightboxImg) {
          e.preventDefault();
          goToSlide(slideIdx - 1);
        }
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setGridOpen((v) => !v);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesOpen((v) => !v);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slideIdx, gridOpen, notesOpen, lightboxImg, goToSlide, toggleFullscreen]);

  const slide = slides[slideIdx] || slides[0];
  const actMeta = acts.find((a) => a.actNo === slide.actNo) || acts[0];

  // Live pacing verdict comparing elapsedSec against slide [startSec..endSec]
  const pacingStatus = useMemo(() => {
    if (elapsedSec === 0) return { labelZh: '待命 30:00', labelEn: 'Ready 30:00', color: 'var(--sl-ink-muted)' };
    if (elapsedSec < slide.startSec - 15) return { labelZh: '超前節奏 Ahead', labelEn: 'Ahead of Pace', color: 'var(--sl-cyan)' };
    if (elapsedSec > slide.endSec + 15) return { labelZh: '稍慢 Behind', labelEn: 'Behind Pace', color: 'var(--sl-rose)' };
    return { labelZh: '精準節奏 On Pace', labelEn: 'On Pace', color: 'var(--sl-emerald)' };
  }, [elapsedSec, slide.startSec, slide.endSec]);

  // Parse speakerNotes into clean 3-section blocks
  const parsedNotes = useMemo(() => {
    const raw: string = pickBi(slide.speakerNotes, lang);
    const lines = raw.split(/\n+/).filter(Boolean);
    return lines.map((ln) => {
      const m = /^(\[[^\]]+\])\s*(.*)$/.exec(ln);
      if (m) return { tag: m[1], body: m[2] };
      return { tag: '', body: ln };
    });
  }, [slide.speakerNotes, lang]);

  const playDualBoth = () => {
    const l = dualLeftRef.current;
    const r = dualRightRef.current;
    if (l && r) {
      if (l.paused || r.paused) {
        l.play().catch(() => {});
        r.play().catch(() => {});
      } else {
        l.pause();
        r.pause();
      }
    }
  };

  const backToPaperHref = `${getSiteRootPrefix()}${lang === 'en' ? '?lang=en' : ''}`;

  const renderLiveWidget = (widgetId: string) => {
    switch (widgetId) {
      case 'paradigm-race':
        return <ModelParadigmRace data={explorableChartsData} />;
      case 'modular-assembly-anim':
        return <ModularAssemblyAnimator />;
      case 'appendix-dataset-player':
        return <AppendixDatasetPlayer datasetSpec={appendixDatasetSpec} mediaMap={mediaData.map} />;
      case 'reward-hacking-sim':
        return <RewardHackingSimulator cases={phase9ExamplesManifest?.rewardHackingCases} />;
      case 'v50-jepa-ablation':
        return (
          <V50JepaAblationLab
            chapterSpec={v41V50ChapterSpec}
            mediaManifest={v41V50MediaManifest}
            jepaAddendum={jepaLitAddendum}
          />
        );
      default:
        return null;
    }
  };

  const renderSlideHeader = (compact = false) => (
    <div className="sl-header-block">
      <div className="sl-kicker-row">
        <span className="sl-kicker">
          <Sparkles size={13} />
          <span>{pickBi(slide.kicker, lang)}</span>
        </span>
        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', color: 'var(--sl-ink-muted)' }}>
          {slide.timeRangeLabel} · {slide.durationSec}s
        </span>
      </div>
      <h1 className={compact ? 'sl-title-compact' : 'sl-title'}>{pickBi(slide.title, lang)}</h1>
      {slide.analogy && (
        <div className="sl-analogy">
          <span>💡</span>
          <span>{pickBi(slide.analogy, lang)}</span>
        </div>
      )}
    </div>
  );

  const renderBigStats = () =>
    Array.isArray(slide.bigStats) && slide.bigStats.length > 0 ? (
      <div className="sl-stats-strip">
        {slide.bigStats.map((st: any, idx: number) => (
          <div key={idx} className="sl-stat-chip" data-accent={st.accent || 'cyan'}>
            <div className="sl-stat-val">{localizeMetric(st.value, lang)}</div>
            <div className="sl-stat-lbl">{pickBi(st.label, lang)}</div>
          </div>
        ))}
      </div>
    ) : null;

  const renderVicSpotlight = () => {
    if (!slide.vicSpotlight) return null;
    const badgeTxt =
      typeof slide.vicSpotlight === 'object' && slide.vicSpotlight.badge
        ? pickBi(slide.vicSpotlight.badge, lang)
        : 'Vic Hsu';
    const bodyTxt =
      typeof slide.vicSpotlight === 'object' && slide.vicSpotlight.text
        ? pickBi(slide.vicSpotlight.text, lang)
        : pickBi(slide.vicSpotlight, lang);
    if (!bodyTxt) return null;
    return (
      <div className="sl-vic-badge">
        <User size={15} style={{ color: 'var(--sl-indigo)', flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong style={{ color: 'var(--sl-indigo)', marginRight: 6 }}>{badgeTxt}:</strong>
          {bodyTxt}
        </div>
      </div>
    );
  };

  return (
    <div className="slides-shell" data-testid="slides-app" data-slide-no={String(slide.slideNo)}>
      {/* =================================================================
          TOP BAR (50px)
         ================================================================= */}
      <header className="sl-topbar">
        <div className="sl-topbar-left">
          <a href={backToPaperHref} className="sl-back-link" data-testid="slides-back-paper">
            <ArrowLeft size={13} />
            <span>{t('回到完整論文', 'Back to Paper')}</span>
          </a>
          <span className="sl-act-pill" title={pickBi(actMeta?.title, lang)}>
            {pickBi(actMeta?.title, lang)}
          </span>
        </div>

        {/* 24-Slide Segmented Progress Bar */}
        <div className="sl-act-progress" aria-label="Slide progress">
          {slides.map((s, idx) => (
            <button
              key={s.slug}
              type="button"
              className={`sl-act-seg ${idx === slideIdx ? 'active' : idx < slideIdx ? 'past' : ''}`}
              onClick={() => goToSlide(idx)}
              title={`${String(s.slideNo).padStart(2, '0')}. ${pickBi(s.title, lang)}`}
              aria-label={`Slide ${s.slideNo}`}
            />
          ))}
        </div>

        <div className="sl-topbar-right">
          <button
            type="button"
            data-testid="slides-lang-toggle"
            className="sl-tool-btn"
            onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
          >
            {lang === 'zh' ? 'EN' : '繁中'}
          </button>
          <button
            type="button"
            data-testid="slides-theme-toggle"
            className="sl-tool-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('切換亮色投影模式', 'Switch to Light Projector') : t('切換暗色劇院模式', 'Switch to Dark Cinema')}
          >
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            <span>{theme === 'dark' ? t('亮色投影', 'Projector') : t('暗色劇院', 'Cinema')}</span>
          </button>
          <button
            type="button"
            data-testid="slides-grid-btn"
            className={`sl-tool-btn ${gridOpen ? 'active' : ''}`}
            onClick={() => setGridOpen((v) => !v)}
            title={t('24 頁總覽 (G)', '24-Slide Overview (G)')}
          >
            <Grid size={13} />
            <span>{t('總覽', 'Grid')}</span>
          </button>
          <button
            type="button"
            data-testid="slides-notes-btn"
            className={`sl-tool-btn ${notesOpen ? 'active' : ''}`}
            onClick={() => setNotesOpen((v) => !v)}
            title={t('講者備忘與 30:00 計時器 (N)', 'Presenter Notes & Timer (N)')}
          >
            <FileText size={13} />
            <span>{t('講稿', 'Notes')}</span>
          </button>
          <button
            type="button"
            className="sl-tool-btn"
            onClick={() => window.print()}
            title={t('列印 / 存成 PDF', 'Print / Save PDF')}
            aria-label={t('列印', 'Print')}
          >
            <Printer size={13} />
          </button>
          <button
            type="button"
            data-testid="slides-fs-btn"
            className={`sl-tool-btn ${isFullscreen ? 'active' : ''}`}
            onClick={toggleFullscreen}
            title={t('全螢幕 (F)', 'Fullscreen (F)')}
            aria-label={t('全螢幕', 'Fullscreen')}
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </header>

      {/* =================================================================
          MAIN STAGE + OPTIONAL PRESENTER NOTES DRAWER
         ================================================================= */}
      <div className="sl-stage-wrap">
        <main
          className={`sl-stage ${slide.layout === 'cover-video' ? 'sl-stage-cover' : ''} ${slide.layout === 'live-widget' ? 'sl-stage-widget' : ''}`}
          data-testid={`slide-layout-${slide.layout}`}
        >
          {/* ---------------------------------------------------------------
              LAYOUT 1: COVER VIDEO (Slide 01)
             --------------------------------------------------------------- */}
          {slide.layout === 'cover-video' && (
            <div className="sl-cover-root">
              {slide.media?.videos?.[0] && (
                <video
                  src={resolvePublicAsset(slide.media.videos[0].src)}
                  poster={resolvePublicAsset(slide.media.videos[0].poster)}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="sl-cover-bg-video"
                />
              )}
              <div className="sl-cover-vignette" />
              <div className="sl-cover-content">
                <span className="sl-act-pill" style={{ fontSize: '0.78rem', padding: '6px 14px' }}>
                  <Sparkles size={13} />
                  {pickBi(slide.kicker, lang)}
                </span>
                <h1 className="sl-cover-title">{pickBi(slide.title, lang)}</h1>
                <p style={{ margin: 0, maxWidth: 820, fontSize: 'clamp(0.95rem, 1.3vw, 1.2rem)', color: 'var(--sl-ink-2)', lineHeight: 1.5 }}>
                  {pickBi(slide.analogy, lang)}
                </p>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '7px 16px', borderRadius: 999, background: 'var(--sl-card)', border: '1px solid var(--sl-border-strong)', fontSize: '0.86rem', fontWeight: 700 }}>
                  <User size={15} style={{ color: 'var(--sl-cyan)' }} />
                  <span>{deck.author || 'Vic Hsu'} · {pickBi(deck.coAuthor, lang) || 'AI Research Swarm'}</span>
                  <span style={{ color: 'var(--sl-ink-muted)', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.76rem' }}>
                    · {deck.dateSpan || 'Dec 16–28, 2026'} · 30:00 Keynote
                  </span>
                </div>
                <div className="sl-cover-stats-wrap">{renderBigStats()}</div>
                <button
                  type="button"
                  data-testid="slides-start-btn"
                  className="sl-cover-cta"
                  onClick={() => {
                    if (!timerRunning && elapsedSec === 0) setTimerRunning(true);
                    goToSlide(1);
                  }}
                >
                  <span>{t('開始 30 分鐘簡報', 'Start 30-Minute Keynote')}</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 2: SPLIT VIDEO (Slides 05, 07, 08, 11, 17)
              Special Ultra-Wide Full-Width Strip for Slide 17 (1920x264 5-Col!)
             --------------------------------------------------------------- */}
          {slide.layout === 'split-video' && (
            <div className="sl-canvas">
              {renderSlideHeader(true)}
              {slide.slug === 'slide-17' || slide.media?.videos?.[0]?.id === 'vid_v40_gate_e_dream_5col' ? (
                <div className="sl-ultrawide-wrap" data-testid="slide-ultrawide-dream">
                  {/* Full-Width 97vw Top 5-Col Video Theater + Aligned 5-Col Legend Bar */}
                  <div className="sl-ultrawide-top">
                    <div className="sl-ultrawide-cols">
                      <span className="sl-ultrawide-col-pill">{t('1. REAL +kf 真實畫面', '1. REAL +kf Ground Truth')}</span>
                      <span className="sl-ultrawide-col-pill">{t('2. 1-Step TF 單步教師', '2. 1-Step Teacher-Forced')}</span>
                      <span className="sl-ultrawide-col-pill accent-emerald">{t('3. Pure AR 世界模型自推', '3. Pure AR World Model')}</span>
                      <span className="sl-ultrawide-col-pill">{t('4. Pure Drift 2.63× 漂移', '4. Pure Drift (2.63×)')}</span>
                      <span className="sl-ultrawide-col-pill accent-rose">{t('5. Opp-Act 反向反事實 ~12×', '5. Opp-Act Counterfactual ~12×')}</span>
                    </div>
                    {slide.media?.videos?.[0] && (
                      <CinemaVideoPlayer
                        video={slide.media.videos[0]}
                        isSlideActive={true}
                        accent="var(--sl-cyan)"
                        lang={lang}
                        t={t}
                      />
                    )}
                  </div>

                  {/* Lower 2-Column Split: Story + Vic Spotlight (Left) vs Huge Zoomable 5x5 Cross-Dream Matrix (Right) */}
                  <div className="sl-ultrawide-bottom">
                    <div className="sl-story-col" style={{ justifyContent: 'space-between' }}>
                      <ul className="sl-bullets">
                        {((lang === 'zh' ? slide.bullets?.zh : slide.bullets?.en) ?? []).map((b: string, i: number) => (
                          <li key={i}>
                            <span className="sl-bullet-dot" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      {renderVicSpotlight()}
                      {renderBigStats()}
                    </div>

                    {slide.media?.images?.[0] && (
                      <div
                        className="sl-proof-card"
                        data-testid="slide-open-matrix-lightbox"
                        onClick={() =>
                          setLightboxImg({
                            src: resolvePublicAsset(slide.media.images[0].src),
                            title: pickBi(slide.media.images[0].label, lang),
                          })
                        }
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                          <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                            {pickBi(slide.media.images[0].label, lang)}
                          </span>
                          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                            <Maximize2 size={12} /> 85vh
                          </span>
                        </div>
                        <div className="sl-proof-media-well">
                          <img
                            src={resolvePublicAsset(slide.media.images[0].src)}
                            alt={pickBi(slide.media.images[0].label, lang)}
                            className="sl-proof-img"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="sl-split-grid">
                    <div className="sl-story-col">
                      <ul className="sl-bullets">
                        {((lang === 'zh' ? slide.bullets?.zh : slide.bullets?.en) ?? []).map((b: string, i: number) => (
                          <li key={i}>
                            <span className="sl-bullet-dot" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      {renderVicSpotlight()}
                    </div>

                    <div className="sl-media-col">
                      {slide.media?.videos?.[0] && (
                        <CinemaVideoPlayer
                          video={slide.media.videos[0]}
                          isSlideActive={true}
                          lang={lang}
                          t={t}
                        />
                      )}
                    </div>
                  </div>
                  {renderBigStats()}
                </>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 3: DUAL VIDEO (Slides 04, 12, 14)
             --------------------------------------------------------------- */}
          {slide.layout === 'dual-video' && (
            <div className="sl-canvas">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 540px' }}>{renderSlideHeader(true)}</div>
                <button
                  type="button"
                  data-testid="slides-play-both-btn"
                  className="sl-tool-btn active"
                  style={{ padding: '7px 14px', fontWeight: 700 }}
                  onClick={playDualBoth}
                >
                  <Play size={13} />
                  <span>{t('同步播放 / 暫停雙影片', 'Sync Play / Pause Both')}</span>
                </button>
              </div>

              <div className="sl-dual-grid">
                {slide.media?.videos?.[0] && (
                  <CinemaVideoPlayer
                    video={slide.media.videos[0]}
                    isSlideActive={true}
                    accent="var(--sl-rose)"
                    compact={true}
                    externalVideoRef={dualLeftRef}
                    lang={lang}
                    t={t}
                  />
                )}
                {slide.media?.videos?.[1] && (
                  <CinemaVideoPlayer
                    video={slide.media.videos[1]}
                    isSlideActive={true}
                    accent="var(--sl-emerald)"
                    compact={true}
                    externalVideoRef={dualRightRef}
                    lang={lang}
                    t={t}
                  />
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)', gap: 12, alignItems: 'center' }}>
                {renderBigStats()}
                {renderVicSpotlight() || (
                  <ul className="sl-bullets">
                    {(lang === 'zh' ? slide.bullets?.zh : slide.bullets?.en || []).slice(0, 2).map((b: string, i: number) => (
                      <li key={i} style={{ fontSize: '0.82rem' }}>
                        <span className="sl-bullet-dot" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 4: LIVE INTERACTIVE WIDGET (Slides 06, 09, 13, 15, 20)
              Ultra-Compact Single-Row Header + Keynote Full-Stage Host!
             --------------------------------------------------------------- */}
          {slide.layout === 'live-widget' && (
            <>
              <div className="sl-widget-header-compact">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 420px' }}>
                  <span className="sl-act-pill" style={{ fontSize: '0.67rem', padding: '2px 8px', flexShrink: 0 }}>
                    <Zap size={11} /> LIVE DEMO
                  </span>
                  <h1
                    className="sl-title-compact"
                    style={{
                      fontSize: 'clamp(1.0rem, 1.42vw, 1.52rem)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={pickBi(slide.title, lang)}
                  >
                    {pickBi(slide.title, lang)}
                  </h1>
                </div>
                <div
                  className="sl-analogy"
                  style={{ padding: '4px 10px', fontSize: 'clamp(0.74rem, 0.88vw, 0.92rem)', maxWidth: '46%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  title={pickBi(slide.analogy, lang)}
                >
                  <span>💡</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{pickBi(slide.analogy, lang)}</span>
                </div>
              </div>
              <div className="sl-widget-scroll-frame" data-testid={`slide-live-widget-${slide.widgetId}`}>
                <div className="sl-widget-host">
                  {renderLiveWidget(slide.widgetId)}
                </div>
              </div>
            </>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 5: VISUAL PROOF (Slides 10, 18, 21)
             --------------------------------------------------------------- */}
          {slide.layout === 'visual-proof' && (
            <div className="sl-canvas">
              {renderSlideHeader(true)}

              {/* Special Case Slide 18: 42% Left Table & Bullets + 58% MASSIVE Full-Height Stage 5 Video! */}
              {slide.media?.videos?.length > 0 ? (
                <div className="sl-split-grid sl-split-table">
                  <div className="sl-story-col">
                    <ul className="sl-bullets">
                      {((lang === 'zh' ? slide.bullets?.zh : slide.bullets?.en) ?? []).map((b: string, i: number) => (
                        <li key={i} style={{ fontSize: 'clamp(0.84rem, 0.98vw, 1.15rem)' }}>
                          <span className="sl-bullet-dot" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    {Array.isArray(slide.comparisonRows) && slide.comparisonRows.length > 0 && (
                      <div className="paper-table-wrap" style={{ background: 'var(--sl-card)' }}>
                        <table className="paper-table" style={{ fontSize: 'clamp(0.76rem, 0.86vw, 0.96rem)' }}>
                          <thead>
                            <tr>
                              <th>{t('世代', 'Ver')}</th>
                              <th>{t('參數量', 'Params')}</th>
                              <th>{t('雙踏板衝突', 'Dual-Pedal')}</th>
                              <th>{t('實機神經轉向', 'Neural Steer')}</th>
                              <th>ANE</th>
                            </tr>
                          </thead>
                          <tbody>
                            {slide.comparisonRows.map((row: any) => {
                              const isV41 = row.version === 'V4.1';
                              return (
                                <tr
                                  key={row.version}
                                  style={
                                    isV41
                                      ? { background: 'color-mix(in srgb, var(--sl-emerald) 16%, transparent)', fontWeight: 800 }
                                      : undefined
                                  }
                                >
                                  <td>{row.version}</td>
                                  <td style={{ fontFamily: 'JetBrains Mono, monospace' }}>{row.params}</td>
                                  <td>{localizeMetric(row.pedal, lang)}</td>
                                  <td style={{ color: isV41 ? 'var(--sl-emerald)' : undefined }}>{localizeMetric(row.neuralSteer, lang)}</td>
                                  <td style={{ fontFamily: 'JetBrains Mono, monospace' }}>{row.aneMs}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8, width: '100%', minWidth: 0 }}>
                      {renderVicSpotlight()}
                      {slide.media?.images?.[0] && (
                        <button
                          type="button"
                          className="sl-tool-btn active"
                          style={{ padding: '6px 12px' }}
                          onClick={() =>
                            setLightboxImg({
                              src: resolvePublicAsset(slide.media.images[0].src),
                              title: pickBi(slide.media.images[0].label, lang),
                              badge: pickBi(slide.media.images[0].highlightBadge, lang),
                            })
                          }
                        >
                          <Maximize2 size={13} />
                          <span>{t('檢視 Val-50 人類實操 85vh 大圖', 'Inspect Val-50 Human Audit (85vh)')}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="sl-media-col">
                    <CinemaVideoPlayer
                      video={slide.media.videos[0]}
                      isSlideActive={true}
                      accent="var(--sl-emerald)"
                      lang={lang}
                      t={t}
                    />
                  </div>
                </div>
              ) : (
                /* Full-Bleed Image Proof Gallery (Slides 10 & 21) — Pairs Bullets Inside Card Footer: ZERO Hollow Void! */
                <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(() => {
                    const imgs: any[] = slide.media?.images || [];
                    const bulletsList: string[] = (lang === 'zh' ? slide.bullets?.zh : slide.bullets?.en) ?? [];
                    return (
                      <div className={imgs.length >= 3 ? 'sl-proof-grid-3' : 'sl-proof-grid-2'}>
                        {imgs.map((img: any, idx: number) => {
                          // Pair bullet[idx] into card idx (on 2-card Slide 21, include any extra bullet[2] on card 2)
                          const cardBullets =
                            imgs.length === 2 && idx === 1
                              ? bulletsList.slice(1)
                              : bulletsList[idx]
                              ? [bulletsList[idx]]
                              : [];
                          return (
                            <div
                              key={img.id}
                              className="sl-proof-card"
                              data-testid={`slide-proof-${img.id}`}
                              onClick={() =>
                                setLightboxImg({
                                  src: resolvePublicAsset(img.src),
                                  title: pickBi(img.label, lang),
                                  badge: pickBi(img.highlightBadge, lang),
                                })
                              }
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                {img.highlightBadge && (
                                  <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                                    {pickBi(img.highlightBadge, lang)}
                                  </span>
                                )}
                                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                                  <Maximize2 size={11} /> 85vh
                                </span>
                              </div>
                              <div className="sl-proof-media-well">
                                <img
                                  src={resolvePublicAsset(img.src)}
                                  alt={pickBi(img.label, lang)}
                                  className="sl-proof-img"
                                  loading="lazy"
                                />
                              </div>
                              <div className="sl-proof-footer">
                                <div className="sl-proof-caption">{pickBi(img.label, lang)}</div>
                                {cardBullets.map((cb, bi) => (
                                  <div key={bi} className="sl-proof-bullet">
                                    <span className="sl-bullet-dot" style={{ marginTop: '0.45em', width: 6, height: 6 }} />
                                    <span>{cb}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                  {renderVicSpotlight()}
                </div>
              )}

              {renderBigStats()}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 6: METRICS CARDS BENTO (Slides 02, 16, 19, 23)
             --------------------------------------------------------------- */}
          {slide.layout === 'metrics-cards' && (
            <div className="sl-canvas">
              {renderSlideHeader()}
              <div className="sl-bento-grid">
                {(slide.cards || []).map((card: any, idx: number) => (
                  <div key={idx} className="sl-bento-card" data-accent={card.accent || 'cyan'}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--sl-ink-muted)', gap: 8 }}>
                      <span className="sl-bento-title">
                        {pickBi(card.title, lang)}
                      </span>
                      {renderCardIcon(card.icon)}
                    </div>
                    <div className="sl-bento-metric">{localizeMetric(card.metric, lang)}</div>
                    <p className="sl-bento-detail">
                      {pickBi(card.detail, lang)}
                    </p>
                  </div>
                ))}
              </div>
              {renderVicSpotlight()}
              {renderBigStats()}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 7: TIMELINE (Slide 03)
             --------------------------------------------------------------- */}
          {slide.layout === 'timeline' && (
            <div className="sl-canvas">
              {renderSlideHeader()}
              <div className="sl-timeline-track">
                {(slide.timelineSteps || []).map((st: any, idx: number) => (
                  <div key={idx} className="sl-timeline-node" data-accent={st.accent || 'cyan'}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <span className="sl-tl-stage">
                        {st.stage}
                      </span>
                      <span className="sl-tl-dates">
                        {st.dates}
                      </span>
                    </div>
                    <strong className="sl-tl-name">
                      {pickBi(st.name, lang)}
                    </strong>
                    <div className="sl-tl-metric">
                      {localizeMetric(st.metric, lang)}
                    </div>
                    <div className="sl-tl-pivot">
                      <strong style={{ color: 'var(--sl-amber)', display: 'block', fontSize: '0.78em', marginBottom: 3 }}>
                        {t('關鍵轉折', 'Key Pivot')}
                      </strong>
                      {pickBi(st.pivot, lang)}
                    </div>
                  </div>
                ))}
              </div>
              {renderVicSpotlight()}
              {renderBigStats()}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 8: 2D SOTA QUADRANT SCATTER CHART (Slide 22)
             --------------------------------------------------------------- */}
          {slide.layout === 'quadrant' && slide.quadrantData && (
            <div className="sl-canvas">
              {renderSlideHeader(true)}
              <div className="sl-quadrant-grid">
                <div className="sl-story-col">
                  <ul className="sl-bullets">
                    {(lang === 'zh' ? slide.bullets?.zh : slide.bullets?.en || []).map((b: string, i: number) => (
                      <li key={i}>
                        <span className="sl-bullet-dot" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  {(() => {
                    const pts: any[] = slide.quadrantData.points || [];
                    const sel = pts.find((p) => p.id === selectedQuadId) || pts[pts.length - 1];
                    if (!sel) return null;
                    const grpCol = sel.group === 'ours' ? 'var(--sl-emerald)' : sel.group === 'partial' ? 'var(--sl-amber)' : 'var(--sl-rose)';
                    return (
                      <div
                        data-testid="slide-quadrant-detail"
                        style={{
                          padding: '12px 14px',
                          borderRadius: 12,
                          background: 'var(--sl-card)',
                          border: `1.5px solid ${grpCol}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', color: grpCol, fontWeight: 800 }}>
                          {sel.group === 'ours' ? t('🏆 單機邊緣實戰勝出', '🏆 SINGLE-M4 EDGE WINNER') : sel.group === 'partial' ? t('⚡ 部分適配參考', '⚡ PARTIAL ADAPT') : t('⛔ 黑盒 PS5 受阻', '⛔ BLOCKED ON BLACK-BOX PS5')}
                        </div>
                        <strong style={{ fontSize: '1.0rem', color: 'var(--sl-ink)' }}>{sel.label}</strong>
                        <span style={{ fontSize: '0.84rem', color: 'var(--sl-ink-2)' }}>{pickBi(sel.note, lang)}</span>
                      </div>
                    );
                  })()}
                </div>

                {/* Custom Crisp Full-Height SVG 2D SOTA Quadrant (70% width!) */}
                <div className="sl-quadrant-stage">
                  <svg viewBox="0 0 640 370" preserveAspectRatio="xMidYMid meet" className="sl-quadrant-svg">
                    {/* Quadrant Shading (Top-Right Winning Zone) */}
                    <rect x="64" y="24" width="548" height="292" rx="8" fill="#0f172a" stroke="rgba(148,163,184,0.22)" />
                    <rect x="338" y="24" width="274" height="146" fill="rgba(16,185,129,0.12)" />
                    <line x1="338" y1="24" x2="338" y2="316" stroke="rgba(148,163,184,0.28)" strokeDasharray="5 5" />
                    <line x1="64" y1="170" x2="612" y2="170" stroke="rgba(148,163,184,0.28)" strokeDasharray="5 5" />

                    <text x="598" y="44" textAnchor="end" fill="#6ee7b7" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      {t('單機 60Hz 黑盒實戰區', '60Hz EDGE BLACK-BOX ZONE')}
                    </text>

                    {/* Axes Labels */}
                    <text x="338" y="356" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
                      {pickBi(slide.quadrantData.xAxis?.label, lang)}
                    </text>
                    <text x="68" y="336" textAnchor="start" fill="#94a3b8" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                      {pickBi(slide.quadrantData.xAxis?.low, lang)}
                    </text>
                    <text x="608" y="336" textAnchor="end" fill="#6ee7b7" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                      {pickBi(slide.quadrantData.xAxis?.high, lang)}
                    </text>
                    <text x="20" y="170" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontWeight="700" fontFamily="Inter, sans-serif" transform="rotate(-90 20 170)">
                      {pickBi(slide.quadrantData.yAxis?.label, lang)}
                    </text>

                    {(slide.quadrantData.points || []).map((pt: any) => {
                      const cx = 64 + (pt.x / 100) * 548;
                      const cy = 316 - (pt.y / 100) * 292;
                      const isOurs = pt.group === 'ours';
                      const isSel = pt.id === selectedQuadId;
                      const fill = isOurs ? '#10b981' : pt.group === 'partial' ? '#f59e0b' : '#f43f5e';
                      const anchor = pt.x > 72 ? 'end' : 'start';
                      const dx = pt.x > 72 ? -12 : 12;
                      return (
                        <g
                          key={pt.id}
                          style={{ cursor: 'pointer' }}
                          onMouseEnter={() => setSelectedQuadId(pt.id)}
                          onClick={() => setSelectedQuadId(pt.id)}
                        >
                          {isOurs && <circle cx={cx} cy={cy} r="16" fill="rgba(16,185,129,0.22)" stroke="#34d399" strokeWidth="1.5" />}
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isOurs ? 8 : isSel ? 7.2 : 5.5}
                            fill={fill}
                            stroke={isSel ? '#ffffff' : '#0f172a'}
                            strokeWidth={isSel ? 2.2 : 1.4}
                          />
                          <text
                            x={cx + dx}
                            y={cy + 4}
                            textAnchor={anchor}
                            fill={isOurs ? '#ecfdf5' : isSel ? '#ffffff' : '#cbd5e1'}
                            fontSize={isOurs ? '11.2' : '9.6'}
                            fontWeight={isOurs || isSel ? '800' : '600'}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
              {renderBigStats()}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 9: CLOSING FINALE (Slide 24)
             --------------------------------------------------------------- */}
          {slide.layout === 'closing' && (
            <div className="sl-canvas">
              {renderSlideHeader()}
              {renderBigStats()}
              <ul className="sl-bullets">
                {(lang === 'zh' ? slide.bullets?.zh : slide.bullets?.en || []).map((b: string, i: number) => (
                  <li key={i}>
                    <span className="sl-bullet-dot" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="sl-closing-links">
                {(slide.closingLinks || []).map((lk: any, idx: number) => (
                  <a
                    key={idx}
                    href={resolvePaperHref(lk.href, lang)}
                    className="sl-closing-card"
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="sl-act-pill" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                        {lk.badge}
                      </span>
                      <ExternalLink size={14} style={{ color: 'var(--sl-cyan)' }} />
                    </div>
                    <strong style={{ fontSize: '0.96rem', color: 'var(--sl-ink)', marginTop: 4 }}>
                      {pickBi(lk.label, lang)}
                    </strong>
                  </a>
                ))}
              </div>
              <div style={{ textAlign: 'center', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem', color: 'var(--sl-ink-muted)' }}>
                {deck.author || 'Vic Hsu'} · {pickBi(deck.coAuthor, lang) || 'AI Research Swarm'} · {t('感謝聆聽 · 歡迎現場提問 Q&A！', 'Thank You · Floor Open for Live Q&A!')}
              </div>
            </div>
          )}
        </main>

        {/* =================================================================
            PRESENTER NOTES & LIVE 30:00 PACING TIMER DRAWER (`N`)
           ================================================================= */}
        {notesOpen && (
          <aside className="sl-notes-drawer" data-testid="slides-notes-drawer" aria-label="Presenter notes">
            <div className="sl-notes-timer-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', fontWeight: 800, color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={13} /> {t('30:00 演講配速計時器', '30:00 PACING TIMER')}
                </span>
                <button type="button" className="sl-vbtn" onClick={() => setNotesOpen(false)} aria-label="Close notes">
                  <X size={12} />
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '1.65rem', fontWeight: 800, color: 'var(--sl-ink)' }} data-testid="slides-timer-display">
                  {formatMMSS(elapsedSec)} <span style={{ fontSize: '0.82rem', color: 'var(--sl-ink-muted)', fontWeight: 600 }}>/ {formatMMSS(totalSec)}</span>
                </div>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', fontWeight: 800, color: pacingStatus.color }}>
                  {t(pacingStatus.labelZh, pacingStatus.labelEn)}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'inline-flex', gap: 5 }}>
                  <button type="button" data-testid="slides-timer-toggle" className="sl-vbtn primary" onClick={() => setTimerRunning((r) => !r)}>
                    {timerRunning ? <Pause size={11} /> : <Play size={11} />}
                    {timerRunning ? t('暫停', 'Pause') : t('開始計時', 'Start')}
                  </button>
                  <button
                    type="button"
                    className="sl-vbtn"
                    onClick={() => {
                      setTimerRunning(false);
                      setElapsedSec(0);
                    }}
                  >
                    <RotateCcw size={11} /> {t('歸零', 'Reset')}
                  </button>
                </div>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', color: 'var(--sl-ink-muted)' }}>
                  {t('本頁目標', 'Target')}: {slide.timeRangeLabel} ({slide.durationSec}s)
                </span>
              </div>
            </div>

            <div className="sl-notes-body">
              {parsedNotes.map((blk, i) => (
                <div key={i} className="sl-note-card">
                  {blk.tag && (
                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.71rem', fontWeight: 800, color: i === 2 ? 'var(--sl-amber)' : i === 0 ? 'var(--sl-cyan)' : 'var(--sl-emerald)', marginBottom: 4 }}>
                      {blk.tag}
                    </div>
                  )}
                  <div>{blk.body}</div>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>

      {/* =================================================================
          BOTTOM REMOTE BAR (50px)
         ================================================================= */}
      <footer className="sl-bottombar">
        <div className="sl-nav-group">
          <button
            type="button"
            data-testid="slides-prev-btn"
            className="sl-nav-btn"
            disabled={slideIdx === 0}
            onClick={() => goToSlide(slideIdx - 1)}
          >
            <ChevronLeft size={15} />
            <span>{t('上一頁', 'Prev')}</span>
          </button>
          <span
            data-testid="slides-counter"
            style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem', fontWeight: 800, color: 'var(--sl-ink)', minWidth: 64, textAlign: 'center' }}
          >
            {String(slide.slideNo).padStart(2, '0')} / {slides.length}
          </span>
          <button
            type="button"
            data-testid="slides-next-btn"
            className="sl-nav-btn primary"
            disabled={slideIdx === slides.length - 1}
            onClick={() => goToSlide(slideIdx + 1)}
          >
            <span>{t('下一頁', 'Next')}</span>
            <ChevronRight size={15} />
          </button>
        </div>

        <button
          type="button"
          className="sl-tool-btn"
          onClick={() => setNotesOpen((v) => !v)}
          style={{ fontFamily: 'JetBrains Mono, monospace' }}
        >
          <Clock size={13} style={{ color: pacingStatus.color }} />
          <span>{formatMMSS(elapsedSec)} / 30:00</span>
          <span style={{ color: 'var(--sl-ink-muted)' }}>· {slide.timeRangeLabel}</span>
        </button>

        <div className="sl-kbd-hints">
          <span><kbd className="sl-kbd">←</kbd> <kbd className="sl-kbd">→</kbd> {t('翻頁', 'Nav')}</span>
          <span><kbd className="sl-kbd">G</kbd> {t('總覽', 'Grid')}</span>
          <span><kbd className="sl-kbd">N</kbd> {t('講稿', 'Notes')}</span>
          <span><kbd className="sl-kbd">F</kbd> {t('全螢幕', 'Full')}</span>
        </div>
      </footer>

      {/* =================================================================
          24-SLIDE OVERVIEW GRID MODAL (`G`)
         ================================================================= */}
      {gridOpen && (
        <div className="sl-modal-backdrop" onClick={() => setGridOpen(false)} data-testid="slides-grid-modal">
          <div className="sl-grid-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--sl-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: '1.05rem', color: 'var(--sl-ink)' }}>
                  {t('24 頁 · 30 分鐘簡報全覽（點擊任一頁即跳轉）', '24-Slide · 30-Minute Keynote Overview (Click any slide to jump)')}
                </strong>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', color: 'var(--sl-ink-muted)', marginTop: 2 }}>
                  {deck.author || 'Vic Hsu'} · {pickBi(deck.coAuthor, lang) || 'AI Research Swarm'} · 6 Acts · 30:00 Exact
                </div>
              </div>
              <button type="button" className="sl-tool-btn" onClick={() => setGridOpen(false)} data-testid="slides-grid-close">
                <X size={14} /> {t('關閉', 'Close')}
              </button>
            </div>
            <div className="sl-grid-scroll">
              {acts.map((act: any) => {
                const actSlides = slides.filter((s) => s.actNo === act.actNo);
                return (
                  <div key={act.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="sl-act-pill">{pickBi(act.title, lang)}</span>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', color: 'var(--sl-ink-muted)' }}>
                        {act.timeRangeLabel} ({Math.round(act.durationSec / 60)}m {act.durationSec % 60 ? `${act.durationSec % 60}s` : ''})
                      </span>
                    </div>
                    <div className="sl-grid-cards">
                      {actSlides.map((s) => {
                        const isCur = s.slideNo - 1 === slideIdx;
                        return (
                          <button
                            key={s.slug}
                            type="button"
                            data-testid={`slides-grid-tile-${s.slideNo}`}
                            className={`sl-grid-tile ${isCur ? 'active' : ''}`}
                            onClick={() => {
                              goToSlide(s.slideNo - 1);
                              setGridOpen(false);
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)' }}>
                              <strong>#{String(s.slideNo).padStart(2, '0')} · {s.layout}</strong>
                              <span style={{ color: 'var(--sl-ink-muted)' }}>{s.durationSec}s</span>
                            </div>
                            <div style={{ fontWeight: 700, fontSize: '0.82rem', lineHeight: 1.35, color: 'var(--sl-ink)' }}>
                              {pickBi(s.title, lang)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          85vh PROOF IMAGE LIGHTBOX
         ================================================================= */}
      {lightboxImg && (
        <div className="sl-modal-backdrop" onClick={() => setLightboxImg(null)} data-testid="slides-lightbox">
          <div className="sl-lightbox-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '12px 18px', borderBottom: '1px solid rgba(148,163,184,0.22)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                {lightboxImg.badge && <span className="sl-act-pill">{lightboxImg.badge}</span>}
                <strong style={{ color: '#f8fafc', fontSize: '0.92rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {lightboxImg.title}
                </strong>
              </div>
              <button type="button" className="sl-vbtn" onClick={() => setLightboxImg(null)} data-testid="slides-lightbox-close">
                <X size={13} /> {t('關閉 (Esc)', 'Close (Esc)')}
              </button>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img
                src={lightboxImg.src}
                alt={lightboxImg.title}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 8 }}
              />
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          PRINT / PDF FULL 24-SLIDE EXPORT VIEW (visible only in @media print)
         ================================================================= */}
      <div className="sl-print-deck">
        {slides.map((s) => (
          <section key={s.slug} className="sl-print-page">
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.76rem', color: '#0284c7', marginBottom: 6 }}>
              SLIDE {String(s.slideNo).padStart(2, '0')} / {slides.length} · {s.timeRangeLabel} · {pickBi(s.kicker, lang)}
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.6rem' }}>{pickBi(s.title, lang)}</h2>
            {s.analogy && <p style={{ fontWeight: 600, color: '#b45309', margin: '0 0 10px' }}>💡 {pickBi(s.analogy, lang)}</p>}
            <ul>
              {(lang === 'zh' ? s.bullets?.zh : s.bullets?.en || []).map((b: string, i: number) => (
                <li key={i} style={{ marginBottom: 5 }}>{b}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};
