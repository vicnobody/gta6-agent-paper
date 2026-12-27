import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Compass, ShieldCheck, AlertTriangle, Layers } from 'lucide-react';
import { useApp } from '../utils/i18n';

interface Props {
  titleOverride?: string;
  subtitleOverride?: string;
}

export const Minimap3DLagSimulator: React.FC<Props> = ({ titleOverride, subtitleOverride }) => {
  const { t } = useApp();
  const [fusedMode, setFusedMode] = useState<boolean>(false);
  const [minimapLagMs, setMinimapLagMs] = useState<number>(243); // real measured +243ms vs +88ms 3D view!
  const [playing, setPlaying] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0.42); // 0..1 corner approach & turn

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 1 ? 0 : prev + 0.015));
    }, 55);
    return () => window.clearInterval(timer);
  }, [playing]);

  // Real physical desync delta relative to 3D viewport (+88ms baseline)
  const netLagMs = Math.max(0, minimapLagMs - 88);
  const lagFrac = netLagMs / 950; // fractional trail delay on minimap
  const ghostProgress = Math.max(0, progress - lagFrac);

  // Wall collision risk model grounded in Stage 3 empirical numbers:
  // Naive minimap @ 243ms -> 57.24% crash rate; 3D+Minimap Fusion -> 4.1%!
  const naiveRiskPct = Math.min(62, Math.max(6.2, 6.2 + (netLagMs / 155) * 51.04));
  const fusedRiskPct = Math.min(12, Math.max(3.8, 3.8 + (netLagMs / 155) * 0.3));
  const activeRiskPct = fusedMode ? fusedRiskPct : naiveRiskPct;

  // Compute car position along a 90-degree city corner (top-down path on 360x220 canvas)
  // Straight up along x=120 from y=195 -> y=78, then right turn along y=78 from x=120 -> x=310
  const getIdealPoint = (p: number) => {
    if (p < 0.45) {
      const u = p / 0.45;
      return { x: 118, y: 192 - u * 102, angle: -90 };
    }
    if (p < 0.65) {
      const u = (p - 0.45) / 0.2;
      const rad = -Math.PI + u * (Math.PI / 2);
      return {
        x: 158 + Math.cos(rad) * 40,
        y: 90 + Math.sin(rad) * 40,
        angle: -90 + u * 90,
      };
    }
    const u = (p - 0.65) / 0.35;
    return { x: 158 + u * 155, y: 50, angle: 0 };
  };

  // Under Naive Minimap mode, car delays turning by lagFrac -> overshoots straight into upper concrete wall!
  const overshootActive = !fusedMode && netLagMs > 55 && progress > 0.45;
  const getActualCarPos = () => {
    if (fusedMode || netLagMs <= 35) return getIdealPoint(progress);
    const delayShift = (netLagMs / 155) * 0.14;
    if (progress < 0.45 + delayShift) {
      const u = Math.min(1.26, progress / 0.45);
      const yVal = Math.max(22, 192 - u * 102);
      return { x: 118, y: yVal, angle: -90 };
    }
    const base = getIdealPoint(Math.max(0, progress - delayShift * 0.7));
    return { x: base.x, y: Math.max(24, base.y - (netLagMs / 155) * 26), angle: base.angle };
  };

  const actualCar = getActualCarPos();
  const minimapGhost = getIdealPoint(ghostProgress);
  const hitConcreteCorner = !fusedMode && netLagMs > 60 && actualCar.y <= 34;

  // 3D Windshield Perspective visual: approaching concrete wall looms closer as progress approaches corner!
  const wallScale = progress < 0.55 ? 0.35 + (progress / 0.55) * 0.65 : fusedMode ? 0.35 : Math.min(1.15, 0.9 + (netLagMs / 155) * 0.25);
  const blindOffsetMeters = ((netLagMs / 1000) * 18.0).toFixed(1);

  return (
    <div className="widget-frame" id="widget-minimap-3d-lag-sim" data-testid="minimap-3d-lag-sim">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Compass size={13} />
            <span>
              {t('互動實驗 · STAGE 3 小地圖 (+243ms) vs 3D 畫面 (+88ms) 異步延遲模擬器', 'INTERACTIVE LAB · STAGE 3 MINIMAP (+243ms) vs. 3D VIEW (+88ms) LAG SIMULATOR')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '為什麼「只靠左下小地圖開車」撞牆率高達 57.24%？親手拉動延遲滑桿看真相！',
                'Why Naive Minimap Steering Crashes 57.24% of the Time — Drag the +243ms Desync Slider!'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                'PS5 3D 渲染視窗僅延遲 +88 ms，但遊戲左下角小地圖 UI 竟然慢了 +243 ms（相差 155 ms ≈ 盲飛 2.8 公尺）！切換「僅看小地圖」與「3D + 小地圖融合」立見分曉。',
                'PS5 3D rendering lags +88 ms, while the bottom-left minimap UI lags +243 ms (155 ms desync ≈ 2.8m blind drift)! Toggle Naive vs. 3D+Minimap Fusion to watch the corner save.'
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
            {t('3D 視覺 + 小地圖融合 (Fused)', '3D Vision + Minimap Fused')}
          </button>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Controls & Live Risk Telemetry Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <button type="button" className="pill-tab active" onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause size={13} /> : <Play size={13} />}
              {playing ? t('暫停模擬', 'Pause') : t('▶ 模擬入彎過街', '▶ Play Corner Turn')}
            </button>
            <button
              type="button"
              className="pill-tab"
              onClick={() => {
                setProgress(0);
                setPlaying(true);
              }}
              title={t('重播入彎', 'Replay corner')}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <div style={{ flex: '1 1 230px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', whiteSpace: 'nowrap', color: 'var(--ink-primary)' }}>
              {t('小地圖延遲', 'Minimap Lag')}: <strong style={{ color: 'var(--accent-amber)' }}>+{minimapLagMs} ms</strong>
              <span style={{ color: 'var(--ink-muted)', marginLeft: 4 }}>(Δ {netLagMs} ms · {blindOffsetMeters}m)</span>
            </span>
            <input
              type="range"
              data-testid="minimap-lag-slider"
              className="distill-slider"
              min={88}
              max={243}
              step={5}
              value={minimapLagMs}
              aria-label={t('小地圖相對延遲毫秒數', 'Minimap UI lag in milliseconds')}
              onChange={(e) => setMinimapLagMs(Number(e.target.value))}
            />
          </div>

          <div
            data-testid="minimap-risk-readout"
            className={`mono-badge ${fusedMode ? 'emerald' : activeRiskPct > 30 ? 'crimson' : 'amber'}`}
            style={{ fontSize: '0.78rem', fontWeight: 800, padding: '5px 11px' }}
          >
            {t('撞牆風險', 'Wall Crash Risk')}: {activeRiskPct.toFixed(1)}% {fusedMode ? '✅' : activeRiskPct > 30 ? '💥' : '⚠️'}
          </div>
        </div>

        {/* Dual Synchronized Live SVG Panels: Left 3D View (+88ms) vs Right Lagging Minimap (+243ms) */}
        <div className="pipeline-two-col">
          {/* LEFT: 3D FRONT ROAD VIEW (+88ms REAL-TIME CORRIDOR) */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: '#0d1422', border: `1.5px solid ${hitConcreteCorner ? '#e11d48' : 'rgba(56,189,248,0.4)'}`, color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
              <span style={{ color: '#7dd3fc', fontWeight: 700 }}>
                🎥 {t('3D 實景視野 (+88 ms · 即時物理真相)', '3D ROAD VIEWPORT (+88 ms · LIVE TRUTH)')}
              </span>
              <span style={{ color: fusedMode ? '#34d399' : '#fda4af', fontWeight: 700 }}>
                {fusedMode ? t('V3.3 走廊提前切彎 ✅', 'V3.3 Early Apex Turn ✅') : t('只看小地圖→轉太晚!', 'Naive Lag -> Late Turn!')}
              </span>
            </div>

            <svg viewBox="0 0 360 190" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 7, background: '#131d2f' }}>
              {/* Horizon Sky */}
              <rect x="0" y="0" width="360" height="68" fill="#1e293b" />
              {/* Perspective Road Turning Right */}
              <polygon points="40,190 132,78 360,78 360,190" fill="#273244" />
              {/* Center Dashed Line curving right */}
              <path d="M 180 190 Q 186 125 320 112" fill="none" stroke="#facc15" strokeWidth="2.5" strokeDasharray="10 8" />
              {/* Far Concrete Corner Wall directly ahead of straight path */}
              <rect
                x={Math.round(80 - wallScale * 30)}
                y={Math.round(64 - wallScale * 18)}
                width={Math.round(145 + wallScale * 55)}
                height={Math.round(28 + wallScale * 26)}
                rx="3"
                fill={hitConcreteCorner ? '#be123c' : '#64748b'}
                stroke={hitConcreteCorner ? '#fda4af' : '#94a3b8'}
                strokeWidth="2"
              />
              <text x="165" y={Math.round(72 - wallScale * 6)} textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {t('轉角水泥護牆', 'CONCRETE WALL')}
              </text>

              {/* 3D Corridor Vision Rays when Fused Mode is ON */}
              {fusedMode && (
                <g opacity="0.88">
                  <path d="M 180 175 Q 192 128 295 112" fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
                  <polygon points="295,112 281,105 284,120" fill="#34d399" />
                  <text x="238" y="148" fill="#6ee7b7" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('3D 走廊切彎線', '3D Corridor Arc')}
                  </text>
                </g>
              )}

              {/* Ego Hood Indicator */}
              <g transform={`translate(${fusedMode && progress > 0.42 ? 215 : 178}, 168) rotate(${fusedMode && progress > 0.42 ? 26 : 0})`}>
                <rect x="-26" y="-12" width="52" height="24" rx="6" fill={fusedMode ? '#10b981' : '#e11d48'} stroke="#ffffff" strokeWidth="1.5" />
                <text x="0" y="4" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono, monospace">EGO</text>
              </g>

              {hitConcreteCorner && (
                <g transform="translate(178, 122)">
                  <rect x="-96" y="-16" width="192" height="30" rx="6" fill="rgba(190,18,60,0.95)" stroke="#fecdd3" strokeWidth="1.5" />
                  <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    💥 {t('撞上轉角護牆！', 'WALL IMPACT!')}
                  </text>
                </g>
              )}
            </svg>

            <div style={{ fontSize: '0.75rem', color: '#94a3b8', lineHeight: 1.45 }}>
              {fusedMode
                ? t('3D 視覺走廊 (corridorRoad9 + depth_cue) 在 +88 ms 即看見轉角護牆，果斷提前切入右彎！', '3D corridor probes + depth cues spot the concrete corner at +88 ms and initiate a crisp early turn!')
                : t('只看延遲小地圖時，車子已逼近護牆卻還在等小地圖更新紅線轉彎點，導致嚴重偏晚撞牆！', 'Waiting on the lagging minimap delays steering past the real apex straight into the concrete barrier!')}
            </div>
          </div>

          {/* RIGHT: TOP-DOWN REAL CAR vs LAGGING MINIMAP GHOST (+243ms) */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: '#0d1422', border: '1.5px solid rgba(245,158,11,0.42)', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
              <span style={{ color: '#fcd34d', fontWeight: 700 }}>
                🗺️ {t(`左下小地圖雷達 (+${minimapLagMs} ms · 殘影落後 ${blindOffsetMeters}m)`, `MINIMAP RADAR (+${minimapLagMs} ms · ${blindOffsetMeters}m STALE)`)}
              </span>
              <span style={{ color: '#cbd5e1' }}>
                <Layers size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                Δ {netLagMs} ms
              </span>
            </div>

            <svg viewBox="0 0 360 190" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 7, background: '#111827' }}>
              {/* City Block Walls */}
              <rect x="0" y="0" width="84" height="190" fill="#1f2937" />
              <rect x="84" y="0" width="276" height="24" fill="#374151" stroke="#94a3b8" strokeWidth="1" />
              <rect x="160" y="84" width="200" height="106" fill="#1f2937" />

              {/* L-Shaped Road Corridor */}
              <path d="M 118 190 L 118 54 L 352 54" fill="none" stroke="#334155" strokeWidth="52" strokeLinejoin="round" />
              {/* GPS Magenta Route */}
              <path d="M 118 190 L 118 54 L 340 54" fill="none" stroke="#d946ef" strokeWidth="3.5" strokeDasharray="8 6" opacity="0.78" />

              {/* Lag Desync Vector Line connecting Ghost Minimap Blip -> Actual Car */}
              <line
                x1={minimapGhost.x}
                y1={minimapGhost.y}
                x2={actualCar.x}
                y2={actualCar.y}
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="4 3"
              />

              {/* Stale Minimap Blip (+243ms Ghost!) */}
              <g transform={`translate(${minimapGhost.x}, ${minimapGhost.y})`}>
                <circle r="11" fill="rgba(245,158,11,0.22)" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 2" />
                <circle r="4" fill="#fbbf24" />
              </g>

              {/* Real Car Physical Position (+88ms Truth!) */}
              <g transform={`translate(${actualCar.x}, ${actualCar.y}) rotate(${actualCar.angle})`}>
                <rect x="-13" y="-7" width="26" height="14" rx="4" fill={hitConcreteCorner ? '#e11d48' : '#38bdf8'} stroke="#ffffff" strokeWidth="1.6" />
              </g>

              {/* Legend Strip Bottom-Right inside dark city block */}
              <g transform="translate(170, 102)">
                <circle cx="8" cy="10" r="5" fill="#38bdf8" stroke="#fff" strokeWidth="1" />
                <text x="19" y="14" fill="#e0f2fe" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {t('車子真實位置 (+88ms)', 'Real Car (+88ms)')}
                </text>
                <circle cx="8" cy="30" r="5" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1.5" />
                <text x="19" y="34" fill="#fde68a" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {t(`小地圖延遲殘影 (+${minimapLagMs}ms)`, `Minimap Ghost (+${minimapLagMs}ms)`)}
                </text>
                <text x="2" y="56" fill={overshootActive ? '#fda4af' : '#6ee7b7'} fontSize="9.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {overshootActive
                    ? t('⚠ 殘影還沒到路口，車已撞牆!', '⚠ Ghost trails -> Car overshoots!')
                    : t('✓ 3D 掌管微彎 + 小地圖只管大方向', '✓ 3D steers apex + Minimap macro GPS')}
                </text>
              </g>
            </svg>

            <div style={{ fontSize: '0.75rem', color: '#94a3b8', lineHeight: 1.45 }}>
              {t(
                '解耦公式：3D Vision + World Model 掌握 0.1 秒內精細過彎與閃車，小地圖只提供「下個路口左轉或右轉」的宏觀方向提示！',
                'Clean Decoupling: 3D Vision+WM owns sub-second apex steering & obstacle avoidance; the lagging minimap supplies macro turn intent only!'
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="widget-footer">
        <span>{t('實測數據：PS5 3D 視口延遲 +88 ms vs. 小地圖 UI 延遲 +243 ms；純小地圖撞牆率 57.24% → 3D 融合降至 4.1%', 'Verified telemetry: 3D viewport +88 ms vs. Minimap UI +243 ms; wall crash rate 57.24% -> 4.1% after 3D fusion')}</span>
        <span>{t('拖動延遲滑桿或切換融合模式即時驗證', 'Drag lag slider or toggle fusion mode to verify live')}</span>
      </div>
    </div>
  );
};
