import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  TrendingUp,
  Film,
  Layers,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Box,
  Compass,
  Gauge,
  Award,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import { ZoomInspectModal, type ZoomInspectTile } from '../components/ZoomInspectModal';

function resolveAsset(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface Props {
  chapterSpec: any | null;
  mediaManifest: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

const HORIZON_ROWS = [
  { idx: 1, key: '1f-TF', labelZh: '1 步教師強制 (1f-TF)', labelEn: '1-Step Teacher-Forced', l1: 0.099, cos: 0.9504, psnr: 25.26 },
  { idx: 2, key: '2f-AR', labelZh: '2 步自迴歸夢境 (2f-AR)', labelEn: '2-Step Pure AR Dream', l1: 0.1346, cos: 0.9199, psnr: 23.44 },
  { idx: 3, key: '5f-AR', labelZh: '5 步自迴歸夢境 (5f-AR)', labelEn: '5-Step Pure AR Dream', l1: 0.1998, cos: 0.8503, psnr: 20.69 },
  { idx: 4, key: '10f-AR', labelZh: '10 步自迴歸夢境 (10f-AR)', labelEn: '10-Step Pure AR Dream', l1: 0.2878, cos: 0.7564, psnr: 18.10 },
];

export const V41BreakthroughShowcase: React.FC<Props> = ({
  chapterSpec,
  mediaManifest,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [activeTab, setActiveTab] = useState<'evolution' | 'crossdream' | 'perception'>('evolution');
  const [selectedMilestoneIdx, setSelectedMilestoneIdx] = useState<number>(9); // E245 default spotlight
  const [horizonIdx, setHorizonIdx] = useState<number>(3); // 10f-AR default
  const [perceptionView, setPerceptionView] = useState<'both' | 'dav2' | 'voxel'>('both');

  // All-Intra 5-Column Gate E Frame-Accurate Video Player state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(0.5);
  const [currentFrame, setCurrentFrame] = useState<number>(30); // Vivid high-yaw multi-car turn default!
  const [videoReady, setVideoReady] = useState<boolean>(false);

  // Unified 82vh ZoomInspectModal state
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [zoomTileKey, setZoomTileKey] = useState<string>('cross_dream');

  const secA = chapterSpec?.sectionA_v40FoundationAndStage4CrossDream;
  const secB = chapterSpec?.sectionB_v41BreakthroughsAndLiveMilestones;
  const secD = chapterSpec?.sectionD_winningAlternativeOnFrozenVisionV31;

  const archCards: any[] = useMemo(() => {
    const raw = secB?.architectureComparison;
    return Array.isArray(raw) && raw.length >= 3 ? raw : [];
  }, [secB]);

  const milestones: any[] = useMemo(() => {
    const raw = secB?.liveControlMilestones;
    return Array.isArray(raw) && raw.length > 0 ? raw : [];
  }, [secB]);

  const safeMilestoneIdx = Math.min(selectedMilestoneIdx, Math.max(0, milestones.length - 1));
  const activeMilestone = milestones[safeMilestoneIdx];

  const dreamClip = mediaManifest?.v40Stage4DreamProof?.videoClip;
  const matrixImg = mediaManifest?.v40Stage4DreamProof?.matrixImage;
  const voxelProof = mediaManifest?.winningAlternatives?.voxel3DProof;
  const bonusProofs: any[] = mediaManifest?.winningAlternatives?.bonusProofs ?? [];
  const dav2Proof = bonusProofs.find((b) => b.id === 'bev_v3_p4_depth_proof') ?? bonusProofs[0];
  const val50Proof = bonusProofs.find((b) => b.id === 'v40_val50_cat3_human_masterclass') ?? bonusProofs[1];

  const fps = Number(dreamClip?.fps || 8.0);
  const totalFrames = Number(dreamClip?.frameCount || 120);
  const keyMoments: any[] = Array.isArray(dreamClip?.keyMoments) ? dreamClip.keyMoments : [];

  const stage4Stats = secA?.stage4CrossDreamMatrix;
  const horizons = useMemo(() => {
    const l1Row = stage4Stats?.matrices?.latentL1?.[0];
    const cosRow = stage4Stats?.matrices?.latentCos?.[0];
    const psnrRow = stage4Stats?.matrices?.psnrDb?.[0] || stage4Stats?.matrices?.rgbPsnrDb?.[0];
    return HORIZON_ROWS.map((h) => ({
      ...h,
      l1: typeof l1Row?.[h.idx] === 'number' ? l1Row[h.idx] : h.l1,
      cos: typeof cosRow?.[h.idx] === 'number' ? cosRow[h.idx] : h.cos,
      psnr: typeof psnrRow?.[h.idx] === 'number' ? psnrRow[h.idx] : h.psnr,
    }));
  }, [stage4Stats]);

  const activeHorizon = horizons[Math.min(horizonIdx, horizons.length - 1)];

  // Keep video synced with playbackRate & frame readout
  useEffect(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = playbackRate;
  }, [playbackRate, activeTab]);

  useEffect(() => {
    if (activeTab !== 'crossdream') {
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    let rafId = 0;
    const syncFrame = () => {
      if (v && !Number.isNaN(v.currentTime)) {
        const f = Math.max(0, Math.min(totalFrames - 1, Math.round(v.currentTime * fps)));
        setCurrentFrame(f);
      }
      if (!v.paused) rafId = window.requestAnimationFrame(syncFrame);
    };
    const onPlay = () => {
      setIsPlaying(true);
      rafId = window.requestAnimationFrame(syncFrame);
    };
    const onPause = () => {
      setIsPlaying(false);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
    const onSeeked = () => {
      const f = Math.max(0, Math.min(totalFrames - 1, Math.round(v.currentTime * fps)));
      setCurrentFrame(f);
    };
    const onLoaded = () => {
      setVideoReady(true);
      v.playbackRate = playbackRate;
      v.currentTime = (30 + 0.05) / fps;
    };
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('seeked', onSeeked);
    v.addEventListener('loadedmetadata', onLoaded);
    if (v.readyState >= 1) onLoaded();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('seeked', onSeeked);
      v.removeEventListener('loadedmetadata', onLoaded);
    };
  }, [activeTab, fps, totalFrames]);

  const seekToFrame = (targetF: number) => {
    const clamped = Math.max(0, Math.min(totalFrames - 1, targetF));
    setCurrentFrame(clamped);
    const v = videoRef.current;
    if (v) {
      if (!v.paused) v.pause();
      v.currentTime = (clamped + 0.04) / fps;
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.playbackRate = playbackRate;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const nearestMoment = useMemo(() => {
    if (keyMoments.length === 0) return null;
    return keyMoments.reduce((best, cur) =>
      Math.abs(cur.frame - currentFrame) < Math.abs(best.frame - currentFrame) ? cur : best
    );
  }, [keyMoments, currentFrame]);

  const zoomTiles: ZoomInspectTile[] = useMemo(() => {
    const list: ZoomInspectTile[] = [];
    if (matrixImg?.imagePath) {
      list.push({
        key: 'cross_dream',
        badge: t('V4.0 Stage 4 同目標 f_T 矩陣', 'V4.0 Stage 4 Same-Target f_T Matrix'),
        metric: 'N=128 · 1f 25.26 dB -> 10f 18.10 dB',
        cls: 'primary',
        src: resolveAsset(matrixImg.imagePath),
      });
    }
    if (val50Proof?.imagePath) {
      list.push({
        key: 'val50_human',
        badge: t('V4.0 Val-50 人類大師審計', 'V4.0 Val-50 Human Masterclass Audit'),
        metric: '27.55 dB · +5f Cos 0.864 · Opp -a',
        cls: 'violet',
        src: resolveAsset(val50Proof.imagePath),
      });
    }
    if (dav2Proof?.imagePath) {
      list.push({
        key: 'dav2_depth',
        badge: t('P4 DAV2 公制深度頭 (151K · USD 0)', 'P4 DAV2 Metric Depth Head (151K · USD 0)'),
        metric: 'RMSE 20.89m -> 5.23m · Dark -64.6%',
        cls: 'amber',
        src: resolveAsset(dav2Proof.imagePath),
      });
    }
    if (voxelProof?.imagePath) {
      list.push({
        key: 'voxel_3d',
        badge: t('Cand F 48×48×8 3D 佔用體素', 'Cand F 48x48x8 3D Occupancy Voxel'),
        metric: '72 KB · 99.81% Clean · 0.78% False Brake',
        cls: 'emerald',
        src: resolveAsset(voxelProof.imagePath),
      });
    }
    return list;
  }, [matrixImg, val50Proof, dav2Proof, voxelProof, lang]);

  const openZoom = (key: string) => {
    setZoomTileKey(key);
    setZoomOpen(true);
  };

  // Milestone SVG trajectory coordinates (980 x 235)
  const chartPoints = useMemo(() => {
    if (milestones.length === 0) return [];
    const maxScore = 46000;
    return milestones.map((m, i) => {
      const x = 58 + (i / Math.max(1, milestones.length - 1)) * 866;
      const scoreVal = typeof m.peakScore === 'number' ? m.peakScore : typeof m.finalScore === 'number' ? m.finalScore : null;
      const scoreY = scoreVal !== null ? 186 - (Math.min(maxScore, scoreVal) / maxScore) * 144 : null;
      const steerVal = typeof m.totalNeuralSteerPct === 'number' ? m.totalNeuralSteerPct : null;
      const steerY = steerVal !== null ? 186 - (Math.min(100, steerVal) / 100) * 144 : null;
      return { ...m, idx: i, x, scoreVal, scoreY, steerVal, steerY };
    });
  }, [milestones]);

  const scorePath = chartPoints
    .filter((p) => p.scoreY !== null)
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.scoreY!.toFixed(1)}`)
    .join(' ');
  const steerPath = chartPoints
    .filter((p) => p.steerY !== null)
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.steerY!.toFixed(1)}`)
    .join(' ');

  const cfPt = secB?.counterfactualNavSteeringProof?.pytorchVal512;
  const cfAne = secB?.counterfactualNavSteeringProof?.coremlFp16M4Ane32Scenes;
  const dav2Metrics = secD?.pillar1_localFreeDav2MetricDepth;
  const voxelMetrics = secD?.pillar3_candF3dOccupancyVoxel;

  return (
    <div className="widget-frame" id="widget-v41-breakthrough" data-testid="v41-breakthrough">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Award size={13} />
            <span>
              {t(
                'STAGE 5 實戰飛躍實驗室 · V3.3 → V4.0 → V4.1 神經駕駛 × 交叉做夢 × 3D 體素感知',
                'STAGE 5 LIVE BREAKTHROUGH LAB · V3.3 -> V4.0 -> V4.1 NEURAL DRIVING, CROSS-DREAM & 3D VOXEL STACK'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '為什麼 V4.1 實機自駕脫胎換骨？架構演化、Stage 4 跨步做夢逐幀播放與零漂移 3D 體素實證',
                'Why V4.1 Crushed V3.3 & V4.0: Architecture Diff, Stage 4 Cross-Dream Frame Player & Zero-Drift 3D Voxel Stack'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '三個分頁完整拆解：Tab A 實機 11 輪演進與反事實證明；Tab B 同目標幀 f_T 交叉做夢矩陣與 120 幀 All-Intra 逐格播放器；Tab C 免費本地 DAV2 公制深度與 48×48×8 3D 佔用體素！',
                'Explore all 3 evidence tabs: Tab A V3.3->V4.1 diff & 11 live milestones; Tab B Stage 4 same-target f_T matrix & 120-frame All-Intra player; Tab C zero-drift DAV2 metric depth & 48x48x8 3D Occupancy Voxels!'
              )}
          </p>
        </div>

        <div className="pill-tabs">
          <button
            type="button"
            data-testid="v41-tab-evolution"
            className={`pill-tab ${activeTab === 'evolution' ? 'active' : ''}`}
            onClick={() => setActiveTab('evolution')}
          >
            <TrendingUp size={13} />
            {t('A · V3.3→V4.1 突破與實戰曲線', 'A · V3.3->V4.1 Diff & Live Curve')}
          </button>
          <button
            type="button"
            data-testid="v41-tab-crossdream"
            className={`pill-tab ${activeTab === 'crossdream' ? 'active' : ''}`}
            onClick={() => setActiveTab('crossdream')}
          >
            <Film size={13} />
            {t('B · Stage 4 跨步做夢 & 逐幀播放', 'B · Stage 4 Cross-Dream Player')}
          </button>
          <button
            type="button"
            data-testid="v41-tab-perception"
            className={`pill-tab ${activeTab === 'perception' ? 'active' : ''}`}
            onClick={() => setActiveTab('perception')}
          >
            <Box size={13} />
            {t('C · DAV2 深度 + 48×48×8 3D 體素', 'C · DAV2 Depth + 3D Voxel')}
          </button>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* ================================================================
            TAB A: V3.3 -> V4.0 -> V4.1 DIFF + COUNTERFACTUAL + 11 MILESTONES
           ================================================================ */}
        {activeTab === 'evolution' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="v41-panel-evolution">
            {/* 3-Column Evolution Diff Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              {(archCards.length > 0
                ? archCards
                : [
                    { version: 'V3.3', modelName: 'Flow-Warp + 11D PhysRisk', paramsMillions: 2.781, trainFrames: 125403, navConditioning: '4D coarse nav_hint only', pedalFormulation: 'Dual independent R2, L2 in [0,1]', coremlAneB1Ms: 1.84, liveDualPedalOrPhantomL2: 'Frequent R2+L2 co-activation', liveNeuralTakeoverRole: 'Shadow / corridor assist' },
                    { version: 'V4.0', modelName: 'WorldModelV40_CausalFlow_ActionChunk[17m]', paramsMillions: 17.3323, trainFrames: 357452, navConditioning: '4D nav_hint + 8D audio_feat', pedalFormulation: 'Dual independent R2, L2 in [0,1]', coremlAneB1Ms: 1.601, liveDualPedalOrPhantomL2: 'Still allows R2+L2 overlap without clamp', liveNeuralTakeoverRole: '4.5x human ChunkMAE -71.2%' },
                    { version: 'V4.1', modelName: 'WorldModelV41_NavCond_SinglePedal', paramsMillions: 17.4706, trainFrames: 404364, navConditioning: 'Canonical 8D Zero-at-Zero nav_cond', pedalFormulation: 'Single-axis pedal in [-1,+1] (r2*l2===0)', coremlAneB1Ms: 1.892, liveDualPedalOrPhantomL2: '0.0000% across 23 consecutive live rounds!', liveNeuralTakeoverRole: '49.27% neural steer (69-78% med turns)' },
                  ]
              ).map((card: any, idx: number) => {
                const isWinner = card.version === 'V4.1';
                const accent = idx === 0 ? '#64748b' : idx === 1 ? '#2563eb' : '#059669';
                return (
                  <div
                    key={card.version}
                    style={{
                      minWidth: 0,
                      overflow: 'hidden',
                      padding: '14px 15px',
                      borderRadius: 'var(--radius-md)',
                      background: isWinner ? 'color-mix(in srgb, var(--accent-emerald) 7%, var(--bg-surface))' : 'var(--bg-elevated)',
                      border: isWinner ? '2px solid var(--accent-emerald)' : '1px solid var(--border-hairline)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <span className={`mono-badge ${isWinner ? 'emerald' : idx === 1 ? 'primary' : 'muted'}`} style={{ fontSize: '0.74rem', fontWeight: 800 }}>
                        {card.version} {isWinner ? '🏆' : ''}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', fontWeight: 700, color: accent }}>
                        {Number(card.paramsMillions).toFixed(2)}M · {card.coremlAneB1Ms} ms ANE
                      </span>
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        fontSize: '0.77rem',
                        lineHeight: 1.38,
                        color: 'var(--ink-primary)',
                        overflowWrap: 'anywhere',
                        wordBreak: 'break-word',
                      }}
                    >
                      {card.modelName}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: 4, lineHeight: 1.45, minWidth: 0, overflowWrap: 'break-word' }}>
                      <div>
                        <strong>{t('訓練資料：', 'Data: ')}</strong>
                        {Number(card.trainFrames).toLocaleString()} {t('幀', 'frames')}
                      </div>
                      <div>
                        <strong>{t('導航條件：', 'Nav Cond: ')}</strong>
                        {card.navConditioning}
                      </div>
                      <div>
                        <strong>{t('踏板設計：', 'Pedal: ')}</strong>
                        {card.pedalFormulation}
                      </div>
                      <div>
                        <strong>{t('雙踏板衝突：', 'Dual-Pedal: ')}</strong>
                        <span style={{ color: isWinner ? 'var(--accent-emerald)' : 'var(--accent-crimson)', fontWeight: isWinner ? 700 : 500 }}>
                          {card.liveDualPedalOrPhantomL2}
                        </span>
                      </div>
                      <div>
                        <strong>{t('實車控制：', 'Live Control: ')}</strong>
                        {card.liveNeuralTakeoverRole}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Counterfactual Nav Steering & Zero Dual-Pedal Proof Strip */}
            <div
              style={{
                padding: '13px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'color-mix(in srgb, var(--accent-primary) 5%, var(--bg-elevated))',
                border: '1px solid var(--accent-primary-border)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                gap: 10,
              }}
            >
              {[
                {
                  kZh: '反事實左右轉向翻轉率',
                  kEn: 'Counterfactual Sign Flip',
                  v: `${((cfPt?.signFlipRate ?? 0.9727) * 100).toFixed(2)}% PT / ${((cfAne?.signFlipRate ?? 1.0) * 100).toFixed(1)}% ANE`,
                  sub: `ΔLX = +${(cfPt?.deltaLxRightMinusLeft ?? 0.4287).toFixed(4)} (nav-only +${(cfPt?.navCondOnlyDeltaLx ?? 0.3859).toFixed(4)})`,
                  cls: 'emerald',
                },
                {
                  kZh: '雙踏板 R2+L2 同時觸發',
                  kEn: 'Simultaneous R2+L2 Count',
                  v: `${cfPt?.r2L2SimultaneousCount ?? 0} / ${(cfPt?.r2L2CheckedTotalStepsWithSweeps ?? 133120).toLocaleString()}`,
                  sub: t('實機連 23 輪嚴格 + 10 輪原生 0.0000%', '23 strict + 10 native live rounds 0.0000%'),
                  cls: 'emerald',
                },
                {
                  kZh: '急彎自動收油減速 (Turn Brake)',
                  kEn: 'Automatic Corner Braking',
                  v: `${(cfAne?.turnBrakeDelta ?? -0.1494).toFixed(4)} ANE`,
                  sub: `PyTorch 512-sample: ${(cfPt?.turnBrakeDelta ?? -0.1002).toFixed(4)}`,
                  cls: 'primary',
                },
                {
                  kZh: 'V4.1 M4 Pure-ANE 獨立速度',
                  kEn: 'V4.1 M4 Pure-ANE Speed',
                  v: `${cfAne?.b1P50Ms ?? 1.892} ms (${cfAne?.b1FpsP50 ?? 528.7} FPS)`,
                  sub: `B=3: ${cfAne?.b3P50Ms ?? 3.335} ms · ${cfAne?.coremlSizeMb ?? 33.61} MB · 0% GPU`,
                  cls: 'amber',
                },
              ].map((kpi, i) => (
                <div
                  key={i}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--ink-muted)', marginBottom: 3 }}>
                    {t(kpi.kZh, kpi.kEn)}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.92rem', fontWeight: 800, color: `var(--accent-${kpi.cls})` }}>
                    {kpi.v}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--ink-secondary)', marginTop: 2 }}>{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* Interactive 11-Epoch Live Trajectory Chart (E12 -> E247) */}
            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: '#0e1525', border: '1px solid rgba(148,163,184,0.28)', color: '#e2e8f0' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#bae6fd' }}>
                  📈 {t('11 大實機演進里程碑軌跡 (E12 → E247 · 點擊任一節點查看實戰詳情)', '11 LIVE CONTROL MILESTONES (E12 -> E247 · CLICK ANY NODE TO INSPECT)')}
                </strong>
                <div style={{ display: 'inline-flex', gap: 12, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                  <span style={{ color: '#fbbf24' }}>● {t('峰值/結算分數 (左軸)', 'Peak/Final Score')}</span>
                  <span style={{ color: '#34d399' }}>● {t('原生神經轉向占比 % (右軸)', 'Neural Steer Share %')}</span>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <svg viewBox="0 0 980 232" style={{ width: '100%', minWidth: '680px', height: 'auto', display: 'block' }}>
                  {/* Horizontal Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const y = 186 - f * 144;
                    return (
                      <g key={f}>
                        <line x1="58" y1={y} x2="924" y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="3 4" />
                        <text x="50" y={y + 3} textAnchor="end" fill="#fbbf24" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                          {Math.round((f * 46) / 1)}k
                        </text>
                        <text x="932" y={y + 3} textAnchor="start" fill="#34d399" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                          {Math.round(f * 100)}%
                        </text>
                      </g>
                    );
                  })}

                  {/* Score Series Path */}
                  {scorePath && (
                    <path d={scorePath} fill="none" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.88" />
                  )}
                  {/* Neural Steer Series Path */}
                  {steerPath && (
                    <path d={steerPath} fill="none" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                  )}

                  {/* Clickable Milestone Nodes */}
                  {chartPoints.map((pt) => {
                    const active = pt.idx === safeMilestoneIdx;
                    const shortEp = String(pt.epoch).split(' ')[0];
                    return (
                      <g
                        key={pt.epoch}
                        data-testid={`v41-milestone-${shortEp}`}
                        onClick={() => setSelectedMilestoneIdx(pt.idx)}
                        style={{ cursor: 'pointer' }}
                      >
                        <line
                          x1={pt.x}
                          y1="36"
                          x2={pt.x}
                          y2="192"
                          stroke={active ? 'rgba(56,189,248,0.55)' : 'transparent'}
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                        {pt.scoreY !== null && (
                          <circle
                            cx={pt.x}
                            cy={pt.scoreY}
                            r={active ? 6.5 : 4.6}
                            fill="#fbbf24"
                            stroke={active ? '#ffffff' : '#0e1525'}
                            strokeWidth={active ? 2.2 : 1.4}
                          />
                        )}
                        {pt.steerY !== null && (
                          <circle
                            cx={pt.x}
                            cy={pt.steerY}
                            r={active ? 6.8 : 4.8}
                            fill="#34d399"
                            stroke={active ? '#ffffff' : '#0e1525'}
                            strokeWidth={active ? 2.2 : 1.4}
                          />
                        )}
                        <text
                          x={pt.x}
                          y="209"
                          textAnchor="middle"
                          fill={active ? '#ffffff' : '#94a3b8'}
                          fontSize={active ? '10' : '9'}
                          fontWeight={active ? '800' : '600'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {shortEp}
                        </text>
                        {shortEp === 'E222' && (
                          <text x={pt.x} y="26" textAnchor="middle" fill="#fde68a" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                            🏆 +44.2k · 6/6 SELL
                          </text>
                        )}
                        {shortEp === 'E245' && (
                          <text x={pt.x} y="96" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                            49.27% Neural!
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Selected Milestone Detail Strip */}
              {activeMilestone && (
                <div
                  data-testid="v41-milestone-detail"
                  style={{
                    marginTop: 10,
                    padding: '11px 14px',
                    borderRadius: 8,
                    background: '#162033',
                    border: '1px solid rgba(56,189,248,0.38)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ flex: '1 1 380px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                      <span className="mono-badge primary">{activeMilestone.epoch}</span>
                      <span className="mono-badge muted">{activeMilestone.date}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#7dd3fc' }}>
                        {activeMilestone.engine}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#f8fafc', lineHeight: 1.5 }}>
                      {lang === 'zh' ? activeMilestone.highlight_zh : activeMilestone.highlight_en}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {typeof activeMilestone.peakScore === 'number' && (
                      <span className="mono-badge amber">Peak +{activeMilestone.peakScore.toLocaleString()}</span>
                    )}
                    {typeof activeMilestone.finalScore === 'number' && (
                      <span className="mono-badge emerald">Final +{activeMilestone.finalScore.toLocaleString()}</span>
                    )}
                    {typeof activeMilestone.totalNeuralSteerPct === 'number' && (
                      <span className="mono-badge emerald">Neural Steer {activeMilestone.totalNeuralSteerPct}%</span>
                    )}
                    {typeof activeMilestone.medTurnNativeV41Pct === 'number' && (
                      <span className="mono-badge primary">Med Turns {activeMilestone.medTurnNativeV41Pct}%</span>
                    )}
                    {activeMilestone.strictDualPedalPct === 0 && (
                      <span className="mono-badge emerald">Dual-Pedal 0.0000%</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB B: STAGE 4 CROSS-DREAM MATRIX & 5-COL ALL-INTRA FRAME PLAYER
           ================================================================ */}
        {activeTab === 'crossdream' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} data-testid="v41-panel-crossdream">
            {/* Horizon Selector + Exact 5x5 Telemetry */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
              <div className="pill-tabs">
                {horizons.map((h, i) => (
                  <button
                    key={h.key}
                    type="button"
                    data-testid={`v41-horizon-${h.key}`}
                    className={`pill-tab ${horizonIdx === i ? 'active' : ''}`}
                    onClick={() => setHorizonIdx(i)}
                  >
                    {t(h.labelZh, h.labelEn)}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>
                <span className="mono-badge primary">PSNR {activeHorizon.psnr.toFixed(2)} dB</span>
                <span className="mono-badge emerald">Cos {activeHorizon.cos.toFixed(4)}</span>
                <span className="mono-badge amber">Latent L1 {activeHorizon.l1.toFixed(4)}</span>
                <span className="mono-badge violet">DriftRatio_10 = 2.63× · Opp-Cmd 12×</span>
              </div>
            </div>

            {/* Same-Origin All-Intra 5-Column Frame-Accurate Video Player */}
            {dreamClip && (
              <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: '#0c1220', border: '1.5px solid rgba(56,189,248,0.38)', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <span className="mono-badge primary" style={{ fontSize: '0.67rem' }}>
                      {t(dreamClip.badge_zh, dreamClip.badge_en)}
                    </span>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f8fafc', marginTop: 4 }}>
                      {t(dreamClip.title_zh, dreamClip.title_en)}
                    </div>
                  </div>
                  <span
                    data-testid="v41-dream-frame-hud"
                    className="mono-badge emerald"
                    style={{ fontSize: '0.75rem', fontWeight: 800 }}
                  >
                    Frame {String(currentFrame + 1).padStart(3, '0')} / {totalFrames} ({(currentFrame / fps).toFixed(2)}s @ {fps}fps)
                  </span>
                </div>

                {/* Explicit 5-Column Header Strip aligned over the 5-column video */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 4, textAlign: 'center' }}>
                  {(dreamClip.columns ?? []).map((col: any) => (
                    <div
                      key={col.col}
                      style={{
                        padding: '4px 6px',
                        borderRadius: 5,
                        background: '#162033',
                        border: '1px solid rgba(148,163,184,0.22)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.67rem',
                        fontWeight: 700,
                        color: col.col === 4 ? '#fda4af' : col.col === 5 ? '#fde68a' : '#bae6fd',
                      }}
                    >
                      {col.header}
                    </div>
                  ))}
                </div>

                <video
                  ref={videoRef}
                  src={resolveAsset(dreamClip.streamUrl)}
                  poster={resolveAsset(dreamClip.posterPath)}
                  playsInline
                  muted
                  preload="metadata"
                  data-testid="v41-dream-video"
                  style={{ width: '100%', height: 'auto', borderRadius: 7, display: 'block', background: '#050810' }}
                />

                {/* Frame Stepping + Speed + Scrubber Controls */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <button type="button" className="pill-tab" style={{ padding: '4px 8px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }} onClick={() => seekToFrame(currentFrame - 5)}>
                      -5f
                    </button>
                    <button type="button" data-testid="v41-step-prev" className="pill-tab" style={{ padding: '4px 9px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700 }} onClick={() => seekToFrame(currentFrame - 1)}>
                      <SkipBack size={12} /> -1f
                    </button>
                    <button type="button" data-testid="v41-play-btn" className="pill-tab active" style={{ padding: '5px 12px', fontSize: '0.74rem', fontWeight: 700 }} onClick={togglePlay}>
                      {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                      {isPlaying ? t('暫停', 'Pause') : t('播放', 'Play')}
                    </button>
                    <button type="button" data-testid="v41-step-next" className="pill-tab" style={{ padding: '4px 9px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700 }} onClick={() => seekToFrame(currentFrame + 1)}>
                      +1f <SkipForward size={12} />
                    </button>
                    <button type="button" className="pill-tab" style={{ padding: '4px 8px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }} onClick={() => seekToFrame(currentFrame + 5)}>
                      +5f
                    </button>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Gauge size={13} style={{ color: '#94a3b8' }} />
                    {[0.25, 0.5, 1.0].map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`pill-tab ${playbackRate === r ? 'active' : ''}`}
                        style={{ padding: '3px 8px', fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}
                        onClick={() => setPlaybackRate(r)}
                      >
                        {r}×
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="range"
                  className="distill-slider"
                  min={0}
                  max={totalFrames - 1}
                  value={currentFrame}
                  aria-label={t('逐幀拖曳 5 欄做夢影片', 'Scrub 5-column dream video frame')}
                  onChange={(e) => seekToFrame(Number(e.target.value))}
                />

                {/* 6 Clickable Key Moments */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {keyMoments.map((km, i) => {
                    const active = Math.abs(km.frame - currentFrame) <= 2;
                    return (
                      <button
                        key={km.frame}
                        type="button"
                        data-testid={`v41-dream-km-${i}`}
                        className={`pill-tab ${active ? 'active' : ''}`}
                        style={{ padding: '4px 9px', fontSize: '0.71rem' }}
                        onClick={() => seekToFrame(km.frame)}
                      >
                        f={km.frame} · {t(km.tag_zh, km.tag_en)}
                      </button>
                    );
                  })}
                </div>

                {nearestMoment && (
                  <div style={{ padding: '9px 12px', borderRadius: 7, background: '#162033', fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                    <strong style={{ color: '#fde68a', marginRight: 6 }}>
                      {t(nearestMoment.tag_zh, nearestMoment.tag_en)}:
                    </strong>
                    {t(nearestMoment.caption_zh, nearestMoment.caption_en)}
                    {!videoReady && <span style={{ color: '#64748b', marginLeft: 8 }}>(All-Intra Ready)</span>}
                  </div>
                )}
              </div>
            )}

            {/* Two Zoomable Full-Res V4.0 Proof Sheets */}
            <div className="pipeline-two-col">
              {matrixImg && (
                <div style={{ padding: 12, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>{t(matrixImg.title_zh, matrixImg.title_en)}</strong>
                    <button type="button" data-testid="v41-zoom-crossdream" className="pill-tab active" style={{ padding: '4px 9px', fontSize: '0.7rem' }} onClick={() => openZoom('cross_dream')}>
                      <Maximize2 size={12} /> {t('82vh 放大', '82vh Zoom')}
                    </button>
                  </div>
                  <img
                    src={resolveAsset(matrixImg.imagePath)}
                    alt={t(matrixImg.title_zh, matrixImg.title_en)}
                    loading="lazy"
                    onClick={() => openZoom('cross_dream')}
                    style={{ width: '100%', maxHeight: 340, objectFit: 'cover', objectPosition: 'top', borderRadius: 6, cursor: 'zoom-in', display: 'block' }}
                  />
                  <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
                    {t(matrixImg.caption_zh, matrixImg.caption_en)}
                  </p>
                </div>
              )}

              {val50Proof && (
                <div style={{ padding: 12, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>{t(val50Proof.title_zh, val50Proof.title_en)}</strong>
                    <button type="button" data-testid="v41-zoom-val50" className="pill-tab active" style={{ padding: '4px 9px', fontSize: '0.7rem' }} onClick={() => openZoom('val50_human')}>
                      <Maximize2 size={12} /> {t('82vh 放大', '82vh Zoom')}
                    </button>
                  </div>
                  <img
                    src={resolveAsset(val50Proof.imagePath)}
                    alt={t(val50Proof.title_zh, val50Proof.title_en)}
                    loading="lazy"
                    onClick={() => openZoom('val50_human')}
                    style={{ width: '100%', maxHeight: 340, objectFit: 'cover', objectPosition: 'top', borderRadius: 6, cursor: 'zoom-in', display: 'block' }}
                  />
                  <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
                    {t(val50Proof.caption_zh, val50Proof.caption_en)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB C: ZERO-DRIFT PERCEPTION STACK (DAV2 METRIC DEPTH + 3D VOXEL)
           ================================================================ */}
        {activeTab === 'perception' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="v41-panel-perception">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                <Sparkles size={13} style={{ verticalAlign: '-2px', marginRight: 5, color: 'var(--accent-emerald)' }} />
                {t(
                  'USD 0.00 本地 Apple M4 勝出替代方案：凍結 VisionV31 骨幹 (z_wm 漂移 0.0e+00) 直接疊加公制深度與 48×48×8 3D 體素！',
                  'USD 0.00 Local Apple M4 Winner: stack DAV2 Metric Depth & 48x48x8 3D Occupancy Voxels directly atop bit-exact frozen VisionV31!'
                )}
              </span>
              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${perceptionView === 'both' ? 'active' : ''}`} onClick={() => setPerceptionView('both')}>
                  {t('雙支柱並排', 'Side-by-Side')}
                </button>
                <button type="button" className={`pill-tab ${perceptionView === 'dav2' ? 'active' : ''}`} onClick={() => setPerceptionView('dav2')}>
                  {t('① DAV2 公制深度', '1 · DAV2 Depth')}
                </button>
                <button type="button" className={`pill-tab ${perceptionView === 'voxel' ? 'active' : ''}`} onClick={() => setPerceptionView('voxel')}>
                  {t('② 48×48×8 3D 體素', '2 · 3D Voxel')}
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: perceptionView === 'both' ? 'repeat(auto-fit, minmax(380px, 1fr))' : '1fr', gap: 14 }}>
              {/* Pillar 1: DAV2 Metric Depth */}
              {(perceptionView === 'both' || perceptionView === 'dav2') && (
                <div style={{ padding: '15px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-amber-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <span className="mono-badge amber">
                      <Compass size={12} /> PILLAR 1 · P4 DAV2 METRIC DEPTH (151K · USD 0)
                    </span>
                    <button type="button" data-testid="v41-zoom-dav2" className="pill-tab active" style={{ padding: '4px 9px', fontSize: '0.7rem' }} onClick={() => openZoom('dav2_depth')}>
                      <Maximize2 size={12} /> {t('82vh 放大', '82vh Zoom')}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>RMSE (400 unseen)</div>
                      <strong style={{ color: 'var(--accent-emerald)' }}>20.89m → 5.23m (4.0×)</strong>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>Dark AbsRel / δ1</div>
                      <strong style={{ color: 'var(--accent-amber)' }}>-64.6% · 44.7% → 76.3%</strong>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>Pure-ANE Latency</div>
                      <strong style={{ color: 'var(--accent-primary)' }}>
                        {dav2Metrics?.m4PureAneBenchmark?.p50Ms ?? 2.826} ms ({dav2Metrics?.m4PureAneBenchmark?.fpsP50 ?? 353.8} FPS)
                      </strong>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>Frozen z_wm Drift</div>
                      <strong style={{ color: 'var(--accent-emerald)' }}>0.000e+00 (8.95M locked)</strong>
                    </div>
                  </div>

                  {dav2Proof && (
                    <img
                      src={resolveAsset(dav2Proof.imagePath)}
                      alt={t(dav2Proof.title_zh, dav2Proof.title_en)}
                      loading="lazy"
                      onClick={() => openZoom('dav2_depth')}
                      style={{ width: '100%', maxHeight: 330, objectFit: 'cover', objectPosition: 'top', borderRadius: 6, cursor: 'zoom-in', display: 'block' }}
                    />
                  )}
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                    {dav2Proof ? t(dav2Proof.caption_zh, dav2Proof.caption_en) : ''}
                  </p>
                </div>
              )}

              {/* Pillar 2: Cand F 48x48x8 3D Occupancy Voxel */}
              {(perceptionView === 'both' || perceptionView === 'voxel') && (
                <div style={{ padding: '15px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-emerald-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <span className="mono-badge emerald">
                      <Layers size={12} /> PILLAR 2 · CAND F 48×48×8 3D VOXEL (72 KB)
                    </span>
                    <button type="button" data-testid="v41-zoom-voxel" className="pill-tab active" style={{ padding: '4px 9px', fontSize: '0.7rem' }} onClick={() => openZoom('voxel_3d')}>
                      <Maximize2 size={12} /> {t('82vh 放大', '82vh Zoom')}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>Static Clean / No-Lock</div>
                      <strong style={{ color: 'var(--accent-emerald)' }}>99.81% · 99.71%</strong>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>False Brake / Lead Time</div>
                      <strong style={{ color: 'var(--accent-emerald)' }}>12.8%→0.78% · 1,883ms</strong>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>Bollards / Garage SUV</div>
                      <strong style={{ color: 'var(--accent-primary)' }}>0→2,933ms · 0→3,000ms</strong>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.65rem' }}>vs TSDF / 3DGS Budget</div>
                      <strong style={{ color: 'var(--accent-violet)' }}>72 KB (&lt;0.3ms vs 25–60ms)</strong>
                    </div>
                  </div>

                  {voxelProof && (
                    <img
                      src={resolveAsset(voxelProof.imagePath)}
                      alt={t(voxelProof.title_zh, voxelProof.title_en)}
                      loading="lazy"
                      onClick={() => openZoom('voxel_3d')}
                      style={{ width: '100%', maxHeight: 330, objectFit: 'cover', objectPosition: 'top', borderRadius: 6, cursor: 'zoom-in', display: 'block' }}
                    />
                  )}

                  {/* Honest Misses Callout */}
                  <div style={{ padding: '9px 11px', borderRadius: 6, background: 'var(--accent-crimson-soft)', borderLeft: '3px solid var(--accent-crimson)', fontSize: '0.75rem', color: 'var(--ink-primary)', lineHeight: 1.48 }}>
                    <strong style={{ color: 'var(--accent-crimson)', display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 6 }}>
                      <AlertTriangle size={12} /> {t('誠實盲點紀錄 (Zero-Leak)：', 'Honest Remaining Misses:')}
                    </strong>
                    {t(
                      '未見 E232 鷹架與細桶仍漏報 (0 ms, 5/6 覆蓋)、E186 夜間立交為 98.58%（距單片 99% 硬門檻差 0.42pp）、調參集 SELL #4 貨櫃車為 81.0%。',
                      'Unseen E232 scaffolding barrels missed (0 ms, 5/6 explained), E186 night interchange hit 98.58% (-0.42pp below strict 99% per-clip gate), and tuning SELL #4 box-van hit 81.0%.'
                    )}
                    {voxelMetrics?.gridSpec?.fp16MemoryKB ? null : null}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>
          <CheckCircle2 size={12} style={{ verticalAlign: '-2px', marginRight: 4, color: 'var(--accent-emerald)' }} />
          {t(
            '來源：research/v41_v50_chapter_spec.json & v41_v50_media_manifest.json（100% 實機與未見盲測驗證）',
            'Source: research/v41_v50_chapter_spec.json & v41_v50_media_manifest.json (100% live & zero-leak eval)'
          )}
        </span>
        <span>{t('點擊任何實拍證明圖即可開啟 82vh 同步放大檢視', 'Click any proof sheet to open 82vh Zoom Inspect Modal')}</span>
      </div>

      <ZoomInspectModal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        testId="v41-zoom-modal"
        title={t('V4.0 / V4.1 / DAV2 / 3D 體素高解析實證圖集', 'V4.0 / V4.1 / DAV2 / 3D Voxel Full-Res Proof Gallery')}
        initialViewMode="single"
        initialTileKey={zoomTileKey}
        tiles={zoomTiles}
      />
    </div>
  );
};
