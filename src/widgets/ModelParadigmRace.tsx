import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Zap, Play, Pause, RotateCcw, Layers, Cpu, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { useApp } from '../utils/i18n';

interface StitchedStageItem {
  id: string;
  zh: string;
  en: string;
  ms: number;
  color: string;
  outZh: string;
  outEn: string;
  errorRatePct?: number;
  hardwareTarget?: string;
}

interface TrainingHeadSpec {
  id: string;
  stage: 'vision_aux' | 'wm_downstream';
  keptAtDeploy: boolean;
  labelZh: string;
  labelEn: string;
  verifiedMetric?: string;
  deployLatencyMs: number;
  trainPurposeZh: string;
  trainPurposeEn: string;
  whyBetterZh: string;
  whyBetterEn: string;
}

interface UnifiedGenSpec {
  version: string;
  visionMs: number;
  wmMs: number;
  totalMs: number;
  totalParamsM: number;
  diskMb: number;
  effectiveFps: number;
  liveSwiftFieldP50Ms?: number;
}

const STAGE_COLORS = ['#64748b', '#d97706', '#e11d48', '#9333ea'];

const DEFAULT_GENERATIONS: UnifiedGenSpec[] = [
  { version: 'V2.2-Final', visionMs: 3.68, wmMs: 1.19, totalMs: 4.87, totalParamsM: 7.75, diskMb: 14.8, effectiveFps: 205.5 },
  { version: 'V3.1', visionMs: 3.18, wmMs: 1.24, totalMs: 4.42, totalParamsM: 8.2, diskMb: 16.7, effectiveFps: 226.1 },
  { version: 'V3.3', visionMs: 3.61, wmMs: 1.84, totalMs: 5.45, totalParamsM: 8.24, diskMb: 16.8, effectiveFps: 183.7, liveSwiftFieldP50Ms: 4.75 },
];

const DEFAULT_TRAINING_HEADS: TrainingHeadSpec[] = [
  {
    id: 'rgb_recon',
    stage: 'vision_aux',
    keptAtDeploy: false,
    labelZh: 'RGB 像素重建解碼頭 (No-Skip / EDSR)',
    labelEn: 'RGB Pixel Decoder (No-Skip / EDSR)',
    verifiedMetric: '51.60 dB (w/ skip) · 33.59 dB (no-skip) · 0.00 ms deploy',
    deployLatencyMs: 0,
    trainPurposeZh: '訓練期強迫視覺編碼器把畫面細節壓縮進 z_wm 並能高保真還原。',
    trainPurposeEn: 'Forces the Vision Encoder to preserve fine road, curb, and vehicle detail inside latent z_wm.',
    whyBetterZh: '沒有像素解碼監督時，編碼器容易走捷徑只看小地圖顏色；匯出 ANE 時完整剝離 = 0.00 ms！',
    whyBetterEn: 'Prevents shortcut collapse onto HUD colors — then stripped at CoreML export for 0.00 ms deploy cost!',
  },
  {
    id: 'depth_v2',
    stage: 'vision_aux',
    keptAtDeploy: false,
    labelZh: '單目深度教師蒸餾 (DepthAnythingV2-Large 335M)',
    labelEn: 'Depth Teacher (DepthAnythingV2-Large 335M)',
    verifiedMetric: '82.68% delta<1.25 · 63x compression · 0.00 ms teacher',
    deployLatencyMs: 0,
    trainPurposeZh: '把 335M 巨型深度模型的 3D 距離感壓進 5.4M 輕量骨幹。',
    trainPurposeEn: 'Compresses a 335M depth foundation model into our 5.4M backbone.',
    whyBetterZh: 'Stage 1 獨立跑 DepthV2 僅 10.6 Hz 且吃滿 GPU；蒸餾進共享編碼器後，3D 空間感隨 3.18ms 單次前向免費獲得！',
    whyBetterEn: 'Stage 1 ran standalone DepthV2 at only 10.6 Hz on GPU; distilling it gives 3D depth inside one 3.18 ms ANE pass!',
  },
];

const MULTI_HEAD_SIGNALS = [
  'z_wm',
  'Depth/Seg',
  '+1f Flow',
  '11D PhysRisk',
  'egoSpeed',
  'act_conf',
  '32-Slot Mem',
  'Action',
];

const ROAD_CONE_X = [250, 420, 590, 750];

interface Props {
  data: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const ModelParadigmRace: React.FC<Props> = ({ data, titleOverride, subtitleOverride }) => {
  const { lang, t } = useApp();
  const [mode, setMode] = useState<'deploy' | 'train'>('deploy');
  const [stitchedVariant, setStitchedVariant] = useState<'cloud' | 'mlx'>('cloud');
  const [selectedGenVersion, setSelectedGenVersion] = useState<string>('V3.3');
  const [scaleMode, setScaleMode] = useState<'linear' | 'log'>('linear');
  const [selectedHeadId, setSelectedHeadId] = useState<string>('depth_v2');

  // Animated proportional-time race state + smooth continuous Track 2 sweep
  const [racing, setRacing] = useState<boolean>(true);
  const [simElapsedMs, setSimElapsedMs] = useState<number>(0);
  const [sweepClockMs, setSweepClockMs] = useState<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const rawComp = data?.paradigmLatencyComparison;

  const stitchedStages: StitchedStageItem[] = useMemo(() => {
    const rawList =
      stitchedVariant === 'cloud'
        ? rawComp?.stitchedPipeline?.cloudTrack
        : rawComp?.stitchedPipeline?.localMlxTrack;

    if (Array.isArray(rawList) && rawList.length > 0) {
      return rawList.map((st: any, idx: number) => ({
        id: st.id || `st-${idx}`,
        zh: st.label_zh || st.id,
        en: st.label_en || st.id,
        ms: Number(st.p50Ms ?? 0),
        color: STAGE_COLORS[idx % STAGE_COLORS.length],
        outZh: st.isolatedOutput_zh || '',
        outEn: st.isolatedOutput_en || '',
        errorRatePct: typeof st.errorRatePct === 'number' ? st.errorRatePct : undefined,
        hardwareTarget: st.hardwareTarget,
      }));
    }

    return stitchedVariant === 'cloud'
      ? [
          { id: 'cap', zh: '串流擷取', en: 'Capture', ms: 16.7, color: '#64748b', outZh: 'Raw RGB', outEn: 'Raw RGB' },
          { id: 'cv', zh: 'YOLO11n + DepthV2', en: 'YOLO + DepthV2', ms: 94.3, color: '#d97706', outZh: '割裂框與深度', outEn: 'Isolated BBox/Depth' },
          { id: 'vlm', zh: 'Cloud Gemini VLM', en: 'Cloud Gemini VLM', ms: 2693.0, color: '#e11d48', outZh: '過期文字指令', outEn: 'Stale Text Plan', errorRatePct: 36.71 },
          { id: 'act', zh: 'LeRobot ACT (MPS)', en: 'LeRobot ACT (MPS)', ms: 147.0, color: '#9333ea', outZh: '延遲搖桿', outEn: 'Delayed Stick' },
        ]
      : [
          { id: 'cap', zh: '串流擷取', en: 'Capture', ms: 16.7, color: '#64748b', outZh: 'Raw RGB', outEn: 'Raw RGB' },
          { id: 'cv', zh: 'YOLO11n + DepthV2', en: 'YOLO + DepthV2', ms: 94.3, color: '#d97706', outZh: '割裂框與深度', outEn: 'Isolated BBox/Depth' },
          { id: 'mlx', zh: 'Local d1-omni MLX', en: 'Local d1-omni MLX', ms: 2516.0, color: '#e11d48', outZh: '搶 GPU 掉幀', outEn: 'GPU Clash Lag', errorRatePct: 34.26 },
          { id: 'act', zh: 'LeRobot ACT (MPS)', en: 'LeRobot ACT (MPS)', ms: 147.0, color: '#9333ea', outZh: '延遲搖桿', outEn: 'Delayed Stick' },
        ];
  }, [rawComp, stitchedVariant]);

  const generations: UnifiedGenSpec[] = useMemo(() => {
    const rawGens = rawComp?.unifiedPipeline?.generations;
    if (Array.isArray(rawGens) && rawGens.length > 0) {
      return rawGens.map((g: any) => ({
        version: g.version,
        visionMs: Number(g.visionMs ?? 3.18),
        wmMs: Number(g.wmMs ?? 1.24),
        totalMs: Number(g.totalMs ?? 4.42),
        totalParamsM: Number(g.totalParamsM ?? 8.2),
        diskMb: Number(g.diskMb ?? 16.7),
        effectiveFps: Number(g.effectiveFps ?? 226.1),
        liveSwiftFieldP50Ms: typeof g.liveSwiftFieldP50Ms === 'number' ? g.liveSwiftFieldP50Ms : undefined,
      }));
    }
    return DEFAULT_GENERATIONS;
  }, [rawComp]);

  const activeGen = generations.find((g) => g.version === selectedGenVersion) ?? generations[generations.length - 1] ?? generations[0];
  const stitchedTotalMs = stitchedStages.reduce((acc, s) => acc + s.ms, 0);
  const unifiedVisionMs = activeGen.visionMs;
  const unifiedWmMs = activeGen.wmMs;
  const unifiedTotalMs = activeGen.totalMs;
  const speedupX = Math.round(stitchedTotalMs / Math.max(0.1, unifiedTotalMs));

  const heads: TrainingHeadSpec[] = useMemo(() => {
    const rawHeads = rawComp?.unifiedPipeline?.trainingHeads;
    if (Array.isArray(rawHeads) && rawHeads.length > 0) {
      return rawHeads.map((h: any) => ({
        id: h.id,
        stage: h.stage === 'wm_downstream' ? 'wm_downstream' : 'vision_aux',
        keptAtDeploy: Boolean(h.keptAtDeploy),
        labelZh: h.label_zh || h.name_zh || h.id,
        labelEn: h.label_en || h.name_en || h.id,
        verifiedMetric: h.verifiedMetric,
        deployLatencyMs: Number(h.deployLatencyMs ?? 0),
        trainPurposeZh: h.trainPurpose_zh || '',
        trainPurposeEn: h.trainPurpose_en || '',
        whyBetterZh: h.whyBetterRepresentation_zh || '',
        whyBetterEn: h.whyBetterRepresentation_en || '',
      }));
    }
    return DEFAULT_TRAINING_HEADS;
  }, [rawComp]);

  const activeHead = heads.find((h) => h.id === selectedHeadId) ?? heads[0];

  useEffect(() => {
    if (!racing || mode !== 'deploy') {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }
    const step = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dtReal = Math.min(80, Math.max(0, ts - lastTsRef.current));
      lastTsRef.current = ts;
      setSimElapsedMs((prev) => {
        const next = prev + dtReal * 0.58;
        return next > stitchedTotalMs + 650 ? 0 : next;
      });
      setSweepClockMs((prev) => prev + dtReal);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [racing, mode, stitchedTotalMs]);

  const clampedMs = Math.min(simElapsedMs, stitchedTotalMs);
  const unifiedFramesDone = Math.max(1, Math.floor(clampedMs / Math.max(0.1, unifiedTotalMs)));
  const stitchedProgressPct = (clampedMs / Math.max(1, stitchedTotalMs)) * 100;

  // Smooth, readable 60fps continuous sweep bar for Track 2:
  // Linear mode: brisk 730ms emerald sweep 4% -> 100% (non-harmonic with 500ms/1000ms sampling!)
  // Log Zoom mode: 1,370ms sweep cleanly traversing Vision (0 -> visionShare%) then WorldModel (visionShare% -> 100%)
  const linearSweepPeriodMs = 730;
  const sweepPeriodMs = scaleMode === 'log' ? 1370 : linearSweepPeriodMs;
  const cycleProgress = (sweepClockMs % sweepPeriodMs) / sweepPeriodMs;
  const sweepWidthPct = Math.max(4, Math.min(100, cycleProgress * 100));
  const sweepPulseIndex = Math.floor(sweepClockMs / sweepPeriodMs);
  const burstFlash = cycleProgress > 0.82 || cycleProgress < 0.14;

  const visionRatioPct = (unifiedVisionMs / Math.max(0.1, unifiedTotalMs)) * 100;
  const activeUnifiedStage = cycleProgress * 100 <= visionRatioPct ? 'vision' : 'wm';

  // Rolling live strip of latest 10 completed cycles
  const recentCycles = useMemo(() => {
    const count = 10;
    const end = unifiedFramesDone;
    const start = Math.max(1, end - count + 1);
    const out: number[] = [];
    for (let i = start; i <= end; i += 1) out.push(i);
    return out;
  }, [unifiedFramesDone]);

  // Synchronized Mini 2-Lane Car Road kinematics (80 km/h = 22.22 m/s)
  const raceFrac = clampedMs / Math.max(1, stitchedTotalMs); // 0..1
  const blindDistanceMeters = (clampedMs / 1000) * 22.22;
  const carX = 76 + raceFrac * 724; // 76..800 across 880px SVG road

  // Lane 1 (Old Stitched): drives straight & hits first road cone at x=250 (and subsequent cones!) while blind
  const hitConeCount = ROAD_CONE_X.filter((cx) => carX + 26 >= cx).length;
  const car1ImpactFlash = ROAD_CONE_X.some((cx) => Math.abs(carX + 18 - cx) < 28);

  // Lane 2 (Unified ANE): smoothly weaves around every single cone in real time!
  let car2DodgeOffsetY = 0;
  for (const cx of ROAD_CONE_X) {
    const dist = Math.abs(carX - cx);
    if (dist < 62) {
      const weave = Math.cos((dist / 62) * (Math.PI / 2));
      car2DodgeOffsetY = Math.max(car2DodgeOffsetY, weave * 20);
    }
  }
  const dodgedCones = ROAD_CONE_X.filter((cx) => carX - 24 > cx).length;

  let cum = 0;
  let activeStitchedStage = stitchedStages[stitchedStages.length - 1];
  for (const st of stitchedStages) {
    if (clampedMs <= cum + st.ms) {
      activeStitchedStage = st;
      break;
    }
    cum += st.ms;
  }

  return (
    <div className="widget-frame" id="widget-model-paradigm-race">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Zap size={13} />
            <span>
              {t('核心典範對比 · 同比例速度對決 × 雙車道即時閃避實演 × 多頭表徵蒸餾', 'PARADIGM RACE · LIVE SPEED RACE, 2-LANE ROAD SIMULATION & MULTI-HEAD REPRESENTATION')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '為什麼「統一視覺編碼器 + 多頭世界模型」咻一下只要 4.42–5.45 ms，表現反而全面碾壓拼裝模型？',
                'Old Stitched Pipeline (~2,951 ms) vs. Unified Vision + Multi-Head World Model (4.42–5.45 ms)'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              (rawComp
                ? lang === 'zh'
                  ? rawComp.description_zh
                  : rawComp.description_en
                : t(
                    '親眼觀看軌道 1 舊模型還在等第 1 幀時，軌道 2 純 ANE 已連續掃描數百輪並即時閃過一個又一個路障！切換「訓練期」可細看多頭蒸餾原理。',
                    'Watch Track 2 Pure-ANE zip through hundreds of complete loops and dodge every cone live while Track 1 is still stuck on Frame 1!'
                  ))}
          </p>
        </div>

        <div className="pill-tabs">
          <button type="button" className={`pill-tab ${mode === 'deploy' ? 'active' : ''}`} onClick={() => setMode('deploy')}>
            <Zap size={13} />
            {t('⚡ 部署期：同比例速度對決', '⚡ Deploy: Live Speed Race')}
          </button>
          <button type="button" className={`pill-tab ${mode === 'train' ? 'active' : ''}`} onClick={() => setMode('train')}>
            <Layers size={13} />
            {t('🧪 訓練期：多頭表徵蒸餾解析', '🧪 Training: Why Multi-Head Wins')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {mode === 'deploy' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Race Controls Bar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${racing ? 'active' : ''}`} onClick={() => setRacing((r) => !r)}>
                  {racing ? <Pause size={13} /> : <Play size={13} />}
                  {racing ? t('暫停對決', 'Pause Race') : t('繼續對決', 'Resume Race')}
                </button>
                <button
                  type="button"
                  className="pill-tab"
                  onClick={() => {
                    setSimElapsedMs(0);
                    setSweepClockMs(0);
                    setRacing(true);
                  }}
                >
                  <RotateCcw size={13} />
                  {t('重播對決', 'Replay')}
                </button>
                <button
                  type="button"
                  className={`pill-tab ${stitchedVariant === 'cloud' ? 'active' : ''}`}
                  onClick={() => {
                    setStitchedVariant('cloud');
                    setSimElapsedMs(0);
                  }}
                >
                  {t('對照：Cloud Gemini (2,951ms)', 'vs Cloud Gemini (2,951ms)')}
                </button>
                <button
                  type="button"
                  className={`pill-tab ${stitchedVariant === 'mlx' ? 'active' : ''}`}
                  onClick={() => {
                    setStitchedVariant('mlx');
                    setSimElapsedMs(0);
                  }}
                >
                  {t('對照：Local MLX (2,774ms)', 'vs Local MLX (2,774ms)')}
                </button>
              </div>

              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${scaleMode === 'linear' ? 'active' : ''}`} onClick={() => setScaleMode('linear')}>
                  {t('連續循環掃描模式', 'Continuous Cycle Race')}
                </button>
                <button type="button" className={`pill-tab ${scaleMode === 'log' ? 'active' : ''}`} onClick={() => setScaleMode('log')}>
                  {t('慢動作放大毫秒細節 (Log Zoom)', 'Log Zoom (Vision -> WM)')}
                </button>
              </div>
            </div>

            {/* Unified ANE Generation Selector */}
            <div className="role-bar-row" style={{ marginBottom: 0 }}>
              <span className="role-bar-label">{t('選擇對決之統一模型世代：', 'UNIFIED ANE GENERATION:')}</span>
              {generations.map((g) => (
                <button
                  key={g.version}
                  type="button"
                  className={`pill-tab ${activeGen.version === g.version ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}
                  onClick={() => setSelectedGenVersion(g.version)}
                >
                  {g.version} ({g.totalMs.toFixed(2)} ms · {g.totalParamsM.toFixed(2)}M)
                </button>
              ))}
            </div>

            {/* Live Dual-Track Proportional Race Arena + Synchronized 2-Lane Car Road */}
            <div
              style={{
                padding: '18px 20px',
                borderRadius: 'var(--radius-md)',
                background: '#0f1420',
                border: '1px solid var(--border-medium)',
                color: '#eef2f8',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
              }}
            >
              {/* Clock Header */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#94a3b8' }}>
                  {t('經過真實時間', 'ELAPSED WALL CLOCK')}:{' '}
                  <strong style={{ color: '#f8fafc', fontSize: '1.08rem' }}>{clampedMs.toFixed(0)} ms</strong> / {stitchedTotalMs.toFixed(0)} ms
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', padding: '3px 10px', borderRadius: 999, background: 'rgba(225,29,72,0.2)', border: '1px solid rgba(251,113,133,0.45)', color: '#fda4af' }}>
                    {t(`舊拼裝模型：${clampedMs >= stitchedTotalMs ? '剛完成 1 幀' : '仍在等待第 1 幀...'}`, `Old Stitched: ${clampedMs >= stitchedTotalMs ? '1 frame finished' : 'STILL WAITING (0 frames)'}`)}
                  </span>
                  <span
                    data-testid="track2-completed-frames"
                    data-completed-frames={unifiedFramesDone}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', padding: '3px 10px', borderRadius: 999, background: 'rgba(16,185,129,0.22)', border: '1px solid rgba(52,211,153,0.65)', color: '#34d399', fontWeight: 700 }}
                  >
                    {t(`${activeGen.version} 純 ANE：已完成 ${unifiedFramesDone} 幀閉環！(${speedupX}× 快)`, `${activeGen.version} Pure-ANE: ${unifiedFramesDone} FULL LOOPS DONE! (${speedupX}x faster)`)}
                  </span>
                </div>
              </div>

              {/* TRACK 1: OLD STITCHED SEQUENTIAL PIPELINE */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 7, flexWrap: 'wrap', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <XCircle size={15} style={{ color: '#fb7185' }} />
                    <strong style={{ fontSize: '0.94rem', color: '#fecdd3' }}>
                      {t('軌道 1 · 舊拼裝串行管線（逐關等待・互搶 Metal GPU・輸出碎片化）', 'TRACK 1 · Old Stitched Pipeline (Sequential Stalls · Fragmented Outputs)')}
                    </strong>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: '#fda4af' }}>
                    {t('目前卡在：', 'Stuck in: ')} {t(activeStitchedStage.zh, activeStitchedStage.en)} ({stitchedTotalMs.toFixed(0)} ms total)
                  </span>
                </div>

                <div style={{ position: 'relative', height: 42, borderRadius: 8, background: '#1a2233', border: '1px solid rgba(255,255,255,0.1)', overflow: 'hidden', display: 'flex' }}>
                  {stitchedStages.map((st) => {
                    const segW =
                      scaleMode === 'linear'
                        ? (st.ms / Math.max(1, stitchedTotalMs)) * 100
                        : (Math.log10(1 + st.ms) /
                            stitchedStages.reduce((a, x) => a + Math.log10(1 + x.ms), 0)) *
                          100;
                    return (
                      <div
                        key={st.id}
                        title={`${t(st.zh, st.en)}: ${st.ms} ms — ${t(st.outZh, st.outEn)}`}
                        style={{
                          width: `${segW}%`,
                          height: '100%',
                          background: `color-mix(in srgb, ${st.color} 32%, #111827)`,
                          borderRight: '1px solid rgba(255,255,255,0.14)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0 6px',
                          overflow: 'hidden',
                          whiteSpace: 'nowrap',
                          fontSize: '0.72rem',
                          fontFamily: 'var(--font-mono)',
                          color: '#e2e8f0',
                        }}
                      >
                        {segW > 14 ? `${t(st.zh, st.en)} (${st.ms}ms)` : ''}
                      </div>
                    );
                  })}

                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: `${Math.min(100, stitchedProgressPct)}%`,
                      background: 'linear-gradient(90deg, rgba(225,29,72,0.18), rgba(251,113,133,0.48))',
                      borderRight: '3px solid #fb7185',
                      pointerEvents: 'none',
                    }}
                  />
                </div>

                <div style={{ marginTop: 6, fontSize: '0.75rem', color: '#94a3b8', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 }}>
                  <span>
                    {t('本關孤立輸出：', 'Isolated output: ')}
                    <strong style={{ color: '#e2e8f0' }}>{t(activeStitchedStage.outZh, activeStitchedStage.outEn)}</strong>
                  </span>
                  {activeStitchedStage.errorRatePct !== undefined && activeStitchedStage.errorRatePct > 0 && (
                    <span style={{ fontFamily: 'var(--font-mono)', color: '#fb7185' }}>
                      {t(`實測錯誤／超時率 ${activeStitchedStage.errorRatePct.toFixed(1)}%`, `Measured error/timeout rate: ${activeStitchedStage.errorRatePct.toFixed(1)}%`)}
                    </span>
                  )}
                </div>
              </div>

              {/* TRACK 2: LIVE CONTINUOUSLY SWEEPING UNIFIED VISION + WORLD MODEL */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 7, flexWrap: 'wrap', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={15} style={{ color: '#34d399' }} />
                    <strong style={{ fontSize: '0.94rem', color: '#a7f3d0' }}>
                      {t(`軌道 2 · 統一 ${activeGen.version} Vision + WorldModel（M4 Pure-ANE・0% GPU・${activeGen.diskMb} MB）`, `TRACK 2 · Unified ${activeGen.version} Vision + WorldModel (M4 Pure-ANE · 0% GPU · ${activeGen.diskMb} MB)`)}
                    </strong>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#34d399', fontWeight: 700 }}>
                    {unifiedVisionMs.toFixed(2)} ms + {unifiedWmMs.toFixed(2)} ms = {unifiedTotalMs.toFixed(2)} ms ({Math.round(activeGen.effectiveFps)} FPS)
                    {activeGen.liveSwiftFieldP50Ms ? ` · Swift Live ${activeGen.liveSwiftFieldP50Ms.toFixed(2)} ms` : ''}
                  </span>
                </div>

                {/* CONTINUOUSLY ZIPPING 0% -> 100% SWEEP BAR */}
                <div
                  style={{
                    position: 'relative',
                    height: 46,
                    borderRadius: 8,
                    background: '#111b2a',
                    border: '1.5px solid rgba(52,211,153,0.48)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {/* Internal 2-Stage Background Zones (clean geometry only — labels sit cleanly in dedicated sub-bar below!) */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      style={{
                        width: `${visionRatioPct}%`,
                        height: '100%',
                        background: scaleMode === 'log' ? 'rgba(16,185,129,0.14)' : 'rgba(16,185,129,0.06)',
                        borderRight: '1.5px dashed rgba(167,243,208,0.45)',
                      }}
                    />
                    <div
                      style={{
                        flex: 1,
                        height: '100%',
                        background: scaleMode === 'log' ? 'rgba(14,165,233,0.14)' : 'rgba(14,165,233,0.05)',
                      }}
                    />
                  </div>

                  {/* LIVE ANIMATING EMERALD SWEEP FILL (0% -> 100% EVERY SINGLE CYCLE!) */}
                  <div
                    data-testid="track2-sweep-bar"
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: `${sweepWidthPct.toFixed(1)}%`,
                      background:
                        activeUnifiedStage === 'vision'
                          ? 'linear-gradient(90deg, rgba(5,150,105,0.28) 0%, rgba(16,185,129,0.68) 72%, rgba(110,231,183,0.95) 100%)'
                          : 'linear-gradient(90deg, rgba(5,150,105,0.34) 0%, rgba(14,165,233,0.72) 72%, rgba(125,211,252,0.98) 100%)',
                      borderRight: '3px solid #a7f3d0',
                      boxShadow: '0 0 22px rgba(52,211,153,0.78)',
                      pointerEvents: 'none',
                    }}
                  />

                  {/* Live Sweep Status Text & Multi-Head Output Burst Badges */}
                  <div style={{ position: 'relative', zIndex: 2, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', gap: 10 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 800, color: '#ffffff', textShadow: '0 1px 4px rgba(0,0,0,0.9)', whiteSpace: 'nowrap' }}>
                      ⚡ {t(`第 #${unifiedFramesDone} 輪極速掃描中`, `LIVE LOOP #${unifiedFramesDone}`)} ({Math.round(sweepWidthPct)}%)
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, overflowX: 'auto', whiteSpace: 'nowrap' }}>
                      {MULTI_HEAD_SIGNALS.map((sig, idx) => {
                        const lit = burstFlash || (sweepPulseIndex + idx) % 3 === 0;
                        return (
                          <span
                            key={sig}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.66rem',
                              padding: '2px 7px',
                              borderRadius: 4,
                              background: lit ? 'rgba(52,211,153,0.34)' : 'rgba(15,23,42,0.72)',
                              border: `1px solid ${lit ? '#6ee7b7' : 'rgba(52,211,153,0.38)'}`,
                              color: lit ? '#ffffff' : '#a7f3d0',
                              fontWeight: lit ? 700 : 500,
                              transition: 'all 120ms ease',
                            }}
                          >
                            {sig}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Dedicated Zero-Overlap Vision vs WorldModel Stage Breakdown Sub-Bar */}
                <div
                  style={{
                    marginTop: 5,
                    display: 'flex',
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: '1px solid rgba(148,163,184,0.22)',
                    background: '#131d2e',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.66rem',
                  }}
                >
                  <div
                    style={{
                      width: `${visionRatioPct}%`,
                      padding: '3px 9px',
                      background: activeUnifiedStage === 'vision' ? 'rgba(16,185,129,0.2)' : 'transparent',
                      borderRight: '1px dashed rgba(167,243,208,0.4)',
                      color: activeUnifiedStage === 'vision' ? '#6ee7b7' : '#94a3b8',
                      fontWeight: activeUnifiedStage === 'vision' ? 700 : 500,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {t(`階段 A · Vision ConvNeXt (${unifiedVisionMs.toFixed(2)} ms)`, `Stage A · Vision ConvNeXt (${unifiedVisionMs.toFixed(2)} ms)`)}
                  </div>
                  <div
                    style={{
                      flex: 1,
                      padding: '3px 9px',
                      textAlign: 'right',
                      background: activeUnifiedStage === 'wm' ? 'rgba(14,165,233,0.22)' : 'transparent',
                      color: activeUnifiedStage === 'wm' ? '#7dd3fc' : '#94a3b8',
                      fontWeight: activeUnifiedStage === 'wm' ? 700 : 500,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {t(`階段 B · RoPE WorldModel (${unifiedWmMs.toFixed(2)} ms)`, `Stage B · RoPE WorldModel (${unifiedWmMs.toFixed(2)} ms)`)}
                  </div>
                </div>

                {/* LIVE COMPLETED-CYCLE PULSE STRIP */}
                <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: '#94a3b8', fontWeight: 700 }}>
                    {t('已完成閉環脈衝：', 'COMPLETED LOOPS:')}
                  </span>
                  {recentCycles.map((num, i) => {
                    const isLatest = i === recentCycles.length - 1;
                    return (
                      <span
                        key={num}
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.66rem',
                          padding: '1px 7px',
                          borderRadius: 4,
                          background: isLatest ? 'rgba(52,211,153,0.28)' : 'rgba(30,41,59,0.8)',
                          border: `1px solid ${isLatest ? '#34d399' : 'rgba(52,211,153,0.26)'}`,
                          color: isLatest ? '#ffffff' : '#86efac',
                          fontWeight: isLatest ? 800 : 500,
                        }}
                      >
                        ✓ #{num}{isLatest ? ' ⚡' : ''}
                      </span>
                    );
                  })}
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: '#6ee7b7', marginLeft: 'auto' }}>
                    {t(`每 ${(unifiedTotalMs).toFixed(2)} ms 吐出整套 12 訊號`, `Full 12-signal burst every ${unifiedTotalMs.toFixed(2)} ms`)}
                  </span>
                </div>
              </div>

              {/* LIVE SYNCHRONIZED MINI 2-LANE CAR ROAD (80 km/h REAL-TIME IMPACT vs DODGE!) */}
              <div
                data-testid="race-mini-road"
                style={{
                  borderRadius: 10,
                  background: '#0a0f18',
                  border: '1px solid rgba(148,163,184,0.22)',
                  padding: '12px 14px 10px',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: '#cbd5e1' }}>
                    🛣️ {t('實戰體感同步：時速 80 km/h 遇到前方錐桶障礙的真實後果', 'REAL-WORLD ROAD CONSEQUENCE AT 80 km/h (22.2 m/s)')}
                  </span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#fda4af', fontWeight: 700 }}>
                      {t(`舊模型盲開 ${blindDistanceMeters.toFixed(1)} 公尺${hitConeCount > 0 ? ` · 已撞飛 ${hitConeCount} 個錐桶 💥` : ''}`, `Old Model Blind: ${blindDistanceMeters.toFixed(1)} m${hitConeCount > 0 ? ` · Hit ${hitConeCount} cone(s) 💥` : ''}`)}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#34d399', fontWeight: 700 }}>
                      {t(`純 ANE 已完成 ${dodgedCones} 次即時閃避 ✅`, `Pure-ANE: ${dodgedCones} Real-Time Dodges ✅`)}
                    </span>
                  </div>
                </div>

                <svg viewBox="0 0 880 144" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 7 }}>
                  {/* Asphalt Surface */}
                  <rect x="0" y="0" width="880" height="144" rx="7" fill="#131b29" />
                  {/* Lane Divider */}
                  <line x1="0" y1="72" x2="880" y2="72" stroke="#475569" strokeWidth="2" strokeDasharray="14 10" />
                  {/* Subtle Lane Center Guides */}
                  <line x1="0" y1="36" x2="880" y2="36" stroke="rgba(251,113,133,0.14)" strokeWidth="1" />
                  <line x1="0" y1="108" x2="880" y2="108" stroke="rgba(52,211,153,0.14)" strokeWidth="1" />

                  {/* Lane Labels */}
                  <text x="12" y="18" fill="#fda4af" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('LANE 1 · 舊拼裝模型 (卡在等待第 1 幀)', 'LANE 1 · OLD STITCHED (WAITING FOR FRAME 1)')}
                  </text>
                  <text x="12" y="90" fill="#6ee7b7" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t(`LANE 2 · 統一 ${activeGen.version} 純 ANE (${activeGen.totalMs.toFixed(2)}ms 即時蛇行閃避)`, `LANE 2 · UNIFIED ${activeGen.version} ANE (${activeGen.totalMs.toFixed(2)}ms LIVE SLALOM)`)}
                  </text>

                  {/* Blind travel trail behind Car 1 */}
                  <rect x="76" y="32" width={Math.max(0, carX - 76)} height="18" rx="4" fill="rgba(225,29,72,0.24)" />

                  {/* Road Cones in Lane 1 (knocked over once Car 1 hits them!) */}
                  {ROAD_CONE_X.map((cx, i) => {
                    const hit = carX + 18 >= cx;
                    return (
                      <g key={`c1-${i}`} transform={hit ? `translate(${cx + 12}, 42) rotate(72)` : `translate(${cx}, 41)`}>
                        <polygon points="0,-10 8,8 -8,8" fill={hit ? '#9f1239' : '#f97316'} stroke="#fff" strokeWidth="1.2" />
                        <line x1="-4" y1="1" x2="4" y2="1" stroke="#fff" strokeWidth="2" />
                      </g>
                    );
                  })}

                  {/* Road Cones in Lane 2 (safely bypassed by Car 2!) */}
                  {ROAD_CONE_X.map((cx, i) => {
                    const cleared = carX - 24 > cx;
                    return (
                      <g key={`c2-${i}`} transform={`translate(${cx}, 114)`}>
                        <polygon points="0,-10 8,8 -8,8" fill={cleared ? '#10b981' : '#f59e0b'} stroke="#fff" strokeWidth="1.2" />
                        <line x1="-4" y1="1" x2="4" y2="1" stroke="#fff" strokeWidth="2" />
                        {cleared && (
                          <text x="0" y="-14" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                            ✓
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* CAR 1: Old Stitched Crimson Sedan (blind straight line) */}
                  <g transform={`translate(${carX}, 41)`}>
                    <rect x="-24" y="-11" width="48" height="22" rx="6" fill="#e11d48" stroke="#fecdd3" strokeWidth="1.6" />
                    <rect x="-6" y="-8" width="16" height="16" rx="3" fill="#4c0519" />
                    <circle cx="22" cy="-6" r="2.2" fill="#fef08a" />
                    <circle cx="22" cy="6" r="2.2" fill="#fef08a" />
                    {car1ImpactFlash && (
                      <g transform="translate(28, 0)">
                        <circle r="13" fill="rgba(251,113,133,0.45)" />
                        <text x="0" y="4" textAnchor="middle" fontSize="13">💥</text>
                      </g>
                    )}
                  </g>

                  {/* CAR 2: Unified ANE Emerald Coupe (smoothly dodging UP around every cone!) */}
                  <g transform={`translate(${carX}, ${114 - car2DodgeOffsetY})`}>
                    {/* Live ANE optical-flow & depth scan cone */}
                    <polygon
                      points="24,-4 76,-22 76,22 24,4"
                      fill={burstFlash ? 'rgba(52,211,153,0.34)' : 'rgba(52,211,153,0.16)'}
                    />
                    <rect x="-24" y="-11" width="48" height="22" rx="6" fill="#10b981" stroke="#d1fae5" strokeWidth="1.6" />
                    <rect x="-6" y="-8" width="16" height="16" rx="3" fill="#064e3b" />
                    <circle cx="22" cy="-6" r="2.2" fill="#a7f3d0" />
                    <circle cx="22" cy="6" r="2.2" fill="#a7f3d0" />
                  </g>
                </svg>
              </div>
            </div>

            {/* Bottom Takeaway Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-crimson)', fontWeight: 700 }}>
                  {t('為何舊拼裝管線徹底窒息 60Hz？', 'WHY 60HZ STARVES UNDER STITCHING')}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', marginTop: 4, lineHeight: 1.52 }}>
                  {rawComp?.stitchedPipeline
                    ? lang === 'zh'
                      ? rawComp.stitchedPipeline.why60HzStarves_zh
                      : rawComp.stitchedPipeline.why60HzStarves_en
                    : t('4 個獨立模型串行排隊 + 互搶 Metal GPU；每個模組只產出碎片訊號。', '4 disjoint models queue serially on Metal GPU, emitting fragmented cues.')}
                </div>
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-emerald-soft)', border: '1px solid var(--accent-emerald-border)' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                  {t('新統一架構的秘密（切換上方「訓練期」細看！）', 'WHY UNIFIED WINS (OPEN TRAINING TAB!)')}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', marginTop: 4, lineHeight: 1.52 }}>
                  {t(
                    '訓練期靠 RGB 像素重建＋四大巨型離線教師把所有 3D 幾何與語意壓進共享潛碼 z_wm；部署期匯出 CoreML 時自動剝離重型解碼頭，純 ANE 0% GPU 狂飆 183–226 FPS！',
                    'Training distills RGB recon + 4 giant offline teachers into shared z_wm; CoreML export strips heavy decoders so Pure-ANE runs 183-226 FPS at 0% Metal GPU!'
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* MODE 2: TRAINING MULTI-HEAD REPRESENTATION EXPLORER */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', lineHeight: 1.58 }}>
              {t(
                '為什麼我們在訓練期要掛載 RGB 像素重建解碼器、四大巨型教師與多種下游任務頭？點擊下方任一顆訓練頭，看它如何強化共享潛在表徵 z_wm，以及部署到 Apple M4 ANE 時是「剝離 (0.00 ms)」還是「常駐保留」。',
                'Why train with RGB pixel decoding, 4 giant teachers, and multi-head world-model losses? Click any head below to inspect how it sharpens shared latent z_wm — and whether it is stripped (0.00 ms) or kept on M4 ANE.'
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(225px, 1fr))', gap: '10px' }}>
              {heads.map((h) => {
                const isSel = h.id === activeHead.id;
                const col = h.keptAtDeploy ? 'var(--accent-emerald)' : 'var(--accent-amber)';
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedHeadId(h.id)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 13px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${isSel ? col : 'var(--border-hairline)'}`,
                      borderTop: `3.5px solid ${col}`,
                      background: isSel ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5 }}>
                      <span className={`mono-badge ${h.keptAtDeploy ? 'emerald' : 'amber'}`} style={{ fontSize: '0.65rem' }}>
                        {h.keptAtDeploy
                          ? t(`部署保留 · ${h.deployLatencyMs}ms`, `DEPLOY KEPT · ${h.deployLatencyMs}ms`)
                          : t('僅訓練期 · 剝離 0.00ms', 'TRAIN-ONLY · 0.00ms')}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--ink-primary)', lineHeight: 1.35 }}>
                      {lang === 'zh' ? h.labelZh : h.labelEn}
                    </div>
                    {h.verifiedMetric && (
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--accent-primary)', lineHeight: 1.3 }}>
                        {h.verifiedMetric}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Head Deep Explanation Card */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-elevated)',
                border: `1px solid ${activeHead.keptAtDeploy ? 'var(--accent-emerald-border)' : 'var(--accent-amber-border)'}`,
                borderLeft: `4px solid ${activeHead.keptAtDeploy ? 'var(--accent-emerald)' : 'var(--accent-amber)'}`,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={15} style={{ color: activeHead.keptAtDeploy ? 'var(--accent-emerald)' : 'var(--accent-amber)' }} />
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem', color: 'var(--ink-primary)' }}>
                    {lang === 'zh' ? activeHead.labelZh : activeHead.labelEn}
                  </strong>
                </div>
                <span className={`mono-badge ${activeHead.keptAtDeploy ? 'emerald' : 'amber'}`}>
                  <Cpu size={11} />
                  {activeHead.keptAtDeploy
                    ? t(`ANE 實機常駐 (${activeHead.deployLatencyMs} ms)`, `Live on ANE (${activeHead.deployLatencyMs} ms)`)
                    : t('匯出 CoreML 自動移除 (0.00 ms 開銷)', 'Stripped at CoreML Export (0.00 ms)')}
                </span>
              </div>
              {activeHead.verifiedMetric && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-primary)', fontWeight: 600, marginBottom: 8 }}>
                  {t('實測指標：', 'Verified Benchmark: ')}
                  {activeHead.verifiedMetric}
                </div>
              )}
              <p style={{ margin: '0 0 8px', fontSize: '0.86rem', lineHeight: 1.58, color: 'var(--ink-primary)' }}>
                <strong>{t('訓練目標：', 'Training Role: ')}</strong>
                {lang === 'zh' ? activeHead.trainPurposeZh : activeHead.trainPurposeEn}
              </p>
              <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.58, color: 'var(--ink-secondary)' }}>
                <strong style={{ color: 'var(--accent-primary)' }}>{t('為什麼讓共享表徵更強：', 'Why It Strengthens z_wm: ')}</strong>
                {lang === 'zh' ? activeHead.whyBetterZh : activeHead.whyBetterEn}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('實測來源：PS5GeminiAgent telemetry.sqlite (34,712 列) vs PS5AIStudio CoreML M4 Pure-ANE', 'Source: PS5GeminiAgent telemetry.sqlite (34,712 rows) vs PS5AIStudio CoreML M4 Pure-ANE')}</span>
        <span>{t('訓練期借巨型教師雕琢表徵，部署期輕裝 0% GPU 狂飆', 'Heavy teachers forge z_wm at train time; stripped 0%-GPU deploy flies at 183-226 FPS')}</span>
      </div>
    </div>
  );
};
