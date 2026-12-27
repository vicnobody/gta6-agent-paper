import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Database,
  ExternalLink,
  Keyboard,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { MediaItem } from '../types/paper';

function resolvePublicAsset(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface FrameSample {
  f: number;
  t: number;
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  l2: number;
  r2: number;
  buttons: string[];
}

interface ClipTelemetry {
  id: string;
  mediaId?: string;
  title_zh: string;
  title_en: string;
  subtitle_zh?: string;
  subtitle_en?: string;
  fps: number;
  recordedActualHz?: number;
  medianDtMs?: number;
  frameCount: number;
  durationSec: number;
  width?: number;
  height?: number;
  streamUrl?: string;
  driveViewUrl?: string;
  posterPath?: string;
  keyMoments?: {
    frame: number;
    tSec?: number;
    label_zh: string;
    label_en: string;
  }[];
  frames: FrameSample[];
}

function normalizeFrameRow(raw: any, idx: number, fps: number): FrameSample {
  if (Array.isArray(raw)) {
    return {
      f: idx,
      t: Number(raw[0] ?? idx / Math.max(1, fps)),
      lx: Number(raw[1] ?? 0),
      ly: Number(raw[2] ?? 0),
      rx: Number(raw[3] ?? 0),
      ry: Number(raw[4] ?? 0),
      l2: Number(raw[5] ?? 0),
      r2: Number(raw[6] ?? 0),
      buttons: Array.isArray(raw[7]) ? raw[7].map(String) : [],
    };
  }
  return {
    f: Number(raw?.f ?? raw?.frame ?? idx),
    t: Number(raw?.t ?? raw?.time ?? idx / Math.max(1, fps)),
    lx: Number(raw?.lx ?? 0),
    ly: Number(raw?.ly ?? 0),
    rx: Number(raw?.rx ?? 0),
    ry: Number(raw?.ry ?? 0),
    l2: Number(raw?.l2 ?? 0),
    r2: Number(raw?.r2 ?? 0),
    buttons: Array.isArray(raw?.buttons) ? raw.buttons.map(String) : [],
  };
}

interface Props {
  datasetSpec: any | null;
  mediaMap: Map<string, MediaItem>;
  titleOverride?: string;
  subtitleOverride?: string;
}

const SPEEDS = [0.1, 0.25, 0.5, 1] as const;

export const AppendixDatasetPlayer: React.FC<Props> = ({
  datasetSpec,
  mediaMap,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [telemetryPayload, setTelemetryPayload] = useState<any | null>(null);
  const [loadErr, setLoadErr] = useState<boolean>(false);
  const [clipIdx, setClipIdx] = useState<number>(0);
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const url = resolvePublicAsset('media_fallback/appendix/human_clips_telemetry.json');
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (!cancelled) {
          setTelemetryPayload(json);
          setLoadErr(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadErr(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const clips: ClipTelemetry[] = useMemo(() => {
    const rawClips = telemetryPayload?.clips;
    if (!Array.isArray(rawClips)) return [];
    const specClips: any[] = datasetSpec?.humanDatasetAudit?.selectedClips ?? [];
    return rawClips.map((c: any, idx: number) => {
      const fps = Number(c.fps ?? c.meta?.fps ?? 30);
      const rawFrames: any[] = Array.isArray(c.frames) ? c.frames : [];
      const frames = rawFrames.map((r, i) => normalizeFrameRow(r, i, fps));
      const mediaItem = c.mediaId ? mediaMap.get(c.mediaId) : c.id ? mediaMap.get(c.id) : undefined;
      const specMatch = specClips.find((sc) => sc.id === (c.id || c.mediaId)) ?? specClips[idx];
      const rawMoments =
        Array.isArray(c.meta?.keyMoments) && c.meta.keyMoments.length > 0
          ? c.meta.keyMoments
          : Array.isArray(c.keyMoments) && c.keyMoments.length > 0
          ? c.keyMoments
          : Array.isArray(c.notableEvents) && c.notableEvents.length > 0
          ? c.notableEvents
          : Array.isArray(specMatch?.notableEvents)
          ? specMatch.notableEvents
          : [];

      const rawStream = c.streamUrl || c.meta?.streamUrl || mediaItem?.streamUrl;

      return {
        id: String(c.id || `clip-${idx}`),
        mediaId: c.mediaId || c.id,
        title_zh: c.label_zh || c.title_zh || specMatch?.label_zh || mediaItem?.title_zh || `人類示範片段 ${idx + 1}`,
        title_en: c.label_en || c.title_en || specMatch?.label_en || mediaItem?.title_en || `Human Demo Clip ${idx + 1}`,
        subtitle_zh: c.summary_zh || c.subtitle_zh || c.description_zh || specMatch?.summary_zh,
        subtitle_en: c.summary_en || c.subtitle_en || c.description_en || specMatch?.summary_en,
        fps,
        recordedActualHz: Number(c.meta?.recordedActualHz ?? telemetryPayload?.recordedActualHz ?? 29.72),
        medianDtMs: Number(c.meta?.medianDtMs ?? telemetryPayload?.medianDtMs ?? 35.61),
        frameCount: Number(c.frameCount ?? c.meta?.frameCount ?? frames.length),
        durationSec: Number(c.durationSec ?? c.meta?.durationSec ?? frames.length / Math.max(1, fps)),
        width: Number(c.width ?? c.meta?.width ?? 640),
        height: Number(c.height ?? c.meta?.height ?? 360),
        streamUrl: rawStream ? resolvePublicAsset(rawStream) : undefined,
        driveViewUrl: c.driveViewUrl || c.meta?.driveViewUrl || mediaItem?.viewUrl,
        posterPath: c.posterPath || c.meta?.posterPath || mediaItem?.fallbackLocalPath,
        keyMoments: rawMoments.map((km: any) => ({
          frame: Number(km.frame ?? km.relFrame ?? 0),
          tSec: km.tSec ?? km.tAt30fpsSec,
          label_zh: km.label_zh || '',
          label_en: km.label_en || '',
        })),
        frames,
      };
    });
  }, [telemetryPayload, mediaMap, datasetSpec]);

  const activeClip = clips[Math.min(clipIdx, Math.max(0, clips.length - 1))] ?? null;
  const totalFrames = activeClip ? Math.max(1, activeClip.frames.length || activeClip.frameCount) : 1;
  const safeFrameIdx = Math.max(0, Math.min(totalFrames - 1, frameIdx));
  const activeFrame: FrameSample = activeClip?.frames[safeFrameIdx] ?? {
    f: 0,
    t: 0,
    lx: 0,
    ly: 0,
    rx: 0,
    ry: 0,
    l2: 0,
    r2: 0,
    buttons: [],
  };

  const leftTrail = useMemo(() => {
    if (!activeClip || activeClip.frames.length === 0) return [];
    const start = Math.max(0, safeFrameIdx - 11);
    return activeClip.frames.slice(start, safeFrameIdx + 1);
  }, [activeClip, safeFrameIdx]);
  const rightTrail = leftTrail;

  useEffect(() => {
    setFrameIdx(0);
    setIsPlaying(false);
    setVideoFailed(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [clipIdx]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, clipIdx]);

  // Frame-exact sync for native <video> (requestVideoFrameCallback + rAF + timeupdate)
  // PLUS resilient simulated telemetry timer if video failed so DualSense NEVER freezes!
  useEffect(() => {
    if (!activeClip) return;
    const fps = Math.max(1, activeClip.fps);

    if (videoFailed || !activeClip.streamUrl) {
      if (!isPlaying) return;
      const intervalMs = Math.max(16, Math.round(1000 / (fps * playbackRate)));
      const id = window.setInterval(() => {
        setFrameIdx((prev) => (prev + 1 >= totalFrames ? 0 : prev + 1));
      }, intervalMs);
      return () => window.clearInterval(id);
    }

    const v = videoRef.current;
    if (!v) return;

    const syncFromTime = (mediaTime: number) => {
      const idx = Math.max(0, Math.min(totalFrames - 1, Math.round(mediaTime * fps)));
      setFrameIdx(idx);
    };

    const onTimeUpdate = () => syncFromTime(v.currentTime);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    v.addEventListener('timeupdate', onTimeUpdate);
    v.addEventListener('seeked', onTimeUpdate);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('ended', onEnded);

    let rvfcHandle: number | null = null;
    let rafHandle: number | null = null;
    const anyV = v as any;

    const tickRvfc = (_now: number, meta: { mediaTime: number }) => {
      syncFromTime(meta.mediaTime);
      if (!v.paused && !v.ended) {
        rvfcHandle = anyV.requestVideoFrameCallback(tickRvfc);
      }
    };

    const tickRaf = () => {
      if (!v.paused && !v.ended) {
        syncFromTime(v.currentTime);
        rafHandle = requestAnimationFrame(tickRaf);
      }
    };

    if (isPlaying) {
      if (typeof anyV.requestVideoFrameCallback === 'function') {
        rvfcHandle = anyV.requestVideoFrameCallback(tickRvfc);
      }
      rafHandle = requestAnimationFrame(tickRaf);
    }

    return () => {
      v.removeEventListener('timeupdate', onTimeUpdate);
      v.removeEventListener('seeked', onTimeUpdate);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('ended', onEnded);
      if (rvfcHandle !== null && typeof anyV.cancelVideoFrameCallback === 'function') {
        anyV.cancelVideoFrameCallback(rvfcHandle);
      }
      if (rafHandle !== null) cancelAnimationFrame(rafHandle);
    };
  }, [activeClip, isPlaying, playbackRate, totalFrames, videoFailed]);

  const seekToFrame = useCallback(
    (targetIdx: number, pauseFirst = true) => {
      if (!activeClip) return;
      const clamped = Math.max(0, Math.min(totalFrames - 1, targetIdx));
      setFrameIdx(clamped);
      if (pauseFirst) setIsPlaying(false);
      const v = videoRef.current;
      if (v && !videoFailed) {
        if (pauseFirst && !v.paused) v.pause();
        const fps = Math.max(1, activeClip.fps);
        const targetTime = Math.min(activeClip.durationSec, clamped / fps + 0.001);
        try {
          v.currentTime = targetTime;
        } catch {
          // ignore if video metadata is still loading
        }
      }
    },
    [activeClip, totalFrames, videoFailed]
  );

  const togglePlay = useCallback(() => {
    if (videoFailed || !activeClip?.streamUrl) {
      setIsPlaying((p) => !p);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      v.playbackRate = playbackRate;
      v.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }, [playbackRate, videoFailed, activeClip?.streamUrl]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekToFrame(safeFrameIdx - (e.shiftKey ? 10 : 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekToFrame(safeFrameIdx + (e.shiftKey ? 10 : 1));
    } else if (e.key === ' ') {
      e.preventDefault();
      togglePlay();
    }
  };

  const activeBtns = useMemo(() => {
    const set = new Set<string>();
    (activeFrame.buttons || []).forEach((b) => set.add(String(b).toUpperCase()));
    return set;
  }, [activeFrame.buttons]);

  const isPressed = (...aliases: string[]) => aliases.some((a) => activeBtns.has(a.toUpperCase()));

  // Exact PS5AIStudio DualSense palette from NativeStudioView.swift & WorldModelV3DashboardView.swift
  const dsPal = datasetSpec?.dualsenseUiSpec?.palette;
  const dsCardBg = dsPal?.cardSurface || '#111724';
  const dsShellBg = dsPal?.controllerBodyBg || '#182133';
  const dsWellBg = dsPal?.canvasWell || '#090C13';
  const dsDpadActive = dsPal?.dpadActiveBg || '#32D7EE';
  const dsL1R1Active = dsPal?.l1r1ActiveBg || '#0A84FF';
  const dsL2R2Bumper = dsPal?.l2r2BumperActiveBg || '#AF52DE';
  const dsR2Bar = dsPal?.r2ThrottleBarColor || '#30D158';
  const dsL2Bar = dsPal?.l2BrakeBarColor || '#FF453A';
  const dsStickCyan = dsPal?.stickRingMovedColor || '#32D7EE';
  const dsKnobMoved = dsPal?.stickKnobMovedBg || '#0A84FF';
  const dsKnobIdle = dsPal?.stickKnobIdleBg || 'rgba(142, 142, 147, 0.50)';
  const dsKnobPressed = dsPal?.stickPressedBg || '#FF3B30';
  const faceCols = {
    triangle: dsPal?.faceColors?.triangle || '#30D158',
    square: dsPal?.faceColors?.square || '#FF375F',
    circle: dsPal?.faceColors?.circle || '#FF453A',
    cross: dsPal?.faceColors?.cross || '#0A84FF',
  };

  const leftMag = Math.hypot(activeFrame.lx, activeFrame.ly);
  const rightMag = Math.hypot(activeFrame.rx, activeFrame.ry);
  const leftMoved = leftMag > 0.05;
  const rightMoved = rightMag > 0.05;
  const leftDeg = leftMoved
    ? (Math.round((Math.atan2(activeFrame.lx, -activeFrame.ly) * 180) / Math.PI) + 360) % 360
    : null;
  const rightDeg = rightMoved
    ? (Math.round((Math.atan2(activeFrame.rx, -activeFrame.ry) * 180) / Math.PI) + 360) % 360
    : null;
  const l2BumperOn = activeFrame.l2 > 0.08;
  const r2BumperOn = activeFrame.r2 > 0.08;

  // Timeline SVG paths (LX, R2, L2)
  const TL_W = 900;
  const TL_H = 112;
  const tlPadL = 42;
  const tlPadR = 14;
  const tlPadT = 12;
  const tlPadB = 20;

  const { lxPath, r2Path, l2Path } = useMemo(() => {
    if (!activeClip || activeClip.frames.length < 2) return { lxPath: '', r2Path: '', l2Path: '' };
    const frs = activeClip.frames;
    const step = Math.max(1, Math.floor(frs.length / 260));
    const xOf = (i: number) => tlPadL + (i / (frs.length - 1)) * (TL_W - tlPadL - tlPadR);
    const y01 = (v: number) => TL_H - tlPadB - Math.max(0, Math.min(1, v)) * (TL_H - tlPadT - tlPadB);
    const ySteer = (v: number) => y01((Math.max(-1, Math.min(1, v)) + 1) / 2);

    const lxPts: string[] = [];
    const r2Pts: string[] = [];
    const l2Pts: string[] = [];
    for (let i = 0; i < frs.length; i += step) {
      const f = frs[i];
      const cmd = lxPts.length === 0 ? 'M' : 'L';
      lxPts.push(`${cmd} ${xOf(i).toFixed(1)} ${ySteer(f.lx).toFixed(1)}`);
      r2Pts.push(`${cmd} ${xOf(i).toFixed(1)} ${y01(f.r2).toFixed(1)}`);
      l2Pts.push(`${cmd} ${xOf(i).toFixed(1)} ${y01(f.l2).toFixed(1)}`);
    }
    return { lxPath: lxPts.join(' '), r2Path: r2Pts.join(' '), l2Path: l2Pts.join(' ') };
  }, [activeClip]);

  const playheadX = tlPadL + (safeFrameIdx / Math.max(1, totalFrames - 1)) * (TL_W - tlPadL - tlPadR);

  const l2Pct = Math.round(Math.max(0, Math.min(1, activeFrame.l2)) * 100);
  const r2Pct = Math.round(Math.max(0, Math.min(1, activeFrame.r2)) * 100);

  const lsX = 112 + Math.max(-1, Math.min(1, activeFrame.lx)) * 20;
  const lsY = 148 + Math.max(-1, Math.min(1, activeFrame.ly)) * 20;
  const rsX = 228 + Math.max(-1, Math.min(1, activeFrame.rx)) * 20;
  const rsY = 148 + Math.max(-1, Math.min(1, activeFrame.ry)) * 20;

  const auditInfo = datasetSpec?.humanDatasetAudit;
  const recordedHz = activeClip?.recordedActualHz ?? 29.72;
  const medianDt = activeClip?.medianDtMs ?? 35.61;

  return (
    <div
      className="widget-frame"
      id="widget-appendix-dataset-player"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      style={{ outline: 'none' }}
    >
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Gamepad2 size={13} />
            <span>
              {t('附錄 A · 逐幀人類示範與 PS5AISTUDIO DUALSENSE 同步動作播放器', 'APPENDIX A · FRAME-EXACT HUMAN DEMO & PS5AISTUDIO DUALSENSE PLAYER')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '人類真實駕駛資料集檢視器：逐幀畫面 × 類比搖桿軌跡 × L2/R2 壓感條 × 實體按鍵',
                'Human Demonstration Dataset Inspector: Frame-Exact Video × Live DualSense × L2/R2 & Discrete Buttons'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '同源原生 video/mp4 串流（Safari / Chrome 零外掛同步），包含 3 段實錄（示範 A/B 類比操控 + 示範 C 實體 D-Pad 與 ✕ 鍵觸發）：點擊播放或按 ← / → 逐幀檢視！',
                'Same-origin native video/mp4 streaming across 3 real segments (Clips A/B analog driving + Clip C discrete D-Pad & Cross presses): click Play or use ← / → to step frame-by-frame!'
              )}
          </p>
        </div>

        {/* 3-Clip Switcher (A / B / C) */}
        {clips.length > 0 && (
          <div className="pill-tabs">
            {clips.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                className={`pill-tab ${idx === clipIdx ? 'active' : ''}`}
                onClick={() => setClipIdx(idx)}
              >
                {lang === 'zh' ? c.title_zh : c.title_en}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Honest Sampling Rate & Dataset Anatomy Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
            gap: '10px',
            padding: '12px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--accent-amber)', fontWeight: 700 }}>
              {t('誠實採樣頻率揭露', 'HONEST RECORDING RATE')}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-amber)', marginTop: 3 }}>
              {t(
                `實測 ${recordedHz.toFixed(2)} Hz (~30 FPS · 中位 ${medianDt.toFixed(1)} ms，非 60Hz)`,
                `Measured ${recordedHz.toFixed(2)} Hz (~30 FPS · median ${medianDt.toFixed(1)} ms, NOT 60 Hz)`
              )}
            </div>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
              <Database size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              {t('原始錄影檔與結構', 'SOURCE CAPTURE SPEC')}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', fontWeight: 600, marginTop: 3 }}>
              {lang === 'zh'
                ? auditInfo?.datasetFolderName || '20261225_170626_GTA6示範_1706_開車'
                : '20261225_170626_GTA6_Demo_1706_Driving (e2880d94)'}{' '}
              · {activeClip ? `${activeClip.width}×${activeClip.height} @ ${activeClip.fps} FPS` : '30 FPS Short-GOP'}
            </div>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)', fontWeight: 700 }}>
              {t('鍵盤逐幀快捷鍵', 'KEYBOARD SHORTCUTS')}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
              <Keyboard size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              ← / → (±1f) · Shift+←/→ (±10f) · Space
            </div>
          </div>
        </div>

        {/* Active Clip Narrative */}
        {activeClip && (activeClip.subtitle_zh || activeClip.subtitle_en) && (
          <div style={{ padding: '9px 13px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-primary-soft)', borderLeft: '3px solid var(--accent-primary)', fontSize: '0.83rem', color: 'var(--ink-primary)', lineHeight: 1.52 }}>
            {lang === 'zh' ? activeClip.subtitle_zh : activeClip.subtitle_en}
          </div>
        )}

        {!activeClip ? (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--ink-muted)', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)' }}>
            {loadErr
              ? t('正在等待附錄人類示範遙測資料載入（human_clips_telemetry.json）...', 'Waiting for appendix human driving telemetry (human_clips_telemetry.json)...')
              : t('載入人類示範逐幀資料中...', 'Loading frame-exact human demonstration telemetry...')}
          </div>
        ) : (
          <>
            <div className="appendix-player-grid">
              {/* LEFT: Same-Origin Short-GOP Native HTML5 Video + Transport Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
                <div
                  style={{
                    position: 'relative',
                    aspectRatio: '16 / 9',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    background: '#06090f',
                    border: '1px solid var(--border-medium)',
                  }}
                >
                  {activeClip.streamUrl && !videoFailed ? (
                    <video
                      key={activeClip.streamUrl}
                      ref={videoRef}
                      src={activeClip.streamUrl}
                      poster={activeClip.posterPath ? resolvePublicAsset(activeClip.posterPath) : undefined}
                      playsInline
                      preload="auto"
                      onError={() => setVideoFailed(true)}
                      onClick={togglePlay}
                      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', cursor: 'pointer' }}
                    />
                  ) : (
                    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                      {activeClip.posterPath && (
                        <img
                          src={resolvePublicAsset(activeClip.posterPath)}
                          alt={activeClip.title_en}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6 }}
                        />
                      )}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          padding: 16,
                          textAlign: 'center',
                          background: 'rgba(6, 9, 15, 0.55)',
                          color: '#f8fafc',
                        }}
                      >
                        <AlertTriangle size={20} style={{ color: '#fbbf24' }} />
                        <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                          {t('影片串流暫無法載入，已自動切換為「純遙測模擬播放」模式（下方按鈕與手把仍 100% 同步運作）', 'Video stream unavailable — running live telemetry simulation mode (DualSense & timeline stay 100% interactive).')}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Live Frame Counter HUD Badge */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      padding: '4px 10px',
                      borderRadius: 6,
                      background: 'rgba(10, 14, 22, 0.86)',
                      border: '1px solid rgba(50, 215, 238, 0.5)',
                      color: '#f8fafc',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    FRAME {String(safeFrameIdx + 1).padStart(3, '0')} / {totalFrames} · t = {activeFrame.t.toFixed(3)}s · {activeClip.fps} FPS
                  </div>
                </div>

                {/* Frame-Exact Transport Controls */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <button type="button" className="pill-tab" style={{ padding: '5px 9px', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }} onClick={() => seekToFrame(safeFrameIdx - 10)}>
                      <SkipBack size={13} /> -10f
                    </button>
                    <button type="button" className="pill-tab" style={{ padding: '5px 9px', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }} onClick={() => seekToFrame(safeFrameIdx - 1)}>
                      <ChevronLeft size={13} /> -1f
                    </button>
                    <button type="button" className="pill-tab active" style={{ padding: '5px 13px', fontSize: '0.78rem' }} onClick={togglePlay}>
                      {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                      {isPlaying ? t('暫停', 'Pause') : t('播放', 'Play')}
                    </button>
                    <button type="button" className="pill-tab" style={{ padding: '5px 9px', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }} onClick={() => seekToFrame(safeFrameIdx + 1)}>
                      +1f <ChevronRight size={13} />
                    </button>
                    <button type="button" className="pill-tab" style={{ padding: '5px 9px', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }} onClick={() => seekToFrame(safeFrameIdx + 10)}>
                      +10f <SkipForward size={13} />
                    </button>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)', marginRight: 2 }}>
                      {t('倍速', 'SPEED')}
                    </span>
                    {SPEEDS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        className={`pill-tab ${playbackRate === sp ? 'active' : ''}`}
                        style={{ padding: '3px 7px', fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}
                        onClick={() => setPlaybackRate(sp)}
                      >
                        {sp}×
                      </button>
                    ))}
                  </div>
                </div>

                {/* Precision Frame Scrubber Slider */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="range"
                    className="distill-slider"
                    min={0}
                    max={Math.max(0, totalFrames - 1)}
                    value={safeFrameIdx}
                    aria-label={t('拖曳切換影格', 'Scrub video frame')}
                    onChange={(e) => seekToFrame(Number(e.target.value))}
                  />
                  {activeClip.driveViewUrl && (
                    <a
                      href={activeClip.driveViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                    >
                      Drive <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </div>

              {/* RIGHT: AUTHENTIC PS5AISTUDIO LIVE DUALSENSE OVERLAY */}
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: dsCardBg,
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#eef2f8',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', fontWeight: 700, color: dsDpadActive, letterSpacing: '0.06em' }}>
                    PS5AISTUDIO · DUALSENSE CONTROLLER
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: '#94a3b8' }}>
                    actions.jsonl #{safeFrameIdx}
                  </span>
                </div>

                <svg viewBox="0 0 340 226" style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Live PS5 DualSense Controller State">
                  <defs>
                    <filter id="dsGlow" x="-40%" y="-40%" width="180%" height="180%">
                      <feGaussianBlur stdDeviation="3.4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Top Shoulder Row */}
                  <rect x="30" y="10" width="40" height="19" rx="5" fill={l2BumperOn ? dsL2R2Bumper : 'rgba(255,255,255,0.10)'} stroke={l2BumperOn ? '#ffffff' : 'rgba(255,255,255,0.18)'} strokeWidth="1.2" filter={l2BumperOn ? 'url(#dsGlow)' : undefined} />
                  <text x="50" y="23" textAnchor="middle" fill={l2BumperOn ? '#ffffff' : '#94a3b8'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">L2</text>

                  <rect x="76" y="10" width="40" height="19" rx="5" fill={isPressed('L1') ? dsL1R1Active : 'rgba(255,255,255,0.10)'} stroke={isPressed('L1') ? '#ffffff' : 'rgba(255,255,255,0.18)'} strokeWidth="1.2" filter={isPressed('L1') ? 'url(#dsGlow)' : undefined} />
                  <text x="96" y="23" textAnchor="middle" fill={isPressed('L1') ? '#ffffff' : '#94a3b8'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">L1</text>

                  <rect x="224" y="10" width="40" height="19" rx="5" fill={isPressed('R1') ? dsL1R1Active : 'rgba(255,255,255,0.10)'} stroke={isPressed('R1') ? '#ffffff' : 'rgba(255,255,255,0.18)'} strokeWidth="1.2" filter={isPressed('R1') ? 'url(#dsGlow)' : undefined} />
                  <text x="244" y="23" textAnchor="middle" fill={isPressed('R1') ? '#ffffff' : '#94a3b8'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">R1</text>

                  <rect x="270" y="10" width="40" height="19" rx="5" fill={r2BumperOn ? dsL2R2Bumper : 'rgba(255,255,255,0.10)'} stroke={r2BumperOn ? '#ffffff' : 'rgba(255,255,255,0.18)'} strokeWidth="1.2" filter={r2BumperOn ? 'url(#dsGlow)' : undefined} />
                  <text x="290" y="23" textAnchor="middle" fill={r2BumperOn ? '#ffffff' : '#94a3b8'} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">R2</text>

                  {/* NativeStudioView Rounded Shell */}
                  <rect x="14" y="34" width="312" height="184" rx="16" fill={dsShellBg} stroke="rgba(255,255,255,0.12)" strokeWidth="1.4" />

                  {/* Touchpad & PS/FOCUS/OPT */}
                  <rect x="128" y="46" width="84" height="36" rx="6" fill={isPressed('TOUCHPAD', 'TP') ? 'rgba(10,132,255,0.35)' : 'rgba(0,0,0,0.55)'} stroke="rgba(10,132,255,0.55)" strokeWidth="1.3" />
                  <text x="170" y="67" textAnchor="middle" fill="#64748b" fontSize="8" fontWeight="600" fontFamily="JetBrains Mono, monospace">TOUCHPAD</text>

                  <rect x="128" y="90" width="24" height="15" rx="4" fill={isPressed('PS') ? dsL1R1Active : 'rgba(255,255,255,0.09)'} />
                  <text x="140" y="100" textAnchor="middle" fill="#94a3b8" fontSize="7.2" fontFamily="JetBrains Mono, monospace">PS</text>
                  <rect x="156" y="90" width="28" height="15" rx="4" fill="rgba(255,255,255,0.09)" />
                  <text x="170" y="100" textAnchor="middle" fill="#94a3b8" fontSize="6.8" fontFamily="JetBrains Mono, monospace">FOCUS</text>
                  <rect x="188" y="90" width="24" height="15" rx="4" fill={isPressed('OPTIONS', 'OPT') ? dsL1R1Active : 'rgba(255,255,255,0.09)'} />
                  <text x="200" y="100" textAnchor="middle" fill={isPressed('OPTIONS', 'OPT') ? '#ffffff' : '#94a3b8'} fontSize="7.2" fontFamily="JetBrains Mono, monospace">OPT</text>

                  {/* D-Pad */}
                  {[
                    { k: ['DPAD_UP', 'UP'], x: 58, y: 48, w: 22, h: 19, lbl: '▲' },
                    { k: ['DPAD_DOWN', 'DOWN'], x: 58, y: 88, w: 22, h: 19, lbl: '▼' },
                    { k: ['DPAD_LEFT', 'LEFT'], x: 36, y: 68, w: 22, h: 19, lbl: '◀' },
                    { k: ['DPAD_RIGHT', 'RIGHT'], x: 80, y: 68, w: 22, h: 19, lbl: '▶' },
                  ].map((d, i) => {
                    const on = isPressed(...d.k);
                    return (
                      <g key={i} filter={on ? 'url(#dsGlow)' : undefined}>
                        <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="5" fill={on ? dsDpadActive : 'rgba(255,255,255,0.10)'} stroke={on ? '#ffffff' : 'rgba(255,255,255,0.14)'} strokeWidth="1" />
                        <text x={d.x + d.w / 2} y={d.y + 13} textAnchor="middle" fill={on ? '#000000' : '#94a3b8'} fontSize="8.5">{d.lbl}</text>
                      </g>
                    );
                  })}

                  {/* Face Diamond */}
                  {[
                    { k: ['TRIANGLE', 'TRI'], cx: 270, cy: 56, sym: '△', col: faceCols.triangle },
                    { k: ['CIRCLE', 'CIR'], cx: 294, cy: 78, sym: '○', col: faceCols.circle },
                    { k: ['CROSS', 'X'], cx: 270, cy: 100, sym: '✕', col: faceCols.cross },
                    { k: ['SQUARE', 'SQ'], cx: 246, cy: 78, sym: '□', col: faceCols.square },
                  ].map((b) => {
                    const on = isPressed(...b.k);
                    return (
                      <g key={b.sym} filter={on ? 'url(#dsGlow)' : undefined}>
                        <circle cx={b.cx} cy={b.cy} r="12.5" fill={on ? b.col : 'rgba(0,0,0,0.45)'} stroke={on ? '#ffffff' : b.col} strokeWidth="1.5" />
                        <text x={b.cx} y={b.cy + 4} textAnchor="middle" fill={on ? '#ffffff' : b.col} fontSize="11.5" fontWeight="800" fontFamily="sans-serif">
                          {b.sym}
                        </text>
                      </g>
                    );
                  })}

                  {/* Left AnalogStickPad */}
                  <circle cx="112" cy="148" r="28" fill={dsWellBg} stroke={isPressed('L3') ? dsKnobPressed : leftMoved ? dsStickCyan : 'rgba(255,255,255,0.18)'} strokeWidth={leftMoved || isPressed('L3') ? '2' : '1.3'} />
                  <line x1="112" y1="124" x2="112" y2="172" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  <line x1="88" y1="148" x2="136" y2="148" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  {leftTrail.map((pt, i) => (
                    <circle
                      key={`lt-${i}`}
                      cx={112 + Math.max(-1, Math.min(1, pt.lx)) * 20}
                      cy={148 + Math.max(-1, Math.min(1, pt.ly)) * 20}
                      r={1.8 + (i / leftTrail.length) * 2.4}
                      fill={dsStickCyan}
                      opacity={((i + 1) / leftTrail.length) * 0.45}
                    />
                  ))}
                  {leftMoved && <line x1="112" y1="148" x2={lsX} y2={lsY} stroke={dsStickCyan} strokeWidth="2.2" />}
                  <circle cx={lsX} cy={lsY} r="9.5" fill={isPressed('L3') ? dsKnobPressed : leftMoved ? dsKnobMoved : dsKnobIdle} stroke={leftMoved ? '#ffffff' : 'rgba(255,255,255,0.35)'} strokeWidth="1.5" filter={leftMoved ? 'url(#dsGlow)' : undefined} />
                  <text x="112" y="191" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                    {isPressed('L3') ? 'L3 pressed' : leftDeg !== null ? `L:${leftDeg}° (${activeFrame.lx >= 0 ? '+' : ''}${activeFrame.lx.toFixed(2)})` : 'L neutral'}
                  </text>

                  {/* Right AnalogStickPad */}
                  <circle cx="228" cy="148" r="28" fill={dsWellBg} stroke={isPressed('R3') ? dsKnobPressed : rightMoved ? dsStickCyan : 'rgba(255,255,255,0.18)'} strokeWidth={rightMoved || isPressed('R3') ? '2' : '1.3'} />
                  <line x1="228" y1="124" x2="228" y2="172" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  <line x1="204" y1="148" x2="252" y2="148" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  {rightTrail.map((pt, i) => (
                    <circle
                      key={`rt-${i}`}
                      cx={228 + Math.max(-1, Math.min(1, pt.rx)) * 20}
                      cy={148 + Math.max(-1, Math.min(1, pt.ry)) * 20}
                      r={1.8 + (i / rightTrail.length) * 2.2}
                      fill={dsStickCyan}
                      opacity={((i + 1) / rightTrail.length) * 0.4}
                    />
                  ))}
                  {rightMoved && <line x1="228" y1="148" x2={rsX} y2={rsY} stroke={dsStickCyan} strokeWidth="2.2" />}
                  <circle cx={rsX} cy={rsY} r="9.5" fill={isPressed('R3') ? dsKnobPressed : rightMoved ? dsKnobMoved : dsKnobIdle} stroke={rightMoved ? '#ffffff' : 'rgba(255,255,255,0.35)'} strokeWidth="1.5" filter={rightMoved ? 'url(#dsGlow)' : undefined} />
                  <text x="228" y="191" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                    {isPressed('R3') ? 'R3 pressed' : rightDeg !== null ? `R:${rightDeg}° (${activeFrame.rx >= 0 ? '+' : ''}${activeFrame.rx.toFixed(2)})` : 'R neutral'}
                  </text>
                </svg>

                {/* Dedicated V3SingleTriggerBar R2 Throttle & L2 Brake Pressure Bars */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.73rem', marginBottom: 4 }}>
                      <span style={{ color: r2Pct > 5 ? dsR2Bar : '#94a3b8', fontWeight: 700 }}>{t('R2 油門', 'R2 Throttle')}</span>
                      <span style={{ color: '#f8fafc', fontWeight: 700 }}>{r2Pct}%</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 4, background: dsWellBg, border: '1px solid rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${r2Pct}%`,
                          height: '100%',
                          background: dsR2Bar,
                          opacity: 0.9,
                          boxShadow: r2Pct > 8 ? `0 0 10px ${dsR2Bar}` : 'none',
                          transition: 'width 45ms linear',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.73rem', marginBottom: 4 }}>
                      <span style={{ color: l2Pct > 5 ? dsL2Bar : '#94a3b8', fontWeight: 700 }}>{t('L2 煞車', 'L2 Brake')}</span>
                      <span style={{ color: '#f8fafc', fontWeight: 700 }}>{l2Pct}%</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 4, background: dsWellBg, border: '1px solid rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${l2Pct}%`,
                          height: '100%',
                          background: dsL2Bar,
                          opacity: 0.9,
                          boxShadow: l2Pct > 8 ? `0 0 10px ${dsL2Bar}` : 'none',
                          transition: 'width 45ms linear',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Active Digital Buttons Strip */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 9 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: '#94a3b8' }}>
                    {t('當前按下按鍵：', 'ACTIVE BUTTONS:')}
                  </span>
                  {activeFrame.buttons.length > 0 ? (
                    activeFrame.buttons.map((b) => (
                      <span
                        key={b}
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 4,
                          background: 'rgba(50, 215, 238, 0.22)',
                          border: '1px solid rgba(50, 215, 238, 0.6)',
                          color: dsDpadActive,
                        }}
                      >
                        {b}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#64748b' }}>
                      {t('（純類比駕駛控制）', '(Analog steering/pedals only)')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* FULL-WIDTH SYNCHRONIZED ACTION TELEMETRY TIMELINE */}
            <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>
                  <span style={{ color: '#0284c7', fontWeight: 700 }}>● LX {t('轉向 (-1..+1)', 'Steering (-1..+1)')}</span>
                  <span style={{ color: '#059669', fontWeight: 700 }}>● R2 {t('油門 (0..1)', 'Throttle (0..1)')}</span>
                  <span style={{ color: '#e11d48', fontWeight: 700 }}>● L2 {t('煞車 (0..1)', 'Brake (0..1)')}</span>
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', color: 'var(--ink-muted)' }}>
                  {t('點擊波形任一位置即跳轉該影格', 'Click anywhere on the waveform to seek exact frame')}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${TL_W} ${TL_H}`}
                style={{ width: '100%', height: 'auto', display: 'block', cursor: 'pointer' }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * TL_W;
                  const frac = Math.max(0, Math.min(1, (relX - tlPadL) / (TL_W - tlPadL - tlPadR)));
                  seekToFrame(Math.round(frac * (totalFrames - 1)));
                }}
              >
                <line x1={tlPadL} y1={tlPadT} x2={TL_W - tlPadR} y2={tlPadT} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                <line x1={tlPadL} y1={(tlPadT + TL_H - tlPadB) / 2} x2={TL_W - tlPadR} y2={(tlPadT + TL_H - tlPadB) / 2} stroke="var(--border-medium)" strokeDasharray="4 4" />
                <line x1={tlPadL} y1={TL_H - tlPadB} x2={TL_W - tlPadR} y2={TL_H - tlPadB} stroke="var(--border-hairline)" />

                <text x={tlPadL - 6} y={tlPadT + 4} textAnchor="end" fill="var(--ink-muted)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">1.0</text>
                <text x={tlPadL - 6} y={(tlPadT + TL_H - tlPadB) / 2 + 3} textAnchor="end" fill="var(--ink-muted)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">0.5</text>
                <text x={tlPadL - 6} y={TL_H - tlPadB + 3} textAnchor="end" fill="var(--ink-muted)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">0.0</text>

                {r2Path && <path d={r2Path} fill="none" stroke="#059669" strokeWidth="2.1" opacity="0.9" />}
                {l2Path && <path d={l2Path} fill="none" stroke="#e11d48" strokeWidth="2" opacity="0.88" />}
                {lxPath && <path d={lxPath} fill="none" stroke="#0284c7" strokeWidth="2" opacity="0.92" />}

                <line x1={playheadX} y1={tlPadT - 4} x2={playheadX} y2={TL_H - tlPadB + 4} stroke="var(--accent-amber)" strokeWidth="2.4" />
                <circle cx={playheadX} cy={tlPadT - 4} r="4" fill="var(--accent-amber)" />

                <text x={tlPadL} y={TL_H - 4} fill="var(--ink-muted)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">0.0s</text>
                <text x={(tlPadL + TL_W - tlPadR) / 2} y={TL_H - 4} textAnchor="middle" fill="var(--ink-muted)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                  {(activeClip.durationSec / 2).toFixed(1)}s
                </text>
                <text x={TL_W - tlPadR} y={TL_H - 4} textAnchor="end" fill="var(--ink-muted)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                  {activeClip.durationSec.toFixed(1)}s
                </text>
              </svg>

              {/* Clickable Driving Key Moments */}
              {activeClip.keyMoments && activeClip.keyMoments.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 10 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-amber)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Sparkles size={11} />
                    {t('關鍵操作跳轉：', 'JUMP TO MANEUVER:')}
                  </span>
                  {activeClip.keyMoments.map((km, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="pill-tab"
                      style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                      onClick={() => seekToFrame(km.frame)}
                    >
                      #{km.frame} {lang === 'zh' ? km.label_zh : km.label_en}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('同源 video/mp4 短 GOP 關鍵幀編碼 (-g 2)，Safari / Chrome 原生逐幀零延遲對齊 actions.jsonl', 'Same-origin video/mp4 short-GOP (-g 2) ensures native Safari/Chrome frame-exact sync with actions.jsonl')}</span>
        <span>{t('支援鍵盤 ← / → 逐幀檢視與 Shift+←/→ 跳躍 10 幀', 'Use keyboard ← / → for ±1f step and Shift+←/→ for ±10f jump')}</span>
      </div>
    </div>
  );
};
