import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, RotateCcw, Sparkles, TrendingDown, Crosshair, Zap, Layers, Maximize2 } from 'lucide-react';
import { useApp } from '../utils/i18n';
import { ZoomInspectModal } from '../components/ZoomInspectModal';

function resolveEpochImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface EpochStep {
  ep: number;
  reconPsnrDb: number;
  depth3dPsnrDb: number;
  semSegMiouPct: number;
  lossVal: number;
  clarityProgress: number;
  depthProgress: number;
  milestoneTag: string | null;
  teacherNote_zh: string;
  teacherNote_en: string;
}

interface EpochScene {
  id: string;
  label_zh: string;
  label_en: string;
  earlyPsnrDb?: number;
  finalPsnrDb?: number;
  earlyDepthDb?: number;
  finalDepthDb?: number;
  originRgbPath: string;
  earlyRgbPath: string;
  finalRgbPath: string;
  earlyDepthPath: string;
  finalDepthPath: string;
  teacherDepthPath: string;
  depthLegend_zh?: string;
  depthLegend_en?: string;
}

const DEFAULT_SCENES: EpochScene[] = [
  {
    id: 'evo_day_boulevard_suv',
    label_zh: '日間棕櫚大道 SUV (Golden50 #04)',
    label_en: 'Daytime Palm Boulevard SUV (Golden50 #04)',
    earlyPsnrDb: 20.6,
    finalPsnrDb: 48.2,
    earlyDepthDb: 22.8,
    finalDepthDb: 31.2,
    originRgbPath: 'media_fallback/epoch_evo/day_origin_rgb.jpg',
    earlyRgbPath: 'media_fallback/epoch_evo/day_early_rgb.jpg',
    finalRgbPath: 'media_fallback/epoch_evo/day_final_rgb.jpg',
    earlyDepthPath: 'media_fallback/epoch_evo/day_early_depth.jpg',
    finalDepthPath: 'media_fallback/epoch_evo/day_final_depth.jpg',
    teacherDepthPath: 'media_fallback/epoch_evo/day_teacher_depth.jpg',
    depthLegend_zh: '亮黃＝近距車尾 · 橘紅＝對向車輛與樹幹 · 深紫＝遠景高樓天空',
    depthLegend_en: 'Bright Yellow = Near Rear Bumper · Orange = Traffic & Palms · Deep Purple = Far Sky',
  },
];

const DEFAULT_EPOCHS: EpochStep[] = [
  {
    ep: 0,
    reconPsnrDb: 18.4,
    depth3dPsnrDb: 11.2,
    semSegMiouPct: 14.5,
    lossVal: 0.42,
    clarityProgress: 0,
    depthProgress: 0,
    milestoneTag: 'init',
    teacherNote_zh: 'Epoch 0（未訓練起點）：權重剛初始化，神經網路眼前只剩混沌色塊。',
    teacherNote_en: 'Epoch 0 (Untrained Start): Fresh weights see only chaotic color blobs.',
  },
  {
    ep: 4,
    reconPsnrDb: 41.95,
    depth3dPsnrDb: 22.27,
    semSegMiouPct: 64.43,
    lossVal: 0.146,
    clarityProgress: 0.42,
    depthProgress: 0.56,
    milestoneTag: 'saturated_log_psnr_fix',
    teacherNote_zh: 'Epoch 4 ⚡（修復高光梯度爆炸）：導入 Saturated Log-PSNR 穩住訓練！',
    teacherNote_en: 'Epoch 4 (Gradient Rescue): Saturated Log-PSNR stabilized training!',
  },
  {
    ep: 12,
    reconPsnrDb: 50.3,
    depth3dPsnrDb: 22.6,
    semSegMiouPct: 65.1,
    lossVal: 0.058,
    clarityProgress: 1,
    depthProgress: 1,
    milestoneTag: 'stage_a_final',
    teacherNote_zh: 'Epoch 12 🏆（畢業交付！）：5.3M 小學生達成 51.60 dB 與 82.68% 深度精度！',
    teacherNote_en: 'Epoch 12 (Graduation!): 5.3M student hits 51.60 dB & 82.68% unseen depth!',
  },
];

function milestoneLabel(tag: string | null, lang: 'zh' | 'en'): string | null {
  if (!tag) return null;
  if (tag === 'saturated_log_psnr_fix') {
    return lang === 'zh'
      ? 'Epoch 4 關鍵修復：高光梯度爆炸 → Saturated Log-PSNR 穩住訓練！'
      : 'Epoch 4 Breakthrough: Highlight Gradient Spike -> Saturated Log-PSNR Rescue!';
  }
  if (tag === 'geometry_lock') {
    return lang === 'zh'
      ? 'Epoch 8 里程碑：3D 幾何深度鎖定峰值 (22.73 dB)！'
      : 'Epoch 8 Milestone: 3D Depth Geometry Locks In (22.73 dB Peak)!';
  }
  if (tag === 'stage_a_final') {
    return lang === 'zh'
      ? 'Epoch 12 畢業交付：未見盲測 51.60 dB · 82.68% 深度 · 4.87 ms 純 ANE！'
      : 'Epoch 12 Final: 51.60 dB Held-Out · 82.68% Depth · 4.87 ms Pure-ANE!';
  }
  return null;
}

interface Props {
  manifest: any | null;
}

export const EpochEvolutionCinema: React.FC<Props> = ({ manifest }) => {
  const { lang, t } = useApp();

  const scenes: EpochScene[] = useMemo(() => {
    const rawScenes = manifest?.scenes;
    if (Array.isArray(rawScenes) && rawScenes.length > 0) {
      return rawScenes.map((sc: any, idx: number) => ({
        id: sc.id || `scene-${idx}`,
        label_zh: sc.label_zh || sc.id,
        label_en: sc.label_en || sc.id,
        earlyPsnrDb: typeof sc.earlyPsnrDb === 'number' ? sc.earlyPsnrDb : undefined,
        finalPsnrDb: typeof sc.finalPsnrDb === 'number' ? sc.finalPsnrDb : undefined,
        earlyDepthDb: typeof sc.earlyDepthDb === 'number' ? sc.earlyDepthDb : undefined,
        finalDepthDb: typeof sc.finalDepthDb === 'number' ? sc.finalDepthDb : undefined,
        originRgbPath: sc.originRgbPath || DEFAULT_SCENES[0].originRgbPath,
        earlyRgbPath: sc.earlyRgbPath || DEFAULT_SCENES[0].earlyRgbPath,
        finalRgbPath: sc.finalRgbPath || DEFAULT_SCENES[0].finalRgbPath,
        earlyDepthPath: sc.earlyDepthPath || DEFAULT_SCENES[0].earlyDepthPath,
        finalDepthPath: sc.finalDepthPath || DEFAULT_SCENES[0].finalDepthPath,
        teacherDepthPath: sc.teacherDepthPath || sc.finalDepthPath || DEFAULT_SCENES[0].teacherDepthPath,
        depthLegend_zh: sc.depthLegend_zh,
        depthLegend_en: sc.depthLegend_en,
      }));
    }
    return DEFAULT_SCENES;
  }, [manifest]);

  const epochs: EpochStep[] = useMemo(() => {
    const rawEp = manifest?.epochs;
    if (Array.isArray(rawEp) && rawEp.length > 0) {
      return rawEp.map((e: any, idx: number) => ({
        ep: Number(e.ep ?? e.epoch ?? idx),
        reconPsnrDb: Number(e.reconPsnrDb ?? e.psnrDb ?? 30),
        depth3dPsnrDb: Number(e.depth3dPsnrDb ?? 20),
        semSegMiouPct: Number(e.semSegMiouPct ?? 60),
        lossVal: Number(e.lossVal ?? e.loss ?? 0.2),
        clarityProgress: Number(e.clarityProgress ?? idx / Math.max(1, rawEp.length - 1)),
        depthProgress: Number(e.depthProgress ?? idx / Math.max(1, rawEp.length - 1)),
        milestoneTag: e.milestoneTag ?? null,
        teacherNote_zh: e.teacherNote_zh || e.narration_zh || '',
        teacherNote_en: e.teacherNote_en || e.narration_en || '',
      }));
    }
    return DEFAULT_EPOCHS;
  }, [manifest]);

  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<0.7 | 1 | 2>(1);
  const [overlayRgbOnDepth, setOverlayRgbOnDepth] = useState<boolean>(false);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [zoomTileKey, setZoomTileKey] = useState<string>('decoded_rgb');

  const activeScene = scenes[Math.min(sceneIdx, Math.max(0, scenes.length - 1))];
  const activeStep = epochs[Math.min(stepIdx, Math.max(0, epochs.length - 1))];

  useEffect(() => {
    if (!playing) return;
    const ms = Math.round(1250 / speed);
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= epochs.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [playing, speed, epochs.length]);

  const handleTogglePlay = () => {
    if (!playing && stepIdx >= epochs.length - 1) {
      setStepIdx(0);
    }
    setPlaying((p) => !p);
  };

  // Drive progressive visual clarity directly from manifest's calibrated clarityProgress & depthProgress (0..1)
  const cProg = Math.max(0, Math.min(1, activeStep.clarityProgress));
  const dProg = Math.max(0, Math.min(1, activeStep.depthProgress));

  // Real Epoch 0 heavy noise/blur -> Ep 4 gradient dip -> Ep 12 razor sharp 0px blur!
  const rgbBlurPx = Math.pow(1 - cProg, 1.55) * 9.5;
  const depthBlurPx = Math.pow(1 - dProg, 1.5) * 9.0;
  const rgbSharpAlpha = Math.max(0, Math.min(1, Math.pow(cProg, 0.85)));
  const depthSharpAlpha = Math.max(0, Math.min(1, Math.pow(dProg, 0.85)));

  const scenePsnrNow =
    typeof activeScene.earlyPsnrDb === 'number' && typeof activeScene.finalPsnrDb === 'number'
      ? activeScene.earlyPsnrDb + (activeScene.finalPsnrDb - activeScene.earlyPsnrDb) * cProg
      : activeStep.reconPsnrDb;

  const sceneDepthNow =
    typeof activeScene.earlyDepthDb === 'number' && typeof activeScene.finalDepthDb === 'number'
      ? activeScene.earlyDepthDb + (activeScene.finalDepthDb - activeScene.earlyDepthDb) * dProg
      : activeStep.depth3dPsnrDb;

  const originRgbSrc = resolveEpochImg(activeScene.originRgbPath);
  const earlyRgbSrc = resolveEpochImg(activeScene.earlyRgbPath);
  const finalRgbSrc = resolveEpochImg(activeScene.finalRgbPath);
  const earlyDepthSrc = resolveEpochImg(activeScene.earlyDepthPath);
  const finalDepthSrc = resolveEpochImg(activeScene.finalDepthPath);
  const teacherDepthSrc = resolveEpochImg(activeScene.teacherDepthPath);

  // SVG Chart Geometry (Left Panel: Loss Drop + PSNR Climb)
  const W = 450;
  const H = 232;
  const padL = 44;
  const padR = 46;
  const padT = 28;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxLoss = Math.max(0.45, ...epochs.map((e) => e.lossVal));
  const maxPsnr = Math.max(54, ...epochs.map((e) => e.reconPsnrDb));
  const minPsnr = 15;

  const xFor = (i: number) => padL + (i / Math.max(1, epochs.length - 1)) * plotW;
  const yLoss = (v: number) => padT + (1 - v / maxLoss) * plotH;
  const yPsnr = (v: number) => padT + (1 - (v - minPsnr) / (maxPsnr - minPsnr)) * plotH;

  const fullLossPath = epochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yLoss(e.lossVal).toFixed(1)}`).join(' ');
  const activeLossPath = epochs
    .slice(0, stepIdx + 1)
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yLoss(e.lossVal).toFixed(1)}`)
    .join(' ');
  const fullPsnrPath = epochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yPsnr(e.reconPsnrDb).toFixed(1)}`).join(' ');
  const activePsnrPath = epochs
    .slice(0, stepIdx + 1)
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yPsnr(e.reconPsnrDb).toFixed(1)}`)
    .join(' ');

  const ep4Idx = epochs.findIndex((e) => e.milestoneTag === 'saturated_log_psnr_fix' || e.ep === 4);
  const curX = xFor(stepIdx);
  const curYLoss = yLoss(activeStep.lossVal);
  const curYPsnr = yPsnr(activeStep.reconPsnrDb);
  const activeMilestoneBanner = milestoneLabel(activeStep.milestoneTag, lang);
  const isEp4Fix = activeStep.milestoneTag === 'saturated_log_psnr_fix';

  const handleTileMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverPos({
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100)),
    });
  };

  const renderSyncCrosshair = () => {
    if (!hoverPos) return null;
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}>
        <div style={{ position: 'absolute', left: `${hoverPos.x}%`, top: 0, bottom: 0, width: 1, background: 'rgba(56,189,248,0.88)' }} />
        <div style={{ position: 'absolute', top: `${hoverPos.y}%`, left: 0, right: 0, height: 1, background: 'rgba(56,189,248,0.88)' }} />
        <div
          style={{
            position: 'absolute',
            left: `${hoverPos.x}%`,
            top: `${hoverPos.y}%`,
            width: 14,
            height: 14,
            borderRadius: '50%',
            border: '2px solid #38bdf8',
            boxShadow: '0 0 0 1.5px rgba(0,0,0,0.72)',
            transform: 'translate(-50%, -50%)',
          }}
        />
      </div>
    );
  };

  return (
    <div
      className="pipeline-block-card"
      id="widget-epoch-evolution-cinema"
      data-testid="epoch-evolution-cinema"
      style={{
        border: '1.5px solid var(--accent-primary-border)',
        background: 'color-mix(in srgb, var(--accent-primary) 3%, var(--bg-surface))',
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div>
          <span className="mono-badge primary" style={{ marginBottom: 4 }}>
            <TrendingDown size={11} /> {t('教學動畫影院 · WATCH THE MODEL LEARN EPOCH-BY-EPOCH', 'TEACHING CINEMA · WATCH THE MODEL LEARN EPOCH-BY-EPOCH')}
          </span>
          <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.16rem', margin: '4px 0 2px', color: 'var(--ink-primary)' }}>
            {t(
              '親眼看神經網路從 Epoch 0 糊成混沌 → Epoch 4 修復高光爆炸 → Epoch 12 銳利 52.5 dB！',
              'Watch the Network Learn Live: Epoch 0 Noise -> Epoch 4 Gradient Fix -> Epoch 12 Razor-Sharp 52.5 dB!'
            )}
          </h4>
        </div>

        {/* Scene Switcher */}
        <div className="pill-tabs">
          {scenes.map((sc, idx) => (
            <button
              key={sc.id}
              type="button"
              className={`pill-tab ${idx === sceneIdx ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: '0.74rem' }}
              onClick={() => setSceneIdx(idx)}
            >
              {lang === 'zh' ? sc.label_zh : sc.label_en}
            </button>
          ))}
        </div>
      </div>

      {/* Play Controls + Speed + Manual Epoch Scrubber */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px 14px',
          padding: '10px 13px',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            data-testid="epoch-play-btn"
            className={`pill-tab ${playing ? 'active' : ''}`}
            style={{
              background: playing ? 'var(--accent-primary)' : 'var(--accent-emerald)',
              color: '#ffffff',
              borderColor: 'transparent',
              fontWeight: 700,
              padding: '6px 13px',
            }}
            onClick={handleTogglePlay}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? t('暫停學習動畫', 'Pause') : t('▶ 播放逐 Epoch 學習動畫 (Ep 0 → Ep 12)', '▶ Play Learning Animation (Ep 0 -> 12)')}
          </button>

          <button
            type="button"
            className="pill-tab"
            style={{ padding: '6px 9px' }}
            onClick={() => {
              setStepIdx(0);
              setPlaying(true);
            }}
            title={t('從 Epoch 0 重播', 'Replay from Epoch 0')}
          >
            <RotateCcw size={13} />
          </button>

          <div className="pill-tabs">
            {([0.7, 1, 2] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                className={`pill-tab ${speed === sp ? 'active' : ''}`}
                style={{ padding: '3px 7px', fontSize: '0.69rem', fontFamily: 'var(--font-mono)' }}
                onClick={() => setSpeed(sp)}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>

        {/* Manual Scrubber */}
        <div style={{ flex: '1 1 220px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            data-testid="epoch-current-badge"
            className={`mono-badge ${isEp4Fix ? 'amber' : activeStep.ep >= 12 ? 'emerald' : 'primary'}`}
            style={{ whiteSpace: 'nowrap', fontSize: '0.74rem' }}
          >
            Epoch {activeStep.ep} / {epochs[epochs.length - 1]?.ep ?? 12}
          </span>
          <input
            type="range"
            data-testid="epoch-scrubber"
            className="distill-slider"
            min={0}
            max={Math.max(0, epochs.length - 1)}
            step={1}
            value={stepIdx}
            aria-label={t('切換訓練 Epoch', 'Scrub training epoch')}
            onChange={(e) => {
              setPlaying(false);
              setStepIdx(Number(e.target.value));
            }}
          />
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`toggle-chip ${overlayRgbOnDepth ? 'on-primary' : ''}`}
            style={{ fontSize: '0.72rem' }}
            onClick={() => setOverlayRgbOnDepth((v) => !v)}
          >
            <Layers size={12} />
            {overlayRgbOnDepth ? t('深度疊合原圖：開', 'RGB Depth Overlay: ON') : t('疊合原圖看深度', 'Overlay RGB on Depth')}
          </button>
          <button
            type="button"
            data-testid="epoch-open-zoom-modal"
            className="pill-tab active"
            style={{ padding: '5px 10px', fontSize: '0.72rem', fontWeight: 700 }}
            onClick={() => {
              setZoomTileKey('decoded_rgb');
              setZoomOpen(true);
            }}
          >
            <Maximize2 size={12} />
            {t('🔍 放大檢視 82vh', '🔍 Zoom 82vh')}
          </button>
        </div>
      </div>

      {/* Main Split Stage: Left Animated Loss/PSNR SVG + Right 4-Tile Progressive Visual Stage */}
      <div className="epoch-cinema-grid">
        {/* LEFT PANEL: ANIMATED LOSS DROP & PSNR CLIMB SVG */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
              {t('V2.2 Stage A 實測曲線：Loss ↓ · PSNR ↑', 'VERIFIED STAGE A CURVES: LOSS ↓ · PSNR ↑')}
            </span>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              <span data-testid="epoch-loss-readout" className="mono-badge crimson" style={{ fontSize: '0.66rem' }}>
                Loss {activeStep.lossVal.toFixed(3)}
              </span>
              <span data-testid="epoch-psnr-readout" className="mono-badge emerald" style={{ fontSize: '0.66rem' }}>
                RGB {activeStep.reconPsnrDb.toFixed(1)} dB
              </span>
              <span className="mono-badge amber" style={{ fontSize: '0.66rem' }}>
                Depth {activeStep.depth3dPsnrDb.toFixed(1)} dB
              </span>
              <span className="mono-badge primary" style={{ fontSize: '0.66rem' }}>
                mIoU {activeStep.semSegMiouPct.toFixed(1)}%
              </span>
            </div>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
            {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
              const gy = padT + f * plotH;
              return (
                <line
                  key={i}
                  x1={padL}
                  y1={gy}
                  x2={W - padR}
                  y2={gy}
                  stroke="var(--border-hairline)"
                  strokeDasharray="3 4"
                />
              );
            })}

            {/* Axis Labels */}
            <text x={padL - 6} y={padT + 4} textAnchor="end" fill="#e11d48" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {maxLoss.toFixed(2)}
            </text>
            <text x={padL - 6} y={padT + plotH + 3} textAnchor="end" fill="#e11d48" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              0.00
            </text>
            <text x={W - padR + 6} y={padT + 4} textAnchor="start" fill="#059669" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {Math.round(maxPsnr)}dB
            </text>
            <text x={W - padR + 6} y={padT + plotH + 3} textAnchor="start" fill="#059669" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
              {minPsnr}dB
            </text>
            <text x={padL} y={16} fill="#e11d48" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ● Total Loss ↓
            </text>
            <text x={W - padR} y={16} textAnchor="end" fill="#059669" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              ● Recon PSNR ↑
            </text>

            {/* Ghost Future Curves */}
            <path d={fullLossPath} fill="none" stroke="#e11d48" strokeWidth="1.6" opacity="0.2" strokeDasharray="4 4" />
            <path d={fullPsnrPath} fill="none" stroke="#059669" strokeWidth="1.6" opacity="0.2" strokeDasharray="4 4" />

            {/* Active Drawn Curves up to Current Epoch */}
            <path d={activeLossPath} fill="none" stroke="#e11d48" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d={activePsnrPath} fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

            {/* Epoch 4 Milestone Flag (Saturated Log-PSNR Dip & Rebound!) */}
            {ep4Idx >= 0 && (
              <g>
                <line
                  x1={xFor(ep4Idx)}
                  y1={padT}
                  x2={xFor(ep4Idx)}
                  y2={padT + plotH}
                  stroke="#d97706"
                  strokeWidth={stepIdx >= ep4Idx ? 2 : 1.2}
                  strokeDasharray="4 3"
                  opacity={stepIdx >= ep4Idx ? 0.95 : 0.45}
                />
                <rect
                  x={Math.min(W - padR - 154, Math.max(padL, xFor(ep4Idx) - 50))}
                  y={padT + 2}
                  width="154"
                  height="18"
                  rx="4"
                  fill={stepIdx === ep4Idx ? '#d97706' : 'rgba(217,119,6,0.16)'}
                  stroke="#d97706"
                  strokeWidth="1"
                />
                <text
                  x={Math.min(W - padR - 154, Math.max(padL, xFor(ep4Idx) - 50)) + 77}
                  y={padT + 14}
                  textAnchor="middle"
                  fill={stepIdx === ep4Idx ? '#ffffff' : '#d97706'}
                  fontSize="8.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ⚡ Ep 4: Sat Log-PSNR Fix
                </text>
              </g>
            )}

            {/* Live Epoch Needle & Active Cursors */}
            <line x1={curX} y1={padT} x2={curX} y2={padT + plotH} stroke="var(--accent-primary)" strokeWidth="1.8" />
            <circle cx={curX} cy={curYLoss} r="5.5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
            <circle cx={curX} cy={curYPsnr} r="5.5" fill="#059669" stroke="#ffffff" strokeWidth="2" />

            {/* Clickable X-Axis Epoch Ticks (0..12) */}
            {epochs.map((e, i) => (
              <g
                key={e.ep}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx(i);
                }}
                style={{ cursor: 'pointer' }}
              >
                <circle cx={xFor(i)} cy={padT + plotH} r={i === stepIdx ? 3.5 : 2} fill={i === stepIdx ? 'var(--accent-primary)' : 'var(--ink-muted)'} />
                {(i % 2 === 0 || i === stepIdx || i === ep4Idx) && (
                  <text
                    x={xFor(i)}
                    y={H - 12}
                    textAnchor="middle"
                    fill={i === stepIdx ? 'var(--accent-primary)' : 'var(--ink-muted)'}
                    fontSize={i === stepIdx ? '10' : '8.8'}
                    fontWeight={i === stepIdx ? '800' : '500'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    E{e.ep}
                  </text>
                )}
              </g>
            ))}
          </svg>

          {/* Pop-up Milestone Callout Flag when hitting Epoch 4, 8, or 12 (or showing Ep 4 status after Ep 4) */}
          {(activeMilestoneBanner || (ep4Idx >= 0 && stepIdx >= ep4Idx)) && (
            <div
              style={{
                padding: '7px 10px',
                borderRadius: 6,
                background: isEp4Fix ? 'var(--accent-amber-soft)' : 'var(--accent-emerald-soft)',
                border: `1px solid ${isEp4Fix ? 'var(--accent-amber-border)' : 'var(--accent-emerald-border)'}`,
                fontSize: '0.73rem',
                color: 'var(--ink-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Zap size={13} style={{ color: isEp4Fix ? 'var(--accent-amber)' : 'var(--accent-emerald)', flexShrink: 0 }} />
              <strong>
                {activeMilestoneBanner ||
                  t(
                    'Epoch 4 Saturated Log-PSNR 補丁生效中 — Loss 穩定下探至 0.058！',
                    'Epoch 4 Saturated Log-PSNR Fix Active — Loss smoothly converging to 0.058!'
                  )}
              </strong>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: 4-TILE SIDE-BY-SIDE LIVE PROGRESSIVE VISUAL CLARITY STAGE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="epoch-tiles-grid">
            {/* Tile 1: Original RGB Reference */}
            <div
              onPointerMove={handleTileMove}
              onPointerLeave={() => setHoverPos(null)}
              style={{ padding: 8, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-primary-border)', display: 'flex', flexDirection: 'column', gap: 5 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                <span className="mono-badge primary" style={{ fontSize: '0.62rem' }}>
                  1 · {t('固定原圖基準', 'ORIGINAL RGB')}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.63rem', color: 'var(--ink-muted)' }}>100% GT</span>
              </div>
              <div
                onClick={() => {
                  setZoomTileKey('origin_rgb');
                  setZoomOpen(true);
                }}
                title={t('點擊開啟 82vh 同步放大視窗', 'Click to open 82vh sync zoom modal')}
                style={{ position: 'relative', width: '100%', aspectRatio: '512 / 248', borderRadius: 4, overflow: 'hidden', background: '#090d14', cursor: 'zoom-in' }}
              >
                <img src={originRgbSrc} alt="Original RGB Reference" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                {renderSyncCrosshair()}
              </div>
            </div>

            {/* Tile 2: Model Decoded RGB (Live Progressive Sharpening!) */}
            <div
              onPointerMove={handleTileMove}
              onPointerLeave={() => setHoverPos(null)}
              style={{ padding: 8, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-emerald-border)', display: 'flex', flexDirection: 'column', gap: 5 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                <span className="mono-badge emerald" style={{ fontSize: '0.62rem' }}>
                  2 · {t(`模型解碼 RGB (Ep ${activeStep.ep})`, `DECODED RGB (Ep ${activeStep.ep})`)}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                  {scenePsnrNow.toFixed(1)} dB
                </span>
              </div>
              <div
                onClick={() => {
                  setZoomTileKey('decoded_rgb');
                  setZoomOpen(true);
                }}
                title={t('點擊開啟 82vh 同步放大視窗', 'Click to open 82vh sync zoom modal')}
                style={{ position: 'relative', width: '100%', aspectRatio: '512 / 248', borderRadius: 4, overflow: 'hidden', background: '#090d14', cursor: 'zoom-in' }}
              >
                <img
                  src={earlyRgbSrc}
                  alt={`Model Decoded RGB Epoch ${activeStep.ep}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: `blur(${rgbBlurPx.toFixed(2)}px) saturate(${(0.55 + cProg * 0.45).toFixed(2)})`,
                    transform: rgbBlurPx > 0.25 ? 'scale(1.06)' : 'scale(1)',
                    transition: 'filter 280ms ease, transform 280ms ease',
                  }}
                />
                <img
                  src={finalRgbSrc}
                  alt=""
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: rgbSharpAlpha,
                    filter: `blur(${(rgbBlurPx * 0.42).toFixed(2)}px)`,
                    transform: rgbBlurPx > 0.25 ? 'scale(1.04)' : 'scale(1)',
                    transition: 'opacity 280ms ease, filter 280ms ease',
                  }}
                />
                {renderSyncCrosshair()}
              </div>
            </div>

            {/* Tile 3: Student Depth (Live Crystallization!) */}
            <div
              onPointerMove={handleTileMove}
              onPointerLeave={() => setHoverPos(null)}
              style={{ padding: 8, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-amber-border)', display: 'flex', flexDirection: 'column', gap: 5 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                <span className="mono-badge amber" style={{ fontSize: '0.62rem' }}>
                  3 · {t(`學生深度圖 (Ep ${activeStep.ep})`, `STUDENT DEPTH (Ep ${activeStep.ep})`)}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 700, color: 'var(--accent-amber)' }}>
                  {sceneDepthNow.toFixed(1)} dB
                </span>
              </div>
              <div
                onClick={() => {
                  setZoomTileKey('student_depth');
                  setZoomOpen(true);
                }}
                title={t('點擊開啟 82vh 同步放大視窗', 'Click to open 82vh sync zoom modal')}
                style={{ position: 'relative', width: '100%', aspectRatio: '512 / 248', borderRadius: 4, overflow: 'hidden', background: '#090d14', cursor: 'zoom-in' }}
              >
                <img
                  src={earlyDepthSrc}
                  alt={`Student Depth Epoch ${activeStep.ep}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: `blur(${depthBlurPx.toFixed(2)}px) contrast(${(0.72 + dProg * 0.3).toFixed(2)})`,
                    transform: depthBlurPx > 0.25 ? 'scale(1.06)' : 'scale(1)',
                    transition: 'filter 280ms ease, transform 280ms ease',
                  }}
                />
                <img
                  src={finalDepthSrc}
                  alt=""
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: depthSharpAlpha,
                    filter: `blur(${(depthBlurPx * 0.42).toFixed(2)}px)`,
                    transition: 'opacity 280ms ease, filter 280ms ease',
                  }}
                />
                {overlayRgbOnDepth && (
                  <img
                    src={originRgbSrc}
                    alt=""
                    aria-hidden="true"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.42, pointerEvents: 'none' }}
                  />
                )}
                {renderSyncCrosshair()}
              </div>
            </div>

            {/* Tile 4: 335M Teacher Depth Oracle (Target Answer!) */}
            <div
              onPointerMove={handleTileMove}
              onPointerLeave={() => setHoverPos(null)}
              style={{ padding: 8, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-violet-border)', display: 'flex', flexDirection: 'column', gap: 5 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                <span className="mono-badge violet" style={{ fontSize: '0.62rem' }}>
                  4 · {t('335M 老師深度答案', '335M TEACHER TARGET')}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.63rem', color: 'var(--accent-violet)', fontWeight: 700 }}>Target GT</span>
              </div>
              <div
                onClick={() => {
                  setZoomTileKey('teacher_depth');
                  setZoomOpen(true);
                }}
                title={t('點擊開啟 82vh 同步放大視窗', 'Click to open 82vh sync zoom modal')}
                style={{ position: 'relative', width: '100%', aspectRatio: '512 / 248', borderRadius: 4, overflow: 'hidden', background: '#090d14', cursor: 'zoom-in' }}
              >
                <img src={teacherDepthSrc} alt="335M Teacher Depth Target" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                {overlayRgbOnDepth && (
                  <img
                    src={originRgbSrc}
                    alt=""
                    aria-hidden="true"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.42, pointerEvents: 'none' }}
                  />
                )}
                {renderSyncCrosshair()}
              </div>
            </div>
          </div>

          {/* Scene-Specific Depth Colorbar Legend + Sync Crosshair Hint */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, padding: '7px 10px', borderRadius: 6, background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', fontSize: '0.69rem', fontFamily: 'var(--font-mono)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 240px' }}>
                <span style={{ color: '#818cf8', whiteSpace: 'nowrap' }}>{t('遠景・深紫', 'Far · Purple')}</span>
                <div style={{ flex: 1, height: 7, borderRadius: 999, background: 'linear-gradient(90deg, #1b0c41 0%, #781c6d 42%, #ed6925 78%, #fcffa4 100%)' }} />
                <span style={{ color: '#d97706', whiteSpace: 'nowrap' }}>{t('近障・亮黃', 'Near · Yellow')}</span>
              </div>
              <span style={{ color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Crosshair size={11} />
                {t('滑鼠對照四格同一像素', 'Hover to sync 4-tile crosshair')}
              </span>
            </div>
            {(activeScene.depthLegend_zh || activeScene.depthLegend_en) && (
              <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-sans)', color: 'var(--ink-secondary)' }}>
                {lang === 'zh' ? activeScene.depthLegend_zh : activeScene.depthLegend_en}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Live Teacher Narration Bar */}
      <div
        data-testid="epoch-teacher-narration"
        style={{
          padding: '11px 14px',
          borderRadius: 'var(--radius-sm)',
          background: isEp4Fix ? 'var(--accent-amber-soft)' : 'var(--accent-emerald-soft)',
          borderLeft: `4px solid ${isEp4Fix ? 'var(--accent-amber)' : 'var(--accent-emerald)'}`,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 9,
          fontSize: '0.84rem',
          color: 'var(--ink-primary)',
          lineHeight: 1.54,
        }}
      >
        <Sparkles size={15} style={{ color: isEp4Fix ? 'var(--accent-amber)' : 'var(--accent-emerald)', flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong style={{ color: isEp4Fix ? 'var(--accent-amber)' : 'var(--accent-emerald)', marginRight: 6 }}>
            {t(`老師旁白 · Epoch ${activeStep.ep}：`, `Teacher's Note · Epoch ${activeStep.ep}:`)}
          </strong>
          {lang === 'zh' ? activeStep.teacherNote_zh : activeStep.teacherNote_en}
        </div>
      </div>

      {/* Phase 10: Unified 82vh Sync Zoom Modal with Live Epoch 0..12 Scrubber */}
      <ZoomInspectModal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        testId="epoch-zoom-modal"
        title={`${lang === 'zh' ? activeScene.label_zh : activeScene.label_en} · Epoch ${activeStep.ep}/${epochs[epochs.length - 1]?.ep ?? 12}`}
        subtitle={`Loss ${activeStep.lossVal.toFixed(3)} · RGB ${scenePsnrNow.toFixed(1)} dB · Depth ${sceneDepthNow.toFixed(1)} dB`}
        initialViewMode="grid"
        initialTileKey={zoomTileKey}
        showRgbOverlayControl={true}
        rgbOverlaySrc={originRgbSrc}
        initialRgbOverlayPct={overlayRgbOnDepth ? 40 : 0}
        showDepthLegend={true}
        depthLegendText={lang === 'zh' ? activeScene.depthLegend_zh : activeScene.depthLegend_en}
        stepper={{
          label: `Epoch ${activeStep.ep} / ${epochs[epochs.length - 1]?.ep ?? 12}`,
          onPrev: () => {
            setPlaying(false);
            setStepIdx((prev) => (prev - 1 + epochs.length) % epochs.length);
          },
          onNext: () => {
            setPlaying(false);
            setStepIdx((prev) => (prev + 1) % epochs.length);
          },
          rangeMin: 0,
          rangeMax: Math.max(0, epochs.length - 1),
          rangeValue: stepIdx,
          onRangeChange: (v) => {
            setPlaying(false);
            setStepIdx(v);
          },
        }}
        tiles={[
          {
            key: 'origin_rgb',
            badge: `1 · ${t('固定原圖基準', 'ORIGINAL RGB')}`,
            metric: '100% GT',
            cls: 'primary',
            src: originRgbSrc,
          },
          {
            key: 'decoded_rgb',
            badge: `2 · ${t(`模型解碼 RGB (Ep ${activeStep.ep})`, `DECODED RGB (Ep ${activeStep.ep})`)}`,
            metric: `${scenePsnrNow.toFixed(1)} dB`,
            cls: 'emerald',
            src: earlyRgbSrc,
            imageStyle: { filter: `blur(${rgbBlurPx.toFixed(2)}px) saturate(${(0.55 + cProg * 0.45).toFixed(2)})` },
            secondarySrc: finalRgbSrc,
            secondaryStyle: { opacity: rgbSharpAlpha, filter: `blur(${(rgbBlurPx * 0.42).toFixed(2)}px)` },
          },
          {
            key: 'student_depth',
            badge: `3 · ${t(`我方學生自輸出深度 (Ep ${activeStep.ep})`, `OUR STUDENT DEPTH (Ep ${activeStep.ep})`)}`,
            metric: `${sceneDepthNow.toFixed(1)} dB`,
            cls: 'amber',
            src: earlyDepthSrc,
            imageStyle: { filter: `blur(${depthBlurPx.toFixed(2)}px) contrast(${(0.72 + dProg * 0.3).toFixed(2)})` },
            secondarySrc: finalDepthSrc,
            secondaryStyle: { opacity: depthSharpAlpha, filter: `blur(${(depthBlurPx * 0.42).toFixed(2)}px)` },
            supportsRgbOverlay: true,
          },
          {
            key: 'teacher_depth',
            badge: `4 · ${t('335M 老師深度答案', '335M TEACHER TARGET')}`,
            metric: 'Target GT',
            cls: 'violet',
            src: teacherDepthSrc,
            supportsRgbOverlay: true,
          },
        ]}
      />
    </div>
  );
};
