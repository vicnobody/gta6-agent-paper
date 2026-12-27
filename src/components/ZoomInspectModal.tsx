import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Square,
  Layers,
  Crosshair,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../utils/i18n';

export interface ZoomInspectTile {
  key: string;
  badge: string;
  metric?: string;
  cls?: 'primary' | 'emerald' | 'amber' | 'violet' | 'crimson' | 'muted';
  src: string;
  secondarySrc?: string;
  imageStyle?: React.CSSProperties;
  secondaryStyle?: React.CSSProperties;
  supportsRgbOverlay?: boolean;
  caption?: string;
}

export interface ZoomInspectStepper {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  rangeMin?: number;
  rangeMax?: number;
  rangeValue?: number;
  onRangeChange?: (val: number) => void;
}

interface ZoomInspectModalProps {
  open: boolean;
  onClose: () => void;
  testId?: string;
  title: string;
  subtitle?: string;
  tiles: ZoomInspectTile[];
  initialViewMode?: 'grid' | 'single';
  initialTileKey?: string;
  showRgbOverlayControl?: boolean;
  rgbOverlaySrc?: string;
  initialRgbOverlayPct?: number;
  showDepthLegend?: boolean;
  depthLegendText?: string;
  stepper?: ZoomInspectStepper;
  externalUrl?: string;
}

export const ZoomInspectModal: React.FC<ZoomInspectModalProps> = ({
  open,
  onClose,
  testId = 'zoom-inspect-modal',
  title,
  subtitle,
  tiles,
  initialViewMode = 'grid',
  initialTileKey,
  showRgbOverlayControl = false,
  rgbOverlaySrc,
  initialRgbOverlayPct = 0,
  showDepthLegend = false,
  depthLegendText,
  stepper,
  externalUrl,
}) => {
  const { t } = useApp();
  const isMultiTile = tiles.length > 1;
  const [viewMode, setViewMode] = useState<'grid' | 'single'>(isMultiTile ? initialViewMode : 'single');
  const [singleKey, setSingleKey] = useState<string>(initialTileKey || tiles[0]?.key || '');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rgbOverlayPct, setRgbOverlayPct] = useState<number>(initialRgbOverlayPct);
  const [crosshair, setCrosshair] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragOriginRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    setViewMode(tiles.length > 1 ? initialViewMode : 'single');
    setSingleKey(initialTileKey || tiles[0]?.key || '');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRgbOverlayPct(initialRgbOverlayPct);
  }, [open, initialViewMode, initialTileKey, initialRgbOverlayPct, tiles.length]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft' && stepper) {
        e.preventDefault();
        stepper.onPrev();
      } else if (e.key === 'ArrowRight' && stepper) {
        e.preventDefault();
        stepper.onNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => Math.min(5, Number((z + 0.5).toFixed(2))));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => {
          const next = Math.max(1, Number((z - 0.5).toFixed(2)));
          if (next <= 1) setPan({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, stepper]);

  if (!open || tiles.length === 0) return null;

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.max(1, Math.min(5, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (clamped <= 1) setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    applyZoom(zoom + delta);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCrosshair({
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100)),
    });

    if (isDragging && dragOriginRef.current && zoom > 1) {
      const dx = (e.clientX - dragOriginRef.current.clientX) / zoom;
      const dy = (e.clientY - dragOriginRef.current.clientY) / zoom;
      const maxPan = 220 * (zoom - 1);
      setPan({
        x: Math.max(-maxPan, Math.min(maxPan, dragOriginRef.current.panX + dx)),
        y: Math.max(-maxPan, Math.min(maxPan, dragOriginRef.current.panY + dy)),
      });
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const effectiveSingleKey = tiles.some((x) => x.key === singleKey) ? singleKey : tiles[0].key;
  const visibleTiles =
    viewMode === 'single' || !isMultiTile ? tiles.filter((tl) => tl.key === effectiveSingleKey) : tiles;

  const imgTransform = `scale(${zoom}) translate(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px)`;

  const gridStageClass =
    viewMode === 'single' || !isMultiTile
      ? 'block1-zoom-single-stage'
      : tiles.length === 2
      ? 'block1-zoom-grid-stage grid-2'
      : tiles.length === 3
      ? 'block1-zoom-grid-stage grid-3'
      : tiles.length === 4
      ? 'block1-zoom-grid-stage grid-4'
      : 'block1-zoom-grid-stage';

  const modalContent = (
    <div
      className="block1-zoom-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="block1-zoom-modal" data-testid={testId}>
        {/* TOP TOOLBAR */}
        <div className="block1-zoom-header">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {/* Sync Grid vs Single Tile toggle (only when >1 tile) */}
            {isMultiTile && (
              <div className="pill-tabs">
                <button
                  type="button"
                  data-testid="modal-view-grid"
                  className={`pill-tab ${viewMode === 'grid' ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid size={13} />
                  {t(`並排同步放大 (${tiles.length} 格)`, `Sync Grid (${tiles.length})`)}
                </button>
                <button
                  type="button"
                  data-testid="modal-view-single"
                  className={`pill-tab ${viewMode === 'single' ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                  onClick={() => setViewMode('single')}
                >
                  <Square size={13} />
                  {t('單張特寫', 'Single Tile')}
                </button>
              </div>
            )}

            {/* Zoom Controls 1x - 5x */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              <button
                type="button"
                data-testid="modal-zoom-out"
                className="pill-tab"
                style={{ padding: '4px 8px' }}
                onClick={() => applyZoom(zoom - 0.5)}
                title={t('縮小 (-)', 'Zoom Out (-)')}
              >
                <ZoomOut size={14} />
              </button>
              {[1, 2, 3, 4].map((z) => (
                <button
                  key={z}
                  type="button"
                  className={`pill-tab ${Math.abs(zoom - z) < 0.05 ? 'active' : ''}`}
                  style={{ padding: '4px 8px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}
                  onClick={() => applyZoom(z)}
                >
                  {z}×
                </button>
              ))}
              <button
                type="button"
                data-testid="modal-zoom-in"
                className="pill-tab"
                style={{ padding: '4px 8px' }}
                onClick={() => applyZoom(zoom + 0.5)}
                title={t('放大 (+)', 'Zoom In (+)')}
              >
                <ZoomIn size={14} />
              </button>
              <span
                data-testid="modal-zoom-level"
                className="mono-badge primary"
                style={{ fontSize: '0.72rem', minWidth: 46, justifyContent: 'center' }}
              >
                {zoom.toFixed(1)}×
              </span>
              <button
                type="button"
                className="pill-tab"
                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
              >
                <RotateCcw size={12} />
                {t('重置', 'Reset')}
              </button>
            </div>

            {/* Optional RGB Contour Overlay Slider */}
            {showRgbOverlayControl && rgbOverlaySrc && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 6, background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                <Layers size={12} style={{ color: 'var(--accent-primary)' }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', whiteSpace: 'nowrap' }}>
                  {t('原圖疊合', 'RGB Overlay')} {rgbOverlayPct}%
                </span>
                <input
                  type="range"
                  className="distill-slider"
                  style={{ width: 78 }}
                  min={0}
                  max={100}
                  step={5}
                  value={rgbOverlayPct}
                  aria-label={t('放大視窗原圖疊合比例', 'Modal RGB contour overlay opacity')}
                  onChange={(e) => setRgbOverlayPct(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          {/* Right: Optional Stepper / Scrubber + External Link + Close */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
            {stepper && (
              <>
                <button
                  type="button"
                  data-testid="modal-prev-sample"
                  className="pill-tab"
                  style={{ padding: '4px 9px', fontSize: '0.73rem' }}
                  onClick={stepper.onPrev}
                >
                  <ChevronLeft size={14} /> {t('上一個', 'Prev')}
                </button>
                <span data-testid="modal-sample-counter" className="mono-badge emerald" style={{ fontSize: '0.73rem' }}>
                  {stepper.label}
                </span>
                {typeof stepper.rangeMin === 'number' &&
                  typeof stepper.rangeMax === 'number' &&
                  typeof stepper.rangeValue === 'number' &&
                  stepper.onRangeChange && (
                    <input
                      type="range"
                      className="distill-slider"
                      style={{ width: 92 }}
                      min={stepper.rangeMin}
                      max={stepper.rangeMax}
                      step={1}
                      value={stepper.rangeValue}
                      aria-label={stepper.label}
                      onChange={(e) => stepper.onRangeChange?.(Number(e.target.value))}
                    />
                  )}
                <button
                  type="button"
                  data-testid="modal-next-sample"
                  className="pill-tab"
                  style={{ padding: '4px 9px', fontSize: '0.73rem' }}
                  onClick={stepper.onNext}
                >
                  {t('下一個', 'Next')} <ChevronRight size={14} />
                </button>
              </>
            )}

            {externalUrl && (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-tab"
                style={{ padding: '4px 9px', fontSize: '0.73rem', textDecoration: 'none' }}
              >
                {t('原檔', 'Source')} <ExternalLink size={12} />
              </a>
            )}

            <button
              type="button"
              data-testid="modal-close-btn"
              className="pill-tab"
              style={{ padding: '5px 9px', background: 'var(--accent-crimson-soft)', color: 'var(--accent-crimson)', borderColor: 'var(--accent-crimson-border)' }}
              onClick={onClose}
              aria-label={t('關閉放大檢視視窗', 'Close zoom inspection modal')}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Single-Tile Picker Strip (only when multi-tile & in Single Tile mode) */}
        {isMultiTile && viewMode === 'single' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: '7px 14px', borderBottom: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', flexShrink: 0 }}>
            {tiles.map((tl) => (
              <button
                key={tl.key}
                type="button"
                data-testid={`modal-tile-pill-${tl.key}`}
                className={`pill-tab ${effectiveSingleKey === tl.key ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.73rem', fontFamily: 'var(--font-mono)' }}
                onClick={() => setSingleKey(tl.key)}
              >
                {tl.badge}
              </button>
            ))}
          </div>
        )}

        {/* MAIN 82vh IMAGE VIEWPORT */}
        <div className={gridStageClass} onWheel={handleWheel}>
          {visibleTiles.map((tl, idx) => {
            const spanStyle =
              viewMode === 'grid' && tiles.length === 5
                ? { gridColumn: `span ${idx < 3 ? 2 : 3}` }
                : undefined;
            return (
              <div key={tl.key} className="block1-zoom-tile" style={spanStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, padding: '5px 10px', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-hairline)', flexShrink: 0 }}>
                  <span className={`mono-badge ${tl.cls || 'primary'}`} style={{ fontSize: '0.67rem' }}>{tl.badge}</span>
                  {tl.metric && (
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                      {tl.metric}
                    </span>
                  )}
                </div>

                <div
                  className="block1-zoom-img-viewport"
                  style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'crosshair' }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={() => {
                    setCrosshair(null);
                    setIsDragging(false);
                  }}
                >
                  <img
                    src={tl.src}
                    alt={tl.badge}
                    draggable={false}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      transform: imgTransform,
                      transformOrigin: 'center center',
                      transition: isDragging ? 'none' : 'transform 110ms ease-out',
                      display: 'block',
                      ...tl.imageStyle,
                    }}
                  />
                  {tl.secondarySrc && (
                    <img
                      src={tl.secondarySrc}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        transform: imgTransform,
                        transformOrigin: 'center center',
                        transition: isDragging ? 'none' : 'transform 110ms ease-out, opacity 240ms ease',
                        pointerEvents: 'none',
                        ...tl.secondaryStyle,
                      }}
                    />
                  )}
                  {tl.supportsRgbOverlay && rgbOverlaySrc && rgbOverlayPct > 0 && (
                    <img
                      src={rgbOverlaySrc}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        opacity: rgbOverlayPct / 100,
                        filter: 'contrast(1.12)',
                        transform: imgTransform,
                        transformOrigin: 'center center',
                        transition: isDragging ? 'none' : 'transform 110ms ease-out',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {crosshair && (
                    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}>
                      <div style={{ position: 'absolute', left: `${crosshair.x}%`, top: 0, bottom: 0, width: 1, background: 'rgba(56,189,248,0.85)' }} />
                      <div style={{ position: 'absolute', top: `${crosshair.y}%`, left: 0, right: 0, height: 1, background: 'rgba(56,189,248,0.85)' }} />
                      <div
                        style={{
                          position: 'absolute',
                          left: `${crosshair.x}%`,
                          top: `${crosshair.y}%`,
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          border: '2px solid #38bdf8',
                          boxShadow: '0 0 0 1.5px rgba(0,0,0,0.75)',
                          transform: 'translate(-50%, -50%)',
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* SLIM METRICS + COLORBAR FOOTER */}
        <div className="block1-zoom-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--ink-primary)' }}>
              {title}
            </strong>
            {subtitle && (
              <span style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>{subtitle}</span>
            )}
            {showDepthLegend && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.67rem' }}>
                <span style={{ color: '#818cf8' }}>{t('遠景・深紫', 'Far · Purple')}</span>
                <span style={{ display: 'inline-block', width: 92, height: 7, borderRadius: 999, background: 'linear-gradient(90deg, #1b0c41 0%, #781c6d 42%, #ed6925 78%, #fcffa4 100%)' }} />
                <span style={{ color: '#d97706' }}>{t('近障・亮黃', 'Near · Yellow')}</span>
              </div>
            )}
            {depthLegendText && (
              <span style={{ fontSize: '0.72rem', color: 'var(--ink-secondary)' }}>{depthLegendText}</span>
            )}
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Crosshair size={11} />
            {t('滾輪縮放 (1×–5×) · 拖曳同步平移 · Esc 關閉', 'Wheel Zoom (1x–5x) · Drag Sync Pan · Esc Close')}
          </span>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
};
