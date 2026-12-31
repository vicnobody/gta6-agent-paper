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
  Radio,
  Volume1,
  Box,
  GitBranch,
  CheckCircle2,
} from 'lucide-react';
import slidesDeckRaw from '@data/slides_deck.json';
import { useApp } from '../utils/i18n';
import { getSiteRootPrefix, resolvePublicAsset } from '../utils/assetUrl';
import {
  loadAppendixDatasetSpec,
  loadExplorableChartsData,
  loadFsmHierarchyData,
  loadJepaLitAddendum,
  loadMediaManifest,
  loadPhase9ExamplesManifest,
  loadV41V50ChapterSpec,
  loadV41V50MediaManifest,
} from '../utils/researchData';
import { ModelParadigmRace } from '../widgets/ModelParadigmRace';
import { ModularAssemblyAnimator } from '../widgets/ModularAssemblyAnimator';
import { FiveLayerControlAnimator } from '../widgets/FiveLayerControlAnimator';
import { Sharp3DSceneExplorer } from '../widgets/Sharp3DSceneExplorer';
import { ControlHierarchyAndCallGraph } from '../widgets/ControlHierarchyAndCallGraph';
import { AppendixDatasetPlayer } from '../widgets/AppendixDatasetPlayer';
import { RewardHackingSimulator } from '../widgets/RewardHackingSimulator';
import { V50JepaAblationLab } from '../widgets/V50JepaAblationLab';
import {
  AudioSoundboardPanel,
  QteLoopWallPanel,
  ThrottleCutTelemetryPanel,
  NavCondAnatomyStrip,
  AntiBlurProofsStrip,
  OpticalFlowGuideCard,
  OpticalFlowMediaSwitcher,
} from './SlideEvidencePanels';
import {
  SLIDE_LANG_OPTIONS,
  UI_I18N,
  detectInitialSlideLang,
  htmlLangFor,
  loadLocalizedDeck,
  localizeMetric,
  pickList,
  pickText,
  type SlideLang,
  type SlideUiStrings,
} from './slideI18n';

const baseDeck = slidesDeckRaw as any;

function formatMMSS(totalSec: number): string {
  const neg = totalSec < 0;
  const s = Math.abs(Math.floor(totalSec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${neg ? '-' : ''}${mm}:${ss}`;
}

function resolvePaperHref(rawHref: string, lang: SlideLang): string {
  const root = getSiteRootPrefix(); // '../' inside /slides/
  let target = rawHref || './';
  target = target
    .replace('#v41-v50-ablation', '#sec-6-stage5-v41-v50')
    .replace('#sec-7-literature', '#sec-7-related-work');
  const hashIdx = target.indexOf('#');
  const hash = hashIdx >= 0 ? target.slice(hashIdx) : '';
  const langQuery = lang === 'zh' ? '' : '?lang=en';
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
    case 'radio': return <Radio size={18} />;
    case 'volume': return <Volume1 size={18} />;
    case 'box': return <Box size={18} />;
    case 'git-branch': return <GitBranch size={18} />;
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
  video: { id: string; src: string; poster?: string; label?: any; cueSec?: number };
  isSlideActive: boolean;
  accent?: string;
  compact?: boolean;
  externalVideoRef?: React.MutableRefObject<HTMLVideoElement | null>;
  lang: SlideLang;
  ui: SlideUiStrings;
}

const CinemaVideoPlayer: React.FC<CinemaVideoProps> = ({
  video,
  isSlideActive,
  accent = 'var(--sl-cyan)',
  compact = false,
  externalVideoRef,
  lang,
  ui,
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
            {pickText(video.label, lang)}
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
        aria-label={ui.videoTimeline}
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
            {playing ? ui.pause : ui.play}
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
            title={ui.loop}
            aria-label={ui.loop}
          >
            <Repeat size={11} />
          </button>
          <button
            type="button"
            className="sl-vbtn"
            onClick={() => setMuted((m) => !m)}
            title={muted ? ui.unmute : ui.mute}
            aria-label={muted ? ui.unmute : ui.mute}
          >
            {muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
          </button>
          <button
            type="button"
            className="sl-vbtn"
            onClick={enterFs}
            title={ui.fullscreenVideo}
            aria-label={ui.fullscreenVideo}
          >
            <Maximize2 size={11} />
          </button>
        </div>
      </div>
    </div>
  );
};

export const SlidesApp: React.FC = () => {
  const { setLang: setWidgetLang, theme, toggleTheme } = useApp();
  const [slideLang, setSlideLangState] = useState<SlideLang>(detectInitialSlideLang);

  const setSlideLang = useCallback(
    (next: SlideLang) => {
      setSlideLangState(next);
      // Sync embedded paper widgets cleanly (zh -> zh; en/kr/jp -> en) without clobbering URL
      setWidgetLang(next === 'zh' ? 'zh' : 'en');
      try {
        localStorage.setItem('gta6-slides-lang', next);
        const url = new URL(window.location.href);
        url.searchParams.set('lang', next);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore
      }
      document.documentElement.lang = htmlLangFor(next);
    },
    [setWidgetLang]
  );

  // Sync initial <html lang> & embedded widget lang on mount
  useEffect(() => {
    document.documentElement.lang = htmlLangFor(slideLang);
    setWidgetLang(slideLang === 'zh' ? 'zh' : 'en');
  }, [slideLang, setWidgetLang]);

  const ui = UI_I18N[slideLang];

  // Hydrate localized deck (merges KR/JP overlay cleanly whenever present)
  const deck = useMemo(() => loadLocalizedDeck(baseDeck, slideLang), [slideLang]);
  const slides: any[] = deck.slides || [];
  const acts: any[] = deck.acts || [];
  const totalSec: number = deck.totalDurationSec || 1800;
  const totalMins: number = Math.max(1, Math.round(totalSec / 60));
  const totalMMSS: string = formatMMSS(totalSec);

  // Hydrate datasets for all 6 live embedded interactive widgets
  const explorableChartsData = useMemo(() => loadExplorableChartsData(), []);
  const fsmHierarchyData = useMemo(() => loadFsmHierarchyData(), []);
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
  const [lightboxVideo, setLightboxVideo] = useState<{ src: string; poster?: string; title: string; cue?: string } | null>(null);
  const [selectedQuadId, setSelectedQuadId] = useState<string>('ours');
  const [qteViewMode, setQteViewMode] = useState<'wall' | 'videos'>('wall');
  const [dreamRightTab, setDreamRightTab] = useState<'antiblur' | 'matrix'>('antiblur');

  // Dual-video refs for Synced Play-Both
  const dualLeftRef = useRef<HTMLVideoElement | null>(null);
  const dualRightRef = useRef<HTMLVideoElement | null>(null);

  // Dynamic Live Pacing Timer (auto-adapts to 30:00 or 60:00!)
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Sync URL hash <-> slideIdx
  const goToSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      setSlideIdx(clamped);
      const slug = slides[clamped]?.slug || `slide-${String(clamped + 1).padStart(2, '0')}`;
      if (typeof window !== 'undefined' && window.location.hash !== `#${slug}`) {
        window.history.replaceState(null, '', `#${slug}`);
      }
    },
    [slides]
  );

  useEffect(() => {
    const onHash = () => setSlideIdx(parseSlideHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [parseSlideHash]);

  // Fullscreen listener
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

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (lightboxVideo) setLightboxVideo(null);
        else if (lightboxImg) setLightboxImg(null);
        else if (gridOpen) setGridOpen(false);
        else if (notesOpen) setNotesOpen(false);
        return;
      }
      if (lightboxImg || lightboxVideo || gridOpen) return;

      const curSlide = slides[slideIdx];
      const isSharp3dSlide =
        curSlide?.widgetId === 'sharp-3d-explorer' || curSlide?.slug === 'slide-29';

      if (e.key === 'ArrowRight' || (!isSharp3dSlide && e.key === 'PageDown') || e.key === ' ') {
        e.preventDefault();
        goToSlide(slideIdx + 1);
      } else if (e.key === 'ArrowLeft' || (!isSharp3dSlide && e.key === 'PageUp')) {
        e.preventDefault();
        goToSlide(slideIdx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(slides.length - 1);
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
  }, [slideIdx, slides.length, gridOpen, notesOpen, lightboxImg, lightboxVideo, goToSlide, toggleFullscreen]);

  const slide = slides[slideIdx] || slides[0];
  const actMeta = acts.find((a) => a.actNo === slide.actNo) || acts[0];

  // Live pacing verdict comparing elapsedSec against slide [startSec..endSec]
  const pacingStatus = useMemo(() => {
    if (elapsedSec === 0) return { label: ui.readyPace(totalMMSS), color: 'var(--sl-ink-muted)' };
    if (elapsedSec < slide.startSec - 15) return { label: ui.aheadPace, color: 'var(--sl-cyan)' };
    if (elapsedSec > slide.endSec + 15) return { label: ui.behindPace, color: 'var(--sl-rose)' };
    return { label: ui.onPace, color: 'var(--sl-emerald)' };
  }, [elapsedSec, slide.startSec, slide.endSec, ui, totalMMSS]);

  // Parse speakerNotes into clean blocks
  const parsedNotes = useMemo(() => {
    const raw: string = pickText(slide.speakerNotes, slideLang);
    const lines = raw.split(/\n+/).filter(Boolean);
    return lines.map((ln) => {
      const m = /^(\[[^\]]+\])\s*(.*)$/.exec(ln);
      if (m) return { tag: m[1], body: m[2] };
      return { tag: '', body: ln };
    });
  }, [slide.speakerNotes, slideLang]);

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

  const backToPaperHref = `${getSiteRootPrefix()}${slideLang === 'zh' ? '' : '?lang=en'}`;

  const renderLiveWidget = (widgetId: string) => {
    switch (widgetId) {
      case 'paradigm-race':
        return <ModelParadigmRace data={explorableChartsData} />;
      case 'modular-assembly-anim':
        return <ModularAssemblyAnimator />;
      case 'five-layer-control-anim':
        return <FiveLayerControlAnimator slideLang={slideLang} />;
      case 'sharp-3d-explorer':
        return <Sharp3DSceneExplorer slideLang={slideLang} onInspectImage={(req) => setLightboxImg(req)} />;
      case 'control-hierarchy-callgraph':
      case 'hierarchy-fsm-callgraph':
        return <ControlHierarchyAndCallGraph data={fsmHierarchyData} />;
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
          <span>{pickText(slide.kicker, slideLang)}</span>
        </span>
        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', color: 'var(--sl-ink-muted)' }}>
          {slide.timeRangeLabel} · {slide.durationSec}s
        </span>
      </div>
      <h1 className={compact ? 'sl-title-compact' : 'sl-title'}>{pickText(slide.title, slideLang)}</h1>
      {slide.analogy && (
        <div className="sl-analogy">
          <span>💡</span>
          <span>{pickText(slide.analogy, slideLang)}</span>
        </div>
      )}
    </div>
  );

  const renderBigStats = () =>
    Array.isArray(slide.bigStats) && slide.bigStats.length > 0 ? (
      <div className="sl-stats-strip">
        {slide.bigStats.map((st: any, idx: number) => (
          <div key={idx} className="sl-stat-chip" data-accent={st.accent || 'cyan'}>
            <div className="sl-stat-val">{localizeMetric(st.value, slideLang)}</div>
            <div className="sl-stat-lbl">{pickText(st.label, slideLang)}</div>
          </div>
        ))}
      </div>
    ) : null;

  const renderVicSpotlight = () => {
    if (!slide.vicSpotlight) return null;
    const badgeTxt =
      typeof slide.vicSpotlight === 'object' && slide.vicSpotlight.badge
        ? pickText(slide.vicSpotlight.badge, slideLang)
        : 'Vic Hsu';
    const bodyTxt =
      typeof slide.vicSpotlight === 'object' && slide.vicSpotlight.text
        ? pickText(slide.vicSpotlight.text, slideLang)
        : pickText(slide.vicSpotlight, slideLang);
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

  // Dedicated Narrative Arc Story Bridge Ribbon (`storyBridge` or `storyTransition`)
  const renderStoryBridge = () => {
    const raw = slide.storyBridge || slide.storyTransition;
    if (!raw) return null;
    if (typeof raw === 'object' && !Array.isArray(raw) && (raw.from || raw.focus || raw.next)) {
      const fromTxt = pickText(raw.from, slideLang);
      const focusTxt = pickText(raw.focus, slideLang);
      const nextTxt = pickText(raw.next, slideLang);
      if (!fromTxt && !focusTxt && !nextTxt) return null;
      return (
        <div className="sl-story-bridge" data-testid="slide-story-bridge">
          {fromTxt && (
            <div className="sl-bridge-seg">
              <span className="sl-bridge-lbl">↩ {ui.storyFrom}</span>
              <span>{fromTxt}</span>
            </div>
          )}
          {focusTxt && (
            <div className="sl-bridge-seg focus">
              <span className="sl-bridge-lbl">🎯 {ui.storyFocus}</span>
              <span>{focusTxt}</span>
            </div>
          )}
          {nextTxt && (
            <div className="sl-bridge-seg next">
              <span className="sl-bridge-lbl">⏭ {ui.storyNext}</span>
              <span>{nextTxt}</span>
            </div>
          )}
        </div>
      );
    }
    const singleTxt = pickText(raw, slideLang);
    if (!singleTxt) return null;
    return (
      <div className="sl-story-bridge single" data-testid="slide-story-bridge">
        <span className="sl-bridge-lbl">🧭 {ui.storyFocus}</span>
        <span style={{ fontSize: 'clamp(0.76rem, 0.9vw, 1.04rem)', color: 'var(--sl-ink-2)' }}>{singleTxt}</span>
      </div>
    );
  };

  // Optional Hero Before -> After Transformation Banner (`heroBanner`)
  const renderHeroBanner = () => {
    const hb = slide.heroBanner;
    if (!hb) return null;
    const leftKicker = pickText(hb.beforeLabel || hb.leftLabel, slideLang) || ui.beforeLabel;
    const leftVal = pickText(hb.beforeHeadline || hb.leftText || hb.before, slideLang);
    const rightKicker = pickText(hb.afterLabel || hb.rightLabel, slideLang) || ui.afterLabel;
    const rightVal = pickText(hb.afterHeadline || hb.rightText || hb.after, slideLang);
    const deltaVal = pickText(hb.delta || hb.badge || hb.centerLabel, slideLang) || '→';
    if (!leftVal && !rightVal) return null;
    return (
      <div className="sl-hero-banner" data-testid="slide-hero-banner">
        <div className="sl-hero-side">
          <span className="sl-hero-kicker" style={{ color: 'var(--sl-rose)' }}>{leftKicker}</span>
          <span className="sl-hero-text">{leftVal}</span>
        </div>
        <div className="sl-hero-arrow">
          <span>{deltaVal}</span>
          <ArrowRight size={15} />
        </div>
        <div className="sl-hero-side right">
          <span className="sl-hero-kicker" style={{ color: 'var(--sl-emerald)' }}>{rightKicker}</span>
          <span className="sl-hero-text">{rightVal}</span>
        </div>
      </div>
    );
  };

  // Optional Bottom Summary Strip (`summaryStrip`)
  const renderSummaryStrip = () => {
    const strip = slide.summaryStrip;
    if (!strip) return null;
    if (Array.isArray(strip) && strip.length > 0) {
      return (
        <div className="sl-summary-strip" data-testid="slide-summary-strip">
          {strip.map((item: any, idx: number) => (
            <div
              key={idx}
              className="sl-summary-item"
              style={{ borderLeftColor: item.accent ? `var(--sl-${item.accent})` : undefined }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', fontWeight: 800, color: 'var(--sl-cyan)' }}>
                  {pickText(item.label, slideLang)}
                </span>
                {item.value && (
                  <strong style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.86rem', color: 'var(--sl-ink)' }}>
                    {localizeMetric(item.value, slideLang)}
                  </strong>
                )}
              </div>
              {item.detail && (
                <span style={{ fontSize: 'clamp(0.74rem, 0.86vw, 0.98rem)', color: 'var(--sl-ink-2)', lineHeight: 1.38 }}>
                  {pickText(item.detail, slideLang)}
                </span>
              )}
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  // Helper to render structured contrast box inside a rich card
  const renderCardContrast = (contrast: any) => {
    if (!contrast || typeof contrast !== 'object') return null;
    let leftLbl = ui.beforeLabel;
    let rightLbl = ui.afterLabel;
    let leftVal = '';
    let rightVal = '';

    if (contrast.simulator !== undefined || contrast.ps5 !== undefined) {
      leftLbl = pickText(contrast.simulatorLabel, slideLang) || ui.simulatorLabel;
      rightLbl = pickText(contrast.ps5Label, slideLang) || ui.ps5Label;
      leftVal = pickText(contrast.simulator, slideLang);
      rightVal = pickText(contrast.ps5, slideLang);
    } else if (contrast.before !== undefined || contrast.after !== undefined) {
      leftLbl = pickText(contrast.beforeLabel, slideLang) || ui.beforeLabel;
      rightLbl = pickText(contrast.afterLabel, slideLang) || ui.afterLabel;
      leftVal = pickText(contrast.before, slideLang);
      rightVal = pickText(contrast.after, slideLang);
    } else if (
      contrast.leftValue !== undefined ||
      contrast.rightValue !== undefined ||
      contrast.left !== undefined ||
      contrast.right !== undefined
    ) {
      leftLbl = pickText(contrast.leftLabel, slideLang) || ui.beforeLabel;
      rightLbl = pickText(contrast.rightLabel, slideLang) || ui.afterLabel;
      leftVal = pickText(contrast.leftValue ?? contrast.left, slideLang);
      rightVal = pickText(contrast.rightValue ?? contrast.right, slideLang);
    }
    if (!leftVal && !rightVal) return null;
    return (
      <div className="sl-card-contrast">
        <div className="sl-contrast-cell">
          <span className="sl-contrast-kicker">{leftLbl}</span>
          <span className="sl-contrast-val">{leftVal}</span>
        </div>
        <div className="sl-contrast-cell right">
          <span className="sl-contrast-kicker">{rightLbl}</span>
          <span className="sl-contrast-val">{rightVal}</span>
        </div>
      </div>
    );
  };

  return (
    <div
      className="slides-shell"
      data-testid="slides-app"
      data-slide-no={String(slide.slideNo)}
      data-slide-lang={slideLang}
    >
      {/* =================================================================
          SLIM TOP CHROME BAR (42px) + 4-LANGUAGE SWITCHER
         ================================================================= */}
      <header className="sl-topbar">
        <div className="sl-topbar-left">
          <a href={backToPaperHref} className="sl-back-link" data-testid="slides-back-to-paper">
            <ArrowLeft size={13} />
            <span>{ui.backToPaper}</span>
          </a>
          <span className="sl-act-pill" title={pickText(actMeta?.title, slideLang)}>
            {pickText(actMeta?.title, slideLang)}
          </span>
        </div>

        <div className="sl-act-progress" role="navigation" aria-label="Slide progress">
          {slides.map((s, idx) => (
            <button
              key={s.slug}
              type="button"
              className={`sl-act-seg ${idx === slideIdx ? 'active' : idx < slideIdx ? 'past' : ''}`}
              onClick={() => goToSlide(idx)}
              title={`${String(s.slideNo).padStart(2, '0')}. ${pickText(s.title, slideLang)}`}
              aria-label={`Slide ${s.slideNo}`}
            />
          ))}
        </div>

        <div className="sl-topbar-right">
          {/* 4-Language Segmented Switcher: 繁中 | EN | 한국어 | 日本語 */}
          <div className="sl-lang-seg" role="group" aria-label="Presentation language" data-testid="slides-lang-switcher">
            {SLIDE_LANG_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`slides-lang-${opt.id}`}
                className={`sl-lang-btn ${slideLang === opt.id ? 'active' : ''}`}
                onClick={() => setSlideLang(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="slides-theme-toggle"
            className="sl-tool-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? ui.switchToProjector : ui.switchToCinema}
          >
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            <span>{theme === 'dark' ? ui.projector : ui.cinema}</span>
          </button>
          <button
            type="button"
            data-testid="slides-grid-btn"
            className={`sl-tool-btn ${gridOpen ? 'active' : ''}`}
            onClick={() => setGridOpen((v) => !v)}
            title={ui.gridTip(slides.length)}
          >
            <Grid size={13} />
            <span>{ui.grid}</span>
          </button>
          <button
            type="button"
            data-testid="slides-notes-btn"
            className={`sl-tool-btn ${notesOpen ? 'active' : ''}`}
            onClick={() => setNotesOpen((v) => !v)}
            title={ui.notesTip(totalMMSS)}
          >
            <FileText size={13} />
            <span>{ui.notes}</span>
          </button>
          <button
            type="button"
            className="sl-tool-btn"
            onClick={() => window.print()}
            title={ui.printTip}
            aria-label={ui.print}
          >
            <Printer size={13} />
          </button>
          <button
            type="button"
            data-testid="slides-fs-btn"
            className={`sl-tool-btn ${isFullscreen ? 'active' : ''}`}
            onClick={toggleFullscreen}
            title={ui.fullscreenTip}
            aria-label={ui.fullscreen}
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
                  {pickText(slide.kicker, slideLang)}
                </span>
                <h1 className="sl-cover-title">{pickText(slide.title, slideLang)}</h1>
                <p style={{ margin: 0, maxWidth: 920, fontSize: 'clamp(0.95rem, 1.3vw, 1.24rem)', color: 'var(--sl-ink-2)', lineHeight: 1.5 }}>
                  {pickText(slide.analogy, slideLang)}
                </p>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '7px 16px', borderRadius: 999, background: 'var(--sl-card)', border: '1px solid var(--sl-border-strong)', fontSize: '0.86rem', fontWeight: 700, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <User size={15} style={{ color: 'var(--sl-cyan)' }} />
                  <span>{deck.author || 'Vic Hsu'} · {pickText(deck.coAuthor, slideLang) || 'AI Research Swarm'}</span>
                  <span style={{ color: 'var(--sl-ink-muted)', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.76rem' }}>
                    · {deck.dateSpan || 'Dec 16–29, 2026'} · {ui.keynoteBadge(totalMins)}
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
                  <span>{ui.startKeynote(totalMins)}</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 2: SPLIT VIDEO (incl. Dedicated Ultra-Wide 5-Col Dream!)
             --------------------------------------------------------------- */}
          {slide.layout === 'split-video' && (
            <div className="sl-canvas">
              {renderSlideHeader(true)}
              {slide.media?.videos?.[0]?.id === 'vid_v40_gate_e_dream_5col' ? (
                <div className="sl-ultrawide-wrap" data-testid="slide-ultrawide-dream">
                  <div className="sl-ultrawide-top">
                    <div className="sl-ultrawide-cols">
                      <span className="sl-ultrawide-col-pill">{ui.col5[0]}</span>
                      <span className="sl-ultrawide-col-pill">{ui.col5[1]}</span>
                      <span className="sl-ultrawide-col-pill accent-emerald">{ui.col5[2]}</span>
                      <span className="sl-ultrawide-col-pill">{ui.col5[3]}</span>
                      <span className="sl-ultrawide-col-pill accent-rose">{ui.col5[4]}</span>
                    </div>
                    <CinemaVideoPlayer
                      video={slide.media.videos[0]}
                      isSlideActive={true}
                      accent="var(--sl-cyan)"
                      lang={slideLang}
                      ui={ui}
                    />
                  </div>

                  <div className="sl-ultrawide-bottom">
                    <div className="sl-story-col" style={{ justifyContent: 'space-between' }}>
                      <ul className="sl-bullets">
                        {pickList(slide.bullets, slideLang).map((b: string, i: number) => (
                          <li key={i}>
                            <span className="sl-bullet-dot" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      {renderVicSpotlight()}
                      {renderBigStats()}
                    </div>

                    {slide.antiBlurProofs ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0, height: '100%' }}>
                        {slide.media?.images?.[0] && (
                          <div className="sl-mini-tabs" style={{ flexShrink: 0 }}>
                            <button
                              type="button"
                              className={`sl-mini-tab ${dreamRightTab === 'antiblur' ? 'active' : ''}`}
                              data-testid="slide-dream-tab-antiblur"
                              onClick={() => setDreamRightTab('antiblur')}
                            >
                              {ui.antiBlurTab((Array.isArray(slide.antiBlurProofs) ? slide.antiBlurProofs : slide.antiBlurProofs.crops || slide.antiBlurProofs.samples || []).length)}
                            </button>
                            <button
                              type="button"
                              className={`sl-mini-tab ${dreamRightTab === 'matrix' ? 'active' : ''}`}
                              data-testid="slide-dream-tab-matrix"
                              onClick={() => setDreamRightTab('matrix')}
                            >
                              {ui.matrixTab}
                            </button>
                          </div>
                        )}
                        {dreamRightTab === 'antiblur' || !slide.media?.images?.[0] ? (
                          <AntiBlurProofsStrip
                            data={slide.antiBlurProofs}
                            lang={slideLang}
                            ui={ui}
                            onZoom={(req) => setLightboxImg(req)}
                          />
                        ) : (
                          <div
                            className="sl-proof-card"
                            data-testid="slide-open-matrix-lightbox"
                            onClick={() =>
                              setLightboxImg({
                                src: resolvePublicAsset(slide.media.images[0].src),
                                title: pickText(slide.media.images[0].label, slideLang),
                              })
                            }
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                              <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                                {pickText(slide.media.images[0].label, slideLang)}
                              </span>
                              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                                <Maximize2 size={12} /> 85vh
                              </span>
                            </div>
                            <div className="sl-proof-media-well">
                              <img
                                src={resolvePublicAsset(slide.media.images[0].src)}
                                alt={pickText(slide.media.images[0].label, slideLang)}
                                className="sl-proof-img"
                                loading="lazy"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ) : slide.media?.images?.[0] ? (
                      <div
                        className="sl-proof-card"
                        data-testid="slide-open-matrix-lightbox"
                        onClick={() =>
                          setLightboxImg({
                            src: resolvePublicAsset(slide.media.images[0].src),
                            title: pickText(slide.media.images[0].label, slideLang),
                          })
                        }
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                          <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                            {pickText(slide.media.images[0].label, slideLang)}
                          </span>
                          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                            <Maximize2 size={12} /> 85vh
                          </span>
                        </div>
                        <div className="sl-proof-media-well">
                          <img
                            src={resolvePublicAsset(slide.media.images[0].src)}
                            alt={pickText(slide.media.images[0].label, slideLang)}
                            className="sl-proof-img"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                  {renderStoryBridge()}
                </div>
              ) : (
                <>
                  <div className="sl-split-grid">
                    <div className="sl-story-col">
                      <ul className="sl-bullets">
                        {pickList(slide.bullets, slideLang).map((b: string, i: number) => (
                          <li key={i}>
                            <span className="sl-bullet-dot" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      {slide.flowGuide && (
                        <OpticalFlowGuideCard guide={slide.flowGuide} lang={slideLang} ui={ui} />
                      )}
                      {slide.throttleCutTelemetry && (
                        <ThrottleCutTelemetryPanel data={slide.throttleCutTelemetry} lang={slideLang} ui={ui} />
                      )}
                      {renderVicSpotlight()}
                    </div>

                    <div className="sl-media-col">
                      {Array.isArray(slide.flowSamples) && slide.flowSamples.length > 0 && slide.media?.videos?.[0] ? (
                        <OpticalFlowMediaSwitcher
                          samples={slide.flowSamples}
                          lang={slideLang}
                          ui={ui}
                          onZoom={(req) => setLightboxImg(req)}
                          videoNode={
                            <CinemaVideoPlayer
                              video={slide.media.videos[0]}
                              isSlideActive={true}
                              lang={slideLang}
                              ui={ui}
                            />
                          }
                        />
                      ) : (
                        slide.media?.videos?.[0] && (
                          <CinemaVideoPlayer
                            video={slide.media.videos[0]}
                            isSlideActive={true}
                            lang={slideLang}
                            ui={ui}
                          />
                        )
                      )}
                    </div>
                  </div>
                  {renderStoryBridge()}
                  {renderBigStats()}
                </>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 3: DUAL VIDEO
             --------------------------------------------------------------- */}
          {slide.layout === 'dual-video' && (() => {
            const hasQteWall = Boolean(slide.qteLoopWall && ((Array.isArray(slide.qteLoopWall) && slide.qteLoopWall.length > 0) || slide.qteLoopWall.clips?.length > 0));
            const qteCount = Array.isArray(slide.qteLoopWall) ? slide.qteLoopWall.length : slide.qteLoopWall?.clips?.length ?? 0;
            const showWall = hasQteWall && (qteViewMode === 'wall' || !slide.media?.videos?.length);
            const scoringArc: any[] = Array.isArray(slide.scoringArc) ? slide.scoringArc : [];
            return (
              <div className="sl-canvas">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 540px' }}>{renderSlideHeader(true)}</div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {hasQteWall && slide.media?.videos?.length > 0 && (
                      <div className="sl-mini-tabs">
                        <button
                          type="button"
                          className={`sl-mini-tab ${showWall ? 'active' : ''}`}
                          data-testid="slide-qte-mode-wall"
                          onClick={() => setQteViewMode('wall')}
                        >
                          {ui.qteWallTab(qteCount)}
                        </button>
                        <button
                          type="button"
                          className={`sl-mini-tab ${!showWall ? 'active' : ''}`}
                          data-testid="slide-qte-mode-videos"
                          onClick={() => setQteViewMode('videos')}
                        >
                          {ui.fullVideosTab}
                        </button>
                      </div>
                    )}
                    {!showWall && (
                      <button
                        type="button"
                        data-testid="slides-play-both-btn"
                        className="sl-tool-btn active"
                        style={{ padding: '7px 14px', fontWeight: 700 }}
                        onClick={playDualBoth}
                      >
                        <Play size={13} />
                        <span>{ui.syncPlayBoth}</span>
                      </button>
                    )}
                  </div>
                </div>

                {scoringArc.length > 0 && (
                  <div className="sl-scoring-arc" data-testid="slide-scoring-arc">
                    {scoringArc.map((step: any, idx: number) => (
                      <div key={idx} className="sl-arc-step" data-accent={step.accent || 'cyan'}>
                        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', fontWeight: 800, color: `var(--sl-${step.accent || 'cyan'})` }}>
                          {pickText(step.step || step.title, slideLang)}
                        </span>
                        <span style={{ fontSize: 'clamp(0.72rem, 0.84vw, 0.94rem)', color: 'var(--sl-ink-2)', lineHeight: 1.32 }}>
                          {pickText(step.text || step.desc, slideLang)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {showWall ? (
                  <QteLoopWallPanel
                    data={slide.qteLoopWall}
                    isSlideActive={true}
                    lang={slideLang}
                    ui={ui}
                    onExpandVideo={(clip) => setLightboxVideo(clip)}
                  />
                ) : (
                  <div className="sl-dual-grid">
                    {slide.media?.videos?.[0] && (
                      <CinemaVideoPlayer
                        video={slide.media.videos[0]}
                        isSlideActive={true}
                        accent="var(--sl-rose)"
                        compact={true}
                        externalVideoRef={dualLeftRef}
                        lang={slideLang}
                        ui={ui}
                      />
                    )}
                    {slide.media?.videos?.[1] && (
                      <CinemaVideoPlayer
                        video={slide.media.videos[1]}
                        isSlideActive={true}
                        accent="var(--sl-emerald)"
                        compact={true}
                        externalVideoRef={dualRightRef}
                        lang={slideLang}
                        ui={ui}
                      />
                    )}
                  </div>
                )}

                {renderStoryBridge()}

                <div className="sl-dual-bottom">
                  {renderBigStats()}
                  {renderVicSpotlight() || (
                    <ul className="sl-bullets">
                      {pickList(slide.bullets, slideLang).slice(0, 2).map((b: string, i: number) => (
                        <li key={i} style={{ fontSize: '0.82rem' }}>
                          <span className="sl-bullet-dot" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ---------------------------------------------------------------
              LAYOUT 4: LIVE INTERACTIVE WIDGET (6 Live Widgets!)
             --------------------------------------------------------------- */}
          {slide.layout === 'live-widget' && (
            <>
              <div className="sl-widget-header-compact">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 400px' }}>
                  <span className="sl-act-pill" style={{ fontSize: '0.67rem', padding: '2px 8px', flexShrink: 0 }}>
                    <Zap size={11} /> {ui.liveDemo}
                  </span>
                  <h1
                    className="sl-title-compact"
                    style={{
                      fontSize: 'clamp(1.0rem, 1.42vw, 1.52rem)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={pickText(slide.title, slideLang)}
                  >
                    {pickText(slide.title, slideLang)}
                  </h1>
                </div>
                {ui.widgetEnNotice &&
                  slide.widgetId !== 'five-layer-control-anim' &&
                  slide.widgetId !== 'sharp-3d-explorer' && (
                    <span className="sl-widget-lang-pill">{ui.widgetEnNotice}</span>
                  )}
                <div
                  className="sl-analogy"
                  style={{ padding: '4px 10px', fontSize: 'clamp(0.74rem, 0.88vw, 0.92rem)', maxWidth: '42%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  title={pickText(slide.analogy, slideLang)}
                >
                  <span>💡</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{pickText(slide.analogy, slideLang)}</span>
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
              LAYOUT 5: VISUAL PROOF (Video+Table OR 1/2/3/4-Up Image Gallery)
             --------------------------------------------------------------- */}
          {slide.layout === 'visual-proof' && (
            <div className="sl-canvas">
              {renderSlideHeader(true)}

              {slide.media?.videos?.length > 0 &&
              (slide.media.videos[0].id === 'vid_s5_bev_v38_flashocc_lot' ||
                slide.media.videos[0].id === 'vid_s5_bev_v38_360_sharp') ? (
                /* Dedicated Wide-Triptych Theater (Slides 28 & 30: 2.8:1–3.0:1 BEV/SHARP video full-width top + bottom story vs audit/cockpit proof!) */
                <div className="sl-ultrawide-wrap" data-testid={`slide-triptych-${slide.slug}`}>
                  <div className="sl-triptych-top">
                    <CinemaVideoPlayer
                      video={slide.media.videos[0]}
                      isSlideActive={true}
                      accent="var(--sl-emerald)"
                      lang={slideLang}
                      ui={ui}
                    />
                  </div>
                  <div className="sl-ultrawide-bottom">
                    <div className="sl-story-col" style={{ justifyContent: 'center' }}>
                      <ul className="sl-bullets">
                        {pickList(slide.bullets, slideLang).map((b: string, i: number) => (
                          <li key={i}>
                            <span className="sl-bullet-dot" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      {renderVicSpotlight()}
                    </div>
                    {slide.media?.images?.[0] && (
                      <div
                        className="sl-proof-card"
                        data-testid={`slide-proof-${slide.media.images[0].id || 0}`}
                        onClick={() =>
                          setLightboxImg({
                            src: resolvePublicAsset(slide.media.images[0].src),
                            title: pickText(slide.media.images[0].label, slideLang),
                            badge: pickText(slide.media.images[0].highlightBadge, slideLang),
                          })
                        }
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                          <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                            {pickText(slide.media.images[0].highlightBadge || slide.media.images[0].label, slideLang)}
                          </span>
                          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, marginLeft: 'auto' }}>
                            <Maximize2 size={12} /> 85vh
                          </span>
                        </div>
                        <div className="sl-proof-media-well">
                          <img
                            src={resolvePublicAsset(slide.media.images[0].src)}
                            alt={pickText(slide.media.images[0].label, slideLang)}
                            className="sl-proof-img"
                            loading="lazy"
                          />
                        </div>
                        {slide.media.images[0].label && (
                          <div className="sl-proof-footer">
                            <div className="sl-proof-caption">{pickText(slide.media.images[0].label, slideLang)}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : slide.media?.videos?.length > 0 ? (
                <div className="sl-split-grid sl-split-table">
                  <div className="sl-story-col">
                    <ul className="sl-bullets">
                      {pickList(slide.bullets, slideLang).map((b: string, i: number) => (
                        <li key={i} style={{ fontSize: 'clamp(0.8rem, 0.94vw, 1.1rem)' }}>
                          <span className="sl-bullet-dot" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    {slide.navCondAnatomy && (
                      <NavCondAnatomyStrip data={slide.navCondAnatomy} lang={slideLang} ui={ui} />
                    )}

                    {Array.isArray(slide.comparisonRows) && slide.comparisonRows.length > 0 && (
                      <div className="paper-table-wrap" style={{ background: 'var(--sl-card)' }}>
                        <table className="paper-table" style={{ fontSize: 'clamp(0.76rem, 0.86vw, 0.96rem)' }}>
                          <thead>
                            <tr>
                              <th>{ui.tableVer}</th>
                              <th>{ui.tableParams}</th>
                              <th>{ui.tablePedal}</th>
                              <th>{ui.tableSteer}</th>
                              <th>ANE</th>
                            </tr>
                          </thead>
                          <tbody>
                            {slide.comparisonRows.map((row: any) => {
                              const isV41 = row.version === 'V4.1' || row.highlight;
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
                                  <td>{localizeMetric(row.pedal, slideLang)}</td>
                                  <td style={{ color: isV41 ? 'var(--sl-emerald)' : undefined }}>{localizeMetric(row.neuralSteer, slideLang)}</td>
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
                              title: pickText(slide.media.images[0].label, slideLang),
                              badge: pickText(slide.media.images[0].highlightBadge, slideLang),
                            })
                          }
                        >
                          <Maximize2 size={13} />
                          <span>{pickText(slide.media.images[0].buttonLabel, slideLang) || ui.inspectVal50}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="sl-media-col">
                    <CinemaVideoPlayer
                      video={slide.media.videos[0]}
                      isSlideActive={true}
                      accent="var(--sl-emerald)"
                      lang={slideLang}
                      ui={ui}
                    />
                  </div>
                </div>
              ) : (
                <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(() => {
                    const imgs: any[] = slide.media?.images || [];
                    const bulletsList: string[] = pickList(slide.bullets, slideLang);
                    // 1-Image Visual Proof: Split 38% Story (Bullets + Audio Soundboard / VicSpotlight) / 62% MASSIVE Proof Image!
                    if (imgs.length === 1) {
                      const img = imgs[0];
                      return (
                        <div className={slide.audioSoundboard ? 'sl-split-grid sl-split-table' : 'sl-split-grid'}>
                          <div className="sl-story-col">
                            <ul className="sl-bullets">
                              {bulletsList.map((b: string, i: number) => (
                                <li key={i} style={slide.audioSoundboard ? { fontSize: 'clamp(0.78rem, 0.92vw, 1.08rem)' } : undefined}>
                                  <span className="sl-bullet-dot" />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                            {slide.audioSoundboard && (
                              <AudioSoundboardPanel
                                data={slide.audioSoundboard}
                                isSlideActive={true}
                                lang={slideLang}
                                ui={ui}
                              />
                            )}
                            {renderVicSpotlight()}
                          </div>
                          <div className="sl-media-col">
                            <div
                              className="sl-proof-card"
                              data-testid={`slide-proof-${img.id || 0}`}
                              onClick={() =>
                                setLightboxImg({
                                  src: resolvePublicAsset(img.src),
                                  title: pickText(img.label, slideLang),
                                  badge: pickText(img.highlightBadge, slideLang),
                                })
                              }
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                {img.highlightBadge && (
                                  <span className="sl-act-pill" style={{ fontSize: '0.72rem', padding: '2px 10px' }}>
                                    {pickText(img.highlightBadge, slideLang)}
                                  </span>
                                )}
                                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700, marginLeft: 'auto' }}>
                                  <Maximize2 size={12} /> 85vh
                                </span>
                              </div>
                              <div className="sl-proof-media-well">
                                <img
                                  src={resolvePublicAsset(img.src)}
                                  alt={pickText(img.label, slideLang)}
                                  className="sl-proof-img"
                                  loading="lazy"
                                />
                              </div>
                              {img.label && (
                                <div className="sl-proof-footer">
                                  <div className="sl-proof-caption">{pickText(img.label, slideLang)}</div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const gridCls =
                      imgs.length === 2
                        ? 'sl-proof-grid-2'
                        : imgs.length === 3
                        ? 'sl-proof-grid-3'
                        : 'sl-proof-grid-4';
                    return (
                      <>
                        <div className={gridCls}>
                          {imgs.map((img: any, idx: number) => {
                            const cardBullets =
                              imgs.length === 2 && idx === 1
                                ? bulletsList.slice(1)
                                : bulletsList[idx]
                                ? [bulletsList[idx]]
                                : [];
                            return (
                              <div
                                key={img.id || idx}
                                className="sl-proof-card"
                                data-testid={`slide-proof-${img.id || idx}`}
                                onClick={() =>
                                  setLightboxImg({
                                    src: resolvePublicAsset(img.src),
                                    title: pickText(img.label, slideLang),
                                    badge: pickText(img.highlightBadge, slideLang),
                                  })
                                }
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                  {img.highlightBadge && (
                                    <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                                      {pickText(img.highlightBadge, slideLang)}
                                    </span>
                                  )}
                                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700, marginLeft: 'auto' }}>
                                    <Maximize2 size={11} /> 85vh
                                  </span>
                                </div>
                                <div className="sl-proof-media-well">
                                  <img
                                    src={resolvePublicAsset(img.src)}
                                    alt={pickText(img.label, slideLang)}
                                    className="sl-proof-img"
                                    loading="lazy"
                                  />
                                </div>
                                <div className="sl-proof-footer">
                                  <div className="sl-proof-caption">{pickText(img.label, slideLang)}</div>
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
                        {renderVicSpotlight()}
                      </>
                    );
                  })()}
                </div>
              )}

              {renderStoryBridge()}
              {renderBigStats()}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 6: RICH METRICS CARDS BENTO (Zero Hollow Empty Boxes!)
             --------------------------------------------------------------- */}
          {slide.layout === 'metrics-cards' && (() => {
            const cards: any[] = slide.cards || [];
            const isRich = cards.some(
              (c) => Boolean(c.contrast || (Array.isArray(c.details) && c.details.length > 0) || c.details?.zh?.length || c.thumb)
            );
            const sideImg = slide.sideVisual || (slide.media?.images?.length === 1 ? slide.media.images[0] : null);
            const hasTelemetryRight = Boolean(slide.throttleCutTelemetry || slide.media?.videos?.[0]);
            const bentoCountCls =
              cards.length === 2
                ? 'sl-bento-2'
                : cards.length === 3
                ? 'sl-bento-3'
                : cards.length === 4
                ? 'sl-bento-4'
                : cards.length === 6
                ? 'sl-bento-6'
                : '';
            return (
              <div className="sl-canvas">
                {renderSlideHeader(Boolean(slide.heroBanner || slide.summaryStrip || isRich || hasTelemetryRight))}
                {renderHeroBanner()}

                <div className={`sl-bento-body ${sideImg || hasTelemetryRight ? 'has-side' : ''}`}>
                  <div className={`sl-bento-grid ${bentoCountCls} ${!isRich && !slide.heroBanner && !slide.summaryStrip && !sideImg ? 'sl-cards-sparse' : ''}`}>
                    {cards.map((card: any, idx: number) => {
                      const detailList = pickList(card.details, slideLang);
                      const descTxt = pickText(card.desc ?? card.detail, slideLang);
                      const tagTxt = pickText(card.tag, slideLang);
                      const subLbl = pickText(card.subLabel, slideLang);
                      return (
                        <div key={idx} className="sl-bento-card" data-accent={card.accent || 'cyan'}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--sl-ink-muted)', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flexWrap: 'wrap' }}>
                                {tagTxt && <span className="sl-card-tag">{tagTxt}</span>}
                                <span className="sl-bento-title">{pickText(card.title, slideLang)}</span>
                              </div>
                              <span style={{ flexShrink: 0 }}>{renderCardIcon(card.icon)}</span>
                            </div>
                            <div className="sl-card-metric-row">
                              <div className="sl-bento-metric">{localizeMetric(card.metric, slideLang)}</div>
                              {subLbl && <div className="sl-card-sublabel">{subLbl}</div>}
                            </div>
                          </div>

                          {descTxt && <p className="sl-bento-detail">{descTxt}</p>}

                          {renderCardContrast(card.contrast)}

                          {detailList.length > 0 && (
                            <ul className="sl-card-details-list">
                              {detailList.map((d, di) => (
                                <li key={di}>
                                  <CheckCircle2 size={13} style={{ color: `var(--sl-${card.accent || 'cyan'})`, flexShrink: 0, marginTop: 3 }} />
                                  <span>{d}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {card.thumb && (
                            <img
                              src={resolvePublicAsset(card.thumb)}
                              alt={pickText(card.title, slideLang)}
                              className="sl-card-thumb"
                              loading="lazy"
                              onClick={() =>
                                setLightboxImg({
                                  src: resolvePublicAsset(card.thumb),
                                  title: pickText(card.title, slideLang),
                                  badge: tagTxt || undefined,
                                })
                              }
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {hasTelemetryRight && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, height: '100%' }}>
                      {slide.media?.videos?.[0] && (
                        <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex' }}>
                          <CinemaVideoPlayer
                            video={slide.media.videos[0]}
                            isSlideActive={true}
                            accent="var(--sl-rose)"
                            compact={true}
                            lang={slideLang}
                            ui={ui}
                          />
                        </div>
                      )}
                      {slide.throttleCutTelemetry && (
                        <ThrottleCutTelemetryPanel data={slide.throttleCutTelemetry} lang={slideLang} ui={ui} />
                      )}
                    </div>
                  )}

                  {!hasTelemetryRight && sideImg && (
                    <div
                      className="sl-proof-card"
                      onClick={() =>
                        setLightboxImg({
                          src: resolvePublicAsset(sideImg.src),
                          title: pickText(sideImg.label, slideLang),
                          badge: pickText(sideImg.highlightBadge, slideLang),
                        })
                      }
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        {sideImg.highlightBadge && (
                          <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                            {pickText(sideImg.highlightBadge, slideLang)}
                          </span>
                        )}
                        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700, marginLeft: 'auto' }}>
                          <Maximize2 size={11} /> 85vh
                        </span>
                      </div>
                      <div className="sl-proof-media-well">
                        <img
                          src={resolvePublicAsset(sideImg.src)}
                          alt={pickText(sideImg.label, slideLang)}
                          className="sl-proof-img"
                          loading="lazy"
                        />
                      </div>
                      {sideImg.label && (
                        <div className="sl-proof-footer">
                          <div className="sl-proof-caption">{pickText(sideImg.label, slideLang)}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {renderSummaryStrip()}
                {renderVicSpotlight()}
                {renderStoryBridge()}
                {renderBigStats()}
              </div>
            );
          })()}

          {/* ---------------------------------------------------------------
              LAYOUT 7: RICH TIMELINE / TRANSFORMATION HOOK (Anti-Void!)
             --------------------------------------------------------------- */}
          {slide.layout === 'timeline' && (() => {
            const steps: any[] = slide.timelineSteps || [];
            const proofStripImgs: any[] = slide.media?.images || [];
            const isRich = steps.some(
              (st) => Boolean(st.beforeState || st.afterState || st.keyBreakthroughs)
            );
            return (
              <div className="sl-canvas">
                {renderSlideHeader(Boolean(slide.heroBanner || isRich || proofStripImgs.length > 0))}
                {renderHeroBanner()}

                <div className={`sl-timeline-track ${!isRich && !slide.heroBanner && !slide.summaryStrip && proofStripImgs.length === 0 ? 'sl-cards-sparse' : ''}`}>
                  {steps.map((st: any, idx: number) => {
                    const beforeTxt = pickText(st.beforeState, slideLang);
                    const afterTxt = pickText(st.afterState, slideLang);
                    const wins = pickList(st.keyBreakthroughs, slideLang);
                    const pivotTxt = pickText(st.vicTurn ?? st.pivot, slideLang);
                    return (
                      <div key={idx} className="sl-timeline-node" data-accent={st.accent || 'cyan'}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <span className="sl-tl-stage">{st.stage}</span>
                            <span className="sl-tl-dates">{st.date || st.dates}</span>
                          </div>
                          <strong className="sl-tl-name">{pickText(st.title ?? st.name, slideLang)}</strong>
                          <div className="sl-tl-metric">{localizeMetric(st.metric, slideLang)}</div>
                        </div>

                        {(beforeTxt || afterTxt) && (
                          <div className="sl-tl-states">
                            {beforeTxt && (
                              <div className="sl-tl-state-row">
                                <span className="sl-tl-state-badge before">IN</span>
                                <span style={{ color: 'var(--sl-ink-2)' }}>{beforeTxt}</span>
                              </div>
                            )}
                            {afterTxt && (
                              <div className="sl-tl-state-row">
                                <span className="sl-tl-state-badge after">OUT</span>
                                <span style={{ color: 'var(--sl-ink)', fontWeight: 600 }}>{afterTxt}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {wins.length > 0 && (
                          <ul className="sl-tl-wins">
                            {wins.map((w, wi) => (
                              <li key={wi}>
                                <span className="sl-bullet-dot" style={{ width: 6, height: 6, marginTop: '0.46em' }} />
                                <span>{w}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {pivotTxt && (
                          <div className="sl-tl-pivot">
                            <strong style={{ color: 'var(--sl-amber)', display: 'block', fontSize: '0.78em', marginBottom: 3 }}>
                              {ui.keyPivot}
                            </strong>
                            {pivotTxt}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {proofStripImgs.length > 0 && (
                  <div className="sl-inline-proof-strip" data-testid="slide-timeline-proofs">
                    {proofStripImgs.map((img: any, idx: number) => (
                      <div
                        key={img.id || idx}
                        className="sl-inline-proof-chip"
                        onClick={() =>
                          setLightboxImg({
                            src: resolvePublicAsset(img.src),
                            title: pickText(img.label, slideLang),
                            badge: pickText(img.highlightBadge, slideLang),
                          })
                        }
                      >
                        <img
                          src={resolvePublicAsset(img.src)}
                          alt={pickText(img.label, slideLang)}
                          className="sl-inline-proof-thumb"
                          loading="lazy"
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                            {img.highlightBadge && (
                              <span className="sl-act-pill" style={{ fontSize: '0.66rem', padding: '1px 8px' }}>
                                {pickText(img.highlightBadge, slideLang)}
                              </span>
                            )}
                            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.66rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700, marginLeft: 'auto' }}>
                              <Maximize2 size={10} /> 85vh
                            </span>
                          </div>
                          <div className="sl-proof-caption" style={{ fontSize: 'clamp(0.75rem, 0.88vw, 1rem)' }}>
                            {pickText(img.label, slideLang)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {renderSummaryStrip()}
                {renderVicSpotlight()}
                {renderStoryBridge()}
                {renderBigStats()}
              </div>
            );
          })()}

          {/* ---------------------------------------------------------------
              LAYOUT 8: 2D SOTA QUADRANT SCATTER CHART
             --------------------------------------------------------------- */}
          {slide.layout === 'quadrant' && slide.quadrantData && (
            <div className="sl-canvas">
              {renderSlideHeader(true)}
              <div className="sl-quadrant-grid">
                <div className="sl-story-col">
                  <ul className="sl-bullets">
                    {pickList(slide.bullets, slideLang).map((b: string, i: number) => (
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
                          {sel.group === 'ours' ? ui.quadWinner : sel.group === 'partial' ? ui.quadPartial : ui.quadBlocked}
                        </div>
                        <strong style={{ fontSize: '1.0rem', color: 'var(--sl-ink)' }}>{sel.label}</strong>
                        <span style={{ fontSize: '0.84rem', color: 'var(--sl-ink-2)' }}>{pickText(sel.note, slideLang)}</span>
                      </div>
                    );
                  })()}
                </div>

                <div className="sl-quadrant-stage">
                  <svg viewBox="0 0 640 370" preserveAspectRatio="xMidYMid meet" className="sl-quadrant-svg">
                    <rect x="64" y="24" width="548" height="292" rx="8" fill="#0f172a" stroke="rgba(148,163,184,0.22)" />
                    <rect x="338" y="24" width="274" height="146" fill="rgba(16,185,129,0.12)" />
                    <line x1="338" y1="24" x2="338" y2="316" stroke="rgba(148,163,184,0.28)" strokeDasharray="5 5" />
                    <line x1="64" y1="170" x2="612" y2="170" stroke="rgba(148,163,184,0.28)" strokeDasharray="5 5" />

                    <text x="598" y="44" textAnchor="end" fill="#6ee7b7" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      {ui.quadZone}
                    </text>

                    <text x="338" y="356" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
                      {pickText(slide.quadrantData.xAxis?.label, slideLang)}
                    </text>
                    <text x="68" y="336" textAnchor="start" fill="#94a3b8" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                      {pickText(slide.quadrantData.xAxis?.low, slideLang)}
                    </text>
                    <text x="608" y="336" textAnchor="end" fill="#6ee7b7" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                      {pickText(slide.quadrantData.xAxis?.high, slideLang)}
                    </text>
                    <text x="20" y="170" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontWeight="700" fontFamily="Inter, sans-serif" transform="rotate(-90 20 170)">
                      {pickText(slide.quadrantData.yAxis?.label, slideLang)}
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
              {renderStoryBridge()}
              {renderBigStats()}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LAYOUT 9: CLOSING FINALE
             --------------------------------------------------------------- */}
          {slide.layout === 'closing' && (
            <div className="sl-canvas">
              {renderSlideHeader()}
              {renderBigStats()}
              <ul className="sl-bullets">
                {pickList(slide.bullets, slideLang).map((b: string, i: number) => (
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
                    href={resolvePaperHref(lk.href, slideLang)}
                    className="sl-closing-card"
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="sl-act-pill" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                        {lk.badge}
                      </span>
                      <ExternalLink size={14} style={{ color: 'var(--sl-cyan)' }} />
                    </div>
                    <strong style={{ fontSize: 'clamp(0.95rem, 1.12vw, 1.24rem)', color: 'var(--sl-ink)', marginTop: 4 }}>
                      {pickText(lk.label, slideLang)}
                    </strong>
                  </a>
                ))}
              </div>
              <div style={{ textAlign: 'center', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.84rem', color: 'var(--sl-ink-muted)' }}>
                {deck.author || 'Vic Hsu'} · {pickText(deck.coAuthor, slideLang) || 'AI Research Swarm'} · {ui.closingThanks}
              </div>
            </div>
          )}
        </main>

        {/* =================================================================
            PRESENTER NOTES & DYNAMIC LIVE PACING TIMER DRAWER (`N`)
           ================================================================= */}
        {notesOpen && (
          <aside className="sl-notes-drawer" data-testid="slides-notes-drawer" aria-label="Presenter notes">
            <div className="sl-notes-timer-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', fontWeight: 800, color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={13} /> {ui.timerTitle(totalMMSS)}
                </span>
                <button type="button" className="sl-vbtn" onClick={() => setNotesOpen(false)} aria-label={ui.close}>
                  <X size={12} />
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '1.65rem', fontWeight: 800, color: 'var(--sl-ink)' }} data-testid="slides-timer-display">
                  {formatMMSS(elapsedSec)} <span style={{ fontSize: '0.82rem', color: 'var(--sl-ink-muted)', fontWeight: 600 }}>/ {totalMMSS}</span>
                </div>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', fontWeight: 800, color: pacingStatus.color }}>
                  {pacingStatus.label}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'inline-flex', gap: 5 }}>
                  <button type="button" data-testid="slides-timer-toggle" className="sl-vbtn primary" onClick={() => setTimerRunning((r) => !r)}>
                    {timerRunning ? <Pause size={11} /> : <Play size={11} />}
                    {timerRunning ? ui.pause : ui.startTimer}
                  </button>
                  <button
                    type="button"
                    className="sl-vbtn"
                    onClick={() => {
                      setTimerRunning(false);
                      setElapsedSec(0);
                    }}
                  >
                    <RotateCcw size={11} /> {ui.resetTimer}
                  </button>
                </div>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', color: 'var(--sl-ink-muted)' }}>
                  {ui.target}: {slide.timeRangeLabel} ({slide.durationSec}s)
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
          SLIM BOTTOM REMOTE BAR (42px)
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
            <span>{ui.prev}</span>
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
            <span>{ui.next}</span>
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
          <span>{formatMMSS(elapsedSec)} / {totalMMSS}</span>
          <span style={{ color: 'var(--sl-ink-muted)' }}>· {slide.timeRangeLabel}</span>
        </button>

        <div className="sl-kbd-hints">
          <span><kbd className="sl-kbd">←</kbd> <kbd className="sl-kbd">→</kbd> {ui.navHint}</span>
          <span><kbd className="sl-kbd">G</kbd> {ui.gridHint}</span>
          <span><kbd className="sl-kbd">N</kbd> {ui.notesHint}</span>
          <span><kbd className="sl-kbd">F</kbd> {ui.fullHint}</span>
        </div>
      </footer>

      {/* =================================================================
          SLIDE OVERVIEW GRID MODAL (`G`) — Dynamic 24 or 32 Slides!
         ================================================================= */}
      {gridOpen && (
        <div className="sl-modal-backdrop" onClick={() => setGridOpen(false)} data-testid="slides-grid-modal">
          <div className="sl-grid-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--sl-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: '1.05rem', color: 'var(--sl-ink)' }}>
                  {ui.overviewTitle(slides.length, totalMins)}
                </strong>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', color: 'var(--sl-ink-muted)', marginTop: 2 }}>
                  {deck.author || 'Vic Hsu'} · {pickText(deck.coAuthor, slideLang) || 'AI Research Swarm'} · {ui.overviewSub(acts.length, totalMMSS)}
                </div>
              </div>
              <button type="button" className="sl-tool-btn" onClick={() => setGridOpen(false)} data-testid="slides-grid-close">
                <X size={14} /> {ui.close}
              </button>
            </div>
            <div className="sl-grid-scroll">
              {acts.map((act: any) => {
                const actSlides = slides.filter((s) => s.actNo === act.actNo);
                return (
                  <div key={act.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="sl-act-pill">{pickText(act.title, slideLang)}</span>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', color: 'var(--sl-ink-muted)' }}>
                        {act.timeRangeLabel} ({Math.floor(act.durationSec / 60)}m {act.durationSec % 60 ? `${act.durationSec % 60}s` : ''})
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
                              {pickText(s.title, slideLang)}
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
                <X size={13} /> {ui.closeEsc}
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
          85vh EXPANDED QTE VIDEO LIGHTBOX
         ================================================================= */}
      {lightboxVideo && (
        <div className="sl-modal-backdrop" onClick={() => setLightboxVideo(null)} data-testid="slides-video-lightbox">
          <div className="sl-lightbox-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '12px 18px', borderBottom: '1px solid rgba(148,163,184,0.22)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                {lightboxVideo.cue && <span className="sl-qte-cue">{lightboxVideo.cue}</span>}
                <strong style={{ color: '#f8fafc', fontSize: '0.92rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {lightboxVideo.title}
                </strong>
              </div>
              <button type="button" className="sl-vbtn" onClick={() => setLightboxVideo(null)}>
                <X size={13} /> {ui.closeEsc}
              </button>
            </div>
            <div style={{ flex: 1, minHeight: 0, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#020617' }}>
              <video
                src={lightboxVideo.src}
                poster={lightboxVideo.poster}
                autoPlay
                loop
                controls
                playsInline
                style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 10 }}
              />
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          PRINT / PDF FULL EXPORT VIEW (visible only in @media print)
         ================================================================= */}
      <div className="sl-print-deck">
        {slides.map((s) => (
          <section key={s.slug} className="sl-print-page">
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.76rem', color: '#0284c7', marginBottom: 6 }}>
              SLIDE {String(s.slideNo).padStart(2, '0')} / {slides.length} · {s.timeRangeLabel} · {pickText(s.kicker, slideLang)}
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.6rem' }}>{pickText(s.title, slideLang)}</h2>
            {s.analogy && <p style={{ fontWeight: 600, color: '#b45309', margin: '0 0 10px' }}>💡 {pickText(s.analogy, slideLang)}</p>}
            <ul>
              {pickList(s.bullets, slideLang).map((b: string, i: number) => (
                <li key={i} style={{ marginBottom: 5 }}>{b}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};
