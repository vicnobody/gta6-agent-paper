import React, { useState } from 'react';
import { BarChart3, TrendingUp, Sliders, Database, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../utils/i18n';

export interface StageEvolutionPoint {
  id: string;
  stage: string;
  version: string;
  date?: string;
  latencyMs: number | null;
  fps: number | null;
  paramsLabel: string;
  keyMetricLabelZh: string;
  keyMetricLabelEn: string;
  keyMetricValue: string;
  highlightZh: string;
  highlightEn: string;
  source?: string;
}

export interface AblationItem {
  id: string;
  group: string;
  nameZh: string;
  nameEn: string;
  metricName: string;
  value: number;
  unit: string;
  delta?: string;
  higherIsBetter?: boolean;
  noteZh: string;
  noteEn: string;
}

export interface SprintEpochPoint {
  epoch: string;
  vitalityScore: number | null;
  s15Score?: number | null;
  cleanSec?: number;
  deadMin?: number;
  goldClips?: number;
  steals?: number;
  gpsLocks?: number;
  survivals?: number;
  window?: string;
  secondaryValue?: number | null;
  secondaryLabel?: string;
  status?: string;
  milestoneZh: string;
  milestoneEn: string;
}

export interface ObjectiveComponent {
  nameZh: string;
  nameEn: string;
  weight: string;
  descZh: string;
  descEn: string;
  color: string;
}

export interface NormalizedMetricsData {
  hydrated: boolean;
  stageEvolution: StageEvolutionPoint[];
  ablations: AblationItem[];
  sprintEpochs: SprintEpochPoint[];
  objectiveComponents: ObjectiveComponent[];
  datasetStats: {
    labelZh: string;
    labelEn: string;
    valueZh: string;
    valueEn: string;
    detailZh?: string;
    detailEn?: string;
  }[];
  sourceNote?: string;
}

const DATA_ENGINE_STEPS = [
  {
    id: 'capture',
    step: '01',
    titleZh: '60Hz / 30FPS 同步擷取',
    titleEn: '60Hz / 30FPS Sync Capture',
    subZh: 'Chiaki RGB 畫面 + 精準 DualSense 手把時間戳對齊',
    subEn: 'Chiaki RGB frames aligned with sub-frame DualSense telemetry',
    detailZh: '徹底解決 Stage 2 的串流延遲錯位問題，將畫面、指令與系統延遲鎖在同一個單調時鐘上。',
    detailEn: 'Eliminates Stage 2 stream-lag misalignment by timestamping pixels, inputs, and RTT on one monotonic clock.',
  },
  {
    id: 'vitality',
    step: '02',
    titleZh: 'Objective / Vitality 自動評分',
    titleEn: 'Objective & Vitality Scoring',
    subZh: '移動活度、無碰連續流暢度、任務進度與風險懲罰',
    subEn: 'Motion vitality, clean driving streaks, mission progress & hazard penalties',
    detailZh: '不再靠人工肉眼猜「跑得好不好」：每段執行自動輸出可比較分數，剔除原地打轉與空轉廢片。',
    detailEn: 'Replaces subjective eyeballing with repeatable run scores, filtering out dead idle loops automatically.',
  },
  {
    id: 'dagger',
    step: '03',
    titleZh: 'DAgger 失敗與硬樣本收割',
    titleEn: 'DAgger Hard-Example Harvesting',
    subZh: '自動標記護欄卡死、水邊驚險、夜間誤判與人工介入修正',
    subEn: 'Auto-tags railing traps, harbor edges, night misses & human interventions',
    detailZh: '把高價值「即將失敗 → 修正脫困」片段抽出來加權訓練，精準補齊分佈外 (OOD) 盲區。',
    detailEn: 'Extracts high-value near-miss and recovery trajectories to close covariate-shift blind spots directly.',
  },
  {
    id: 'shards',
    step: '04',
    titleZh: 'Gold Shard 打包與版本鎖定',
    titleEn: 'Gold Shard Packing & Freeze',
    subZh: '切分為驗證過的訓練分片與不外洩的 Golden 測試集',
    subEn: 'Packs verified gold training shards plus leakage-free Golden held-out eval',
    detailZh: '每個 V4.0 候選模型都必須先過同一份不可變黃金基準，確保分數上升 = 實機變強。',
    detailEn: 'Every V4.0 checkpoint is gated against the same frozen Golden benchmark before touching live PS5.',
  },
];

interface Props {
  data: NormalizedMetricsData;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const BenchmarksSprintDashboard: React.FC<Props> = ({
  data,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [tab, setTab] = useState<'evolution' | 'ablations' | 'sprint'>('evolution');
  const [metricView, setMetricView] = useState<'latency' | 'fps'>('latency');
  const [ablationGroup, setAblationGroup] = useState<string>('all');
  const [sprintMetric, setSprintMetric] = useState<'ueff' | 's15' | 'clean'>('ueff');
  const [selectedEpochIdx, setSelectedEpochIdx] = useState<number>(Math.max(0, data.sprintEpochs.length - 1));
  const [selectedEngineStep, setSelectedEngineStep] = useState<number>(0);

  const ablationGroups = Array.from(new Set(data.ablations.map((a) => a.group)));
  const visibleAblations =
    ablationGroup === 'all' ? data.ablations : data.ablations.filter((a) => a.group === ablationGroup);

  const maxLatency = Math.max(
    10,
    ...data.stageEvolution.map((s) => (typeof s.latencyMs === 'number' ? s.latencyMs : 0))
  );
  const maxFps = Math.max(
    30,
    ...data.stageEvolution.map((s) => (typeof s.fps === 'number' ? s.fps : 0))
  );

  // Sprint chart coordinate helper (supports U_eff %, S15 Final Score, or Clean Gold Seconds)
  const getEpochVal = (ep: SprintEpochPoint): number => {
    if (sprintMetric === 's15') return ep.s15Score ?? 0;
    if (sprintMetric === 'clean') return ep.cleanSec ?? 0;
    return ep.vitalityScore ?? 0;
  };
  const epochVals = data.sprintEpochs.map(getEpochVal);
  const maxVitality = Math.max(sprintMetric === 'ueff' ? 100 : 10, ...epochVals);
  const minVitality = Math.min(0, ...epochVals);
  const chartW = 780;
  const chartH = 220;
  const padL = 48;
  const padR = 24;
  const padT = 22;
  const padB = 34;

  const xAt = (idx: number, count: number) =>
    count <= 1 ? padL + (chartW - padL - padR) / 2 : padL + (idx / (count - 1)) * (chartW - padL - padR);
  const yAt = (val: number) => {
    const ratio = (val - minVitality) / Math.max(1, maxVitality - minVitality);
    return chartH - padB - ratio * (chartH - padT - padB);
  };

  const activeEpoch =
    data.sprintEpochs[Math.min(selectedEpochIdx, Math.max(0, data.sprintEpochs.length - 1))];

  return (
    <div className="widget-frame" id="widget-benchmarks-dashboard">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <BarChart3 size={13} />
            <span>
              {t('互動實驗 4 · STAGE 2–4 實證基準、消融實驗與 12Hr Sprint 遙測', 'INTERACTIVE LAB 4 · EMPIRICAL BENCHMARKS, ABLATIONS & 12HR SPRINT TELEMETRY')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride || t('跨版本延遲/幀率演進、消融拆解與 Stage 4 目標函數資料引擎', 'Version Evolution, Ablation Breakdown & Stage 4 Objective-First Data Engine')}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '所有圖表直接由 research/metrics_data.json 實證數據驅動，零捏造指標。',
                'Driven directly from verified empirical telemetry in research/metrics_data.json.'
              )}
          </p>
        </div>

        <div className="pill-tabs">
          <button type="button" className={`pill-tab ${tab === 'evolution' ? 'active' : ''}`} onClick={() => setTab('evolution')}>
            <TrendingUp size={14} />
            {t('跨階段演進', 'Stage Evolution')}
          </button>
          <button type="button" className={`pill-tab ${tab === 'ablations' ? 'active' : ''}`} onClick={() => setTab('ablations')}>
            <Sliders size={14} />
            {t('消融拆解', 'Ablations')}
          </button>
          <button type="button" className={`pill-tab ${tab === 'sprint' ? 'active' : ''}`} onClick={() => setTab('sprint')}>
            <Database size={14} />
            {t('12Hr Sprint & 資料引擎', '12Hr Sprint & Data Engine')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {!data.hydrated && (
          <div
            style={{
              padding: '10px 14px',
              marginBottom: '16px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-amber-soft)',
              border: '1px solid var(--accent-amber-border)',
              fontSize: '0.82rem',
              color: 'var(--accent-amber)',
            }}
          >
            {t(
              '目前顯示 Phase A 結構預覽；待 @historian 完成 research/metrics_data.json 後將自動鎖定完整實測數值。',
              'Showing Phase A scaffold view — verified empirical values hydrate automatically from research/metrics_data.json.'
            )}
          </div>
        )}

        {/* TAB 1: STAGE EVOLUTION */}
        {tab === 'evolution' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                {t('比較從 Stage 1 雲端拼裝一路演進至 V3.3 CoreML ANE 的延遲驟降與控制閉環頻率：', 'Compare end-to-end latency collapse and closed-loop control frequency from Stage 1 to V3.3 CoreML ANE:')}
              </div>
              <div className="pill-tabs">
                <button
                  type="button"
                  className={`pill-tab ${metricView === 'latency' ? 'active' : ''}`}
                  onClick={() => setMetricView('latency')}
                >
                  {t('推論延遲 (ms · 越低越好 · 對數尺)', 'Latency (ms · Log Scale)')}
                </button>
                <button
                  type="button"
                  className={`pill-tab ${metricView === 'fps' ? 'active' : ''}`}
                  onClick={() => setMetricView('fps')}
                >
                  {t('控制迴圈頻率 (Hz / FPS)', 'Control Rate (Hz / FPS)')}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data.stageEvolution.map((row) => {
                const isLat = metricView === 'latency';
                const val = isLat ? row.latencyMs : row.fps;
                // Log scale for latency because 1850ms vs 4.4ms spans >400x!
                const pct =
                  val === null
                    ? 0
                    : isLat
                    ? Math.min(100, Math.max(5, (Math.log10(Math.max(1, val)) / Math.log10(Math.max(10, maxLatency))) * 100))
                    : Math.min(100, Math.max(4, (val / maxFps) * 100));

                const barColor = isLat
                  ? val !== null && val > 200
                    ? 'var(--accent-crimson)'
                    : val !== null && val > 35
                    ? 'var(--accent-amber)'
                    : 'var(--accent-emerald)'
                  : val !== null && val >= 20
                  ? 'var(--accent-emerald)'
                  : val !== null && val >= 5
                  ? 'var(--accent-amber)'
                  : 'var(--accent-crimson)';

                return (
                  <div
                    key={row.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="mono-badge primary">{row.version}</span>
                        <strong style={{ fontSize: '0.92rem' }}>{row.stage}</strong>
                        <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
                          {row.paramsLabel}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                          {t(row.keyMetricLabelZh, row.keyMetricLabelEn)}: <strong>{row.keyMetricValue}</strong>
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.94rem', color: barColor, minWidth: 74, textAlign: 'right' }}>
                          {val === null ? '—' : isLat ? `${val} ms` : `${val} Hz`}
                        </span>
                      </div>
                    </div>

                    <div style={{ height: 10, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden', marginBottom: 6 }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: barColor,
                          borderRadius: 999,
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <span>{t(row.highlightZh, row.highlightEn)}</span>
                      {row.date && <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>{row.date}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: ABLATION BREAKDOWN */}
        {tab === 'ablations' && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div className="pill-tabs">
                <button
                  type="button"
                  className={`pill-tab ${ablationGroup === 'all' ? 'active' : ''}`}
                  onClick={() => setAblationGroup('all')}
                >
                  {t('全部消融組', 'All Ablations')}
                </button>
                {ablationGroups.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`pill-tab ${ablationGroup === g ? 'active' : ''}`}
                    onClick={() => setAblationGroup(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '12px' }}>
              {visibleAblations.map((ab) => {
                const maxInGroup = Math.max(
                  1,
                  ...data.ablations.filter((x) => x.group === ab.group).map((x) => Math.abs(x.value))
                );
                const pct = Math.min(100, Math.max(6, (Math.abs(ab.value) / maxInGroup) * 100));
                return (
                  <div
                    key={ab.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="mono-badge muted">{ab.group}</span>
                      {ab.delta && (
                        <span className={`mono-badge ${ab.delta.startsWith('-') && !ab.higherIsBetter ? 'emerald' : ab.delta.startsWith('+') && ab.higherIsBetter !== false ? 'emerald' : 'primary'}`}>
                          {ab.delta}
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                      {lang === 'zh' ? ab.nameZh : ab.nameEn}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>{ab.metricName}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.22rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                        {ab.value}
                        <span style={{ fontSize: '0.76rem', marginLeft: 3, color: 'var(--ink-muted)' }}>{ab.unit}</span>
                      </span>
                    </div>
                    <div style={{ height: 7, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent-primary)', borderRadius: 999 }} />
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                      {lang === 'zh' ? ab.noteZh : ab.noteEn}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: 12HR SPRINT EPOCHS + OBJECTIVE BREAKDOWN + V4.0 DATA ENGINE */}
        {tab === 'sprint' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Dataset / Sprint KPI strip */}
            {data.datasetStats.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
                {data.datasetStats.map((st, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
                      {lang === 'zh' ? st.labelZh : st.labelEn}
                    </div>
                    <div style={{ fontSize: '1.28rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', marginTop: 3 }}>
                      {lang === 'zh' ? st.valueZh : st.valueEn}
                    </div>
                    {(st.detailZh || st.detailEn) && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {lang === 'zh' ? st.detailZh : st.detailEn}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 12Hr Sprint Vitality Sparkline / Area Chart */}
            <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <strong style={{ fontSize: '0.94rem' }}>
                  {t('12Hr Sprint Epoch 01–12 實測曲線（點擊節點檢視該回合數據與瓶頸）', '12Hr Sprint Epoch 01–12 Telemetry (Click nodes to inspect each epoch)')}
                </strong>
                <div className="pill-tabs">
                  <button type="button" className={`pill-tab ${sprintMetric === 'ueff' ? 'active' : ''}`} onClick={() => setSprintMetric('ueff')}>
                    {t('有效動作率 U_eff %', 'U_eff %')}
                  </button>
                  <button type="button" className={`pill-tab ${sprintMetric === 's15' ? 'active' : ''}`} onClick={() => setSprintMetric('s15')}>
                    {t('S15 目標分數', 'S15 Score')}
                  </button>
                  <button type="button" className={`pill-tab ${sprintMetric === 'clean' ? 'active' : ''}`} onClick={() => setSprintMetric('clean')}>
                    {t('純淨黃金秒數', 'Clean Gold (s)')}
                  </button>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', minWidth: '540px', height: 'auto', display: 'block' }}>
                  <defs>
                    <linearGradient id="sprintArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                    const val = minVitality + frac * (maxVitality - minVitality);
                    const y = yAt(val);
                    return (
                      <g key={idx}>
                        <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                        <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                          {sprintMetric === 's15' && Math.abs(val) >= 1000
                            ? `${(val / 1000).toFixed(1)}k`
                            : sprintMetric === 'ueff'
                            ? `${val.toFixed(0)}%`
                            : val.toFixed(0)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Zero baseline when negative scores exist */}
                  {minVitality < 0 && (
                    <line x1={padL} y1={yAt(0)} x2={chartW - padR} y2={yAt(0)} stroke="var(--accent-crimson)" strokeWidth="1" strokeDasharray="4 3" opacity="0.7" />
                  )}

                  {/* Area & Line Path */}
                  {data.sprintEpochs.length > 1 && (() => {
                    const pts = data.sprintEpochs.map((ep, i) => ({
                      x: xAt(i, data.sprintEpochs.length),
                      y: yAt(getEpochVal(ep)),
                    }));
                    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                    const baseY = yAt(Math.max(0, minVitality));
                    const areaD = `${lineD} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;
                    return (
                      <>
                        <path d={areaD} fill="url(#sprintArea)" />
                        <path d={lineD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.6" strokeLinejoin="round" />
                      </>
                    );
                  })()}

                  {/* Interactive Epoch Nodes */}
                  {data.sprintEpochs.map((ep, i) => {
                    const val = getEpochVal(ep);
                    const cx = xAt(i, data.sprintEpochs.length);
                    const cy = yAt(val);
                    const isSel = i === selectedEpochIdx;
                    const isNeg = val < 0;
                    return (
                      <g key={ep.epoch} onClick={() => setSelectedEpochIdx(i)} style={{ cursor: 'pointer' }}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isSel ? 7 : 4.5}
                          fill={isSel ? 'var(--accent-amber)' : isNeg ? 'var(--accent-crimson)' : 'var(--bg-surface)'}
                          stroke={isNeg ? 'var(--accent-crimson)' : 'var(--accent-primary)'}
                          strokeWidth="2.4"
                        />
                        <text
                          x={cx}
                          y={chartH - 12}
                          textAnchor="middle"
                          fill={isSel ? 'var(--accent-primary)' : 'var(--ink-muted)'}
                          fontSize="10"
                          fontWeight={isSel ? '700' : '500'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {ep.epoch}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {activeEpoch && (
                <div
                  style={{
                    marginTop: 10,
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    fontSize: '0.84rem',
                    color: 'var(--ink-primary)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div>
                    <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', marginRight: 8 }}>
                      [{activeEpoch.epoch}]
                    </strong>
                    {lang === 'zh' ? activeEpoch.milestoneZh : activeEpoch.milestoneEn}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {activeEpoch.vitalityScore !== null && (
                      <span className="mono-badge primary">U_eff {activeEpoch.vitalityScore}%</span>
                    )}
                    {typeof activeEpoch.s15Score === 'number' && (
                      <span className={`mono-badge ${activeEpoch.s15Score < 0 ? 'crimson' : 'emerald'}`}>
                        S15 {activeEpoch.s15Score.toFixed(0)}
                      </span>
                    )}
                    {typeof activeEpoch.deadMin === 'number' && (
                      <span className={`mono-badge ${activeEpoch.deadMin >= 5 ? 'crimson' : 'muted'}`}>
                        T_dead {activeEpoch.deadMin.toFixed(2)}m
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Objective Function Components Breakdown */}
            {data.objectiveComponents.length > 0 && (
              <div>
                <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>
                  {t('STAGE 4 SWARM OBJECTIVE FUNCTION 組成項拆解', 'STAGE 4 SWARM OBJECTIVE FUNCTION BREAKDOWN')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                  {data.objectiveComponents.map((comp, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-hairline)',
                        borderTop: `3px solid ${comp.color}`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <strong style={{ fontSize: '0.88rem' }}>{lang === 'zh' ? comp.nameZh : comp.nameEn}</strong>
                        <span className="mono-badge muted">{comp.weight}</span>
                      </div>
                      <div style={{ fontSize: '0.79rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                        {lang === 'zh' ? comp.descZh : comp.descEn}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive V4.0 Data Engine Flow */}
            <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 10 }}>
                {t('V4.0 自動化資料引擎飛輪（點擊步驟檢視細節）', 'V4.0 DATA ENGINE PIPELINE (CLICK STEP TO INSPECT)')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', marginBottom: 12 }}>
                {DATA_ENGINE_STEPS.map((st, idx) => {
                  const active = idx === selectedEngineStep;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedEngineStep(idx)}
                      style={{
                        textAlign: 'left',
                        padding: '12px',
                        borderRadius: 'var(--radius-sm)',
                        border: `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                        background: active ? 'var(--accent-primary-soft)' : 'var(--bg-surface)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                          STEP {st.step}
                        </span>
                        {idx < DATA_ENGINE_STEPS.length - 1 ? (
                          <ArrowRight size={13} style={{ color: 'var(--ink-muted)' }} />
                        ) : (
                          <CheckCircle2 size={13} style={{ color: 'var(--accent-emerald)' }} />
                        )}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--ink-primary)' }}>
                        {lang === 'zh' ? st.titleZh : st.titleEn}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 4, lineHeight: 1.4 }}>
                        {lang === 'zh' ? st.subZh : st.subEn}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div
                style={{
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                  fontSize: '0.84rem',
                  color: 'var(--ink-primary)',
                  lineHeight: 1.56,
                }}
              >
                <strong style={{ color: 'var(--accent-primary)', marginRight: 6 }}>
                  {lang === 'zh' ? DATA_ENGINE_STEPS[selectedEngineStep].titleZh : DATA_ENGINE_STEPS[selectedEngineStep].titleEn}:
                </strong>
                {lang === 'zh' ? DATA_ENGINE_STEPS[selectedEngineStep].detailZh : DATA_ENGINE_STEPS[selectedEngineStep].detailEn}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{data.sourceNote || 'Source: research/metrics_data.json (verified from PS5GeminiAgent & PS5AIStudio logs/papers)'}</span>
        <span>{t('點擊分頁與節點互動探索所有實測數據', 'Switch tabs & click chart nodes to inspect empirical details')}</span>
      </div>
    </div>
  );
};
