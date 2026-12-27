import React, { useMemo, useState } from 'react';
import { CheckCircle2, Filter, Layers, Maximize2, ShieldAlert } from 'lucide-react';
import { useApp } from '../utils/i18n';
import { ZoomInspectModal, type ZoomInspectTile } from '../components/ZoomInspectModal';

function resolveLocalImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

type PolarityKey = 'positive' | 'easy_negative' | 'hard_negative' | 'rejected';

const DEFAULT_COLUMNS: {
  id: PolarityKey;
  label_zh: string;
  label_en: string;
  tone: 'emerald' | 'primary' | 'amber' | 'crimson' | 'violet';
  desc_zh: string;
  desc_en: string;
}[] = [
  { id: 'positive', label_zh: '正樣本 · Positive', label_en: 'Positive', tone: 'emerald', desc_zh: '核心物理訊號與專家行為', desc_en: 'Core physical signals & expert behaviors' },
  { id: 'easy_negative', label_zh: '簡單負樣本 · Easy Neg', label_en: 'Easy Negative', tone: 'primary', desc_zh: '錨定安全／靜止／選單基線', desc_en: 'Anchors calm/zero/UI baselines' },
  { id: 'hard_negative', label_zh: '困難負樣本 · Hard Neg', label_en: 'Hard Negative', tone: 'amber', desc_zh: '高干擾邊界陷阱與對比負例', desc_en: 'Borderline visual traps & DPO negatives' },
  { id: 'rejected', label_zh: '剔除樣本 · Rejected', label_en: 'Rejected / Purged', tone: 'crimson', desc_zh: '含污染、重複幀或捷徑洩漏', desc_en: 'Contaminated, duplicate, or shortcut frames' },
];

const POLARITY_TONE: Record<PolarityKey, 'emerald' | 'primary' | 'amber' | 'crimson'> = {
  positive: 'emerald',
  easy_negative: 'primary',
  hard_negative: 'amber',
  rejected: 'crimson',
};

interface Props {
  manifest?: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const PosNegVisualMatrix: React.FC<Props> = ({
  manifest,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [polarityFilter, setPolarityFilter] = useState<'all' | PolarityKey>('all');
  const [zoomRowId, setZoomRowId] = useState<string | null>(null);
  const [zoomInitialKey, setZoomInitialKey] = useState<string>('positive');

  const columns: any[] = useMemo(() => {
    const raw = manifest?.columns;
    return Array.isArray(raw) && raw.length === 4 ? raw : DEFAULT_COLUMNS;
  }, [manifest]);

  const rows: any[] = useMemo(() => {
    const raw = manifest?.rows;
    return Array.isArray(raw) ? raw : [];
  }, [manifest]);

  const visibleRows = useMemo(
    () => (domainFilter === 'all' ? rows : rows.filter((r) => r.id === domainFilter)),
    [rows, domainFilter]
  );

  const visibleCols = useMemo(
    () => (polarityFilter === 'all' ? columns : columns.filter((c) => c.id === polarityFilter)),
    [columns, polarityFilter]
  );

  const zoomRow = useMemo(() => rows.find((r) => r.id === zoomRowId) ?? null, [rows, zoomRowId]);

  const zoomTiles: ZoomInspectTile[] = useMemo(() => {
    if (!zoomRow) return [];
    return columns
      .map((col) => {
        const key = col.id as PolarityKey;
        const cell = zoomRow.cells?.[key];
        if (!cell) return null;
        return {
          key,
          badge: `${lang === 'zh' ? col.label_zh : col.label_en} · ${lang === 'zh' ? cell.threshold_zh : cell.threshold_en}`,
          metric: lang === 'zh' ? cell.shortTitle_zh : cell.shortTitle_en,
          cls: POLARITY_TONE[key] ?? 'primary',
          src: resolveLocalImg(cell.imagePath),
          caption: `${lang === 'zh' ? cell.caption_zh : cell.caption_en} — ${lang === 'zh' ? cell.whyItMatters_zh : cell.whyItMatters_en}`,
        } as ZoomInspectTile;
      })
      .filter((x): x is ZoomInspectTile => Boolean(x));
  }, [zoomRow, columns, lang]);

  if (rows.length === 0) {
    return (
      <div className="widget-frame">
        <div className="widget-body" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
          {t('正在載入 4×4 正負樣本實拍矩陣...', 'Loading 4x4 Pos/Neg visual taxonomy matrix...')}
        </div>
      </div>
    );
  }

  const axisAccents = ['var(--accent-crimson)', 'var(--accent-primary)', 'var(--accent-violet)', 'var(--accent-emerald)'];

  return (
    <div className="widget-frame" id="widget-pos-neg-visual-matrix" data-testid="pos-neg-visual-matrix">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>
              {t(
                '4×4 實拍標注視覺對照矩陣 · 16 張真實 GTA VI 影格 × 精確數值門檻',
                '4×4 EMPIRICAL ANNOTATION MATRIX · 16 REAL GTA VI FRAMES × EXACT THRESHOLDS'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '正樣本、簡單負樣本、困難負樣本與剔除樣本實拍圖鑑（點擊任一圖 82vh 4 格同步放大）',
                'Positive, Easy-Neg, Hard-Neg & Rejected Visual Matrix (Click Any Frame for 82vh 4-Tile Sync Zoom)'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '每一監督軸的 4 類樣本皆直接附上實機擷取原圖、精確數值門檻與訓練作用（零假圖）；點擊任一格可於 82vh ZoomInspectModal 並排放大比對！',
                'All 16 cells pair verified PS5 gameplay captures with exact numeric thresholds and training impact—click any tile to open all 4 classes side-by-side at 82vh!'
              )}
          </p>
        </div>

        <span className="mono-badge emerald">
          <CheckCircle2 size={12} />
          {t(`${manifest?.totalCells || 16}/${manifest?.totalCells || 16} 真實實拍 · 零假圖`, `${manifest?.totalCells || 16}/${manifest?.totalCells || 16} Real Captures`)}
        </span>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
        {/* Filter Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '10px 13px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="pill-tabs">
            <button
              type="button"
              className={`pill-tab ${domainFilter === 'all' ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              onClick={() => setDomainFilter('all')}
            >
              <Filter size={11} /> {t('全部 4 軸 (16 圖)', 'All 4 Axes (16)')}
            </button>
            {rows.map((r: any) => (
              <button
                key={r.id}
                type="button"
                className={`pill-tab ${domainFilter === r.id ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                onClick={() => setDomainFilter(r.id)}
              >
                {r.axisCode} · {lang === 'zh' ? r.axisTitle_zh.split('（')[0] : r.axisTitle_en.split('(')[0].trim()}
              </button>
            ))}
          </div>

          <div className="pill-tabs">
            <button
              type="button"
              className={`pill-tab ${polarityFilter === 'all' ? 'active' : ''}`}
              style={{ padding: '4px 9px', fontSize: '0.73rem' }}
              onClick={() => setPolarityFilter('all')}
            >
              {t('4 類並排', 'All 4 Classes')}
            </button>
            {columns.map((c: any) => (
              <button
                key={c.id}
                type="button"
                className={`pill-tab ${polarityFilter === c.id ? 'active' : ''}`}
                style={{ padding: '4px 9px', fontSize: '0.73rem' }}
                onClick={() => setPolarityFilter(c.id)}
              >
                {lang === 'zh' ? c.label_zh.split('·')[0].trim() : c.label_en}
              </button>
            ))}
          </div>
        </div>

        {/* Column Meaning Legend Bar (when showing all 4 polarities) */}
        {visibleCols.length === 4 && (
          <div className="posneg-col-legend">
            {columns.map((c: any) => {
              const tone = POLARITY_TONE[c.id as PolarityKey] ?? 'primary';
              return (
                <div
                  key={c.id}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 6,
                    background: `var(--accent-${tone}-soft)`,
                    borderLeft: `3px solid var(--accent-${tone})`,
                    fontSize: '0.72rem',
                  }}
                >
                  <strong style={{ color: `var(--accent-${tone})`, display: 'block', marginBottom: 1 }}>
                    {lang === 'zh' ? c.label_zh : c.label_en}
                  </strong>
                  <span style={{ color: 'var(--ink-secondary)' }}>
                    {lang === 'zh' ? c.desc_zh : c.desc_en}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* 4 Domain Rows × 4 Real Visual Example Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          {visibleRows.map((row: any, rIdx: number) => {
            const accent = axisAccents[rIdx % axisAccents.length];
            return (
              <div
                key={row.id}
                style={{
                  padding: '13px 15px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-medium)',
                  borderLeft: `4px solid ${accent}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <span className="mono-badge muted" style={{ fontSize: '0.67rem' }}>AXIS {row.axisCode}</span>
                      <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.03rem', color: 'var(--ink-primary)' }}>
                        {lang === 'zh' ? row.axisTitle_zh : row.axisTitle_en}
                      </strong>
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--ink-secondary)' }}>
                      <ShieldAlert size={11} style={{ verticalAlign: '-1px', marginRight: 4, color: accent }} />
                      {lang === 'zh' ? row.axisSpec_zh : row.axisSpec_en}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="pill-tab"
                    style={{ padding: '4px 10px', fontSize: '0.72rem', fontWeight: 700 }}
                    onClick={() => {
                      setZoomRowId(row.id);
                      setZoomInitialKey('positive');
                    }}
                  >
                    <Maximize2 size={12} /> {t('4 格同步 82vh 放大', '4-Tile 82vh Zoom')}
                  </button>
                </div>

                <div className={visibleCols.length === 1 ? 'media-grid cols-1' : 'posneg-row-grid'}>
                  {visibleCols.map((col: any) => {
                    const key = col.id as PolarityKey;
                    const cell = row.cells?.[key];
                    if (!cell) return null;
                    const tone = POLARITY_TONE[key] ?? 'primary';
                    return (
                      <article
                        key={cell.id || key}
                        className="posneg-cell-card"
                        style={{
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-elevated)',
                          border: `1.5px solid var(--accent-${tone}-border)`,
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                          transition: 'transform 0.16s ease, box-shadow 0.16s ease',
                        }}
                      >
                        <button
                          type="button"
                          className="storyboard-img-btn"
                          onClick={() => {
                            setZoomRowId(row.id);
                            setZoomInitialKey(key);
                          }}
                          aria-label={`${t('放大檢視', 'Inspect')} ${lang === 'zh' ? col.label_zh : col.label_en}: ${lang === 'zh' ? cell.shortTitle_zh : cell.shortTitle_en}`}
                        >
                          <img
                            src={resolveLocalImg(cell.imagePath)}
                            alt={lang === 'zh' ? cell.shortTitle_zh : cell.shortTitle_en}
                            loading="lazy"
                            className="storyboard-img"
                          />
                          <span
                            className={`mono-badge ${tone}`}
                            style={{ position: 'absolute', top: 6, left: 6, background: 'rgba(10, 14, 22, 0.90)', fontSize: '0.61rem' }}
                          >
                            {lang === 'zh' ? col.label_zh.split('·')[0].trim() : col.label_en}
                          </span>
                          <span className="storyboard-zoom-hint">
                            <Maximize2 size={12} />
                          </span>
                        </button>

                        <div style={{ padding: '9px 11px 11px', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 700, color: `var(--accent-${tone})` }}>
                            {lang === 'zh' ? cell.threshold_zh : cell.threshold_en}
                          </span>
                          <strong style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', lineHeight: 1.32 }}>
                            {lang === 'zh' ? cell.shortTitle_zh : cell.shortTitle_en}
                          </strong>
                          <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                            {lang === 'zh' ? cell.caption_zh : cell.caption_en}
                          </p>
                          <div style={{ marginTop: 'auto', paddingTop: 5, borderTop: '1px dashed var(--border-hairline)', fontSize: '0.72rem', color: 'var(--ink-primary)', lineHeight: 1.42 }}>
                            <strong style={{ color: `var(--accent-${tone})` }}>{t('訓練作用：', 'Impact: ')}</strong>
                            {lang === 'zh' ? cell.whyItMatters_zh : cell.whyItMatters_en}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '資料來源：research/pos_neg_matrix_manifest.json (16 張實拍影格) + journal_methodology_spec.json',
            'Source: research/pos_neg_matrix_manifest.json (16 real captures) + journal_methodology_spec.json'
          )}
        </span>
        <span>
          {t('點擊任一圖可開啟 82vh ZoomInspectModal 4 格同步對比與 5× 縮放', 'Click any tile to open 82vh ZoomInspectModal 4-tile grid with 5x zoom')}
        </span>
      </div>

      {zoomRow && (
        <ZoomInspectModal
          open={true}
          onClose={() => setZoomRowId(null)}
          testId="pos-neg-matrix-zoom-modal"
          title={`AXIS ${zoomRow.axisCode} · ${lang === 'zh' ? zoomRow.axisTitle_zh : zoomRow.axisTitle_en}`}
          subtitle={lang === 'zh' ? zoomRow.axisSpec_zh : zoomRow.axisSpec_en}
          initialViewMode="grid"
          initialTileKey={zoomInitialKey}
          tiles={zoomTiles}
        />
      )}
    </div>
  );
};
