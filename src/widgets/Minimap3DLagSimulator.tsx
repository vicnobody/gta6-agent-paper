import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Compass, ShieldCheck, AlertTriangle, Layers, Activity } from 'lucide-react';
import { useApp } from '../utils/i18n';

interface Props {
  titleOverride?: string;
  subtitleOverride?: string;
}

export const Minimap3DLagSimulator: React.FC<Props> = ({ titleOverride, subtitleOverride }) => {
  const { t } = useApp();
  const [fusedMode, setFusedMode] = useState<boolean>(false);
  // Two complementary verified traps from docs/MINIMAP_3D_SYNC_REPORT.md:
  // 1) Spatial Lookahead Lead (0.40s median / 1.97s mean / 5.77s P90, 35-60 m ahead) -> 57.24% premature wall-steer risk!
  const [lookaheadSec, setLookaheadSec] = useState<number>(1.97);
  // 2) Transient Radar Spring-Damper Rotational Lag (+243.2 ms vs +88 ms 3D = +155 ms extra during rapid steering; steady-state -8.2 ms ≈ 0 ms) -> forbids kd derivative on minimap!
  const [radarDamperMs, setRadarDamperMs] = useState<number>(243);
  const [playing, setPlaying] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0.36); // 0..1 corner approach & turn

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 1 ? 0 : prev + 0.015));
    }, 55);
    return () => window.clearInterval(timer);
  }, [playing]);

  // Trap B: Transient rotational damping lag relative to +88.0 ms 3D viewport roundtrip
  // Verified docs/MINIMAP_3D_SYNC_REPORT.md: DualSense->3D +88.0 ms (r=0.931), DualSense->Minimap +243.2 ms (r=0.586),
  // 3D->Minimap transient median +235.6 ms, converging to steady-state -8.2 ms (~0 ms, r=0.670) -> forbids kd on minimapNavSteer!
  const transientLagMs = Math.max(0, radarDamperMs - 88);
  const damperTrailFrac = transientLagMs / 950;
  const radarHeadingProgress = Math.max(0, progress - damperTrailFrac);

  // Trap A: Spatial lookahead lead (0.40s med / 1.97s mean / 5.77s P90, 35-60 m ahead)
  // Empirical prematureSidewalkWallSteerRiskRatio = 0.5724 (57.24%) when turning before 3D side street opens!
  const lookaheadMeters = Math.round(24 + (lookaheadSec / 5.77) * 36);
  const isDefaultLookahead = Math.abs(lookaheadSec - 1.97) < 0.06;
  const naivePrematureRiskPct = isDefaultLookahead
    ? 57.24
    : Math.min(62.0, Math.max(8.0, 8.0 + Math.min(1, lookaheadSec / 1.97) * 49.24));

  // Real verified minimap3dSyncScore regimes & dynamic nav weight attenuation:
  // wNav_eff = 0.42 * (0.25 + 0.75 * F_nav)
  const sideStreetOpen3D = progress >= 0.46;
  const isTurnPreloadPhase = progress >= Math.max(0.16, 0.46 - Math.min(0.28, lookaheadSec * 0.11)) && !sideStreetOpen3D;
  const fNav = !fusedMode ? 1.0 : isTurnPreloadPhase ? 0.0 : sideStreetOpen3D ? 0.92 : 0.74;
  const wNavEff = 0.42 * (0.25 + 0.75 * fNav);
  const activeSyncRegime: 'IN_SYNC' | 'TURN_PRELOAD' | 'DESYNC' = isTurnPreloadPhase
    ? fusedMode
      ? 'TURN_PRELOAD'
      : 'DESYNC'
    : 'IN_SYNC';
  const activeSyncScore =
    activeSyncRegime === 'IN_SYNC' ? 0.735 : activeSyncRegime === 'TURN_PRELOAD' ? 0.362 : 0.0;

  // Ideal 90-degree city intersection path on 360x190 top-down canvas:
  // Approaches straight north along x=118 (y: 190 -> 66), then turns east into side street at y=54 (x: 118 -> 345)
  // Inside corner building wall occupies x >= 156, y >= 82!
  const getIdealPoint = (p: number) => {
    if (p < 0.48) {
      const u = p / 0.48;
      return { x: 118, y: 188 - u * 102, angle: -90 };
    }
    if (p < 0.68) {
      const u = (p - 0.48) / 0.2;
      const rad = -Math.PI + u * (Math.PI / 2);
      return {
        x: 158 + Math.cos(rad) * 40,
        y: 86 + Math.sin(rad) * 40,
        angle: -90 + u * 90,
      };
    }
    const u = (p - 0.68) / 0.32;
    return { x: 158 + u * 182, y: 46, angle: 0 };
  };

  // Under Naive Minimap mode:
  // Because spatial lookahead (0.40s-5.77s, 35-60 m) bends RIGHT *before* the 3D side street opens (p < 0.48),
  // naive minimap steers right TOO EARLY right into the inside corner building wall (x=156, y=105..145)!
  const prematureTurnStart = Math.max(0.16, 0.46 - Math.min(0.28, lookaheadSec * 0.11));
  const cuttingWallEarly = !fusedMode && lookaheadSec >= 0.4 && progress >= prematureTurnStart && progress <= 0.68;

  const getActualCarPos = () => {
    if (fusedMode || lookaheadSec < 0.35) return getIdealPoint(progress);
    if (progress < prematureTurnStart) return getIdealPoint(progress);
    // Early cut toward right-side building facade before intersection opens!
    const u = Math.min(1, (progress - prematureTurnStart) / 0.22);
    const startPt = getIdealPoint(prematureTurnStart);
    return {
      x: Math.min(156, startPt.x + u * 42),
      y: Math.max(92, startPt.y - u * 18),
      angle: -90 + u * 62,
    };
  };

  const actualCar = getActualCarPos();
  const radarGhost = getIdealPoint(radarHeadingProgress);
  const hitBuildingCorner = !fusedMode && lookaheadSec >= 0.4 && actualCar.x >= 146 && actualCar.y >= 88;

  return (
    <div className="widget-frame" id="widget-minimap-3d-lag-sim" data-testid="minimap-3d-lag-sim">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Compass size={13} />
            <span>
              {t(
                '互動實驗 · STAGE 3 小地圖「空間過早預視」vs「雷達旋轉阻尼延遲」雙陷阱精準分離',
                'INTERACTIVE LAB · STAGE 3 MINIMAP DUAL TRAPS: SPATIAL LOOKAHEAD LEAD vs. TRANSIENT RADAR DAMPING LAG'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '為何單靠小地圖既會「太早切牆 (57.24%)」又「不可取微分 (+155 ms 暫態滯後)」？',
                'Two Complementary Minimap Traps: 57.24% Premature Wall-Cut (Too Early) + 155 ms Transient Rotational Lag (Too Slow)'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '精確物理拆解（docs/MINIMAP_3D_SYNC_REPORT.md）：① 空間預視提前 0.40s 中位 / 1.97s 均值 / 5.77s P90（35–60 m）在 3D 側街尚未打開前就命令切彎，造成實測 57.24% 提早切牆風險；② 暫態旋轉阻尼使 DualSense→Minimap 延遲達 +243.2 ms (r=0.586)、3D→Minimap 中位 +235.6 ms（相對 DualSense→3D +88.0 ms r=0.931，穩態收斂至 −8.2 ms≈0 ms r=0.670），嚴禁對 minimapNavSteer 取 kd 微分！',
                'Exact dual causal separation (docs/MINIMAP_3D_SYNC_REPORT.md): (1) Spatial Lookahead Lead (0.40s med / 1.97s mean / 5.77s P90, 35-60 m ahead) triggers turns before the 3D side street opens, driving the verified 57.24% premature wall-steer risk; (2) Transient Radar Damping Lag hits +243.2 ms DualSense->Minimap (r=0.586) / +235.6 ms 3D->Minimap median vs +88.0 ms DualSense->3D (r=0.931), converging to -8.2 ms (~0 ms, r=0.670) steady-state—forbidding derivative kd on minimapNavSteer!'
              )}
          </p>
        </div>

        <div className="pill-tabs">
          <button
            type="button"
            data-testid="minimap-naive-btn"
            className={`pill-tab ${!fusedMode ? 'active' : ''}`}
            onClick={() => setFusedMode(false)}
          >
            <AlertTriangle size={13} />
            {t('僅看小地圖 (Naive)', 'Naive Minimap Only')}
          </button>
          <button
            type="button"
            data-testid="minimap-fused-btn"
            className={`pill-tab ${fusedMode ? 'active' : ''}`}
            onClick={() => setFusedMode(true)}
          >
            <ShieldCheck size={13} />
            {t('3D 走廊 + 小地圖融合 (Fused)', '3D Corridor + Minimap Fused')}
          </button>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Dual Causal Trap Callout Strip */}
        <div className="pipeline-two-col">
          <div style={{ padding: '10px 13px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-crimson-soft)', borderLeft: '3.5px solid var(--accent-crimson)', fontSize: '0.78rem', lineHeight: 1.48 }}>
            <strong style={{ color: 'var(--accent-crimson)', display: 'block', marginBottom: 2 }}>
              {t('陷阱 A · 空間預視太早（Lookahead Lead 0.40–5.77 s · 35–60 m）→ 57.24% 提早撞牆！', 'Trap A · Spatial Lookahead Too Early (0.40–5.77 s · 35–60 m) -> 57.24% Premature Wall-Cut!')}
            </strong>
            {t(
              '小地圖俯瞰車前 35–60 m，在 3D 側向巷口尚未打開（D_eff·R_side < 0.30）前就提前要求大角度轉向；盲從會直接切進騎樓牆面或護欄！',
              'The minimap previews 35–60 m ahead and demands a sharp turn before the 3D side street opens (D_eff·R_side < 0.30 on 57.24% of turn frames), cutting straight into storefront walls!'
            )}
          </div>
          <div style={{ padding: '10px 13px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-amber-soft)', borderLeft: '3.5px solid var(--accent-amber)', fontSize: '0.78rem', lineHeight: 1.48 }}>
            <strong style={{ color: 'var(--accent-amber)', display: 'block', marginBottom: 2 }}>
              {t('陷阱 B · 旋轉阻尼太慢（3D→Minimap +235.6 ms / 峰值 +243.2 ms vs +88.0 ms）→ 嚴禁對 minimapNavSteer 取 kd！', 'Trap B · Transient Radar Damper (+235.6 ms 3D->Minimap / +243.2 ms Peak vs +88.0 ms) -> Forbids Minimap kd!')}
            </strong>
            {t(
              '穩態連續過彎時小地圖與 3D 幾近同幀（−8.2 ms ≈ 0 ms, r=0.670），但急打方向盤暫態帶 +155 ms 彈簧阻尼（r=0.586）— 高頻微調與阻尼必須 100% 交給 3D 走廊！',
              'Steady cornering syncs at -8.2 ms ≈ 0 ms (r=0.670), but rapid steering/camera swings trigger +155 ms spring-damper lag (+235.6 ms 3D->Minimap median, r=0.586)—so high-frequency damping must come 100% from 3D corridor probes!'
            )}
          </div>
        </div>

        {/* Verified Empirical minimap3dSyncScore & Dynamic wNav_eff Strip */}
        <div
          data-testid="minimap-sync-metrics"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px 12px',
            padding: '9px 13px',
            borderRadius: 'var(--radius-sm)',
            background: 'color-mix(in srgb, var(--accent-primary) 5%, var(--bg-elevated))',
            border: '1px solid var(--accent-primary-border)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.7rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>minimap3dSyncScore:</span>
            <span className={`mono-badge ${activeSyncRegime === 'IN_SYNC' ? 'emerald' : 'muted'}`} style={{ fontSize: '0.67rem' }}>
              IN_SYNC = 0.735
            </span>
            <span className={`mono-badge ${activeSyncRegime === 'TURN_PRELOAD' ? 'amber' : 'muted'}`} style={{ fontSize: '0.67rem' }}>
              TURN_PRELOAD = 0.362
            </span>
            <span className={`mono-badge ${activeSyncRegime === 'DESYNC' ? 'crimson' : 'muted'}`} style={{ fontSize: '0.67rem' }}>
              DESYNC = 0.000
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
              wNav_eff = 0.42 × (0.25 + 0.75 × F_nav) = {wNavEff.toFixed(3)}
            </span>
            <span style={{ color: 'var(--ink-muted)' }}>
              ({t('F_nav =', 'F_nav =')} {fNav.toFixed(2)} · {activeSyncRegime} {activeSyncScore.toFixed(3)})
            </span>
          </div>
        </div>

        {/* Interactive Dual-Parameter Controls & Telemetry Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '11px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <button type="button" className="pill-tab active" onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause size={13} /> : <Play size={13} />}
              {playing ? t('暫停模擬', 'Pause') : t('▶ 模擬路口入彎', '▶ Play Intersection')}
            </button>
            <button
              type="button"
              className="pill-tab"
              onClick={() => {
                setProgress(0);
                setPlaying(true);
              }}
              title={t('重播路口入彎', 'Replay corner approach')}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <div style={{ flex: '1 1 210px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
              <span>{t('陷阱 A · 空間預視提前量', 'Trap A · Spatial Lead')}</span>
              <strong style={{ color: 'var(--accent-crimson)' }}>{lookaheadSec.toFixed(2)}s (~{lookaheadMeters}m)</strong>
            </div>
            <input
              type="range"
              data-testid="minimap-lead-slider"
              className="distill-slider"
              min={0}
              max={5.77}
              step={0.15}
              value={lookaheadSec}
              aria-label={t('小地圖空間預視提前秒數', 'Minimap spatial lookahead lead in seconds')}
              onChange={(e) => setLookaheadSec(Number(e.target.value))}
            />
          </div>

          <div style={{ flex: '1 1 210px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
              <span>{t('陷阱 B · 暫態旋轉阻尼', 'Trap B · Transient Damper')}</span>
              <strong style={{ color: 'var(--accent-amber)' }}>+{radarDamperMs}ms (Δ+{transientLagMs}ms)</strong>
            </div>
            <input
              type="range"
              data-testid="minimap-lag-slider"
              className="distill-slider"
              min={88}
              max={243}
              step={5}
              value={radarDamperMs}
              aria-label={t('小地圖暫態旋轉阻尼延遲毫秒數', 'Transient radar rotational damping lag in milliseconds')}
              onChange={(e) => setRadarDamperMs(Number(e.target.value))}
            />
          </div>

          <div
            data-testid="minimap-risk-readout"
            className={`mono-badge ${fusedMode ? 'emerald' : naivePrematureRiskPct > 30 ? 'crimson' : 'amber'}`}
            style={{ fontSize: '0.74rem', fontWeight: 800, padding: '5px 11px' }}
          >
            {fusedMode
              ? t(
                  `融合降權 wNav_eff = ${wNavEff.toFixed(3)} (${activeSyncRegime} ${activeSyncScore.toFixed(3)}) ✅`,
                  `Fused wNav_eff = ${wNavEff.toFixed(3)} (${activeSyncRegime} ${activeSyncScore.toFixed(3)}) ✅`
                )
              : isDefaultLookahead
              ? t('實測提早切牆風險: 57.24% 💥', 'Verified Early Wall-Cut Risk: 57.24% 💥')
              : t(
                  `模擬示意值 · 切牆風險: ${naivePrematureRiskPct.toFixed(1)}% ${naivePrematureRiskPct > 30 ? '💥' : '⚠️'}`,
                  `Simulated Illustrative Risk: ${naivePrematureRiskPct.toFixed(1)}% ${naivePrematureRiskPct > 30 ? '💥' : '⚠️'}`
                )}
          </div>
        </div>

        {/* Dual Synchronized Live SVG Panels: Left 3D View (+88ms Truth) vs Right Top-Down Minimap (Early Lookahead + Transient Rotation Lag) */}
        <div className="pipeline-two-col">
          {/* LEFT: 3D FRONT ROAD VIEW (+88ms REAL-TIME CORRIDOR) */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: '#0d1422', border: `1.5px solid ${hitBuildingCorner ? '#e11d48' : 'rgba(56,189,248,0.4)'}`, color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', flexWrap: 'wrap' }}>
              <span style={{ color: '#7dd3fc', fontWeight: 700 }}>
                🎥 {t('3D 實景視野 (+88 ms 往返 · 即時路口真相)', '3D VIEWPORT (+88 ms ROUNDTRIP · REAL OPENING)')}
              </span>
              <span style={{ color: sideStreetOpen3D ? '#34d399' : '#fbbf24', fontWeight: 700 }}>
                {sideStreetOpen3D ? t('右側街口已打開 (R_side ≥ 0.42)', 'Side Street OPEN (R_side ≥ 0.42)') : t('右側仍是騎樓牆面 (R_side < 0.30!)', 'Right Side Still WALL (R_side < 0.30!)')}
              </span>
            </div>

            <svg viewBox="0 0 360 190" width="100%" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 7, background: '#131d2f' }}>
              {/* Horizon Sky */}
              <rect x="0" y="0" width="360" height="62" fill="#1e293b" />
              {/* Straight Main Road */}
              <polygon points="58,190 144,62 216,62 302,190" fill="#273244" />
              {/* Center Dashed Line */}
              <line x1="180" y1="190" x2="180" y2="66" stroke="#facc15" strokeWidth="2.5" strokeDasharray="10 8" />

              {/* Right-Side Storefront Building Wall (blocks turn until sideStreetOpen3D!) */}
              <polygon
                points={sideStreetOpen3D ? '286,190 232,94 360,94 360,190' : '242,190 202,68 360,68 360,190'}
                fill={hitBuildingCorner ? '#9f1239' : '#475569'}
                stroke={hitBuildingCorner ? '#fda4af' : '#94a3b8'}
                strokeWidth="2"
              />
              <text x="304" y="138" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {t('右側騎樓牆面', 'RIGHT WALL')}
              </text>

              {/* Side Street Opening Appears Only Once Close Enough */}
              {sideStreetOpen3D && (
                <g>
                  <polygon points="216,62 360,62 360,94 232,94" fill="#334155" />
                  <path d="M 180 154 Q 192 92 318 78" fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
                  <polygon points="318,78 304,72 307,86" fill="#34d399" />
                </g>
              )}

              {/* Fused Mode Wait-Straight Corridor Arrow before intersection opens */}
              {fusedMode && !sideStreetOpen3D && (
                <g>
                  <line x1="180" y1="166" x2="180" y2="82" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
                  <polygon points="180,76 172,90 188,90" fill="#34d399" />
                  <text x="180" y="114" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('TURN_PRELOAD：先直行等路口開！', 'TURN_PRELOAD: Hold Straight!')}
                  </text>
                </g>
              )}

              {/* Naive Mode Premature Right-Turn Arrow Into Wall */}
              {!fusedMode && cuttingWallEarly && !sideStreetOpen3D && (
                <g>
                  <path d="M 180 166 Q 214 148 258 134" fill="none" stroke="#fb7185" strokeWidth="4" strokeDasharray="6 4" />
                  <text x="180" y="108" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    ⚠ {t('小地圖預視過早→直接右切騎樓牆！', 'Minimap Lead -> Cuts Right Into Wall!')}
                  </text>
                </g>
              )}

              {/* Ego Hood */}
              <g transform={`translate(${!fusedMode && cuttingWallEarly ? 236 : fusedMode && sideStreetOpen3D ? 212 : 180}, 168) rotate(${!fusedMode && cuttingWallEarly ? 32 : fusedMode && sideStreetOpen3D ? 22 : 0})`}>
                <rect x="-25" y="-11" width="50" height="22" rx="6" fill={fusedMode ? '#10b981' : hitBuildingCorner ? '#e11d48' : '#38bdf8'} stroke="#ffffff" strokeWidth="1.5" />
                <text x="0" y="4" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono, monospace">EGO</text>
              </g>

              {hitBuildingCorner && (
                <g transform="translate(180, 44)">
                  <rect x="-112" y="-15" width="224" height="28" rx="6" fill="rgba(190,18,60,0.95)" stroke="#fecdd3" strokeWidth="1.5" />
                  <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    💥 {t('提早右切撞上騎樓轉角！', 'PREMATURE WALL-CUT IMPACT!')}
                  </text>
                </g>
              )}
            </svg>

            <div style={{ fontSize: '0.75rem', color: '#94a3b8', lineHeight: 1.46 }}>
              {fusedMode
                ? t('3D 融合控制（TURN_PRELOAD 態）：偵測到 R_side < 0.30 時主動將 wNav 壓低至 ~0.11 保持直行，直到 3D 側街打開瞬間平滑切入！', 'Fused TURN_PRELOAD regime: damps wNav down to ~0.11 while 3D R_side < 0.30, holding straight until the real side street opens!')
                : t('只靠小地圖：小地圖提前 0.40–5.77 s 顯示右彎，未檢查 3D 側向牆面就提早切入人行道（57.24% 風險來源）！', 'Naive minimap: turns immediately on the 35–60 m lookahead bend while 3D side bins are still solid storefront walls (the 57.24% risk)!')}
            </div>
          </div>

          {/* RIGHT: TOP-DOWN INTERSECTION — SPATIAL LEAD vs TRANSIENT ROTATIONAL DAMPER LAG */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: '#0d1422', border: '1.5px solid rgba(245,158,11,0.42)', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', flexWrap: 'wrap' }}>
              <span style={{ color: '#fcd34d', fontWeight: 700 }}>
                🗺️ {t(`俯視圖：35–60m 空間預視 vs. +${transientLagMs}ms 暫態阻尼`, `TOP-DOWN: 35–60m SPATIAL LEAD vs. +${transientLagMs}ms DAMPER LAG`)}
              </span>
              <span style={{ color: '#cbd5e1' }}>
                <Layers size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                {t('穩態 ≈ 0 ms · 急轉 +155 ms', 'Steady ≈ 0 ms · Swing +155 ms')}
              </span>
            </div>

            <svg viewBox="0 0 360 190" width="100%" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 7, background: '#111827' }}>
              {/* City Block Walls */}
              <rect x="0" y="0" width="88" height="190" fill="#1f2937" />
              <rect x="88" y="0" width="272" height="18" fill="#374151" />
              {/* Inside-Corner Building Block (What Naive Early Turn Clips!) */}
              <rect x="150" y="78" width="210" height="112" fill={hitBuildingCorner ? '#4c0519' : '#1f2937'} stroke={hitBuildingCorner ? '#fb7185' : '#475569'} strokeWidth="1.5" />

              {/* L-Shaped Road Corridor */}
              <path d="M 118 190 L 118 48 L 352 48" fill="none" stroke="#334155" strokeWidth="54" strokeLinejoin="round" />
              {/* Cyan/Magenta GPS Route */}
              <path d="M 118 190 L 118 48 L 342 48" fill="none" stroke="#22d3ee" strokeWidth="3.5" strokeDasharray="8 6" opacity="0.85" />

              {/* Spatial Lookahead Cone (35-60 m ahead) */}
              <line x1={actualCar.x} y1={actualCar.y} x2="210" y2="48" stroke="#f43f5e" strokeWidth="1.6" strokeDasharray="4 3" opacity="0.7" />
              <circle cx="210" cy="48" r="5" fill="#f43f5e" />

              {/* Transient Rotational Damper Trail Ghost (+243.2ms vs +88ms) */}
              <g transform={`translate(${radarGhost.x}, ${radarGhost.y})`}>
                <circle r="10" fill="rgba(245,158,11,0.18)" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="3 2" />
                <circle r="3.5" fill="#fbbf24" />
              </g>

              {/* Real Car Physical Position (+88ms Truth) */}
              <g transform={`translate(${actualCar.x}, ${actualCar.y}) rotate(${actualCar.angle})`}>
                <rect x="-12" y="-6.5" width="24" height="13" rx="4" fill={hitBuildingCorner ? '#e11d48' : '#38bdf8'} stroke="#ffffff" strokeWidth="1.6" />
              </g>

              {/* Legend Box inside Building Block */}
              <g transform="translate(160, 90)">
                <circle cx="7" cy="9" r="4.5" fill="#38bdf8" stroke="#fff" strokeWidth="1" />
                <text x="17" y="13" fill="#e0f2fe" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {t('3D 實車位置 (+88 ms 往返)', 'Real Car (+88 ms roundtrip)')}
                </text>
                <circle cx="7" cy="27" r="4.5" fill="#f43f5e" />
                <text x="17" y="31" fill="#fecdd3" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {t(`小地圖前瞻點 (${lookaheadMeters}m · 過早!)`, `Lookahead (${lookaheadMeters}m · Too Early!)`)}
                </text>
                <circle cx="7" cy="45" r="4.5" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1.4" />
                <text x="17" y="49" fill="#fde68a" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {t(`雷達旋轉阻尼 (+${transientLagMs} ms 暫態)`, `Radar Damper (+${transientLagMs} ms swing)`)}
                </text>
                <text x="2" y="72" fill={fusedMode ? '#6ee7b7' : '#fda4af'} fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {fusedMode
                    ? t('✓ 3D 驗開口 + 禁小地圖 kd 微分', '✓ 3D Gates Opening + Zero Minimap kd')
                    : t('⚠ 過早右切撞內角牆 (57.24%)!', '⚠ Early Cut Hits Inside Wall (57.24%)!')}
                </text>
              </g>
            </svg>

            <div style={{ fontSize: '0.75rem', color: '#94a3b8', lineHeight: 1.46 }}>
              <Activity size={11} style={{ verticalAlign: '-1px', marginRight: 4, color: '#fbbf24' }} />
              {t(
                '控制律解耦：小地圖只做低頻宏觀路標偏置（絕不取 kd 微分），高頻避障阻尼與路口開口判定 100% 由 3D corridorDepth9 × corridorRoad9 主導！',
                'Clean Control Decoupling: minimap supplies low-frequency macro turn bias only (strictly zero kd derivative); 3D corridorDepth9 × corridorRoad9 owns fast damping and turn-opening gating!'
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '實證來源：docs/MINIMAP_3D_SYNC_REPORT.md（3D +88.0ms r=0.931 · Minimap 暫態 +243.2ms r=0.586 / 3D→Minimap +235.6ms / 穩態 −8.2ms r=0.670 · 空間預視 0.40/1.97/5.77s → 57.24% · 滑桿變化為模擬示意值）',
            'Source: docs/MINIMAP_3D_SYNC_REPORT.md (3D +88.0ms r=0.931 · Minimap +243.2ms r=0.586 / 3D->Minimap +235.6ms / steady -8.2ms r=0.670 · spatial lead 0.40/1.97/5.77s -> 57.24% · slider sweep is Simulated Illustrative)'
          )}
        </span>
        <span>{t('分別拖動空間預視與暫態阻尼滑桿驗證雙陷阱', 'Drag both spatial-lead and damper-lag sliders to verify both traps')}</span>
      </div>
    </div>
  );
};
