import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TrendingUp, Activity, RotateCcw, AlertTriangle, CheckCircle2, Play, Pause, Layers } from 'lucide-react';
import { useApp } from '../utils/i18n';

interface Props {
  explorableData: any | null;
  metricsRaw?: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

type MainTab = 'v22_conv' | 'v3_conv' | 'multihorizon' | 'risk_wave';
type V3ModelKey = 'v33' | 'v32_mh' | 'v31' | 'v32_proto';
type WaveClipKey = 'ep48_unseen_coasting' | 'ep5016_tbone_crash';

export const ConvergenceComparator: React.FC<Props> = ({
  explorableData,
  metricsRaw,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [tab, setTab] = useState<MainTab>('v3_conv');
  const [v22Sub, setV22Sub] = useState<'stage_a' | 'step_3'>('stage_a');
  const [v3Model, setV3Model] = useState<V3ModelKey>('v33');
  const [waveClip, setWaveClip] = useState<WaveClipKey>('ep5016_tbone_crash');
  const [animKey, setAnimKey] = useState<number>(0);

  const [selectedV22Idx, setSelectedV22Idx] = useState<number>(3);
  const [selectedV3Idx, setSelectedV3Idx] = useState<number>(1);
  const [waveIdx, setWaveIdx] = useState<number>(24);
  const [wavePlaying, setWavePlaying] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const curves = explorableData?.convergenceCurves;

  // V2.2 Stage A & Step 3 epochs
  const v22StageAEpochs: any[] = curves?.v22StageA?.epochs ?? [];
  const v22Step3Epochs: any[] = curves?.v22Step3?.epochs ?? [];
  const v22Step3Pre = curves?.v22Step3?.preAntiOverfitVsFinal;

  // V3 models epochs normalized to a unified interface for instant switching
  const v3Dataset = useMemo(() => {
    if (v3Model === 'v33') {
      const eps: any[] =
        curves?.v33Run2Epochs ?? metricsRaw?.stage3AblationsAndFSM?.v33Run2TrainingEpochs?.epochs ?? [];
      return {
        bestEp: 2,
        titleZh: curves?.v33Run2Meta?.title_zh || 'V3.3 Run 2 光流扭曲 + 11D 純物理風險 (Ep 1-14 · Best Ep 02)',
        titleEn: curves?.v33Run2Meta?.title_en || 'V3.3 Run 2 Flow-Warp + 11D PhysRisk (Ep 1-14 · Best Ep 02)',
        noteZh:
          curves?.v33Run2Meta?.keyFinding_zh ||
          'Ep 04 後 Action MAE 續降至 0.0445，但未見實撞 AUC_hard 開始回落；鎖定 Ep 02 兼顧安全與控制。',
        noteEn:
          curves?.v33Run2Meta?.keyFinding_en ||
          'After Ep 04 Action MAE edges down to 0.0445 while unseen Risk AUC_hard decays; locking Ep 02 preserves safety & control.',
        epochs: eps.map((e) => ({
          ep: Number(e.ep),
          score: Number(e.score ?? 0),
          riskAucHard: Number(e.riskAucHard ?? 0),
          secondaryLabel: 'CF +5f Pass',
          secondaryNorm: Number(e.cf5Pct ?? 0) / 100,
          secondaryText: `${Number(e.cf5Pct ?? 0).toFixed(1)}%`,
          actMae: Number(e.actMae ?? 0),
          memErrDeg: Number(e.memErrDeg ?? 0),
          extraLabel: 'Tier-2 Risk p50',
          extraText: Number(e.t2p50 ?? 0).toFixed(3),
        })),
      };
    }

    if (v3Model === 'v32_mh') {
      const eps: any[] = curves?.v32MhStage2?.epochs ?? [];
      return {
        bestEp: 4,
        titleZh: curves?.v32MhStage2?.title_zh || 'V3.2-MH 多視距提前停訓（Ep 05 課程過擬合崩盤）',
        titleEn: curves?.v32MhStage2?.title_en || 'V3.2-MH Multi-Horizon Early-Stop (Ep 05 Collapse)',
        noteZh:
          'Ep 05–06 發生劇烈課程過擬合：Tier-2 真實撞擊風險中位數由 0.194 暴跌至 0.015（實質失明），故於 Ep 06 提前停訓並轉向 V3.3 Flow-Warp + 外生純物理風險！',
        noteEn:
          'Severe curriculum collapse at Ep 05-06: Tier-2 crash median risk plunged from 0.194 down to 0.015, triggering early stop at Ep 06 and the pivot to V3.3 Flow-Warp + Exogenous PhysRisk!',
        epochs: eps.map((e) => ({
          ep: Number(e.ep),
          score: Number(e.score ?? 0),
          riskAucHard: Number(e.valRiskAucHard ?? 0),
          secondaryLabel: 'Tier-2 p50 (Collapse)',
          secondaryNorm: Math.min(1, Number(e.valRiskTier2P50 ?? 0)),
          secondaryText: Number(e.valRiskTier2P50 ?? 0).toFixed(4),
          actMae: Number(e.valActMae ?? 0),
          memErrDeg: Number(e.valMemErrDeg ?? 0),
          extraLabel: 'Btn PR-AUC',
          extraText: Number(e.valBtnPrAuc ?? 0).toFixed(3),
        })),
      };
    }

    if (v3Model === 'v31') {
      const eps: any[] = curves?.v31Stage2?.epochs ?? [];
      return {
        bestEp: 6,
        titleZh: curves?.v31Stage2?.title_zh || 'V3.1 Stage 2 125K 清洗世界模型（Best Ep 06）',
        titleEn: curves?.v31Stage2?.title_en || 'V3.1 Stage 2 Cleaned 125K World Model (Best Ep 06)',
        noteZh:
          '清洗 125K 標籤讓 V3.1 達成 4.42 ms 最快速度與 0.00% TriLeak，但風險頭仍透過動作捷徑偷懶，導致未見實撞 AUC_hard 於 Ep 06 後一路滑落至 0.218。',
        noteEn:
          'Cleaned 125K labels achieved 4.42 ms latency and 0.00% TriLeak, yet the risk head still relied on action shortcuts, causing unseen AUC_hard to decay to 0.218 after Ep 06.',
        epochs: eps.map((e) => ({
          ep: Number(e.ep),
          score: Number(e.score ?? 0),
          riskAucHard: Number(e.valRiskAucHard ?? 0),
          secondaryLabel: 'Risk AUC_soft',
          secondaryNorm: Number(e.valRiskAucSoft ?? 0),
          secondaryText: Number(e.valRiskAucSoft ?? 0).toFixed(3),
          actMae: Number(e.valActMae ?? 0),
          memErrDeg: Number(e.valMemErrDeg ?? 0),
          extraLabel: 'z PSNR (mov)',
          extraText: `${Number(e.valZPsnrMov ?? 0).toFixed(2)} dB`,
        })),
      };
    }

    const eps: any[] = curves?.v32ProtoAblation?.epochs ?? [];
    return {
      bestEp: 1,
      titleZh: curves?.v32ProtoAblation?.title_zh || 'V3.2-proto 消融：16:1 視覺淹沒深度特徵',
      titleEn: curves?.v32ProtoAblation?.title_en || 'V3.2-proto Ablation: 16:1 Visual Drowning',
      noteZh:
        '把 128 維視覺特徵與 8 維深度線索直接串接（16:1 維度失衡），造成風險頭在 Ep 02 立刻退回偷看影像紋理而非物理距離，AUC_hard 由 0.833 驟降至 0.523！',
      noteEn:
        'Concatenating 128D visual features with 8D depth (16:1 imbalance) drowned physical depth cues by Ep 02, collapsing Risk AUC_hard from 0.833 to 0.523!',
      epochs: eps.map((e) => ({
        ep: Number(e.ep),
        score: Number(e.score ?? 0),
        riskAucHard: Number(e.valRiskAucHard ?? 0),
        secondaryLabel: 'Tier-2 Risk p50',
        secondaryNorm: Number(e.valRiskTier2P50 ?? 0),
        secondaryText: Number(e.valRiskTier2P50 ?? 0).toFixed(3),
        actMae: Number(e.valActMae ?? 0),
        memErrDeg: Number(e.valMemErrDeg ?? 0),
        extraLabel: 'Speed MAE',
        extraText: Number(e.valSpMae ?? 0).toFixed(4),
      })),
    };
  }, [v3Model, curves, metricsRaw]);

  const horizons: any[] = useMemo(() => {
    const fromExp = curves?.multiHorizonComparison;
    if (Array.isArray(fromExp) && fromExp.length > 0) return fromExp;
    return [
      { horizon: '+1f (+49ms)', warpSsim: 0.7593, copySsim: 0.7149, dumbBlurSsim: 0.5322, warpPsnrDb: 24.91, epePx: 0.938 },
      { horizon: '+5f (+242ms)', warpSsim: 0.5631, copySsim: 0.54, dumbBlurSsim: 0.5012, warpPsnrDb: 20.14, epePx: 2.533 },
      { horizon: '+10f (+484ms)', warpSsim: 0.4903, copySsim: 0.4721, dumbBlurSsim: 0.4839, warpPsnrDb: 18.66, epePx: 2.877 },
    ];
  }, [curves]);

  const mseParadoxRows: any[] = curves?.v32MhStage2?.mseBlurParadox ?? [];

  // Risk Waveform Dual-Clip Dataset
  const activeClipObj = explorableData?.riskWaveformSeries?.clips?.[waveClip];
  const wavePoints: any[] = useMemo(() => {
    if (Array.isArray(activeClipObj?.densePoints) && activeClipObj.densePoints.length > 0) {
      return activeClipObj.densePoints;
    }
    const fallback = explorableData?.riskWaveformSeries?.points;
    if (Array.isArray(fallback) && fallback.length > 0) {
      return fallback.map((p: any) => ({ ...p, t: p.tAbs ?? p.tSec }));
    }
    return [];
  }, [activeClipObj, explorableData]);

  // Reset waveform scrubber near impact when switching clip
  useEffect(() => {
    setWavePlaying(false);
    const firstImpact = wavePoints.findIndex((p) => p.impact);
    setWaveIdx(firstImpact >= 0 ? firstImpact : Math.floor(wavePoints.length / 2));
  }, [waveClip, wavePoints.length]);

  // Oscilloscope playback loop
  useEffect(() => {
    if (!wavePlaying || tab !== 'risk_wave' || wavePoints.length <= 1) {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setWaveIdx((prev) => (prev + 1 >= wavePoints.length ? 0 : prev + 1));
    }, 240);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [wavePlaying, tab, wavePoints.length]);

  // Shared SVG geometry
  const W = 820;
  const H = 250;
  const padL = 52;
  const padR = 28;
  const padT = 26;
  const padB = 34;

  const yNorm = (v: number, minV: number, maxV: number) =>
    H - padB - ((v - minV) / Math.max(0.001, maxV - minV)) * (H - padT - padB);

  const makeX = (i: number, len: number) =>
    len <= 1 ? padL + (W - padL - padR) / 2 : padL + (i / (len - 1)) * (W - padL - padR);

  const v3Eps = v3Dataset.epochs;
  const clampedV3Idx = Math.min(selectedV3Idx, Math.max(0, v3Eps.length - 1));
  const activeV3Ep = v3Eps[clampedV3Idx];

  const activeV22Eps = v22Sub === 'stage_a' ? v22StageAEpochs : v22Step3Epochs;
  const clampedV22Idx = Math.min(selectedV22Idx, Math.max(0, activeV22Eps.length - 1));
  const activeV22Ep = activeV22Eps[clampedV22Idx];

  const clampedWaveIdx = Math.min(waveIdx, Math.max(0, wavePoints.length - 1));
  const activeWavePt = wavePoints[clampedWaveIdx];
  const clipMetrics = activeClipObj?.summaryMetrics;

  return (
    <div className="widget-frame" id="widget-convergence-comparator">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <TrendingUp size={13} />
            <span>{t('動態收斂與風險波形比較器 · 向量重繪取代靜態截圖', 'ANIMATED CONVERGENCE & RISK WAVEFORM COMPARATOR')}</span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '全世代訓練收斂比較（V2.2 → V3.1 → V3.2 → V3.3）、+1/+5/+10 抗模糊與實撞風險示波器',
                'Cross-Generation Convergence (V2.2 -> V3.3), +1/+5/+10 Flow-Warp & Live Crash Oscilloscope'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '100% 由真實訓練紀錄 JSON 向量動畫重繪：自由切換 V2.2 / V3 世代曲線、拆解 MSE 模糊悖論，或播放 ep=48 與 ep=5016 實撞波形！',
                '100% interactive SVG redraw from real training logs: compare V2.2 through V3.3 convergence, inspect the MSE Blur Paradox, and scrub real ep=48 & ep=5016 crash waveforms!'
              )}
          </p>
        </div>

        <div className="pill-tabs">
          <button type="button" className={`pill-tab ${tab === 'v22_conv' ? 'active' : ''}`} onClick={() => { setTab('v22_conv'); setAnimKey((k) => k + 1); }}>
            <Layers size={13} />
            {t('A · V2.2 編碼器與抗過擬合', 'A · V2.2 Vision & Step 3')}
          </button>
          <button type="button" className={`pill-tab ${tab === 'v3_conv' ? 'active' : ''}`} onClick={() => { setTab('v3_conv'); setAnimKey((k) => k + 1); }}>
            <TrendingUp size={13} />
            {t('B · V3 跨代收斂與過擬合', 'B · V3.1–V3.3 Convergence')}
          </button>
          <button type="button" className={`pill-tab ${tab === 'multihorizon' ? 'active' : ''}`} onClick={() => setTab('multihorizon')}>
            {t('C · +1/+5/+10 抗模糊對決', 'C · Multi-Horizon Flow-Warp')}
          </button>
          <button type="button" className={`pill-tab ${tab === 'risk_wave' ? 'active' : ''}`} onClick={() => { setTab('risk_wave'); setAnimKey((k) => k + 1); }}>
            <Activity size={13} />
            {t('D · 實撞風險波形 (ep48 / 5016)', 'D · Crash Risk Oscilloscope')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {/* TAB A: V2.2 STAGE A & STEP 3 CONVERGENCE */}
        {tab === 'v22_conv' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div className="pill-tabs">
                <button
                  type="button"
                  className={`pill-tab ${v22Sub === 'stage_a' ? 'active' : ''}`}
                  onClick={() => { setV22Sub('stage_a'); setSelectedV22Idx(3); setAnimKey((k) => k + 1); }}
                >
                  {t('V2.2 Stage A 視覺編碼 (12 Ep)', 'V2.2 Stage A Vision (12 Ep)')}
                </button>
                <button
                  type="button"
                  className={`pill-tab ${v22Sub === 'step_3' ? 'active' : ''}`}
                  onClick={() => { setV22Sub('step_3'); setSelectedV22Idx(2); setAnimKey((k) => k + 1); }}
                >
                  {t('V2.2 Step 3 抗過擬合世界模型 (Best Ep 03)', 'V2.2 Step 3 Anti-Overfit WM (Best Ep 03)')}
                </button>
              </div>
              <button type="button" className="pill-tab" style={{ padding: '4px 10px', fontSize: '0.74rem' }} onClick={() => setAnimKey((k) => k + 1)}>
                <RotateCcw size={12} />
                {t('重播繪製', 'Replay Draw')}
              </button>
            </div>

            {v22Sub === 'stage_a' ? (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: '#059669', fontWeight: 700 }}>● Recon PSNR (35–55 dB)</span>
                  <span style={{ color: '#1e40af', fontWeight: 700 }}>● SemSeg mIoU (55–70%)</span>
                  <span style={{ color: '#d97706', fontWeight: 700 }}>● Depth3D PSNR (18–26 dB)</span>
                </div>

                <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '12px', overflowX: 'auto' }}>
                  <svg key={`v22a-${animKey}`} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: '580px', height: 'auto', display: 'block' }}>
                    {[0, 0.25, 0.5, 0.75, 1].map((f, idx) => {
                      const y = yNorm(f, 0, 1);
                      const dbLabel = (35 + f * 20).toFixed(0);
                      return (
                        <g key={idx}>
                          <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                          <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                            {dbLabel}dB
                          </text>
                        </g>
                      );
                    })}

                    {/* Ep 04 Saturated Log-PSNR Intervention Marker */}
                    {v22StageAEpochs.length >= 4 && (
                      <g>
                        <line x1={makeX(3, v22StageAEpochs.length)} y1={padT} x2={makeX(3, v22StageAEpochs.length)} y2={H - padB} stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 4" />
                        <rect x={makeX(3, v22StageAEpochs.length) - 74} y={4} width="148" height="18" rx="9" fill="#d97706" />
                        <text x={makeX(3, v22StageAEpochs.length)} y={16} textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          EP 04: LOG-PSNR FIX
                        </text>
                      </g>
                    )}

                    {/* Recon PSNR Curve (35..55 dB) */}
                    <path
                      d={v22StageAEpochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v22StageAEpochs.length).toFixed(1)} ${yNorm(Number(e.reconPsnrDb), 35, 55).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="3"
                      className="svg-draw-line"
                    />
                    {/* SemSeg mIoU Curve (55..70%) */}
                    <path
                      d={v22StageAEpochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v22StageAEpochs.length).toFixed(1)} ${yNorm(Number(e.semSegMiouPct), 55, 70).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#1e40af"
                      strokeWidth="2.4"
                      className="svg-draw-line"
                    />
                    {/* Depth PSNR Curve (18..26 dB) */}
                    <path
                      d={v22StageAEpochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v22StageAEpochs.length).toFixed(1)} ${yNorm(Number(e.depth3dPsnrDb), 18, 26).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                    />

                    {v22StageAEpochs.map((e, i) => {
                      const cx = makeX(i, v22StageAEpochs.length);
                      const cy = yNorm(Number(e.reconPsnrDb), 35, 55);
                      const isSel = i === clampedV22Idx;
                      return (
                        <g key={e.ep} onClick={() => setSelectedV22Idx(i)} style={{ cursor: 'pointer' }}>
                          <circle cx={cx} cy={cy} r={isSel ? 7 : 4.2} fill={isSel ? '#059669' : 'var(--bg-surface)'} stroke="#059669" strokeWidth="2.2" />
                          <text x={cx} y={H - 12} textAnchor="middle" fill={isSel ? 'var(--accent-primary)' : 'var(--ink-muted)'} fontSize="9.5" fontWeight={isSel ? '700' : '500'} fontFamily="JetBrains Mono, monospace">
                            E{String(e.ep).padStart(2, '0')}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {activeV22Ep && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>V2.2 STAGE A</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.14rem', fontWeight: 700, color: 'var(--accent-amber)' }}>
                        Ep {String(activeV22Ep.ep).padStart(2, '0')}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>VAL RECON PSNR</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.14rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                        {Number(activeV22Ep.reconPsnrDb).toFixed(2)} dB
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>SEMSEG mIoU</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.14rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                        {Number(activeV22Ep.semSegMiouPct).toFixed(2)}%
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>DEPTH 3D PSNR</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.14rem', fontWeight: 700, color: 'var(--accent-amber)' }}>
                        {Number(activeV22Ep.depth3dPsnrDb).toFixed(2)} dB
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: '#e11d48', fontWeight: 700 }}>● Val Risk AUC (0–1)</span>
                  <span style={{ color: '#1e40af', fontWeight: 700 }}>● Val ActErr ×10</span>
                  <span style={{ color: '#059669', fontWeight: 700 }}>● Calibrated ActConf |r|</span>
                </div>

                <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '12px', overflowX: 'auto' }}>
                  <svg key={`v22s3-${animKey}`} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: '580px', height: 'auto', display: 'block' }}>
                    {[0.2, 0.4, 0.6, 0.8].map((v, idx) => {
                      const y = yNorm(v, 0.15, 0.85);
                      return (
                        <g key={idx}>
                          <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                          <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                            {v.toFixed(1)}
                          </text>
                        </g>
                      );
                    })}

                    {v22Step3Epochs.length >= 3 && (
                      <g>
                        <line x1={makeX(2, v22Step3Epochs.length)} y1={padT} x2={makeX(2, v22Step3Epochs.length)} y2={H - padB} stroke="#059669" strokeWidth="1.5" strokeDasharray="4 4" />
                        <rect x={makeX(2, v22Step3Epochs.length) - 52} y={4} width="104" height="18" rx="9" fill="#059669" />
                        <text x={makeX(2, v22Step3Epochs.length)} y={16} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          ★ BEST EP 03
                        </text>
                      </g>
                    )}

                    <path
                      d={v22Step3Epochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v22Step3Epochs.length).toFixed(1)} ${yNorm(Number(e.valRiskAuc), 0.15, 0.85).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#e11d48"
                      strokeWidth="2.8"
                      className="svg-draw-line"
                    />
                    <path
                      d={v22Step3Epochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v22Step3Epochs.length).toFixed(1)} ${yNorm(Number(e.valActErrX10), 0.15, 0.85).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#1e40af"
                      strokeWidth="2.4"
                      className="svg-draw-line"
                    />
                    <path
                      d={v22Step3Epochs.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v22Step3Epochs.length).toFixed(1)} ${yNorm(Number(e.actConfAbsR), 0.15, 0.85).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                    />

                    {v22Step3Epochs.map((e, i) => {
                      const cx = makeX(i, v22Step3Epochs.length);
                      const cy = yNorm(Number(e.valRiskAuc), 0.15, 0.85);
                      const isSel = i === clampedV22Idx;
                      return (
                        <g key={e.ep} onClick={() => setSelectedV22Idx(i)} style={{ cursor: 'pointer' }}>
                          <circle cx={cx} cy={cy} r={isSel ? 7 : 4.2} fill={isSel ? '#059669' : 'var(--bg-surface)'} stroke="#e11d48" strokeWidth="2.2" />
                          <text x={cx} y={H - 12} textAnchor="middle" fill={isSel ? 'var(--accent-primary)' : 'var(--ink-muted)'} fontSize="9.5" fontWeight={isSel ? '700' : '500'} fontFamily="JetBrains Mono, monospace">
                            E{String(e.ep).padStart(2, '0')}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {v22Step3Pre && (
                  <div style={{ padding: '11px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-emerald-soft)', borderLeft: '3px solid var(--accent-emerald)', fontSize: '0.83rem', color: 'var(--ink-primary)' }}>
                    <strong style={{ color: 'var(--accent-emerald)', marginRight: 6 }}>
                      {t('抗過擬合實測降幅（Pre -> Final Ep 03）：', 'Anti-Overfit Gain (Pre -> Final Ep 03):')}
                    </strong>
                    Act6 MAE {v22Step3Pre.preEp01Act6Mae} → <strong>{v22Step3Pre.finalEp03Act6Mae}</strong> · R2/L2 MAE {v22Step3Pre.preEp01R2L2Mae} → <strong>{v22Step3Pre.finalEp03R2L2Mae}</strong> · Btn FP {v22Step3Pre.preEp01BtnFp} → <strong>{v22Step3Pre.finalEp03BtnFp}</strong> ·{' '}
                    {t(`徹底根治 Val Risk ${v22Step3Pre.preAntiOverfitValRiskExplosion} 爆炸！`, `eliminating the ${v22Step3Pre.preAntiOverfitValRiskExplosion} val-risk explosion!`)}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB B: V3 CROSS-GENERATION CONVERGENCE (V3.1 vs V3.2-proto vs V3.2-MH vs V3.3) */}
        {tab === 'v3_conv' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div className="pill-tabs">
                {[
                  { id: 'v33' as V3ModelKey, zh: 'V3.3 Run 2 (Best Ep 02)', en: 'V3.3 Run 2 (Best Ep 02)' },
                  { id: 'v32_mh' as V3ModelKey, zh: 'V3.2-MH (Ep 05 崩盤)', en: 'V3.2-MH (Ep 05 Collapse)' },
                  { id: 'v31' as V3ModelKey, zh: 'V3.1 Stage 2 (125K)', en: 'V3.1 Stage 2 (125K)' },
                  { id: 'v32_proto' as V3ModelKey, zh: 'V3.2-proto (16:1 淹沒)', en: 'V3.2-proto (16:1 Drown)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`pill-tab ${v3Model === m.id ? 'active' : ''}`}
                    onClick={() => {
                      setV3Model(m.id);
                      setSelectedV3Idx(m.id === 'v33' ? 1 : m.id === 'v32_mh' ? 3 : m.id === 'v31' ? 5 : 0);
                      setAnimKey((k) => k + 1);
                    }}
                  >
                    {t(m.zh, m.en)}
                  </button>
                ))}
              </div>
              <button type="button" className="pill-tab" style={{ padding: '4px 10px', fontSize: '0.74rem' }} onClick={() => setAnimKey((k) => k + 1)}>
                <RotateCcw size={12} />
                {t('重播繪製', 'Replay Draw')}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>
              <span style={{ color: '#e11d48', fontWeight: 700 }}>● Risk AUC_hard (0–1)</span>
              <span style={{ color: '#1e40af', fontWeight: 700 }}>● {activeV3Ep?.secondaryLabel || 'Secondary'} (0–1)</span>
              <span style={{ color: '#059669', fontWeight: 700 }}>● Act Precision (1 − 10×MAE)</span>
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '12px', overflowX: 'auto' }}>
              <svg key={`v3-${v3Model}-${animKey}`} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: '580px', height: 'auto', display: 'block' }}>
                {[0, 0.25, 0.5, 0.75, 1].map((v, idx) => {
                  const y = yNorm(v, 0, 1);
                  return (
                    <g key={idx}>
                      <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                      <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                        {v.toFixed(2)}
                      </text>
                    </g>
                  );
                })}

                {(() => {
                  const bestIdx = v3Eps.findIndex((e) => e.ep === v3Dataset.bestEp);
                  if (bestIdx < 0) return null;
                  const bx = makeX(bestIdx, v3Eps.length);
                  return (
                    <g>
                      <line x1={bx} y1={padT} x2={bx} y2={H - padB} stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 4" />
                      <rect x={Math.max(padL, Math.min(W - padR - 108, bx - 54))} y={4} width="108" height="18" rx="9" fill="var(--accent-amber)" />
                      <text x={Math.max(padL + 54, Math.min(W - padR - 54, bx))} y={16} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        ★ BEST EP {String(v3Dataset.bestEp).padStart(2, '0')}
                      </text>
                    </g>
                  );
                })()}

                <path
                  d={v3Eps.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v3Eps.length).toFixed(1)} ${yNorm(e.riskAucHard, 0, 1).toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke="#e11d48"
                  strokeWidth="2.9"
                  className="svg-draw-line"
                />
                <path
                  d={v3Eps.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v3Eps.length).toFixed(1)} ${yNorm(e.secondaryNorm, 0, 1).toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke="#1e40af"
                  strokeWidth="2.4"
                  className="svg-draw-line"
                />
                <path
                  d={v3Eps.map((e, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, v3Eps.length).toFixed(1)} ${yNorm(Math.max(0, 1 - e.actMae * 10), 0, 1).toFixed(1)}`).join(' ')}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.2"
                  strokeDasharray="6 4"
                />

                {v3Eps.map((e, i) => {
                  const cx = makeX(i, v3Eps.length);
                  const cy = yNorm(e.riskAucHard, 0, 1);
                  const isSel = i === clampedV3Idx;
                  return (
                    <g key={e.ep} onClick={() => setSelectedV3Idx(i)} style={{ cursor: 'pointer' }}>
                      {isSel && <line x1={cx} y1={padT} x2={cx} y2={H - padB} stroke="var(--accent-primary)" strokeWidth="1" opacity="0.5" />}
                      <circle cx={cx} cy={cy} r={isSel ? 7 : 4.2} fill={isSel ? '#d97706' : 'var(--bg-surface)'} stroke="#e11d48" strokeWidth="2.2" />
                      <text x={cx} y={H - 12} textAnchor="middle" fill={isSel ? 'var(--accent-primary)' : 'var(--ink-muted)'} fontSize="9.5" fontWeight={isSel ? '700' : '500'} fontFamily="JetBrains Mono, monospace">
                        E{String(e.ep).padStart(2, '0')}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activeV3Ep && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)' }}>EPOCH / COMPOSITE</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.08rem', fontWeight: 700, color: 'var(--accent-amber)' }}>
                    Ep {String(activeV3Ep.ep).padStart(2, '0')} · {activeV3Ep.score.toFixed(3)}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)' }}>RISK AUC_HARD</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.08rem', fontWeight: 700, color: 'var(--accent-crimson)' }}>
                    {activeV3Ep.riskAucHard.toFixed(4)}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)' }}>{activeV3Ep.secondaryLabel.toUpperCase()}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.08rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    {activeV3Ep.secondaryText}
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)' }}>ACT MAE / MEM ERR</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                    {activeV3Ep.actMae.toFixed(4)} / {activeV3Ep.memErrDeg.toFixed(1)}°
                  </div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)' }}>{activeV3Ep.extraLabel.toUpperCase()}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                    {activeV3Ep.extraText}
                  </div>
                </div>
              </div>
            )}

            <div style={{ padding: '11px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-amber-soft)', borderLeft: '3px solid var(--accent-amber)', fontSize: '0.83rem', color: 'var(--ink-primary)' }}>
              <strong style={{ color: 'var(--accent-amber)', marginRight: 6 }}>
                {lang === 'zh' ? v3Dataset.titleZh : v3Dataset.titleEn}:
              </strong>
              {lang === 'zh' ? v3Dataset.noteZh : v3Dataset.noteEn}
            </div>
          </div>
        )}

        {/* TAB C: MULTI-HORIZON (+1/+5/+10) FLOW-WARP VS COPY-LAST VS BLUR + MSE PARADOX */}
        {tab === 'multihorizon' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)', lineHeight: 1.56 }}>
              {t(
                'V3.2-MH 暴露了「長視距 MSE 模糊悖論」：直接預測像素時，無腦高斯模糊與純色均值反而比真實預測 PSNR 更高！V3.3 改採顯式光流扭曲 (F.grid_sample) 後，在 +1f、+5f、+10f 三個視距全面雙殺 Copy-Last 與 Dumb-Blur。',
                'V3.2-MH exposed the MSE Blur Paradox where naive Gaussian blur and flat mean outscored pixel prediction in PSNR. Switching to explicit Flow-Warp (F.grid_sample) in V3.3 beats BOTH Copy-Last and Dumb-Blur across +1f, +5f, and +10f.'
              )}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
              {horizons.map((h, idx) => {
                const warp = Number(h.warpSsim ?? 0);
                const copy = Number(h.copySsim ?? 0);
                const blur = Number(h.dumbBlurSsim ?? 0);
                return (
                  <div
                    key={idx}
                    style={{
                      padding: '15px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.92rem', color: 'var(--ink-primary)' }}>{h.horizon}</strong>
                      <span className="mono-badge emerald">
                        <CheckCircle2 size={11} />
                        {t('Flow-Warp 雙殺', 'Warp Wins Both')}
                      </span>
                    </div>

                    {[
                      { label: 'V3.3 Flow-Warp', val: warp, col: 'var(--accent-emerald)' },
                      { label: 'Copy-Last Baseline', val: copy, col: 'var(--accent-primary)' },
                      { label: 'Dumb-Blur Trap', val: blur, col: 'var(--accent-crimson)' },
                    ].map((row) => (
                      <div key={row.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: 3 }}>
                          <span>{row.label}</span>
                          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: row.col }}>{row.val.toFixed(4)} SSIM</span>
                        </div>
                        <div style={{ height: 9, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, row.val * 100)}%`, height: '100%', background: row.col, borderRadius: 999, transition: 'width 0.4s ease' }} />
                        </div>
                      </div>
                    ))}

                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)', borderTop: '1px dashed var(--border-hairline)', paddingTop: 6 }}>
                      PSNR: {h.warpPsnrDb} dB (vs Copy {h.copyPsnrDb ?? '—'}) · Flow EPE: {h.epePx} px
                    </div>
                  </div>
                );
              })}
            </div>

            {mseParadoxRows.length > 0 && (
              <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--accent-crimson-soft)', border: '1px solid var(--accent-crimson-border)' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-crimson)', marginBottom: 8 }}>
                  {t('⚠️ 為什麼 V3.2 純像素預測會輸給「無腦模糊」？(MSE 模糊悖論實測數據)', '⚠️ WHY V3.2 PIXEL MSE LOST TO NAIVE BLUR (EMPIRICAL MSE BLUR PARADOX)')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                  {mseParadoxRows.map((r: any, idx: number) => (
                    <div key={idx} style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', fontSize: '0.78rem' }}>
                      <strong style={{ display: 'block', marginBottom: 4, fontFamily: 'var(--font-mono)' }}>{r.case}</strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}>
                        <span>Copy: {r.copyLastDb} dB</span>
                        <span style={{ color: 'var(--accent-primary)' }}>V3.2: {r.predV32MhDb} dB</span>
                        <span style={{ color: 'var(--accent-amber)', fontWeight: 700 }}>Blur: {r.dumbBlurDb} dB</span>
                        <span style={{ color: 'var(--accent-crimson)', fontWeight: 700 }}>Flat Mean: {r.flatMeanDb} dB!</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB D: LIVE PRE-IMPACT COLLISION RISK OSCILLOSCOPE (DUAL CLIP SWITCHER) */}
        {tab === 'risk_wave' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div className="pill-tabs">
                <button
                  type="button"
                  className={`pill-tab ${waveClip === 'ep5016_tbone_crash' ? 'active' : ''}`}
                  onClick={() => { setWaveClip('ep5016_tbone_crash'); setAnimKey((k) => k + 1); }}
                >
                  {t('案例 1 · ep=5016 攔腰撞擊 (AUC 0.068 → 0.973)', 'Case 1 · ep=5016 T-Bone Crash (AUC 0.068 -> 0.973)')}
                </button>
                <button
                  type="button"
                  className={`pill-tab ${waveClip === 'ep48_unseen_coasting' ? 'active' : ''}`}
                  onClick={() => { setWaveClip('ep48_unseen_coasting'); setAnimKey((k) => k + 1); }}
                >
                  {t('案例 2 · ep=48 放手滑行雙撞 (AUC 0.361 → 0.723)', 'Case 2 · ep=48 Hands-Off Coasting (AUC 0.361 -> 0.723)')}
                </button>
              </div>

              <button
                type="button"
                className={`pill-tab ${wavePlaying ? 'active' : ''}`}
                style={{ padding: '5px 12px' }}
                onClick={() => setWavePlaying((p) => !p)}
              >
                {wavePlaying ? <Pause size={13} /> : <Play size={13} />}
                {wavePlaying ? t('暫停示波器', 'Pause Scope') : t('播放實撞波形', 'Play Oscilloscope')}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.76rem', fontFamily: 'var(--font-mono)' }}>
                <span style={{ color: '#059669', fontWeight: 700 }}>
                  ● V3.3 PhysRisk (AUC {clipMetrics?.v33?.aucHard?.toFixed(3) ?? '0.973'})
                </span>
                <span style={{ color: '#d97706', fontWeight: 700 }}>
                  ● V3.1 Action-Shortcut (AUC {clipMetrics?.v31?.aucHard?.toFixed(3) ?? '—'})
                </span>
                <span style={{ color: '#94a3b8', fontWeight: 700 }}>
                  ● V3.0 Noisy (AUC {clipMetrics?.v30?.aucHard?.toFixed(3) ?? '0.068'})
                </span>
                <span style={{ color: '#6366f1', fontWeight: 700 }}>⋯ egoSpeed</span>
                <span style={{ color: '#e11d48', fontWeight: 700 }}>■ GT Hazard</span>
              </div>
              {activeClipObj && (
                <span className="mono-badge crimson">
                  <AlertTriangle size={11} />
                  {lang === 'zh' ? activeClipObj.title_zh : activeClipObj.title_en}
                </span>
              )}
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '12px', overflowX: 'auto' }}>
              <svg key={`wave-${waveClip}-${animKey}`} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: '580px', height: 'auto', display: 'block' }}>
                {[0, 0.25, 0.5, 0.75, 1].map((v, idx) => {
                  const y = yNorm(v, 0, 1);
                  return (
                    <g key={idx}>
                      <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                      <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                        {(v * 100).toFixed(0)}%
                      </text>
                    </g>
                  );
                })}

                {/* GT Impact Hazard Shaded Area */}
                {wavePoints.length > 1 && (
                  <path
                    d={
                      `M ${makeX(0, wavePoints.length).toFixed(1)} ${(H - padB).toFixed(1)} ` +
                      wavePoints
                        .map((p, i) => `L ${makeX(i, wavePoints.length).toFixed(1)} ${yNorm(Number(p.gt ?? 0), 0, 1).toFixed(1)}`)
                        .join(' ') +
                      ` L ${makeX(wavePoints.length - 1, wavePoints.length).toFixed(1)} ${(H - padB).toFixed(1)} Z`
                    }
                    fill="rgba(225, 29, 72, 0.11)"
                  />
                )}

                {/* 50% Brake Shield Threshold */}
                <line x1={padL} y1={yNorm(0.5, 0, 1)} x2={W - padR} y2={yNorm(0.5, 0, 1)} stroke="#e11d48" strokeWidth="1.2" strokeDasharray="5 4" opacity="0.6" />
                <text x={W - padR - 4} y={yNorm(0.5, 0, 1) - 5} textAnchor="end" fill="#e11d48" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                  {t('安全煞車門檻 (50%)', 'SAFETY SHIELD (50%)')}
                </text>

                {/* Curves */}
                {wavePoints.length > 1 && (
                  <>
                    <path
                      d={wavePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, wavePoints.length).toFixed(1)} ${yNorm(Number(p.egoSpeed ?? 0), 0, 1).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="1.6"
                      strokeDasharray="3 3"
                      opacity="0.75"
                    />
                    <path
                      d={wavePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, wavePoints.length).toFixed(1)} ${yNorm(Number(p.v30 ?? 0), 0, 1).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    <path
                      d={wavePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, wavePoints.length).toFixed(1)} ${yNorm(Number(p.v31 ?? 0), 0, 1).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="2.3"
                      className="svg-draw-line"
                    />
                    <path
                      d={wavePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${makeX(i, wavePoints.length).toFixed(1)} ${yNorm(Number(p.v33 ?? 0), 0, 1).toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="3.2"
                      className="svg-draw-line"
                    />
                  </>
                )}

                {/* Impact Timestamp Markers */}
                {Array.isArray(activeClipObj?.impactTimesSec) &&
                  activeClipObj.impactTimesSec.map((impT: number, idx: number) => {
                    let bestI = 0;
                    let bestD = Infinity;
                    wavePoints.forEach((p, i) => {
                      const d = Math.abs(Number(p.t) - impT);
                      if (d < bestD) {
                        bestD = d;
                        bestI = i;
                      }
                    });
                    const ix = makeX(bestI, wavePoints.length);
                    return (
                      <g key={idx}>
                        <line x1={ix} y1={padT} x2={ix} y2={H - padB} stroke="#e11d48" strokeWidth="1.8" strokeDasharray="3 2" />
                        <rect x={Math.max(padL, Math.min(W - padR - 92, ix - 46))} y={4} width="92" height="18" rx="9" fill="#e11d48" />
                        <text x={Math.max(padL + 46, Math.min(W - padR - 46, ix))} y={16} textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          💥 {impT.toFixed(2)}s
                        </text>
                      </g>
                    );
                  })}

                {/* Active Scrubber Cursor */}
                {activeWavePt && (
                  <>
                    <line
                      x1={makeX(clampedWaveIdx, wavePoints.length)}
                      y1={padT}
                      x2={makeX(clampedWaveIdx, wavePoints.length)}
                      y2={H - padB}
                      stroke="var(--accent-primary)"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx={makeX(clampedWaveIdx, wavePoints.length)}
                      cy={yNorm(Number(activeWavePt.v33 ?? 0), 0, 1)}
                      r="6.2"
                      fill="#059669"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <circle
                      cx={makeX(clampedWaveIdx, wavePoints.length)}
                      cy={yNorm(Number(activeWavePt.v30 ?? 0), 0, 1)}
                      r="4.5"
                      fill="#94a3b8"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  </>
                )}

                {/* Sparse X-axis time ticks */}
                {wavePoints.map((p, i) => {
                  const step = Math.max(1, Math.floor(wavePoints.length / 8));
                  if (i % step !== 0 && i !== wavePoints.length - 1) return null;
                  return (
                    <text key={i} x={makeX(i, wavePoints.length)} y={H - 12} textAnchor="middle" fill="var(--ink-muted)" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                      {Number(p.t).toFixed(1)}s
                    </text>
                  );
                })}
              </svg>
            </div>

            {/* Scrubber Slider + Live Multi-Model Readout */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                type="range"
                className="distill-slider"
                min={0}
                max={Math.max(0, wavePoints.length - 1)}
                step={1}
                value={clampedWaveIdx}
                onChange={(e) => {
                  setWavePlaying(false);
                  setWaveIdx(Number(e.target.value));
                }}
                aria-label={t('拖曳檢視碰撞風險時間軸', 'Scrub collision risk timeline')}
              />

              {activeWavePt && (
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <strong style={{ fontSize: '0.88rem', color: 'var(--ink-primary)', fontFamily: 'var(--font-mono)' }}>
                    t = {Number(activeWavePt.t).toFixed(2)}s {activeWavePt.impact ? '· 💥 IMPACT WINDOW' : ''}
                  </strong>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="mono-badge muted">V3.0: {(Number(activeWavePt.v30) * 100).toFixed(1)}%</span>
                    <span className="mono-badge amber">V3.1: {(Number(activeWavePt.v31) * 100).toFixed(1)}%</span>
                    <span className="mono-badge emerald">V3.3 PhysRisk: {(Number(activeWavePt.v33) * 100).toFixed(1)}%</span>
                    <span className="mono-badge primary">egoSpeed: {Number(activeWavePt.egoSpeed ?? 0).toFixed(2)}</span>
                    <span className="mono-badge crimson">GT Hazard: {(Number(activeWavePt.gt ?? 0) * 100).toFixed(0)}%</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('數據來源：research/explorable_charts_data.json（100% 實測訓練歷史與校準實撞波形）', 'Source: research/explorable_charts_data.json (100% verified training histories & crash waveforms)')}</span>
        <span>{t('點擊曲線節點、切換世代或播放示波器自由探索', 'Click epoch nodes, switch generations, or play the oscilloscope')}</span>
      </div>
    </div>
  );
};
