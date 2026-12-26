import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Zap, Play, RotateCcw, Layers, Cpu, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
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

interface Props {
  data: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const ModelParadigmRace: React.FC<Props> = ({ data, titleOverride, subtitleOverride }) => {
  const { lang, t } = useApp();
  const [mode, setMode] = useState<'deploy' | 'train'>('deploy');
  const [stitchedVariant, setStitchedVariant] = useState<'cloud' | 'mlx'>('cloud');
  const [selectedGenVersion, setSelectedGenVersion] = useState<string>('V3.1');
  const [scaleMode, setScaleMode] = useState<'linear' | 'log'>('linear');
  const [selectedHeadId, setSelectedHeadId] = useState<string>('depth_v2');

  // Animated proportional-time race state
  const [racing, setRacing] = useState<boolean>(true);
  const [simElapsedMs, setSimElapsedMs] = useState<number>(0);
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

  const activeGen = generations.find((g) => g.version === selectedGenVersion) ?? generations[0];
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
      const dtReal = ts - lastTsRef.current;
      lastTsRef.current = ts;
      setSimElapsedMs((prev) => {
        const next = prev + dtReal * 0.65;
        return next > stitchedTotalMs + 650 ? 0 : next;
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [racing, mode, stitchedTotalMs]);

  const clampedMs = Math.min(simElapsedMs, stitchedTotalMs);
  const unifiedFramesDone = Math.floor(clampedMs / Math.max(0.1, unifiedTotalMs));
  const stitchedProgressPct = (clampedMs / Math.max(1, stitchedTotalMs)) * 100;

  const msToWidthPct = (ms: number) => {
    if (scaleMode === 'linear') {
      return Math.max(0.75, (ms / Math.max(1, stitchedTotalMs)) * 100);
    }
    return (Math.log10(1 + ms) / Math.log10(1 + stitchedTotalMs)) * 100;
  };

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
              {t('核心典範對比 · 同比例速度對決 × 多頭表徵蒸餾', 'PARADIGM RACE · TIME-PROPORTIONAL PIPELINE & MULTI-HEAD REPRESENTATION')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '為什麼「統一視覺編碼器 + 多頭世界模型」咻一下只要 4.42 ms，表現反而全面碾壓拼裝模型？',
                'Old Stitched Pipeline (~2,951 ms) vs. Unified Vision + Multi-Head World Model (4.42 ms)'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              (rawComp
                ? lang === 'zh'
                  ? rawComp.description_zh
                  : rawComp.description_en
                : t(
                    '切換「部署期同比例速度對決」親眼感受 667× 延遲差距，或切換「訓練期多頭蒸餾」點擊每顆輔助頭看它如何把共享表徵 z_wm 煉得更強！',
                    'Watch the live proportional-time race (667x faster!) or switch to Training Mode to inspect why auxiliary decoders forge a stronger shared latent z_wm at 0.00 ms deploy cost.'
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
                  <Play size={13} />
                  {racing ? t('暫停對決', 'Pause Race') : t('繼續對決', 'Resume Race')}
                </button>
                <button
                  type="button"
                  className="pill-tab"
                  onClick={() => {
                    setSimElapsedMs(0);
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
                  {t('真實線性時間比例', 'True Linear Time')}
                </button>
                <button type="button" className={`pill-tab ${scaleMode === 'log' ? 'active' : ''}`} onClick={() => setScaleMode('log')}>
                  {t('對數放大毫秒細節', 'Log Zoom (ms)')}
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

            {/* Live Dual-Track Proportional Race Arena */}
            <div
              style={{
                padding: '18px 20px',
                borderRadius: 'var(--radius-md)',
                background: '#0f1420',
                border: '1px solid var(--border-medium)',
                color: '#eef2f8',
                display: 'flex',
                flexDirection: 'column',
                gap: '22px',
              }}
            >
              {/* Clock Header */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#94a3b8' }}>
                  {t('經過真實時間', 'ELAPSED WALL CLOCK')}:{' '}
                  <strong style={{ color: '#f8fafc', fontSize: '1.05rem' }}>{clampedMs.toFixed(0)} ms</strong> / {stitchedTotalMs.toFixed(0)} ms
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', padding: '3px 10px', borderRadius: 999, background: 'rgba(225,29,72,0.2)', border: '1px solid rgba(251,113,133,0.45)', color: '#fda4af' }}>
                    {t(`舊拼裝模型：${clampedMs >= stitchedTotalMs ? '剛完成 1 幀' : '仍在等待第 1 幀...'}`, `Old Stitched: ${clampedMs >= stitchedTotalMs ? '1 frame finished' : 'STILL WAITING (0 frames)'}`)}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', padding: '3px 10px', borderRadius: 999, background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(52,211,153,0.55)', color: '#34d399', fontWeight: 700 }}>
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

                {/* Proportional Segmented Track */}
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

                {/* Isolated Stage Detail Line */}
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

              {/* TRACK 2: NEW UNIFIED VISION + WORLD MODEL MULTI-HEAD */}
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

                <div style={{ position: 'relative', height: 42, borderRadius: 8, background: '#1a2233', border: '1px solid rgba(52,211,153,0.35)', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
                  <div
                    style={{
                      width: `${msToWidthPct(unifiedTotalMs)}%`,
                      minWidth: scaleMode === 'linear' ? 10 : 92,
                      height: '100%',
                      background: 'linear-gradient(90deg, #059669, #34d399)',
                      boxShadow: '0 0 18px rgba(52,211,153,0.75)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: '#06281e',
                      flexShrink: 0,
                    }}
                  >
                    {scaleMode === 'log' ? `${unifiedTotalMs.toFixed(2)} ms` : ''}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingLeft: 12, overflowX: 'auto', whiteSpace: 'nowrap' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 700, color: '#34d399' }}>
                      ⚡ {t('咻一下完成！一次吐出 12 類訊號 →', 'WHOOSH! Single-Pass Multi-Head Burst ->')}
                    </span>
                    {['z_wm', 'Depth/Seg', '+1f Flow', '11D PhysRisk', 'egoSpeed', 'act_conf', '32-Slot Mem', 'Action'].map((sig) => (
                      <span
                        key={sig}
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.68rem',
                          padding: '2px 7px',
                          borderRadius: 4,
                          background: 'rgba(52,211,153,0.16)',
                          border: '1px solid rgba(52,211,153,0.4)',
                          color: '#d1fae5',
                        }}
                      >
                        {sig}
                      </span>
                    ))}
                  </div>
                </div>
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
