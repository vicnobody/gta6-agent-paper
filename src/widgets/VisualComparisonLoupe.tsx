import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, SlidersHorizontal, Crosshair, Sparkles, Eye, ArrowLeftRight } from 'lucide-react';
import { useApp } from '../utils/i18n';

function resolveCompareImg(path?: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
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
    setLeftId(activeSet.defaultLeftLayerId || layers[0].id);
    setRightId(activeSet.defaultRightLayerId || layers[layers.length - 1].id);
    setSplitPct(50);
    setActiveHotspotIdx(null);
    setPan({ x: 50, y: 50 });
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

  const updateSplitFromClientX = (clientX: number) => {
    const el = splitContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPct(Math.max(4, Math.min(96, pct)));
  };

  const handleLoupePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom === 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
    setPan({ x, y });
  };

  const focusHotspot = (idx: number) => {
    const hs = hotspots[idx];
    if (!hs) return;
    setActiveHotspotIdx(idx);
    setPan({ x: Number(hs.xPct ?? 50), y: Number(hs.yPct ?? 50) });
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

  const swapLayers = () => {
    setLeftId(rightLayer?.id || '');
    setRightId(leftLayer?.id || '');
  };

  return (
    <div className="widget-frame" id="widget-visual-ab-loupe">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <ZoomIn size={13} />
            <span>
              {t('互動放大鏡前後比對 · ORIGIN / TEACHER / GOLDEN / OLD vs. DISTILLED', 'INTERACTIVE A/B LOUPE · ORIGIN / TEACHER / GOLDEN / DISTILLED')}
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
        </div>
      </div>

      <div className="widget-body">
        {/* Scenario Switcher Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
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

        {/* Main Interactive Stage: Split Wipe OR Synchronized 2x/4x Loupe */}
        {inspectMode === 'split' ? (
          <div>
            <div
              ref={splitContainerRef}
              className="loupe-split-stage"
              style={{ aspectRatio: stageAspect }}
              onPointerDown={(e) => {
                draggingSplitRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateSplitFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (draggingSplitRef.current) updateSplitFromClientX(e.clientX);
              }}
              onPointerUp={() => {
                draggingSplitRef.current = false;
              }}
            >
              {/* Base (Right / B) Image */}
              <img
                src={rightSrc}
                alt={lang === 'zh' ? rightLayer?.label_zh : rightLayer?.label_en}
                draggable={false}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
              />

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
                  background: 'rgba(10,14,22,0.84)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  color: '#f8fafc',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  pointerEvents: 'none',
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
                  background: 'rgba(10,14,22,0.84)',
                  border: '1px solid rgba(52,211,153,0.55)',
                  color: '#a7f3d0',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  pointerEvents: 'none',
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
                    }}
                  >
                    {i + 1}
                  </button>
                );
              })}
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
          /* Synchronized 1x / 2x / 4x Magnifying Loupe Grid */
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 8, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <span>
                <Crosshair size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                {t('在任一側畫面上滑動滑鼠，兩側將以完全同步座標放大比對細節！', 'Hover or pan either panel to inspect the exact same pixel coordinates at 2×/4× magnification.')}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                Focus ({pan.x.toFixed(0)}%, {pan.y.toFixed(0)}%) · {zoom}×
              </span>
            </div>

            <div className="loupe-zoom-grid">
              {[
                { side: 'A', layer: leftLayer, src: leftSrc },
                { side: 'B', layer: rightLayer, src: rightSrc },
              ].map(({ side, layer, src }) => (
                <div
                  key={side}
                  onPointerMove={handleLoupePointerMove}
                  style={{
                    position: 'relative',
                    aspectRatio: stageAspect,
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    border: '1px solid var(--border-medium)',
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
                  <span
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      padding: '3px 9px',
                      borderRadius: 6,
                      background: 'rgba(10,14,22,0.84)',
                      color: side === 'B' ? '#a7f3d0' : '#f8fafc',
                      border: side === 'B' ? '1px solid rgba(52,211,153,0.45)' : '1px solid rgba(255,255,255,0.2)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    {side}: {lang === 'zh' ? layer?.label_zh : layer?.label_en} ({zoom}×)
                  </span>
                </div>
              ))}
            </div>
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span className={`mono-badge ${bClass}`}>
                    {tag} · {lang === 'zh' ? layer.label_zh : layer.label_en}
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
        <span>{t('所有比對畫面皆為真實像素對齊裁切，支援拉桿拖曳與 2×/4× 同步放大鏡檢查', 'All comparison frames are pixel-aligned crops supporting split-wipe and 2×/4× synced zoom')}</span>
        <span>{t(`目前場景 ${setIdx + 1}/${sets.length}`, `Scenario ${setIdx + 1}/${sets.length}`)}</span>
      </div>
    </div>
  );
};
