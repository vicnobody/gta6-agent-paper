import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, SlidersHorizontal, Crosshair, Sparkles, Eye, ArrowLeftRight, Image as ImageIcon, Layers, Maximize2, Scale } from 'lucide-react';
import { useApp } from '../utils/i18n';
import { ZoomInspectModal } from '../components/ZoomInspectModal';

function resolveCompareImg(path?: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

function isHeatmapOrDepthLayer(layer?: any): boolean {
  if (!layer) return false;
  const hay = `${layer.id || ''} ${layer.role || ''} ${layer.label_zh || ''} ${layer.label_en || ''}`.toLowerCase();
  return /depth|semseg|teacher|深度|語意/.test(hay);
}

interface Props {
  manifest: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

const ROLE_BADGE_CLASS: Record<string, 'primary' | 'amber' | 'crimson' | 'emerald' | 'violet'> = {
  origin: 'primary',
  teacher: 'violet',
  golden: 'amber',
  old_model: 'crimson',
  distilled: 'emerald',
};

export const VisualComparisonLoupe: React.FC<Props> = ({
  manifest,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const sets: any[] = Array.isArray(manifest?.sets)
    ? manifest.sets
    : Array.isArray(manifest?.comparisons)
    ? manifest.comparisons
    : [];

  const [setIdx, setSetIdx] = useState<number>(0);
  const [inspectMode, setInspectMode] = useState<'split' | 'loupe'>('split');
  const [splitPct, setSplitPct] = useState<number>(50);
  const [zoom, setZoom] = useState<1 | 2 | 4>(2);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number | null>(null);

  // Phase 8 Teacher Visual Support states
  const [showOriginRef, setShowOriginRef] = useState<boolean>(true);
  const [rgbOverlayPct, setRgbOverlayPct] = useState<number>(0);
  const [crosshair, setCrosshair] = useState<{ x: number; y: number; active: boolean }>({ x: 50, y: 50, active: false });
  // Phase 10: Shared 82vh Zoom-In Inspection Modal
  const [zoomModalOpen, setZoomModalOpen] = useState<boolean>(false);

  const activeSet = sets[Math.min(setIdx, Math.max(0, sets.length - 1))];
  const layers: any[] = activeSet?.layers ?? [];
  const hotspots: any[] = activeSet?.hotspots ?? [];

  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');

  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingSplitRef = useRef<boolean>(false);

  // Sync default left/right layers whenever active set changes
  useEffect(() => {
    if (!activeSet || layers.length === 0) return;
    const defL = activeSet.defaultLeftLayerId || layers[0].id;
    const defR = activeSet.defaultRightLayerId || layers[layers.length - 1].id;
    setLeftId(defL);
    setRightId(defR);
    setSplitPct(50);
    setActiveHotspotIdx(null);
    setPan({ x: 50, y: 50 });
    setCrosshair({ x: 50, y: 50, active: false });
    // Default subtle 22% RGB contour overlay when opening a pure depth-vs-depth set like Teacher 335M vs Student 5.3M
    const lObj = layers.find((x) => x.id === defL);
    const rObj = layers.find((x) => x.id === defR);
    setRgbOverlayPct(isHeatmapOrDepthLayer(lObj) && isHeatmapOrDepthLayer(rObj) ? 20 : 0);
  }, [activeSet?.id]);

  if (!manifest || sets.length === 0) {
    return (
      <div className="widget-frame" id="widget-visual-ab-loupe">
        <div className="widget-body" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
          {t('正在載入 Origin / Teacher / Golden / Distilled 放大比對素材...', 'Loading Origin / Teacher / Golden / Distilled comparison sets...')}
        </div>
      </div>
    );
  }

  const leftLayer = layers.find((l) => l.id === leftId) ?? layers[0];
  const rightLayer = layers.find((l) => l.id === rightId) ?? layers[layers.length - 1];

  // Hydrate pixel-aligned Original RGB Reference path (manifest Phase 8 top-level `originRgbPath` -> origin layer -> golden_gt fallback)
  const originLayer = layers.find((l) => l.role === 'origin' || l.id === 'origin') ?? layers.find((l) => l.id === 'golden_gt');
  const originRgbPath: string = activeSet?.originRgbPath || originLayer?.imagePath || '';
  const originRgbSrc = resolveCompareImg(originRgbPath);
  const hasOriginRef = Boolean(originRgbSrc);

  const leftIsDepthMap = isHeatmapOrDepthLayer(leftLayer);
  const rightIsDepthMap = isHeatmapOrDepthLayer(rightLayer);
  const hasDepthContext = Boolean(activeSet?.hasDepthOrHeatmap) || leftIsDepthMap || rightIsDepthMap;
  const canOverlayRgb = hasOriginRef && (leftLayer?.role !== 'origin' || rightLayer?.role !== 'origin');

  const updatePointerCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
    setCrosshair({ x, y, active: true });
    return { x, y };
  };

  const updateSplitFromClientX = (clientX: number) => {
    const el = splitContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPct(Math.max(4, Math.min(96, pct)));
  };

  const handleLoupePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const coords = updatePointerCoords(e);
    if (zoom > 1) {
      setPan(coords);
    }
  };

  const focusHotspot = (idx: number) => {
    const hs = hotspots[idx];
    if (!hs) return;
    const hx = Number(hs.xPct ?? 50);
    const hy = Number(hs.yPct ?? 50);
    setActiveHotspotIdx(idx);
    setPan({ x: hx, y: hy });
    setCrosshair({ x: hx, y: hy, active: true });
    if (inspectMode === 'split') {
      setInspectMode('loupe');
      setZoom(2);
    } else if (zoom === 1) {
      setZoom(2);
    }
  };

  const leftSrc = resolveCompareImg(leftLayer?.imagePath);
  const rightSrc = resolveCompareImg(rightLayer?.imagePath);
  const stageAspect = activeSet?.aspectRatio || '16 / 9';

  // Phase 10 (#168): Honor explicit manifest IDs (`studentDepthLayerId`, `teacherDepthLayerId`, `oldDepthLayerId`) with clean fallback!
  const studentDepthLayer =
    (activeSet?.studentDepthLayerId ? layers.find((l) => l.id === activeSet.studentDepthLayerId) : null) ??
    layers.find(
      (l) =>
        l.role === 'distilled' &&
        /depth|深度/i.test(`${l.id || ''} ${l.label_zh || ''} ${l.label_en || ''}`)
    );
  const teacherDepthLayer =
    (activeSet?.teacherDepthLayerId ? layers.find((l) => l.id === activeSet.teacherDepthLayerId) : null) ??
    layers.find(
      (l) =>
        l.role === 'teacher' &&
        /depth|teacher|老師|教師/i.test(`${l.id || ''} ${l.label_zh || ''} ${l.label_en || ''}`)
    );
  const oldDepthLayer =
    (activeSet?.oldDepthLayerId ? layers.find((l) => l.id === activeSet.oldDepthLayerId) : null) ??
    layers.find(
      (l) =>
        l.role === 'old_model' &&
        /depth|深度/i.test(`${l.id || ''} ${l.label_zh || ''} ${l.label_en || ''}`)
    );

  const roleTagLabel = (role?: string) => {
    if (role === 'distilled') return t('我方模型自輸出 · STUDENT', 'OUR MODEL · STUDENT');
    if (role === 'teacher') return t('離線大老師真值 · 335M TEACHER', 'OFFLINE ORACLE · 335M TEACHER');
    if (role === 'old_model') return t('舊版我方自輸出 · OLD STUDENT', 'OLD MODEL · BASELINE');
    if (role === 'origin') return t('原始畫面 · ORIGIN', 'RAW PS5 · ORIGIN');
    return t('黃金真值 · GOLDEN', 'GOLDEN TARGET');
  };

  const swapLayers = () => {
    setLeftId(rightLayer?.id || '');
    setRightId(leftLayer?.id || '');
  };

  const renderCrosshairOverlay = (isZoomed = false) => {
    if (!crosshair.active) return null;
    const cx = isZoomed && zoom > 1 ? 50 : crosshair.x;
    const cy = isZoomed && zoom > 1 ? 50 : crosshair.y;
    return (
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <div
          style={{
            position: 'absolute',
            left: `${cx}%`,
            top: 0,
            bottom: 0,
            width: 1,
            background: 'rgba(56, 189, 248, 0.82)',
            boxShadow: '0 0 6px rgba(14,165,233,0.9)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: `${cy}%`,
            left: 0,
            right: 0,
            height: 1,
            background: 'rgba(56, 189, 248, 0.82)',
            boxShadow: '0 0 6px rgba(14,165,233,0.9)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: `${cx}%`,
            top: `${cy}%`,
            width: 18,
            height: 18,
            borderRadius: '50%',
            border: '2px solid #38bdf8',
            boxShadow: '0 0 0 2px rgba(0,0,0,0.65), 0 0 12px rgba(56,189,248,0.95)',
            transform: 'translate(-50%, -50%)',
          }}
        />
      </div>
    );
  };

  return (
    <div className="widget-frame" id="widget-visual-ab-loupe">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <ZoomIn size={13} />
            <span>
              {t('互動放大鏡前後比對 · 原圖常駐對照 × RGB 輪廓疊合 × 同步準心 × 深度色標', 'INTERACTIVE A/B LOUPE · ALWAYS-ON ORIGINAL RGB REF, CONTOUR OVERLAY & SYNC CROSSHAIR')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride || (lang === 'zh' ? activeSet.title_zh : activeSet.title_en)}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride || (lang === 'zh' ? activeSet.subtitle_zh : activeSet.subtitle_en)}
          </p>
        </div>

        <div className="pill-tabs">
          <button
            type="button"
            className={`pill-tab ${inspectMode === 'split' ? 'active' : ''}`}
            onClick={() => setInspectMode('split')}
          >
            <SlidersHorizontal size={13} />
            {t('左右拉桿比對', 'Split Wipe Slider')}
          </button>
          <button
            type="button"
            className={`pill-tab ${inspectMode === 'loupe' ? 'active' : ''}`}
            onClick={() => setInspectMode('loupe')}
          >
            <ZoomIn size={13} />
            {t('同步放大鏡 (2× / 4×)', 'Sync Loupe (2× / 4×)')}
          </button>
          <button
            type="button"
            data-testid="loupe-open-zoom-modal"
            className="pill-tab active"
            style={{ fontWeight: 700 }}
            onClick={() => setZoomModalOpen(true)}
          >
            <Maximize2 size={13} />
            {t('🔍 82vh 全覽放大檢視', '🔍 82vh Zoom Studio')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {/* Scenario Switcher Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div className="pill-tabs">
            {sets.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`pill-tab ${idx === setIdx ? 'active' : ''}`}
                onClick={() => setSetIdx(idx)}
              >
                {lang === 'zh' ? s.scenarioTag_zh || s.title_zh : s.scenarioTag_en || s.title_en}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {studentDepthLayer && (teacherDepthLayer || oldDepthLayer) && (
              <button
                type="button"
                data-testid="loupe-student-vs-teacher-btn"
                className={`pill-tab ${
                  rightLayer?.id === studentDepthLayer.id &&
                  leftLayer?.id === (teacherDepthLayer?.id || oldDepthLayer?.id)
                    ? 'active'
                    : ''
                }`}
                style={{ padding: '4px 10px', fontSize: '0.73rem', fontWeight: 700 }}
                onClick={() => {
                  setLeftId((teacherDepthLayer || oldDepthLayer).id);
                  setRightId(studentDepthLayer.id);
                  setSplitPct(50);
                }}
              >
                <Scale size={12} />
                {teacherDepthLayer
                  ? t('⚖️ 快捷對比：我方 5.3M 學生自輸出深度 ↔ 335M 老師真值', '⚖️ Quick Compare: Our 5.3M Student Depth <-> 335M Teacher')
                  : t('⚖️ 快捷對比：我方 V2.0 舊深度 ↔ V2.2 學生自輸出深度', '⚖️ Quick Compare: Old V2.0 Depth <-> Our V2.2 Student Depth')}
              </button>
            )}
            {hasOriginRef && (
              <button
                type="button"
                data-testid="loupe-origin-toggle"
                className={`toggle-chip ${showOriginRef ? 'on-primary' : ''}`}
                onClick={() => setShowOriginRef((v) => !v)}
              >
                <ImageIcon size={13} />
                {showOriginRef ? t('原圖對照常駐：開', 'Original RGB Ref: ON') : t('顯示原圖對照', 'Show Original RGB')}
              </button>
            )}

            {inspectMode === 'loupe' && (
              <div className="pill-tabs">
                {([1, 2, 4] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    className={`pill-tab ${zoom === z ? 'active' : ''}`}
                    style={{ fontFamily: 'var(--font-mono)', padding: '4px 10px' }}
                    onClick={() => setZoom(z)}
                  >
                    {z}×
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Layer A / Layer B Free Selectors */}
        <div className="loupe-layer-picker">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span className="mono-badge primary">{t('左側 / A', 'LEFT / A')}</span>
            {layers.map((l) => (
              <button
                key={`L-${l.id}`}
                type="button"
                className={`pill-tab ${leftLayer?.id === l.id ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={() => setLeftId(l.id)}
              >
                {lang === 'zh' ? l.label_zh : l.label_en}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="pill-tab"
            onClick={swapLayers}
            title={t('互換左右對照層 (A ↔ B)', 'Swap Left / Right layers (A ↔ B)')}
            style={{ padding: '6px 9px', justifySelf: 'center' }}
          >
            <ArrowLeftRight size={13} />
          </button>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span className="mono-badge emerald">{t('右側 / B', 'RIGHT / B')}</span>
            {layers.map((l) => (
              <button
                key={`R-${l.id}`}
                type="button"
                className={`pill-tab ${rightLayer?.id === l.id ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={() => setRightId(l.id)}
              >
                {lang === 'zh' ? l.label_zh : l.label_en}
              </button>
            ))}
          </div>
        </div>

        {/* Phase 8 Teacher Control Strip: RGB Contour Overlay Slider + Sync Crosshair Readout */}
        {canOverlayRgb && (
          <div
            data-testid="loupe-rgb-overlay-bar"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px 14px',
              padding: '9px 13px',
              borderRadius: 'var(--radius-sm)',
              background: 'color-mix(in srgb, var(--accent-primary) 6%, var(--bg-elevated))',
              border: '1px solid var(--accent-primary-border)',
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 280px', minWidth: 220 }}>
              <Layers size={14} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', fontWeight: 700, color: 'var(--ink-primary)', whiteSpace: 'nowrap' }}>
                {t('RGB 原圖輪廓疊合', 'RGB Contour Overlay')}: <span style={{ color: 'var(--accent-primary)' }}>{rgbOverlayPct}%</span>
              </span>
              <input
                type="range"
                data-testid="loupe-rgb-overlay-slider"
                className="distill-slider"
                min={0}
                max={100}
                step={5}
                value={rgbOverlayPct}
                aria-label={t('RGB 原圖輪廓疊合透明度', 'RGB original contour overlay opacity')}
                onChange={(e) => setRgbOverlayPct(Number(e.target.value))}
                style={{ flex: 1 }}
              />
              <div style={{ display: 'flex', gap: 4 }}>
                {[0, 35, 65].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`pill-tab ${rgbOverlayPct === pct ? 'active' : ''}`}
                    style={{ padding: '2px 7px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}
                    onClick={() => setRgbOverlayPct(pct)}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-secondary)' }}>
              <Crosshair size={12} style={{ color: 'var(--accent-primary)' }} />
              <span>
                {crosshair.active
                  ? t(`同步準心 ⊕ (${crosshair.x.toFixed(0)}%, ${crosshair.y.toFixed(0)}%)`, `Sync Crosshair ⊕ (${crosshair.x.toFixed(0)}%, ${crosshair.y.toFixed(0)}%)`)
                  : t('滑鼠移過畫面即可跨原圖／深度同步對位 ⊕', 'Hover any panel to sync ⊕ pixel crosshair across RGB & Depth')}
              </span>
            </div>
          </div>
        )}

        {/* Main Interactive Stage: Split Wipe (with Always-Visible Original RGB Ref!) OR Synchronized 2x/4x Loupe */}
        {inspectMode === 'split' ? (
          <div>
            <div className={showOriginRef && hasOriginRef ? 'loupe-split-with-origin' : undefined}>
              {/* ALWAYS-VISIBLE ORIGINAL RGB REFERENCE PANEL */}
              {showOriginRef && hasOriginRef && (
                <div
                  data-testid="loupe-origin-rgb-panel"
                  onPointerMove={updatePointerCoords}
                  onPointerLeave={() => setCrosshair((c) => ({ ...c, active: false }))}
                  style={{
                    position: 'relative',
                    aspectRatio: stageAspect,
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    border: '2px solid var(--accent-primary-border)',
                    background: '#0b0f17',
                    cursor: 'crosshair',
                    alignSelf: 'center',
                  }}
                >
                  <img
                    src={originRgbSrc}
                    alt={t('原圖 RGB 真實畫面對照', 'Original RGB Ground Truth Reference')}
                    draggable={false}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                  />
                  {renderCrosshairOverlay(false)}
                  <span
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: 'rgba(15, 23, 42, 0.9)',
                      border: '1px solid rgba(56, 189, 248, 0.6)',
                      color: '#e0f2fe',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    📷 {t('原圖對照 · Original RGB', 'REF · Original RGB')}
                  </span>
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 8,
                      left: 8,
                      right: 8,
                      padding: '4px 8px',
                      borderRadius: 5,
                      background: 'rgba(10,14,22,0.82)',
                      color: '#cbd5e1',
                      fontSize: '0.68rem',
                      lineHeight: 1.35,
                      pointerEvents: 'none',
                    }}
                  >
                    {t('滑鼠對準任一車輛／樹幹，右側深度或模型圖將同步鎖定同一像素！', 'Point at any car or tree here to highlight the exact same pixel on the right!')}
                  </span>

                  {/* Show hotspot markers on Original RGB too */}
                  {hotspots.map((hs, i) => (
                    <button
                      key={`orig-hs-${i}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        focusHotspot(i);
                      }}
                      title={lang === 'zh' ? hs.label_zh : hs.label_en}
                      style={{
                        position: 'absolute',
                        left: `${Math.max(5, Math.min(95, Number(hs.xPct ?? 50)))}%`,
                        top: `${Math.max(8, Math.min(88, Number(hs.yPct ?? 50)))}%`,
                        transform: 'translate(-50%, -50%)',
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        background: activeHotspotIdx === i ? '#059669' : 'rgba(56, 189, 248, 0.92)',
                        border: '1.5px solid #ffffff',
                        color: '#0b1120',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.64rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        zIndex: 7,
                      }}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}

              {/* A/B Interactive Split Wipe Stage */}
              <div
                ref={splitContainerRef}
                className="loupe-split-stage"
                style={{ aspectRatio: stageAspect }}
                onPointerDown={(e) => {
                  draggingSplitRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateSplitFromClientX(e.clientX);
                  updatePointerCoords(e);
                }}
                onPointerMove={(e) => {
                  updatePointerCoords(e);
                  if (draggingSplitRef.current) updateSplitFromClientX(e.clientX);
                }}
                onPointerUp={() => {
                  draggingSplitRef.current = false;
                }}
                onPointerLeave={() => {
                  setCrosshair((c) => ({ ...c, active: false }));
                }}
              >
                {/* Base (Right / B) Image */}
                <img
                  src={rightSrc}
                  alt={lang === 'zh' ? rightLayer?.label_zh : rightLayer?.label_en}
                  draggable={false}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                />

                {/* Optional RGB Contour Overlay on Right Layer (when Right is not itself raw origin) */}
                {rgbOverlayPct > 0 && hasOriginRef && rightLayer?.role !== 'origin' && (
                  <img
                    src={originRgbSrc}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'fill',
                      opacity: rgbOverlayPct / 100,
                      filter: 'contrast(1.12)',
                      pointerEvents: 'none',
                    }}
                  />
                )}

                {/* Clipped Overlay (Left / A) Image */}
                <img
                  src={leftSrc}
                  alt={lang === 'zh' ? leftLayer?.label_zh : leftLayer?.label_en}
                  draggable={false}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'fill',
                    clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  }}
                />

                {/* Optional RGB Contour Overlay on Left Layer */}
                {rgbOverlayPct > 0 && hasOriginRef && leftLayer?.role !== 'origin' && (
                  <img
                    src={originRgbSrc}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'fill',
                      opacity: rgbOverlayPct / 100,
                      filter: 'contrast(1.12)',
                      clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                      pointerEvents: 'none',
                    }}
                  />
                )}

                {/* Synchronized Crosshair */}
                {renderCrosshairOverlay(false)}

                {/* Vertical Wipe Divider Line + Handle */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${splitPct}%`,
                    width: 2.5,
                    background: '#ffffff',
                    boxShadow: '0 0 12px rgba(0,0,0,0.85)',
                    transform: 'translateX(-50%)',
                    pointerEvents: 'none',
                    zIndex: 8,
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: 'rgba(30, 64, 175, 0.94)',
                      border: '2px solid #ffffff',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.55)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    ↔
                  </div>
                </div>

                {/* Corner Floating Labels */}
                <span
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    left: 10,
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'rgba(10,14,22,0.86)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    color: '#f8fafc',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    pointerEvents: 'none',
                    zIndex: 9,
                  }}
                >
                  A: {lang === 'zh' ? leftLayer?.label_zh : leftLayer?.label_en}
                </span>
                <span
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    right: 10,
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'rgba(10,14,22,0.86)',
                    border: '1px solid rgba(52,211,153,0.55)',
                    color: '#a7f3d0',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    pointerEvents: 'none',
                    zIndex: 9,
                  }}
                >
                  B: {lang === 'zh' ? rightLayer?.label_zh : rightLayer?.label_en}
                </span>

                {/* Clickable Diagnostic Hotspot Pins */}
                {hotspots.map((hs, i) => {
                  const clampedX = Math.max(4, Math.min(96, Number(hs.xPct ?? 50)));
                  const clampedY = Math.max(6, Math.min(92, Number(hs.yPct ?? 50)));
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        focusHotspot(i);
                      }}
                      title={lang === 'zh' ? hs.label_zh : hs.label_en}
                      style={{
                        position: 'absolute',
                        left: `${clampedX}%`,
                        top: `${clampedY}%`,
                        transform: 'translate(-50%, -50%)',
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: activeHotspotIdx === i ? '#059669' : 'rgba(245, 158, 11, 0.94)',
                        border: '2px solid #ffffff',
                        color: activeHotspotIdx === i ? '#ffffff' : '#0e1117',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.65)',
                        zIndex: 10,
                      }}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Precision Wipe Slider Control Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                {t('分割線', 'Wipe')} {Math.round(splitPct)}%
              </span>
              <input
                type="range"
                className="distill-slider"
                min={0}
                max={100}
                value={Math.round(splitPct)}
                aria-label={t('左右比對分割線位置', 'Comparison split divider position')}
                onChange={(e) => setSplitPct(Number(e.target.value))}
              />
              <div style={{ display: 'flex', gap: 4 }}>
                {[0, 50, 100].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="pill-tab"
                    style={{ padding: '2px 7px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}
                    onClick={() => setSplitPct(v)}
                  >
                    {v === 0 ? 'B' : v === 50 ? '50/50' : 'A'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Synchronized 1x / 2x / 4x Magnifying Loupe Grid (3-Up with Original RGB Ref!) */
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 8, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <span>
                <Crosshair size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                {t('在任一畫面上滑動滑鼠，原圖與 A/B 兩側將以完全同步座標放大比對細節！', 'Hover or pan any panel to inspect exact synced pixel coordinates across Original RGB, A, and B at 2×/4× magnification.')}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                Focus ({pan.x.toFixed(0)}%, {pan.y.toFixed(0)}%) · {zoom}×
              </span>
            </div>

            <div className={showOriginRef && hasOriginRef ? 'loupe-zoom-grid cols-3' : 'loupe-zoom-grid'}>
              {[
                ...(showOriginRef && hasOriginRef
                  ? [{ side: 'REF', layer: { label_zh: '原圖 RGB 對照', label_en: 'Original RGB Ref', role: 'origin' }, src: originRgbSrc, isRef: true }]
                  : []),
                { side: 'A', layer: leftLayer, src: leftSrc, isRef: false },
                { side: 'B', layer: rightLayer, src: rightSrc, isRef: false },
              ].map(({ side, layer, src, isRef }) => (
                <div
                  key={side}
                  onPointerMove={handleLoupePointerMove}
                  onPointerLeave={() => setCrosshair((c) => ({ ...c, active: false }))}
                  style={{
                    position: 'relative',
                    aspectRatio: stageAspect,
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    border: isRef ? '2px solid var(--accent-primary-border)' : '1px solid var(--border-medium)',
                    background: '#0b0f17',
                    cursor: zoom > 1 ? 'crosshair' : 'default',
                  }}
                >
                  <img
                    src={src}
                    alt={lang === 'zh' ? layer?.label_zh : layer?.label_en}
                    draggable={false}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'fill',
                      transform: `scale(${zoom})`,
                      transformOrigin: `${pan.x}% ${pan.y}%`,
                      transition: 'transform 60ms linear',
                    }}
                  />
                  {!isRef && rgbOverlayPct > 0 && hasOriginRef && layer?.role !== 'origin' && (
                    <img
                      src={originRgbSrc}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'fill',
                        opacity: rgbOverlayPct / 100,
                        filter: 'contrast(1.12)',
                        transform: `scale(${zoom})`,
                        transformOrigin: `${pan.x}% ${pan.y}%`,
                        transition: 'transform 60ms linear',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {renderCrosshairOverlay(zoom > 1)}
                  <span
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: 'rgba(10,14,22,0.86)',
                      color: side === 'B' ? '#a7f3d0' : side === 'REF' ? '#bae6fd' : '#f8fafc',
                      border: side === 'B' ? '1px solid rgba(52,211,153,0.45)' : side === 'REF' ? '1px solid rgba(56,189,248,0.55)' : '1px solid rgba(255,255,255,0.2)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      pointerEvents: 'none',
                      zIndex: 8,
                    }}
                  >
                    {side}: {lang === 'zh' ? layer?.label_zh : layer?.label_en} ({zoom}×)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DEPTH COLORBAR LEGEND (Always visible when comparing depth/heatmap sets!) */}
        {hasDepthContext && (
          <div
            data-testid="loupe-depth-colorbar"
            style={{
              marginTop: 12,
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700 }}>
              <span style={{ color: '#818cf8' }}>
                🌌 {t('遠景安全 · 深紫 / 靛藍 (Far / Open Sky)', 'Far / Safe · Deep Purple / Indigo')}
              </span>
              <span style={{ color: 'var(--ink-secondary)' }}>
                {t('深度色票判讀 (Depth Colorbar)', 'Depth Heatmap Color Scale')}
              </span>
              <span style={{ color: '#d97706' }}>
                ⚠️ {t('近處障礙警告 · 亮橘 / 亮黃 (Near Obstacle!)', 'Near Obstacle Warning · Bright Orange / Yellow!')}
              </span>
            </div>
            <div
              style={{
                height: 10,
                borderRadius: 999,
                background: 'linear-gradient(90deg, #1b0c41 0%, #4a0c6b 24%, #8c2981 48%, #de4968 70%, #fe9f6d 86%, #fcfdbf 100%)',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            />
            {(activeSet.depthLegend_zh || activeSet.depthLegend_en) && (
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                {lang === 'zh' ? activeSet.depthLegend_zh : activeSet.depthLegend_en}
              </div>
            )}
          </div>
        )}

        {/* Clickable Diagnostic Hotspots Strip */}
        {hotspots.length > 0 && (
          <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', fontWeight: 700, color: 'var(--accent-amber)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Eye size={12} />
              {t('點擊細節放大點：', 'ZOOM TO HOTSPOT:')}
            </span>
            {hotspots.map((hs, i) => (
              <button
                key={i}
                type="button"
                className={`pill-tab ${activeHotspotIdx === i ? 'active' : ''}`}
                style={{ padding: '4px 11px', fontSize: '0.76rem' }}
                onClick={() => focusHotspot(i)}
              >
                #{i + 1} {lang === 'zh' ? hs.label_zh : hs.label_en}
              </button>
            ))}
          </div>
        )}

        {activeHotspotIdx !== null && hotspots[activeHotspotIdx] && (
          <div
            style={{
              marginTop: 10,
              padding: '10px 13px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-amber-soft)',
              borderLeft: '3px solid var(--accent-amber)',
              fontSize: '0.83rem',
              color: 'var(--ink-primary)',
            }}
          >
            <strong style={{ color: 'var(--accent-amber)', marginRight: 6 }}>
              #{activeHotspotIdx + 1} {lang === 'zh' ? hotspots[activeHotspotIdx].label_zh : hotspots[activeHotspotIdx].label_en}:
            </strong>
            {lang === 'zh' ? hotspots[activeHotspotIdx].note_zh : hotspots[activeHotspotIdx].note_en}
          </div>
        )}

        {/* Per-Layer Side-by-Side Metric & Diagnosis Comparison */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px', marginTop: 14 }}>
          {[
            { tag: 'A', layer: leftLayer },
            { tag: 'B', layer: rightLayer },
          ].map(({ tag, layer }) => {
            if (!layer) return null;
            const bClass = ROLE_BADGE_CLASS[layer.role] || 'primary';
            return (
              <div
                key={tag}
                style={{
                  padding: '13px 15px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
                  <span className={`mono-badge ${bClass}`}>
                    {tag} · {roleTagLabel(layer.role)}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--ink-primary)' }}>
                    {lang === 'zh' ? layer.label_zh : layer.label_en}
                  </span>
                  {(layer.badge_zh || layer.badge_en) && (
                    <span className="mono-badge muted" style={{ fontSize: '0.67rem' }}>
                      {lang === 'zh' ? layer.badge_zh : layer.badge_en}
                    </span>
                  )}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-primary)', fontWeight: 600, marginBottom: 4 }}>
                  {lang === 'zh' ? layer.metricsSummary_zh : layer.metricsSummary_en}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', lineHeight: 1.52 }}>
                  {lang === 'zh' ? layer.diagnosis_zh : layer.diagnosis_en}
                </div>
              </div>
            );
          })}
        </div>

        {(activeSet.keyTakeaway_zh || activeSet.keyTakeaway_en) && (
          <div
            style={{
              marginTop: 12,
              padding: '11px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-emerald-soft)',
              border: '1px solid var(--accent-emerald-border)',
              fontSize: '0.84rem',
              color: 'var(--ink-primary)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <Sparkles size={15} style={{ color: 'var(--accent-emerald)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: 'var(--accent-emerald)', marginRight: 6 }}>
                {t('對照結論：', 'Visual Takeaway:')}
              </strong>
              {lang === 'zh' ? activeSet.keyTakeaway_zh : activeSet.keyTakeaway_en}
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('所有比對畫面皆附原圖對照、RGB 輪廓疊合滑桿、同步準心與深度色票，一眼看懂模型是否抓準物理距離', 'Always paired with Original RGB ref, RGB contour overlay, synced pixel crosshair & depth colorbar')}</span>
        <span>{t(`目前場景 ${setIdx + 1}/${sets.length}`, `Scenario ${setIdx + 1}/${sets.length}`)}</span>
      </div>

      {/* Phase 10: Unified 82vh Sync Zoom Modal (Original RGB + Layer A + Layer B) */}
      <ZoomInspectModal
        open={zoomModalOpen}
        onClose={() => setZoomModalOpen(false)}
        testId="loupe-zoom-modal"
        title={lang === 'zh' ? activeSet.title_zh : activeSet.title_en}
        initialViewMode="grid"
        showRgbOverlayControl={canOverlayRgb}
        rgbOverlaySrc={originRgbSrc}
        initialRgbOverlayPct={rgbOverlayPct}
        showDepthLegend={hasDepthContext}
        depthLegendText={lang === 'zh' ? activeSet.depthLegend_zh : activeSet.depthLegend_en}
        stepper={{
          label: `${t('場景', 'Scene')} ${setIdx + 1}/${sets.length}`,
          onPrev: () => setSetIdx((p) => (p - 1 + sets.length) % sets.length),
          onNext: () => setSetIdx((p) => (p + 1) % sets.length),
        }}
        tiles={[
          ...(hasOriginRef
            ? [
                {
                  key: 'origin_ref',
                  badge: `REF · ${t('原圖對照 Original RGB', 'Original RGB Ref')}`,
                  metric: '100% PS5 GT',
                  cls: 'primary' as const,
                  src: originRgbSrc,
                },
              ]
            : []),
          {
            key: `left_${leftLayer?.id}`,
            badge: `A · ${lang === 'zh' ? leftLayer?.label_zh : leftLayer?.label_en}`,
            metric: roleTagLabel(leftLayer?.role),
            cls: ROLE_BADGE_CLASS[leftLayer?.role] || 'primary',
            src: leftSrc,
            supportsRgbOverlay: leftLayer?.role !== 'origin',
          },
          {
            key: `right_${rightLayer?.id}`,
            badge: `B · ${lang === 'zh' ? rightLayer?.label_zh : rightLayer?.label_en}`,
            metric: roleTagLabel(rightLayer?.role),
            cls: ROLE_BADGE_CLASS[rightLayer?.role] || 'emerald',
            src: rightSrc,
            supportsRgbOverlay: rightLayer?.role !== 'origin',
          },
        ]}
      />
    </div>
  );
};
