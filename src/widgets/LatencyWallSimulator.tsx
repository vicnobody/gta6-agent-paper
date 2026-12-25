import React, { useEffect, useRef, useState } from 'react';
import { Gauge, Play, RotateCcw, Cpu, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../utils/i18n';
import { LatexEquation } from '../components/MathText';

interface ArchSpec {
  id: 'cloud' | 'local7b' | 'ane';
  nameZh: string;
  nameEn: string;
  tagZh: string;
  tagEn: string;
  defaultMs: number;
  minMs: number;
  maxMs: number;
  ramGb: number;
  chiakiImpactZh: string;
  chiakiImpactEn: string;
  color: string;
  badgeClass: 'crimson' | 'amber' | 'emerald';
}

const ARCHS: ArchSpec[] = [
  {
    id: 'cloud',
    nameZh: 'Cloud Gemini 3.5 Flash-Lite (實測 P50 2693ms)',
    nameEn: 'Cloud Gemini 3.5 Flash-Lite (Verified P50 2693ms)',
    tagZh: 'Stage 1A · 雲端視覺語言模型 (638 samples · 36.7% err)',
    tagEn: 'Stage 1A · Cloud VLM API (638 samples · 36.7% err)',
    defaultMs: 2693,
    minMs: 1200,
    maxMs: 3500,
    ramGb: 0.4,
    chiakiImpactZh: '本機記憶體低，但 1469–2693 ms 延遲在 100 km/h 等同盲開 41–75 公尺',
    chiakiImpactEn: 'Low local RAM, but 1469–2693 ms RTT means 41–75m blind travel at 100 km/h',
    color: 'var(--accent-crimson)',
    badgeClass: 'crimson',
  },
  {
    id: 'local7b',
    nameZh: 'Local MLX VLM (d1-omni / Qwen2.5-VL-3B)',
    nameEn: 'Local MLX VLM (d1-omni / Qwen2.5-VL-3B)',
    tagZh: 'Stage 1B · 本機 Metal GPU VLM (P50 1125–2516ms)',
    tagEn: 'Stage 1B · Local Metal GPU VLM (P50 1125–2516ms)',
    defaultMs: 1125,
    minMs: 400,
    maxMs: 2600,
    ramGb: 10.2,
    chiakiImpactZh: '與 Chiaki PS5 VideoToolbox 爭搶 Metal GPU 與統一記憶體，串流掉至 20–30 FPS',
    chiakiImpactEn: 'Contends with Chiaki PS5 VideoToolbox for Metal GPU & unified RAM -> drops stream to 20–30 FPS',
    color: 'var(--accent-amber)',
    badgeClass: 'amber',
  },
  {
    id: 'ane',
    nameZh: 'CoreML Pure-ANE World Model (V3.1 4.4ms / V3.3 5.4ms)',
    nameEn: 'CoreML Pure-ANE World Model (V3.1 4.4ms / V3.3 5.4ms)',
    tagZh: 'Stage 2–3 · Apple M4 純神經引擎 (0% Metal GPU)',
    tagEn: 'Stage 2–3 · Apple M4 Pure-ANE (0% Metal GPU)',
    defaultMs: 4.4,
    minMs: 3.0,
    maxMs: 16.0,
    ramGb: 0.25,
    chiakiImpactZh: '純 CPU_AND_NE 執行 (16.7 MB 模型)，0% GPU 搶佔，最高 226.1 FPS 閉環餘裕',
    chiakiImpactEn: 'Pure CPU_AND_NE execution (16.7 MB model), 0% Metal GPU contention, 226.1 FPS peak headroom',
    color: 'var(--accent-emerald)',
    badgeClass: 'emerald',
  },
];

export const LatencyWallSimulator: React.FC = () => {
  const { t } = useApp();

  const [speedKmh, setSpeedKmh] = useState<number>(80);
  const [obstacleDistM, setObstacleDistM] = useState<number>(38);
  const [cloudMs, setCloudMs] = useState<number>(2693);
  const [localMs, setLocalMs] = useState<number>(1125);
  const [aneMs, setAneMs] = useState<number>(4.4);

  const [running, setRunning] = useState<boolean>(false);
  const [simTimeMs, setSimTimeMs] = useState<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const speedMs = speedKmh / 3.6; // meters per second
  const totalTrackM = Math.max(obstacleDistM + 26, 75);
  const steerManeuverDistM = Math.max(7.5, speedMs * 0.34); // physical lane-change distance needed once command arrives

  const latencies: Record<ArchSpec['id'], number> = {
    cloud: cloudMs,
    local7b: localMs,
    ane: aneMs,
  };

  // Max simulation duration: time to travel full track or 2800ms
  const maxSimMs = Math.min(3400, Math.max(1800, ((totalTrackM + 8) / Math.max(speedMs, 8)) * 1000));

  useEffect(() => {
    if (!running) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    const step = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) * 0.75; // slightly slowed (0.75x) for visual legibility
      lastTsRef.current = ts;

      setSimTimeMs((prev) => {
        const next = prev + dt;
        if (next >= maxSimMs) {
          setRunning(false);
          return maxSimMs;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [running, maxSimMs]);

  const handlePlay = () => {
    if (simTimeMs >= maxSimMs - 20) {
      setSimTimeMs(0);
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    setRunning(false);
    setSimTimeMs(0);
  };

  const evalLane = (archId: ArchSpec['id']) => {
    const latMs = latencies[archId];
    const blindDistM = speedMs * (latMs / 1000);
    const neededDistM = blindDistM + steerManeuverDistM;
    const survives = neededDistM <= obstacleDistM;

    // Position along track at simTimeMs
    const rawPosM = speedMs * (simTimeMs / 1000);
    const crashedAtM = obstacleDistM - 2.6;
    const posM = !survives && rawPosM >= crashedAtM ? crashedAtM : Math.min(rawPosM, totalTrackM);
    const hasCrashed = !survives && rawPosM >= crashedAtM;

    // Lane Y offset: starts in center of lane (0), shifts up (-22px) once reaction begins if surviving (or starts shifting too late if crashing)
    let laneShift = 0;
    if (simTimeMs > latMs) {
      const steerProgress = Math.min(1, (rawPosM - blindDistM) / steerManeuverDistM);
      if (survives) {
        // smooth S-curve evade
        const s = steerProgress * steerProgress * (3 - 2 * steerProgress);
        laneShift = -22 * s;
      } else {
        const partial = Math.max(0, Math.min(0.45, (posM - blindDistM) / steerManeuverDistM));
        laneShift = -16 * partial;
      }
    }

    const hz = 1000 / latMs;
    return { latMs, blindDistM, neededDistM, survives, posM, hasCrashed, laneShift, hz };
  };

  // SVG Track coordinate helper
  const trackLeft = 92;
  const trackRight = 830;
  const trackWidth = trackRight - trackLeft;
  const mToX = (m: number) => trackLeft + Math.min(1, Math.max(0, m / totalTrackM)) * trackWidth;

  const baseSystemRam = 4.6; // macOS + system
  const chiakiRam = 1.9; // Chiaki Remote Play + VideoToolbox decode + capture buffer
  const totalUnifiedRam = 16.0;

  return (
    <div className="widget-frame" id="widget-latency-wall">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Gauge size={13} />
            <span>{t('互動實驗 1 · STAGE 1 延遲牆與算力資源爭奪模擬器', 'INTERACTIVE LAB 1 · STAGE 1 LATENCY & RESOURCE WALL SIMULATOR')}</span>
          </div>
          <h3 className="widget-title">
            {t('為什麼雲端與本機 MLX VLM 都無法開好一輛高速行駛的車？', 'Why Cloud & Local MLX VLMs Fail High-Speed Closed-Loop Driving')}
          </h3>
          <p className="widget-subtitle">
            {t(
              '調整車速、障礙距離與各架構推論延遲，即時觀察「盲飛距離 (Blind Travel Distance)」與 Apple M4 16GB 統一記憶體爭奪。',
              'Adjust speed, obstacle distance, and inference latencies to observe exact blind travel distance and Apple M4 16GB unified memory contention.'
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            className={`pill-tab ${running ? 'active' : ''}`}
            onClick={handlePlay}
          >
            <Play size={14} />
            {running
              ? t('暫停模擬', 'Pause')
              : simTimeMs > 0 && simTimeMs < maxSimMs
              ? t('繼續模擬', 'Resume')
              : t('開始三車競速', 'Run 3-Lane Sim')}
          </button>
          <button type="button" className="pill-tab" onClick={handleReset}>
            <RotateCcw size={14} />
            {t('重設', 'Reset')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {/* Controls Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '16px',
            padding: '14px 16px',
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-hairline)',
            marginBottom: '18px',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
              <span style={{ fontWeight: 600 }}>{t('車速 Speed', 'Vehicle Speed')}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 600 }}>
                {speedKmh} km/h ({speedMs.toFixed(1)} m/s)
              </span>
            </div>
            <input
              type="range"
              className="distill-slider"
              min={30}
              max={180}
              step={5}
              value={speedKmh}
              onChange={(e) => {
                setSpeedKmh(Number(e.target.value));
                setSimTimeMs(0);
              }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
              <span style={{ fontWeight: 600 }}>{t('障礙出現距離', 'Obstacle Distance')}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 600 }}>
                {obstacleDistM} m
              </span>
            </div>
            <input
              type="range"
              className="distill-slider"
              min={18}
              max={65}
              step={1}
              value={obstacleDistM}
              onChange={(e) => {
                setObstacleDistM(Number(e.target.value));
                setSimTimeMs(0);
              }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
              <span style={{ fontWeight: 600, color: 'var(--accent-crimson)' }}>Cloud Gemini</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{cloudMs} ms</span>
            </div>
            <input
              type="range"
              className="distill-slider"
              min={1200}
              max={3500}
              step={50}
              value={cloudMs}
              onChange={(e) => {
                setCloudMs(Number(e.target.value));
                setSimTimeMs(0);
              }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
              <span style={{ fontWeight: 600, color: 'var(--accent-amber)' }}>Local MLX VLM</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{localMs} ms</span>
            </div>
            <input
              type="range"
              className="distill-slider"
              min={147}
              max={2600}
              step={25}
              value={localMs}
              onChange={(e) => {
                setLocalMs(Number(e.target.value));
                setSimTimeMs(0);
              }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
              <span style={{ fontWeight: 600, color: 'var(--accent-emerald)' }}>CoreML ANE</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{aneMs.toFixed(1)} ms</span>
            </div>
            <input
              type="range"
              className="distill-slider"
              min={3.0}
              max={16.0}
              step={0.2}
              value={aneMs}
              onChange={(e) => {
                setAneMs(Number(e.target.value));
                setSimTimeMs(0);
              }}
            />
          </div>
        </div>

        {/* SVG Top-Down 3-Track Driving Canvas */}
        <div
          style={{
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-hairline)',
            background: '#111622',
            padding: '12px',
            overflowX: 'auto',
          }}
        >
          <svg viewBox="0 0 880 310" style={{ width: '100%', minWidth: '640px', height: 'auto', display: 'block' }}>
            <defs>
              <pattern id="blindStripeRed" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(251,113,133,0.45)" strokeWidth="3" />
              </pattern>
              <pattern id="blindStripeAmber" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(251,191,36,0.45)" strokeWidth="3" />
              </pattern>
              <pattern id="blindStripeGreen" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(52,211,153,0.55)" strokeWidth="3" />
              </pattern>
            </defs>

            {/* Distance scale ruler at top */}
            <text x={trackLeft} y={18} fill="#8b97ab" fontSize="10" fontFamily="JetBrains Mono, monospace">
              0m ({t('偵測觸發', 'Frame Captured')})
            </text>
            <text x={mToX(obstacleDistM)} y={18} fill="#fb7185" fontSize="10" fontWeight="600" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
              {obstacleDistM}m ({t('靜止障礙車', 'Obstacle')})
            </text>
            <text x={trackRight} y={18} fill="#8b97ab" fontSize="10" textAnchor="end" fontFamily="JetBrains Mono, monospace">
              {totalTrackM.toFixed(0)}m
            </text>

            {/* Vertical obstacle guideline */}
            <line
              x1={mToX(obstacleDistM)}
              y1={24}
              x2={mToX(obstacleDistM)}
              y2={292}
              stroke="#fb7185"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              opacity="0.7"
            />

            {ARCHS.map((arch, idx) => {
              const laneY = 34 + idx * 88;
              const laneH = 74;
              const centerY = laneY + laneH * 0.64;
              const res = evalLane(arch.id);

              const blindEndX = mToX(Math.min(res.blindDistM, totalTrackM));
              const carX = mToX(res.posM);
              const carY = centerY + res.laneShift;
              const obsX = mToX(obstacleDistM);
              const stripeFill =
                arch.id === 'cloud'
                  ? 'url(#blindStripeRed)'
                  : arch.id === 'local7b'
                  ? 'url(#blindStripeAmber)'
                  : 'url(#blindStripeGreen)';
              const strokeCol =
                arch.id === 'cloud' ? '#fb7185' : arch.id === 'local7b' ? '#fbbf24' : '#34d399';

              return (
                <g key={arch.id}>
                  {/* Road background */}
                  <rect
                    x={trackLeft}
                    y={laneY}
                    width={trackWidth}
                    height={laneH}
                    rx={8}
                    fill="#1b2233"
                    stroke="rgba(255,255,255,0.09)"
                  />
                  {/* Dashed lane divider */}
                  <line
                    x1={trackLeft + 6}
                    y1={laneY + laneH * 0.45}
                    x2={trackRight - 6}
                    y2={laneY + laneH * 0.45}
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="1.2"
                    strokeDasharray="10 10"
                  />

                  {/* Left label */}
                  <text x={12} y={laneY + 28} fill="#eef1f6" fontSize="11.5" fontWeight="700" fontFamily="Inter, sans-serif">
                    {arch.id === 'cloud' ? 'Cloud VLM' : arch.id === 'local7b' ? 'Local MLX' : 'CoreML ANE'}
                  </text>
                  <text x={12} y={laneY + 45} fill={strokeCol} fontSize="10.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                    {res.latMs >= 100 ? `${res.latMs}ms` : `${res.latMs.toFixed(1)}ms`}
                  </text>
                  <text x={12} y={laneY + 60} fill="#8b97ab" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                    {t('盲飛', 'Blind')} {res.blindDistM.toFixed(1)}m
                  </text>

                  {/* Blind travel distance hatched zone */}
                  <rect
                    x={trackLeft}
                    y={laneY + laneH * 0.46}
                    width={Math.max(4, blindEndX - trackLeft)}
                    height={laneH * 0.5}
                    fill={stripeFill}
                    rx={3}
                  />
                  {/* Reaction point marker */}
                  {res.blindDistM < totalTrackM && (
                    <line
                      x1={blindEndX}
                      y1={laneY + 4}
                      x2={blindEndX}
                      y2={laneY + laneH - 4}
                      stroke={strokeCol}
                      strokeWidth="1.5"
                    />
                  )}

                  {/* Obstacle block (stopped traffic car in lower lane) */}
                  <g transform={`translate(${obsX}, ${centerY - 10})`}>
                    <rect width="26" height="18" rx="4" fill="#dc2626" stroke="#fecaca" strokeWidth="1" />
                    <rect x="4" y="3" width="6" height="12" rx="1" fill="#7f1d1d" />
                    <rect x="15" y="3" width="7" height="12" rx="1" fill="#7f1d1d" />
                  </g>

                  {/* Agent Car */}
                  <g transform={`translate(${carX - 24}, ${carY - 9})`}>
                    <rect
                      width="26"
                      height="17"
                      rx="4"
                      fill={strokeCol}
                      stroke="#ffffff"
                      strokeWidth="1.2"
                    />
                    <rect x="16" y="3" width="6" height="11" rx="1.5" fill="rgba(14,17,23,0.65)" />
                    {/* Headlights */}
                    <polygon points="26,3 42,-2 42,7 26,6" fill="rgba(255,250,200,0.22)" />
                    <polygon points="26,11 42,10 42,19 26,14" fill="rgba(255,250,200,0.22)" />
                  </g>

                  {/* Crash burst if collided */}
                  {res.hasCrashed && (
                    <g transform={`translate(${obsX - 2}, ${centerY})`}>
                      <circle r="15" fill="rgba(239,68,68,0.35)" />
                      <circle r="8" fill="#ef4444" />
                      <text y="3" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">
                        ✕
                      </text>
                    </g>
                  )}

                  {/* Outcome status pill at right */}
                  <g transform={`translate(${trackRight - 108}, ${laneY + 8})`}>
                    <rect
                      width="102"
                      height="21"
                      rx="10"
                      fill={res.survives ? 'rgba(52,211,153,0.18)' : 'rgba(251,113,133,0.22)'}
                      stroke={res.survives ? '#34d399' : '#fb7185'}
                      strokeWidth="1"
                    />
                    <text
                      x="51"
                      y="14"
                      textAnchor="middle"
                      fill={res.survives ? '#34d399' : '#fda4af'}
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {res.survives
                        ? t('✓ 及時閃避', '✓ EVADED')
                        : t('✕ 盲飛撞擊', '✕ CRASH')}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Sim clock readout */}
            <text x={trackLeft} y={305} fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              t = {(simTimeMs / 1000).toFixed(2)}s · {t('物理變道所需距離', 'Min evade maneuver')}: {steerManeuverDistM.toFixed(1)}m
            </text>
          </svg>
        </div>

        {/* 3 Comparison Summary Cards + Unified Memory Budget */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '14px',
            marginTop: '18px',
          }}
        >
          {ARCHS.map((arch) => {
            const res = evalLane(arch.id);
            const totalUsedRam = baseSystemRam + chiakiRam + arch.ramGb;
            const ramPct = Math.min(100, (totalUsedRam / totalUnifiedRam) * 100);
            const overloaded = totalUsedRam > 14.5;

            return (
              <div
                key={arch.id}
                style={{
                  border: '1px solid var(--border-hairline)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px 16px',
                  background: 'var(--bg-elevated)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
                      {t(arch.tagZh, arch.tagEn)}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--ink-primary)', marginTop: 2 }}>
                      {t(arch.nameZh, arch.nameEn)}
                    </div>
                  </div>
                  <span className={`mono-badge ${res.survives ? 'emerald' : 'crimson'}`}>
                    {res.survives ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                    {res.survives ? t('可行', 'PASS') : t('撞擊', 'FAIL')}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div style={{ background: 'var(--bg-surface)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{t('盲飛距離', 'Blind Distance')}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700, color: arch.color }}>
                      {res.blindDistM.toFixed(2)} m
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-surface)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{t('控制頻率上限', 'Max Loop Rate')}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                      {res.hz >= 100 ? `${res.hz.toFixed(0)} Hz` : `${res.hz.toFixed(1)} Hz`}
                    </div>
                  </div>
                </div>

                {/* Apple M4 16GB Unified Memory Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', marginBottom: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--ink-secondary)' }}>
                      <Cpu size={12} />
                      {t('Apple M4 16GB 統一記憶體', 'M4 16GB Unified RAM')}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 600,
                        color: overloaded ? 'var(--accent-crimson)' : 'var(--ink-secondary)',
                      }}
                    >
                      {totalUsedRam.toFixed(1)} / 16.0 GB
                    </span>
                  </div>
                  <div
                    style={{
                      height: '10px',
                      borderRadius: '999px',
                      background: 'var(--bg-subtle)',
                      overflow: 'hidden',
                      display: 'flex',
                    }}
                  >
                    <div
                      title="macOS"
                      style={{ width: `${(baseSystemRam / totalUnifiedRam) * 100}%`, background: '#64748b' }}
                    />
                    <div
                      title="Chiaki PS5 Remote Play"
                      style={{ width: `${(chiakiRam / totalUnifiedRam) * 100}%`, background: '#3b82f6' }}
                    />
                    <div
                      title="Agent Model"
                      style={{
                        width: `${Math.min(100 - ((baseSystemRam + chiakiRam) / totalUnifiedRam) * 100, (arch.ramGb / totalUnifiedRam) * 100)}%`,
                        background: overloaded ? '#ef4444' : arch.id === 'ane' ? '#10b981' : '#f59e0b',
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 6, lineHeight: 1.45 }}>
                    {overloaded && <AlertTriangle size={12} style={{ verticalAlign: '-2px', marginRight: 4, color: 'var(--accent-crimson)' }} />}
                    {t(arch.chiakiImpactZh, arch.chiakiImpactEn)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="widget-footer">
        <span>
          {t('物理公式：', 'Physics: ')}{' '}
          <LatexEquation latex="d_{\text{blind}} = v \cdot \tau_{\text{infer}},\quad d_{\text{blind}} + d_{\text{evade}} \le d_{\text{obs}}" />
        </span>
        <span>
          {t('記憶體圖例：灰=macOS · 藍=Chiaki Remote Play · 彩=Agent 模型', 'RAM Legend: Gray=macOS · Blue=Chiaki Remote Play · Color=Agent Model')}
        </span>
      </div>
    </div>
  );
};
