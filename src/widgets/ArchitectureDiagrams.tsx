import React, { useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Layers,
  RefreshCw,
  ShieldCheck,
  Zap,
  CheckCircle2,
  XCircle,
  Eye,
  Database,
  Gauge,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import { LatexEquation } from '../components/MathText';

/* ============================================================================
   1. STAGE 1 — 4-Tier Stitched Architecture & M4 Contention Map
   ============================================================================ */
interface StitchedTier {
  id: string;
  tier: string;
  titleZh: string;
  titleEn: string;
  badge: string;
  status: 'crimson' | 'amber' | 'primary';
  latency: string;
  hardware: string;
  summaryZh: string;
  summaryEn: string;
  failureZh: string;
  failureEn: string;
}

const STAGE1_TIERS: StitchedTier[] = [
  {
    id: 'goal',
    tier: 'TIER 1',
    titleZh: '目標與技能包層 (10-Pack Skill Prompts)',
    titleEn: 'Goal & Skill Pack Layer (10-Pack Prompts)',
    badge: 'High-Level Intent',
    status: 'primary',
    latency: 'Manual / Event',
    hardware: 'Swift Host CPU',
    summaryZh: '透過 10 套文字規則與目標拆解（尋車、上車、逃跑、任務），將遊戲目標轉換成多模態模型 Prompt 與 Jev 決策選項。',
    summaryEn: 'Translates mission goals (approach, carjack, evade) into VLM prompts and structured Jev choice menus.',
    failureZh: '目標層本身邏輯合理，但下游沒有可靠的即時感知與低延遲執行器承接，導致高層指令與實機畫面永遠慢半拍。',
    failureEn: 'Sound macro-intent, yet completely bottlenecked by multi-second downstream latency and noisy state feedback.',
  },
  {
    id: 'cloud_vlm',
    tier: 'TIER 2',
    titleZh: '雲端 Gemini VLM / 本地 MLX 小模型規劃層',
    titleEn: 'Cloud Gemini VLM / Local MLX Planner Layer',
    badge: '2,516–2,693 ms P50',
    status: 'crimson',
    latency: 'P50 2,693 ms (Cloud) · 2,516 ms (d1-omni)',
    hardware: 'Cloud API / M4 Metal GPU (MLX)',
    summaryZh: 'Cloud Gemini 3.5 Flash-Lite 實測 638 次請求 P50 達 2,693 ms 且錯誤率 36.71%；本地 d1-omni-600M MLX P50 仍達 2,516 ms（34.26% 超時/斷線）。',
    summaryEn: 'Cloud Gemini 3.5 Flash-Lite averaged 2,693 ms P50 (36.71% HTTP errors across 638 calls); local d1-omni-600M MLX still hit 2,516 ms P50 (34.26% errors).',
    failureZh: '在 80 km/h 車速下，2.7 秒延遲代表盲開 60 公尺（半個足球場）；本地 MLX 則與串流爭搶 Metal GPU 拖垮全機幀率。',
    failureEn: 'At 80 km/h, 2.7s latency means 60 meters of blind travel; local MLX starves Remote Play of Metal GPU bandwidth.',
  },
  {
    id: 'stitched_cv',
    tier: 'TIER 3',
    titleZh: '拼接感知與早版策略 (YOLO11n + DepthV2 + LeRobot ACT + HSV-PID)',
    titleEn: 'Stitched CV & Early Policy (YOLO11n + DepthV2 + LeRobot ACT + HSV-PID)',
    badge: 'GPU Clash · 10.6 Hz / 6.8 Hz',
    status: 'amber',
    latency: '147 ms (ACT MPS) · 94 ms (Depth) · 1 ms (HSV)',
    hardware: 'M4 Metal GPU (1.24 GB MPS) + CPU',
    summaryZh: '試圖將現成物體偵測 (YOLO11n)、單目深度 (DepthAnythingV2 10.6 Hz)、LeRobot ACT (PyTorch MPS 147 ms, 僅 3 集 867 幀) 與純色塊 HSV-PID 硬拼在一起。',
    summaryEn: 'Bolted together YOLO11n, DepthAnythingV2 (10.6 Hz), LeRobot ACT (PyTorch MPS 147 ms on only 867 frames), and blind HSV-PID heuristics.',
    failureZh: '各模組各自為政、無共享時序記憶；離散 220 ms 油門脈衝加上 Metal GPU 互搶，讓掀背車直接撞上路邊燈柱火花四濺！',
    failureEn: 'Disjoint detectors lacked temporal dynamics while competing for Metal GPU; coarse 220 ms pulses sent the car straight into a lamppost.',
  },
  {
    id: 'chiaki',
    tier: 'TIER 4',
    titleZh: 'PS5 原生串流與手把層 (libchiaki + VideoToolbox 60 FPS)',
    titleEn: 'Native PS5 Stream & Virtual Pad (libchiaki + VideoToolbox 60 FPS)',
    badge: 'Starved by GPU Contention',
    status: 'primary',
    latency: '16.7 ms Frame Cadence (Drops to 20–30 FPS under MLX)',
    hardware: 'Apple M4 VideoToolbox + LAN',
    summaryZh: 'Vic 於第一天即果斷放棄螢幕截圖改用原生 Swift libchiaki，成功解鎖 60 FPS 畫面與零模擬器延遲的手把輸入，卻被上層 GPU 爭搶拖累。',
    summaryEn: 'Vic pivoted on Day 1 to native Swift libchiaki + VideoToolbox 60 FPS, unlocking a clean I/O bus that upper Metal GPU models then starved.',
    failureZh: '唯一留存至後續全階段的基石！證明瓶頸不在串流管線，而在必須把推論徹底移出 Metal GPU、放進 Apple Neural Engine (ANE)。',
    failureEn: 'The sole Stage-1 foundation kept through Stage 5 — proving inference had to move off Metal GPU onto Apple Neural Engine (ANE).',
  },
];

export const Stage1StitchedArchDiagram: React.FC<{ titleOverride?: string; subtitleOverride?: string }> = ({
  titleOverride,
  subtitleOverride,
}) => {
  const { t } = useApp();
  const [selectedId, setSelectedId] = useState<string>('stitched_cv');
  const active = STAGE1_TIERS.find((x) => x.id === selectedId) ?? STAGE1_TIERS[1];

  return (
    <div className="widget-frame" id="widget-stage1-stitched-arch">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>{t('架構圖重繪 · STAGE 1 四層模型拼裝與資源爭奪拓撲', 'INTERACTIVE ARCHITECTURE · STAGE 1 STITCHED STACK & CONTENTION MAP')}</span>
          </div>
          <h3 className="widget-title">
            {titleOverride || t('Stage 1 四層拼裝系統：為什麼現成模型疊在一起仍撞上路燈？', 'Stage 1 4-Tier Stitched Stack: Why Bolted-Together Models Crashed')}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '點擊每一層檢視實測 SQLite 延遲、硬體資源爭奪點與導致 Vic 決定砍掉重練的根本原因。',
                'Click any tier to inspect verified SQLite latencies, Metal GPU contention bottlenecks, and why patching failed.'
              )}
          </p>
        </div>
        <span className="mono-badge crimson">
          <XCircle size={12} />
          {t('驗證死路：拼裝模型無法閉環駕駛', 'Verified Dead End for Driving')}
        </span>
      </div>

      <div className="widget-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px', alignItems: 'start' }}>
          {/* Left: Vertical Interactive Tier Stack */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {STAGE1_TIERS.map((tier, idx) => {
              const isSel = tier.id === selectedId;
              const borderCol =
                tier.status === 'crimson'
                  ? 'var(--accent-crimson)'
                  : tier.status === 'amber'
                  ? 'var(--accent-amber)'
                  : 'var(--accent-primary)';
              return (
                <React.Fragment key={tier.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(tier.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '13px 15px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${isSel ? borderCol : 'var(--border-hairline)'}`,
                      borderLeft: `5px solid ${borderCol}`,
                      background: isSel ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      cursor: 'pointer',
                      boxShadow: isSel ? 'var(--shadow-sm)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span className={`mono-badge ${tier.status}`}>{tier.tier}</span>
                      <span className="mono-badge muted">{tier.badge}</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                      {t(tier.titleZh, tier.titleEn)}
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                      {tier.hardware}
                    </div>
                  </button>
                  {idx < STAGE1_TIERS.length - 1 && (
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: idx === 1 || idx === 2 ? 'var(--accent-crimson)' : 'var(--ink-muted)' }}>
                      <span>↓</span>
                      <span>
                        {idx === 0
                          ? t('Prompt / 目標切分', 'Prompt / Goal Dispatch')
                          : idx === 1
                          ? t('⚠ 延遲堵塞 (>2,500 ms 失步)', '⚠ Multi-Second Stall (>2.5s lag)')
                          : t('⚠ Metal GPU 互搶掉幀 (60 → 20 FPS)', '⚠ Metal GPU Clash (60 -> 20 FPS)')}
                      </span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Right: Active Tier Forensic Detail + Resource Clash Visual */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ padding: '18px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-medium)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                <span className={`mono-badge ${active.status}`}>{active.tier}</span>
                <span className="mono-badge muted">{active.latency}</span>
              </div>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem', margin: '0 0 8px', color: 'var(--ink-primary)' }}>
                {t(active.titleZh, active.titleEn)}
              </h4>
              <p style={{ margin: '0 0 12px', fontSize: '0.88rem', lineHeight: 1.62, color: 'var(--ink-primary)' }}>
                {t(active.summaryZh, active.summaryEn)}
              </p>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: active.id === 'chiaki' ? 'var(--accent-emerald-soft)' : 'var(--accent-crimson-soft)',
                  borderLeft: `3px solid ${active.id === 'chiaki' ? 'var(--accent-emerald)' : 'var(--accent-crimson)'}`,
                  fontSize: '0.84rem',
                  lineHeight: 1.56,
                  color: 'var(--ink-primary)',
                }}
              >
                <strong style={{ color: active.id === 'chiaki' ? 'var(--accent-emerald)' : 'var(--accent-crimson)' }}>
                  {active.id === 'chiaki' ? t('留存價值：', 'Kept Foundation: ') : t('撞牆主因：', 'Failure Root Cause: ')}
                </strong>
                {t(active.failureZh, active.failureEn)}
              </div>
            </div>

            {/* M4 Single-Machine Contention Comparison Mini-Diagram */}
            <div style={{ padding: '15px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 10 }}>
                {t('APPLE M4 單機硬體瓶頸對比（STAGE 1 互搶 vs STAGE 2+ 隔離）', 'APPLE M4 HARDWARE BOTTLENECK (STAGE 1 CLASH VS STAGE 2+ ISOLATION)')}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                    <strong style={{ color: 'var(--accent-crimson)' }}>{t('Stage 1：全塞進 Metal GPU', 'Stage 1: All Contending on Metal GPU')}</strong>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-crimson)' }}>Chiaki + MLX + ACT (1.24 GB)</span>
                  </div>
                  <div style={{ height: 12, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: '35%', background: '#3b82f6' }} />
                    <div style={{ width: '40%', background: '#f59e0b' }} />
                    <div style={{ width: '25%', background: '#e11d48' }} />
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                    <strong style={{ color: 'var(--accent-emerald)' }}>{t('Stage 2+：Pure-ANE 隔離 (0% Metal GPU)', 'Stage 2+: Pure-ANE Isolated (0% Metal GPU)')}</strong>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-emerald)' }}>4.42–5.45 ms · 0% GPU Clash</span>
                  </div>
                  <div style={{ height: 12, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: '25%', background: '#3b82f6' }} />
                    <div style={{ width: '10%', background: '#10b981' }} />
                    <div style={{ width: '65%', background: 'transparent' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="widget-footer">
        <span>{t('數據來源：PS5GeminiAgent telemetry.sqlite (34,712 事件 · 29 回合)', 'Source: PS5GeminiAgent telemetry.sqlite (34,712 events · 29 sessions)')}</span>
        <span>{t('點擊左側四個層級檢視瓶頸細節', 'Click any of the 4 tiers on the left to inspect details')}</span>
      </div>
    </div>
  );
};

/* ============================================================================
   2. STAGE 2 — 3-Lane Hardware Isolation & V2.2-Final Train-vs-Deploy Graph
   ============================================================================ */
export const Stage2DualLaneArchDiagram: React.FC<{ titleOverride?: string; subtitleOverride?: string }> = ({
  titleOverride,
  subtitleOverride,
}) => {
  const { t } = useApp();
  const [tab, setTab] = useState<'lanes' | 'compute'>('lanes');
  const [selectedLane, setSelectedLane] = useState<'lane1' | 'lane2' | 'lane3'>('lane2');
  const [showTrainOnly, setShowTrainOnly] = useState<boolean>(true);
  const [laneRole, setLaneRole] = useState<'all' | 'cruise' | 'menu' | 'train'>('all');

  const activeLaneIds: string[] =
    laneRole === 'cruise'
      ? ['lane2', 'lane3']
      : laneRole === 'menu'
      ? ['lane1', 'lane3']
      : laneRole === 'train'
      ? ['lane2']
      : ['lane1', 'lane2', 'lane3'];

  const lanes = [
    {
      id: 'lane1' as const,
      label: 'LANE 1 · M4 METAL GPU',
      titleZh: '低頻事件觸發規劃 (S2 / S1)',
      titleEn: 'Event-Triggered Slow Planning (S2 / S1)',
      rate: '0.5–1 Hz (Async)',
      budget: 'Metal GPU Dedicated',
      color: '#6d28d9',
      badgeClass: 'violet' as const,
      blocksZh: ['暫停選單 / 地圖導航', '本地 VLM / CLIP 意圖選擇', '不阻塞 60Hz 控制迴圈'],
      blocksEn: ['Pause Menus & Map Waypoints', 'Local VLM / CLIP Intent Selection', 'Strictly Async (Never Blocks 60 Hz)'],
      detailZh: '因為 Lane 2 完全不使用 Metal GPU，M4 GPU 頻寬 100% 保留給 VideoToolbox 60 FPS 硬解與非同步 S2/S1 規劃器，徹底消除 Stage 1 的互搶掉幀！',
      detailEn: 'Because Lane 2 uses 0% Metal GPU, GPU bandwidth stays 100% dedicated to 60 FPS VideoToolbox decoding and async S2/S1 planning.',
    },
    {
      id: 'lane2' as const,
      label: 'LANE 2 · M4 PURE-ANE (0% GPU)',
      titleZh: '核心世界模型實時閉環 (S0)',
      titleEn: 'Core World Model Closed-Loop (S0)',
      rate: '4.87 ms P50 (205.5 FPS)',
      budget: 'MLComputeUnits.cpuAndNeuralEngine',
      color: '#047857',
      badgeClass: 'emerald' as const,
      blocksZh: ['VisionV2_2 ConvNeXt-Femto (3.68 ms)', 'WorldModelV2_1 Causal (1.19 ms)', '3 層校準自信度 + 碰撞風險'],
      blocksEn: ['VisionV2_2 ConvNeXt-Femto (3.68 ms)', 'WorldModelV2_1 Causal (1.19 ms)', '3-Layer Calibrated Conf + Risk'],
      detailZh: '嚴格鎖死 CoreML MLComputeUnits.cpuAndNeuralEngine（比 CPU_AND_GPU 快 2.28 倍！），整個 7.752M 雙模型在 14.8 MB FP16 體積內達成 0% Metal GPU 零爭搶。',
      detailEn: 'Hard-pinned to CoreML cpuAndNeuralEngine (2.28x faster than CPU_AND_GPU!), running the 7.752M 14.8 MB FP16 stack at 0% Metal GPU.',
    },
    {
      id: 'lane3' as const,
      label: 'LANE 3 · PS5 I/O + DAGGER',
      titleZh: 'PS5 實機串流、虛擬手把與資料飛輪',
      titleEn: 'PS5 Live I/O, Virtual Pad & DAgger Loop',
      rate: '60 Hz Video + DualSense',
      budget: '0% HUD Clean Capture',
      color: '#1e40af',
      badgeClass: 'primary' as const,
      blocksZh: ['libchiaki 720p H.264 實時輸入', '60 Hz DualSense 虛擬手把寫回', 'USB-C 人工接管 + SQLite 遙測'],
      blocksEn: ['libchiaki 720p H.264 Live Stream', '60 Hz DualSense Virtual Pad Write', 'USB-C Human Takeover + Telemetry'],
      detailZh: '在單台 Mac mini M4 上形成完整硬體隔離閉環：PS5 畫面進來 → Pure-ANE 5ms 內算出動作與風險 → 立即送回手把，同時將乾淨軌跡存進 DAgger 訓練管線。',
      detailEn: 'Forms a zero-contention closed loop on one Mac mini M4: PS5 pixels in -> Pure-ANE 5 ms inference -> DualSense out + clean DAgger logging.',
    },
  ];

  const activeLane = lanes.find((l) => l.id === selectedLane) ?? lanes[1];

  return (
    <div className="widget-frame" id="widget-stage2-dual-lane">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Cpu size={13} />
            <span>{t('架構圖重繪 · STAGE 2 雙硬體隔離與 V2.2-Final 運算圖', 'INTERACTIVE ARCHITECTURE · STAGE 2 HARDWARE ISOLATION & COMPUTE GRAPH')}</span>
          </div>
          <h3 className="widget-title">
            {titleOverride || t('三泳道 Apple M4 硬體隔離 × V2.2-Final 訓練/部署解耦運算圖', '3-Lane Apple Silicon Isolation & V2.2-Final Train-vs-Deploy Compute Graph')}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '以互動向量圖取代靜態 Netron 截圖：檢視 0% Metal GPU 隔離設計，並切換顯示「僅訓練期像素解碼頭」如何以 0.00 ms 開銷被安全剝離。',
                'Interactive redraw replacing static system/Netron PNGs: inspect 0% Metal GPU isolation and toggle Train-Only teacher decoders stripped at export.'
              )}
          </p>
        </div>

        <div className="pill-tabs">
          <button type="button" className={`pill-tab ${tab === 'lanes' ? 'active' : ''}`} onClick={() => setTab('lanes')}>
            <Cpu size={13} />
            {t('A · 三泳道硬體隔離', 'A · 3-Lane M4 Isolation')}
          </button>
          <button type="button" className={`pill-tab ${tab === 'compute' ? 'active' : ''}`} onClick={() => setTab('compute')}>
            <Layers size={13} />
            {t('B · V2.2 運算圖 (14.8 MB)', 'B · V2.2 Compute Graph')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        <div className="role-bar-row">
          <span className="role-bar-label">{t('點亮運作情境：', 'HIGHLIGHT ROLE:')}</span>
          {[
            { id: 'all' as const, zh: '全部總覽', en: 'All Lanes' },
            { id: 'cruise' as const, zh: '🚗 高速巡航 (0% GPU)', en: '🚗 Highway Cruise (0% GPU)' },
            { id: 'menu' as const, zh: '🗺️ 暫停選單喚醒 S2', en: '🗺️ Pause Menu S2 Wake' },
            { id: 'train' as const, zh: '🧪 GCP 訓練蒸餾期', en: '🧪 GCP Training Distillation' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              className={`pill-tab ${laneRole === r.id ? 'active' : ''}`}
              style={{ padding: '4px 11px', fontSize: '0.76rem' }}
              onClick={() => {
                setLaneRole(r.id);
                if (r.id === 'train') {
                  setTab('compute');
                  setShowTrainOnly(true);
                } else if (r.id === 'cruise') {
                  setSelectedLane('lane2');
                  if (tab === 'compute') setShowTrainOnly(false);
                } else if (r.id === 'menu') {
                  setTab('lanes');
                  setSelectedLane('lane1');
                }
              }}
            >
              {t(r.zh, r.en)}
            </button>
          ))}
        </div>

        {tab === 'lanes' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
              {lanes.map((lane) => {
                const isSel = lane.id === selectedLane;
                const roleOn = laneRole === 'all' || activeLaneIds.includes(lane.id);
                return (
                  <button
                    key={lane.id}
                    type="button"
                    onClick={() => setSelectedLane(lane.id)}
                    className={laneRole !== 'all' ? (roleOn ? 'role-card-active' : 'role-card-dimmed') : undefined}
                    style={{
                      textAlign: 'left',
                      padding: '16px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${isSel || (laneRole !== 'all' && roleOn) ? lane.color : 'var(--border-hairline)'}`,
                      borderTop: `4px solid ${lane.color}`,
                      background: isSel ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`mono-badge ${lane.badgeClass}`}>{lane.label}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: lane.color }}>
                        {lane.rate}
                      </span>
                    </div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.06rem', fontWeight: 600, color: 'var(--ink-primary)' }}>
                      {t(lane.titleZh, lane.titleEn)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {(t('zh', 'en') === 'zh' ? lane.blocksZh : lane.blocksEn).map((b, i) => (
                        <div
                          key={i}
                          style={{
                            fontSize: '0.8rem',
                            padding: '6px 9px',
                            borderRadius: '5px',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-hairline)',
                            color: 'var(--ink-secondary)',
                          }}
                        >
                          • {b}
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                      {lane.budget}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                padding: '15px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-elevated)',
                borderLeft: `4px solid ${activeLane.color}`,
                border: '1px solid var(--border-hairline)',
                borderLeftWidth: 4,
                borderLeftColor: activeLane.color,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span className={`mono-badge ${activeLane.badgeClass}`}>{activeLane.label}</span>
                <strong style={{ fontSize: '0.94rem' }}>{t(activeLane.titleZh, activeLane.titleEn)}</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.62, color: 'var(--ink-primary)' }}>
                {t(activeLane.detailZh, activeLane.detailEn)}
              </p>
            </div>
          </div>
        ) : (
          /* Tab B: Train-Only vs Deploy-Only V2.2-Final Compute Graph */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                {t(
                  '切換開關對照「PyTorch GCP L4 訓練期完整計算圖」與「匯出 CoreML FP16 部署精簡圖 (14.8 MB)」：',
                  'Toggle to compare the full PyTorch training graph vs. the stripped 14.8 MB FP16 CoreML deployment graph:'
                )}
              </span>
              <button
                type="button"
                className={`toggle-chip ${showTrainOnly ? 'on-amber' : 'on-emerald'}`}
                onClick={() => setShowTrainOnly((v) => !v)}
              >
                <Eye size={14} />
                {showTrainOnly
                  ? t('顯示僅訓練期解碼頭 (Train-Only · 虛線)', 'Showing Train-Only Decoders (Dashed)')
                  : t('僅顯示實機 ANE 部署圖 (14.8 MB · 4.87 ms)', 'Deploy-Only ANE Graph (14.8 MB · 4.87 ms)')}
              </button>
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '14px', overflowX: 'auto' }}>
              <svg viewBox="0 0 920 278" style={{ width: '100%', minWidth: '700px', height: 'auto', display: 'block' }}>
                <defs>
                  <marker id="s2Arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-primary)" />
                  </marker>
                  <marker id="s2DashArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-amber)" />
                  </marker>
                </defs>

                {/* Deploy Core Backbone Row (y=124) */}
                {/* Input Image */}
                <rect x="14" y="114" width="124" height="72" rx="9" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="1.8" />
                <text x="76" y="140" textAnchor="middle" fill="var(--ink-primary)" fontSize="11.5" fontWeight="700" fontFamily="Inter, sans-serif">PS5 RGB Input</text>
                <text x="76" y="157" textAnchor="middle" fill="var(--accent-primary)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">[1, 3, 288, 512]</text>
                <text x="76" y="173" textAnchor="middle" fill="var(--ink-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">FP16 · 0% HUD</text>

                <path d="M 138 150 L 164 150" className="svg-flow-animated" stroke="var(--accent-primary)" strokeWidth="2.4" markerEnd="url(#s2Arr)" />

                {/* VisionV2_2 ConvNeXt-Femto */}
                <rect x="168" y="104" width="166" height="92" rx="10" fill="var(--bg-surface)" stroke="#1e40af" strokeWidth="2.2" />
                <rect x="169" y="105" width="164" height="7" rx="4" fill="#1e40af" />
                <text x="251" y="132" textAnchor="middle" fill="var(--ink-primary)" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">VisionV2_2 Encoder</text>
                <text x="251" y="149" textAnchor="middle" fill="var(--ink-secondary)" fontSize="10" fontFamily="Inter, sans-serif">ConvNeXt-Femto (5.315M)</text>
                <text x="251" y="166" textAnchor="middle" fill="#1e40af" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">3.677 ms ANE · 10.1 MB</text>
                <text x="251" y="182" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.8" fontFamily="JetBrains Mono, monospace">f8 [64,36,64] + z_wm [64,18,32]</text>

                {/* Train-Only Branch (Top Dashed Box) */}
                {showTrainOnly && (
                  <g>
                    <path d="M 251 104 L 251 74" stroke="var(--accent-amber)" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#s2DashArr)" />
                    <rect x="148" y="10" width="466" height="60" rx="10" fill="var(--accent-amber-soft)" stroke="var(--accent-amber)" strokeWidth="1.6" strokeDasharray="6 4" />
                    <text x="381" y="31" textAnchor="middle" fill="var(--accent-amber)" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                      {t('僅訓練期監督頭 (TRAIN-ONLY · 匯出 CoreML 時完全剝離 = 0.00 ms ANE)', 'TRAIN-ONLY TEACHER DECODERS (STRIPPED AT EXPORT = 0.00 ms ANE)')}
                    </text>
                    <text x="381" y="51" textAnchor="middle" fill="var(--ink-secondary)" fontSize="10" fontFamily="Inter, sans-serif">
                      EDSR RGB Recon (51.60 dB) · SegFormer-B0 (75.5% mIoU) · DepthAnythingV2 (82.68% δ&lt;1.25) · YOLO11n Det (80.9% F1)
                    </text>
                  </g>
                )}

                {/* Dual-Latent Bridge to World Model */}
                <path d="M 334 150 L 376 150" className="svg-flow-animated" stroke="var(--accent-primary)" strokeWidth="2.4" markerEnd="url(#s2Arr)" />
                <rect x="380" y="114" width="134" height="72" rx="9" fill="var(--bg-surface)" stroke="#6d28d9" strokeWidth="1.8" />
                <text x="447" y="138" textAnchor="middle" fill="var(--ink-primary)" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">8-Frame Buffer</text>
                <text x="447" y="155" textAnchor="middle" fill="#6d28d9" fontSize="9.3" fontFamily="JetBrains Mono, monospace">z_seq [1,8,64,18,32]</text>
                <text x="447" y="171" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.8" fontFamily="JetBrains Mono, monospace">+ causal a[t-1] + CLIP-512</text>

                <path d="M 514 150 L 546 150" className="svg-flow-animated" stroke="var(--accent-primary)" strokeWidth="2.4" markerEnd="url(#s2Arr)" />

                {/* WorldModelV2_2 */}
                <rect x="550" y="104" width="166" height="92" rx="10" fill="var(--bg-surface)" stroke="#047857" strokeWidth="2.2" />
                <rect x="551" y="105" width="164" height="7" rx="4" fill="#047857" />
                <text x="633" y="132" textAnchor="middle" fill="var(--ink-primary)" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">WorldModelV2_2</text>
                <text x="633" y="149" textAnchor="middle" fill="var(--ink-secondary)" fontSize="10" fontFamily="Inter, sans-serif">Causal Dynamics (2.437M)</text>
                <text x="633" y="166" textAnchor="middle" fill="#047857" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">1.190 ms ANE · 4.7 MB</text>
                <text x="633" y="182" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.8" fontFamily="JetBrains Mono, monospace">75% drop-frame zero loss</text>

                <path d="M 716 150 L 744 150" className="svg-flow-animated" stroke="var(--accent-primary)" strokeWidth="2.4" markerEnd="url(#s2Arr)" />

                {/* Calibrated Multi-Head Outputs */}
                <rect x="748" y="96" width="158" height="108" rx="10" fill="var(--bg-surface)" stroke="#be123c" strokeWidth="2" />
                <rect x="749" y="97" width="156" height="7" rx="4" fill="#be123c" />
                <text x="827" y="123" textAnchor="middle" fill="var(--ink-primary)" fontSize="11.2" fontWeight="700" fontFamily="Inter, sans-serif">Deploy Heads</text>
                <text x="827" y="141" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.3" fontFamily="JetBrains Mono, monospace">act_cont[6] + btn[10]</text>
                <text x="827" y="157" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.3" fontFamily="JetBrains Mono, monospace">act_conf (r=-0.329)</text>
                <text x="827" y="173" textAnchor="middle" fill="#be123c" fontSize="9.3" fontWeight="700" fontFamily="JetBrains Mono, monospace">risk_cal (ECE=0.096)</text>
                <text x="827" y="190" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.8" fontFamily="JetBrains Mono, monospace">traj5 + z_next_pred</text>

                {/* Total Latency Pill at bottom */}
                <rect x="260" y="224" width="400" height="36" rx="18" fill="var(--accent-emerald-soft)" stroke="var(--accent-emerald)" strokeWidth="1.2" />
                <text x="460" y="246" textAnchor="middle" fill="var(--accent-emerald)" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {t('總部署體積 14.8 MB (7.752M) · 純 ANE 4.867 ms (205.5 FPS · 0% GPU)', 'Total Deploy: 14.8 MB (7.752M) · Pure-ANE 4.867 ms (205.5 FPS · 0% GPU)')}
                </text>
              </svg>
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('來源：GTA6_V2_2_WorldModel_Paper.md (Table 7 · 僅花費 USD 8.1 GCP L4)', 'Source: GTA6_V2_2_WorldModel_Paper.md (Table 7 · USD 8.1 total GCP L4 cost)')}</span>
        <span>{t('點擊泳道卡片或切換 Train/Deploy 開關互動檢視', 'Click hardware lanes or toggle Train-Only decoders to inspect')}</span>
      </div>
    </div>
  );
};

/* ============================================================================
   3. STAGE 4 — Anti-Reward-Hacking S15 Objective & V4.0 Data Engine Flywheel
   ============================================================================ */
interface FlywheelNode {
  id: string;
  step: string;
  titleZh: string;
  titleEn: string;
  metricBadgeZh: string;
  metricBadgeEn: string;
  color: string;
  detailZh: string;
  detailEn: string;
}

const FLYWHEEL_NODES: FlywheelNode[] = [
  {
    id: 'capture',
    step: '01',
    titleZh: '0%-HUD 雙軌潔淨錄製',
    titleEn: '0%-HUD Dual-Track Capture',
    metricBadgeZh: '100% 黃金片無 HUD',
    metricBadgeEn: '100% Gold 0%-HUD',
    color: '#1e40af',
    detailZh: '記取 V2.2 馬拉松 203,670 幀 HUD 燒毀全片教訓：強制將乾淨 raw.mp4 與除錯疊加層分離，並在起飛 15 秒執行 T+15s 閘門檢查。',
    detailEn: 'After V2.2 burned HUD overlays into 203,670 marathon frames, Stage 4 enforces split 0%-HUD raw.mp4 capture gated at T+15s.',
  },
  {
    id: 'sf_exec',
    step: '02',
    titleZh: '100% SF 主控 + GF K6 護盾',
    titleEn: '100% SF Control + GF K6 Guards',
    metricBadgeZh: 'TriLeak = 0.0s',
    metricBadgeEn: 'TriLeak = 0.0s',
    color: '#047857',
    detailZh: '徹底終結神經策略與規則互搶方向盤（17:26 橋柱卡死）：V3.3 退為純感知＋Shadow 記錄器，由 Skill FSM 主控並以 K6 遮罩把高速誤跳車壓至 0.0 秒！',
    detailEn: 'Ended hybrid neural-vs-rule tug-of-war: V3.3 feeds ctx.obs + Shadow logs while SF drives and GF K6 hard-masks Triangle bailouts to 0.0s.',
  },
  {
    id: 's15_score',
    step: '03',
    titleZh: '防作弊 S15 計分 + 1Hz 活力心電圖',
    titleEn: 'Anti-Hacking S15 + 1Hz Vitality V(t)',
    metricBadgeZh: 'T_dead >= 5m → 歸零',
    metricBadgeEn: 'T_dead >= 5m -> Zeroed',
    color: '#b45309',
    detailZh: '只要死停累計達 5 分鐘即歸零並施加二次扣分，徹底封死「卡牆不動＝零撞車」的刷分漏洞；1Hz 活力心電圖低於 40 即主動喚起脫困 SF。',
    detailEn: 'Dead time >= 5 min zeroes survival multiplier with quadratic penalty, blocking stationary reward hacking; 1 Hz V(t) < 40 preempts Active Survival.',
  },
  {
    id: 'forensic',
    step: '04',
    titleZh: '四級影片法證篩選引擎',
    titleEn: '4-Tier Forensic Quality Filter',
    metricBadgeZh: '抓出 34 支假 30FPS',
    metricBadgeEn: 'Caught 34 Fake-30FPS',
    color: '#be123c',
    detailZh: '自動掃描 459 支 MP4（295 支去重），揪出 34 支重複幀幻燈片與 PS5 30Hz 畫質模式瓶頸，把 67 支廢片隔離進檢疫區、嚴選 14 支黃金片。',
    detailEn: 'Scanned 459 MP4s (295 unique), caught 34 fake-30FPS slideshows & PS5 30Hz Fidelity duplication, quarantining 67 waste clips while keeping 14 Gold.',
  },
  {
    id: 'dagger',
    step: '05',
    titleZh: 'DAgger 錯題收割 + Shadow 對比對',
    titleEn: 'DAgger Failure & Shadow DPO Harvest',
    metricBadgeZh: '13 支失敗證據 + 441 K6-Neg',
    metricBadgeEn: '13 Failures + 441 K6-Neg',
    color: '#6d28d9',
    detailZh: '每次 GF 護盾開火或 K6 攔截違法按鍵，系統自動寫入 (s0_raw_pred vs final_safe_action) 成對樣本，把失敗與脫困轉為高價值 K6-DPO 錯題本。',
    detailEn: 'Every shield firing logs (s0_raw_pred vs final_safe_action) pairs, converting near-misses and recoveries directly into K6-DPO training pairs.',
  },
  {
    id: 'shards',
    step: '06',
    titleZh: 'V4.0 金級分片打包與雲端驗證',
    titleEn: 'V4.0 Gold Shards & Cloud Sync',
    metricBadgeZh: '8,969 幀 (3.97 GB) → 182K 目標',
    metricBadgeEn: '8,969 f (3.97 GB) -> 182K Goal',
    color: '#0f766e',
    detailZh: '在單機 4.0 GB 磁碟紅線內自動打包 21 集 8,969 幀 memmap 分片並上傳 Drive 驗證後釋放本地空間，待解鎖 60Hz 與賣車樣本即啟動 V4.0 訓練。',
    detailEn: 'Packs 21-episode 8,969-frame memmap shards under the 4.0 GB SSD cap, byte-verifies on Drive, and stages +60K new frames for V4.0 training.',
  },
];

export const Stage4ObjectiveFlywheelDiagram: React.FC<{ titleOverride?: string; subtitleOverride?: string }> = ({
  titleOverride,
  subtitleOverride,
}) => {
  const { t } = useApp();
  const [selectedId, setSelectedId] = useState<string>('s15_score');
  const [fwRole, setFwRole] = useState<'all' | 'progress' | 'cheat' | 'fake30' | 'gold'>('all');
  const active = FLYWHEEL_NODES.find((n) => n.id === selectedId) ?? FLYWHEEL_NODES[2];

  const fwRoleSteps: Record<typeof fwRole, string[]> = {
    all: [],
    progress: ['capture', 'sf_exec', 's15_score'],
    cheat: ['sf_exec', 's15_score', 'dagger'],
    fake30: ['capture', 'forensic'],
    gold: ['capture', 'forensic', 'dagger', 'shards'],
  };
  const fwActiveSet = new Set(fwRoleSteps[fwRole]);

  return (
    <div className="widget-frame" id="widget-stage4-flywheel">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <RefreshCw size={13} />
            <span>{t('架構圖重繪 · STAGE 4 目標函數優先 × V4.0 自動化資料飛輪', 'INTERACTIVE ARCHITECTURE · STAGE 4 OBJECTIVE-FIRST & V4.0 DATA FLYWHEEL')}</span>
          </div>
          <h3 className="widget-title">
            {titleOverride || t('從「盲目改模型」轉向「S15 防作弊考卷 + DAgger 錯題資料引擎」', 'Pausing Model Churn: S15 Anti-Hacking Objective & DAgger Data Engine Flywheel')}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '點擊飛輪 6 大環節，看 12 小時衝刺 (Epochs 01–12) 如何將每次實機成功與失敗自動煉成 V4.0 高純度訓練分片。',
                'Click any of the 6 flywheel stages to trace how the 12Hr Sprint (Epochs 01–12) turns live runs and failures into clean V4.0 shards.'
              )}
          </p>
        </div>
        <span className="mono-badge emerald">
          <CheckCircle2 size={12} />
          {t('F1 進站節奏：10 分跑 + 5 分修', 'F1 Pit-Stop: 10m Run + 5m Patch')}
        </span>
      </div>

      <div className="widget-body">
        <div className="role-bar-row">
          <span className="role-bar-label">{t('點亮運作情境：', 'HIGHLIGHT ROLE:')}</span>
          {[
            { id: 'all' as const, zh: '完整飛輪', en: 'Full Flywheel' },
            { id: 'progress' as const, zh: '🚀 正常推進賺分', en: '🚀 Live Progress' },
            { id: 'cheat' as const, zh: '🚨 抓出卡牆作弊 (T_dead 歸零)', en: '🚨 Catch Stall Hacking' },
            { id: 'fake30' as const, zh: '🔍 過濾假 30FPS 影片', en: '🔍 Filter Fake-30FPS' },
            { id: 'gold' as const, zh: '💎 收割 V4 黃金教材', en: '💎 Harvest Gold Shards' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              className={`pill-tab ${fwRole === r.id ? 'active' : ''}`}
              style={{ padding: '4px 11px', fontSize: '0.76rem' }}
              onClick={() => {
                setFwRole(r.id);
                const target = fwRoleSteps[r.id][fwRoleSteps[r.id].length - 1];
                if (target) setSelectedId(target);
              }}
            >
              {t(r.zh, r.en)}
            </button>
          ))}
        </div>

        {/* 6-Step Interactive Grid Loop */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px', marginBottom: '16px' }}>
          {FLYWHEEL_NODES.map((node) => {
            const isSel = node.id === selectedId;
            const roleOn = fwRole === 'all' || fwActiveSet.has(node.id);
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={fwRole !== 'all' ? (roleOn ? 'role-card-active' : 'role-card-dimmed') : undefined}
                style={{
                  textAlign: 'left',
                  padding: '14px 15px',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px solid ${isSel || (fwRole !== 'all' && roleOn) ? node.color : 'var(--border-hairline)'}`,
                  borderTop: `3.5px solid ${node.color}`,
                  background: isSel ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: node.color }}>
                    STEP {node.step}
                  </span>
                  <span className="mono-badge muted" style={{ fontSize: '0.68rem' }}>
                    {t(node.metricBadgeZh, node.metricBadgeEn)}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                  {t(node.titleZh, node.titleEn)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Node Inspector + S15 Formula Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
          <div
            style={{
              padding: '16px 18px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
              borderLeft: `4px solid ${active.color}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.06rem', color: 'var(--ink-primary)' }}>
                {active.step} · {t(active.titleZh, active.titleEn)}
              </strong>
              <span className="mono-badge primary">{t(active.metricBadgeZh, active.metricBadgeEn)}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.62, color: 'var(--ink-primary)' }}>
              {t(active.detailZh, active.detailEn)}
            </p>
          </div>

          <div
            style={{
              padding: '16px 18px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', fontWeight: 700, color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={13} />
              <span>{t('S15 抗作弊核心不變量 (ZERO REWARD HACKING)', 'S15 ANTI-REWARD-HACKING INVARIANT')}</span>
            </div>
            <div style={{ overflowX: 'auto', padding: '4px 0' }}>
              <LatexEquation
                latex="S_{15} = B \cdot A(T_{\text{dead}}) \cdot M_{\text{combo}} \cdot M_{\text{sys}} - 400 \cdot \max(0, T_{\text{dead}} - 5)^2"
                displayMode={false}
              />
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
              {t(
                '實證成效：Epoch 08/09 落水與被捕立即跌成負分 (-18.8 / -920.5) 觸發熱修補，Epoch 12 撞牆廢片首次降至 0.0 秒！',
                'Verified impact: Epochs 08/09 water & arrest collapsed to negative scores (-18.8 / -920.5) forcing live patches; Epoch 12 hit 0.0s dead-wall marathons!'
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="widget-footer">
        <span>{t('來源：SWARM_OBJECTIVE_FUNCTION.md + V34_NEXT_GEN_TRAINING_DATA_BLUEPRINT.md', 'Source: SWARM_OBJECTIVE_FUNCTION.md + V34_NEXT_GEN_TRAINING_DATA_BLUEPRINT.md')}</span>
        <span>{t('點擊上方 6 個飛輪步驟展開工程細節', 'Click any flywheel step above for implementation details')}</span>
      </div>
    </div>
  );
};
