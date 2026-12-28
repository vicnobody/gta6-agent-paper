import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Maximize2,
  GitBranch,
  Layers,
  ExternalLink,
  AlertOctagon,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import { ZoomInspectModal, type ZoomInspectTile } from '../components/ZoomInspectModal';

function resolveAsset(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface Props {
  chapterSpec: any | null;
  mediaManifest: any | null;
  jepaAddendum: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const V50JepaAblationLab: React.FC<Props> = ({
  chapterSpec,
  mediaManifest,
  jepaAddendum,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [catIdx, setCatIdx] = useState<number>(0);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [selectedJepaIdx, setSelectedJepaIdx] = useState<number>(3); // V-JEPA 2.1 default spotlight!

  const secC = chapterSpec?.sectionC_v50VJepa2HaltAblation;
  const verdict = secC?.goNoGoGateVerdict;
  const categories: any[] = useMemo(() => {
    const raw = secC?.fiveCategoryBreakdown;
    return Array.isArray(raw) ? raw : [];
  }, [secC]);

  const sheetsData = mediaManifest?.v50BenchmarkSheets;
  const sheets: any[] = Array.isArray(sheetsData?.sheets) ? sheetsData.sheets : [];
  const columns: any[] = Array.isArray(sheetsData?.columns) ? sheetsData.columns : [];

  const safeCatIdx = Math.min(catIdx, Math.max(0, categories.length - 1));
  const activeCat = categories[safeCatIdx];
  const activeSheet =
    sheets.find((s) => s.category === activeCat?.categoryId) ?? sheets[safeCatIdx] ?? sheets[0];

  const jepaLineage: any[] = useMemo(() => {
    const raw = jepaAddendum?.jepa_family_lineage;
    return Array.isArray(raw) ? raw : [];
  }, [jepaAddendum]);

  const fourWayTable = jepaAddendum?.four_way_comparative_table;

  const zoomTiles: ZoomInspectTile[] = useMemo(() => {
    return sheets.map((sh) => ({
      key: sh.category || sh.id,
      badge: lang === 'zh' ? sh.title_zh : sh.title_en,
      metric: `V31 ${sh.metrics?.v31PsnrDb ?? '—'} dB vs V50 ${sh.metrics?.v50PsnrDb ?? '—'} dB`,
      cls: 'crimson' as const,
      src: resolveAsset(sh.imagePath),
    }));
  }, [sheets, lang]);

  const MetricCompareRow: React.FC<{
    label: string;
    v31Val: number | null | undefined;
    v50Val: number | null | undefined;
    unit: string;
    maxScale: number;
    lowerIsBetter?: boolean;
    decimals?: number;
  }> = ({ label, v31Val, v50Val, unit, maxScale, lowerIsBetter = false, decimals = 2 }) => {
    if (typeof v31Val !== 'number' || typeof v50Val !== 'number') return null;
    const v50Wins = lowerIsBetter ? v50Val < v31Val : v50Val > v31Val;
    const w31 = Math.max(4, Math.min(100, (Math.abs(v31Val) / maxScale) * 100));
    const w50 = Math.max(4, Math.min(100, (Math.abs(v50Val) / maxScale) * 100));
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
          <strong style={{ color: 'var(--ink-primary)' }}>{label}</strong>
          <span style={{ color: v50Wins ? 'var(--accent-emerald)' : 'var(--accent-crimson)', fontWeight: 700 }}>
            {v50Wins ? t('V5.0 勝', 'V5.0 Wins') : t('V3.1 勝', 'V3.1 Wins')}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr 78px', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
          <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>VisionV31</span>
          <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
            <div style={{ width: `${w31}%`, height: '100%', background: '#2563eb', borderRadius: 99 }} />
          </div>
          <span style={{ textAlign: 'right', color: 'var(--ink-primary)', fontWeight: 700 }}>
            {v31Val.toFixed(decimals)}{unit}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr 78px', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
          <span style={{ color: '#e11d48', fontWeight: 700 }}>V5.0 JEPA</span>
          <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
            <div style={{ width: `${w50}%`, height: '100%', background: v50Wins ? '#10b981' : '#e11d48', borderRadius: 99 }} />
          </div>
          <span style={{ textAlign: 'right', color: v50Wins ? 'var(--accent-emerald)' : 'var(--accent-crimson)', fontWeight: 700 }}>
            {v50Val.toFixed(decimals)}{unit}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="widget-frame" id="widget-v50-jepa-ablation" data-testid="v50-jepa-ablation">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <ShieldAlert size={13} />
            <span>
              {t(
                'STAGE 5 嚴格消融實驗室 · V5.0 (V-JEPA 2 ViT-L) 3 關 Go/No-Go 熔斷決策與五類盲測圖鑑',
                'STAGE 5 HARD ABLATION LAB · V5.0 (V-JEPA 2 ViT-L) 3-GATE GO/NO-GO VERDICT & 5-CATEGORY PROOF SHEETS'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '為什麼沒有採用 V5.0（V-JEPA 2 純潛空間蒸餾）？三關實證、5 類盲測與 V-JEPA 2.1 文獻印證',
                'Why We Halted V5.0 (V-JEPA 2 Pure Distillation): 3-Gate Verdict, 5-Category Proof Sheets & V-JEPA 2.1 Convergence'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '嚴格同基準 600 步 Stop-Grad 讀出（315,006 幀，10.591M V5.0 vs. 9.106M VisionV31）：V5.0 橫掃光照不變性 (+0.0298) 與運動量級 (15.4×)，但高頻剛體幾何大失血 (-6.35 dB, 深度 1.54×) 且 Gate 1 預測光流敗北，觸發 HALT_SAVE_COMPUTE！',
                'Matched 600-step Stop-Grad readout (315,006 frames, 10.591M V5.0 vs 9.106M V31): V5.0 swept photometric invariance (+0.0298) and motion magnitude (15.4x), yet blurred rigid geometry (-6.35 dB, 1.54x Depth MAE) and failed Gate 1 predictive flow -> HALT_SAVE_COMPUTE!'
              )}
          </p>
        </div>

        <span
          data-testid="v50-verdict-badge"
          className="mono-badge crimson"
          style={{ fontSize: '0.76rem', fontWeight: 800, padding: '6px 12px', alignSelf: 'center' }}
        >
          <AlertOctagon size={14} />
          {verdict?.decision || 'HALT_SAVE_COMPUTE'} · VM {verdict?.vmStateAfterDecision || 'TERMINATED'} ({verdict?.ongoingCloudCost || 'USD 0/hr'})
        </span>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* ================================================================
            1. HARD 3-GATE GO / NO-GO VERDICT CARDS
           ================================================================ */}
        <div
          data-testid="v50-three-gates"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}
        >
          {/* Gate 1: FAIL */}
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--accent-crimson-soft)', border: '1.8px solid var(--accent-crimson)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span className="mono-badge crimson" style={{ fontWeight: 800 }}>
                <XCircle size={12} /> GATE 1 · FAIL
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', color: 'var(--accent-crimson)', fontWeight: 700 }}>
                +5f Flow Probe
              </span>
            </div>
            <strong style={{ fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
              {t('預測性 +5f 光流探針敗北（觸發停損！）', 'Predictive +5f Optical Flow Probe FAILED (Triggers Halt!)')}
            </strong>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-crimson)', fontWeight: 700 }}>
              V5.0 EPE 10.830 px (R²=-0.2613) vs V3.1 10.146 px (-0.1597)
            </div>
            <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
              {t(
                '遮擋區 EPE 更惡化至 15.95 vs 11.44 px；唯運動量級 Pearson r 暴衝 15.4×（0.1766 vs 0.0115），證明它學到抽象動量卻失去精確像素方向。',
                'Occluded EPE worsens to 15.95 vs 11.44 px; motion magnitude Pearson r surges 15.4x (0.1766 vs 0.0115), proving abstract momentum without crisp spatial direction.'
              )}
            </div>
          </div>

          {/* Gate 2: PASS */}
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--accent-emerald-soft)', border: '1.5px solid var(--accent-emerald-border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span className="mono-badge emerald" style={{ fontWeight: 800 }}>
                <CheckCircle2 size={12} /> GATE 2 · PASS (5/5)
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                Photometric Constancy
              </span>
            </div>
            <strong style={{ fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
              {t('光照不變性 5/5 類別全數完勝！', 'Illumination Constancy Sweeps 5/5 Categories!')}
            </strong>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
              V5.0 0.9877 vs V3.1 0.9579 (+0.0298 overall)
            </div>
            <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
              {t(
                '面對夜間頭燈眩光與劇烈日影切換時潛碼極度穩定（夜駕 0.9898、障礙 0.9895），展現 JEPA 濾除無關光影雜訊的真正強項。',
                'Rock-solid latent invariance under headlight glare and harsh shadows (night 0.9898, obstacles 0.9895), confirming JEPA strength in filtering illumination noise.'
              )}
            </div>
          </div>

          {/* Gate 3: FLOOR PASS / GEOMETRY LOSS */}
          <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--accent-amber-soft)', border: '1.5px solid var(--accent-amber-border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span className="mono-badge amber" style={{ fontWeight: 800 }}>
                <CheckCircle2 size={12} /> GATE 3 · FLOOR PASS (BLUR!)
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', color: 'var(--accent-amber)', fontWeight: 700 }}>
                Geometry & Depth Audit
              </span>
            </div>
            <strong style={{ fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
              {t('低空掠過 20 dB 底線，但剛體幾何與深度重挫！', 'Clears 20 dB Floor, Yet Rigid Geometry & Depth Collapse!')}
            </strong>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-crimson)', fontWeight: 700 }}>
              22.39 vs 28.74 dB (-6.35 dB) · Depth MAE 0.0715 vs 0.0465 (1.54×)
            </div>
            <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
              {t(
                '過彎路口深度誤差惡化 1.88×（0.0517 vs 0.0275）！對 60Hz 避障而言，模糊細標誌柱與防撞墩會直接撞牆，絕不能取代 V31。',
                'Depth error nearly doubles (1.88x) on turns (0.0517 vs 0.0275)! For 60Hz driving, blurring sign poles and curbs is fatal—cannot replace VisionV31.'
              )}
            </div>
          </div>
        </div>

        {/* ================================================================
            2. INTERACTIVE 5-CATEGORY REAL PROOF-SHEET INSPECTOR
           ================================================================ */}
        <div
          data-testid="v50-category-inspector"
          style={{
            padding: '15px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-medium)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div className="pill-tabs">
              {categories.map((cat, idx) => (
                <button
                  key={cat.categoryId}
                  type="button"
                  data-testid={`v50-cat-tab-${cat.categoryId}`}
                  className={`pill-tab ${idx === safeCatIdx ? 'active' : ''}`}
                  style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                  onClick={() => setCatIdx(idx)}
                >
                  {idx + 1}. {lang === 'zh' ? cat.title_zh : cat.title_en}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="v50-open-zoom-btn"
              className="pill-tab active"
              style={{ fontWeight: 700, padding: '5px 12px', fontSize: '0.75rem' }}
              onClick={() => setZoomOpen(true)}
            >
              <Maximize2 size={13} />
              {t('🔍 82vh 放大檢視 6 欄盲測大圖', '🔍 82vh Zoom 6-Col Proof Sheet')}
            </button>
          </div>

          {/* Per-Category Comparison Metric Bars */}
          {activeCat && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
              <MetricCompareRow
                label={t('Matched-SG 重建 PSNR', 'Matched-SG Recon PSNR')}
                v31Val={activeCat.v31?.matchedStopGradPsnrDb}
                v50Val={activeCat.v50?.matchedStopGradPsnrDb}
                unit=" dB"
                maxScale={35}
                decimals={2}
              />
              <MetricCompareRow
                label={t('Matched-SG 結構 SSIM', 'Matched-SG SSIM')}
                v31Val={activeCat.v31?.matchedStopGradSsim}
                v50Val={activeCat.v50?.matchedStopGradSsim}
                unit=""
                maxScale={1.0}
                decimals={4}
              />
              <MetricCompareRow
                label={t('3D 深度 MAE (越低越佳)', '3D Depth MAE (Lower=Better)')}
                v31Val={activeCat.v31?.depthMae}
                v50Val={activeCat.v50?.depthMae}
                unit=""
                maxScale={0.11}
                lowerIsBetter={true}
                decimals={4}
              />
              <MetricCompareRow
                label={t('+5f 預測光流 EPE (越低越佳)', '+5f Flow EPE (Lower=Better)')}
                v31Val={activeCat.v31?.flowEpePx}
                v50Val={activeCat.v50?.flowEpePx}
                unit=" px"
                maxScale={15}
                lowerIsBetter={true}
                decimals={2}
              />
              <MetricCompareRow
                label={t('光照不變性 Photo Cos', 'Photometric Constancy Cos')}
                v31Val={activeCat.v31?.photoCosCentered}
                v50Val={activeCat.v50?.photoCosCentered}
                unit=""
                maxScale={1.0}
                decimals={4}
              />
              <MetricCompareRow
                label={t('25% 遮擋餘弦 Occ Cos', '25% Occlusion Cosine')}
                v31Val={activeCat.v31?.occ25CosCentered}
                v50Val={activeCat.v50?.occ25CosCentered}
                unit=""
                maxScale={1.0}
                decimals={4}
              />
            </div>
          )}

          {/* 6-Column Header Legend */}
          {columns.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 6 }}>
              {columns.map((c: any) => (
                <div
                  key={c.col}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 5,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.66rem',
                    color: c.col === 3 || c.col === 5 ? 'var(--accent-crimson)' : c.col === 2 || c.col === 4 ? 'var(--accent-primary)' : 'var(--ink-secondary)',
                    fontWeight: 700,
                  }}
                >
                  {lang === 'zh' ? c.label_zh : c.label_en}
                </div>
              ))}
            </div>
          )}

          {/* Real 6-Column Proof Sheet Image */}
          {activeSheet && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                onClick={() => setZoomOpen(true)}
                style={{
                  position: 'relative',
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: '1px solid var(--border-medium)',
                  cursor: 'zoom-in',
                  background: '#090d14',
                }}
                title={t('點擊開啟 82vh 高解析縮放檢視', 'Click to open 82vh full-res zoom modal')}
              >
                <img
                  src={resolveAsset(activeSheet.imagePath)}
                  alt={lang === 'zh' ? activeSheet.title_zh : activeSheet.title_en}
                  loading="lazy"
                  style={{ width: '100%', maxHeight: 460, objectFit: 'cover', objectPosition: 'top', display: 'block' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    right: 10,
                    bottom: 10,
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'rgba(12,18,32,0.86)',
                    color: '#f8fafc',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Maximize2 size={12} /> {activeSheet.width}×{activeSheet.height} · {t('點擊全圖縮放 (10 列未見盲測)', 'Click to zoom all 10 unseen rows')}
                </span>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', lineHeight: 1.52 }}>
                <strong style={{ color: 'var(--ink-primary)', marginRight: 6 }}>
                  {lang === 'zh' ? activeSheet.title_zh : activeSheet.title_en}:
                </strong>
                {lang === 'zh' ? activeSheet.caption_zh : activeSheet.caption_en}
              </div>
            </div>
          )}
        </div>

        {/* ================================================================
            3. JEPA 4-GENERATION EVOLUTION STRIP (2023 -> 2026 V-JEPA 2.1)
           ================================================================ */}
        {jepaLineage.length > 0 && (
          <div
            data-testid="v50-jepa-lineage"
            style={{
              padding: '14px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
              <GitBranch size={14} style={{ color: 'var(--accent-violet)' }} />
              <span>
                {t(
                  'JEPA 世界模型四代演化譜系（2023 → 2026）：為何 V-JEPA 2.1 獨立證實我們的消融發現？',
                  '4-Generation JEPA Family Lineage (2023 -> 2026): How V-JEPA 2.1 Independently Confirms Our Diagnosis'
                )}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              {jepaLineage.map((item, idx) => {
                const active = idx === selectedJepaIdx;
                const is21 = String(item.id).includes('21');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedJepaIdx(idx)}
                    style={{
                      textAlign: 'left',
                      padding: '11px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: active
                        ? `2px solid ${is21 ? 'var(--accent-emerald)' : 'var(--accent-violet)'}`
                        : '1px solid var(--border-hairline)',
                      background: active
                        ? `color-mix(in srgb, ${is21 ? 'var(--accent-emerald)' : 'var(--accent-violet)'} 8%, var(--bg-elevated))`
                        : 'var(--bg-elevated)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <span className={`mono-badge ${is21 ? 'emerald' : 'violet'}`} style={{ fontSize: '0.67rem', fontWeight: 800 }}>
                        GEN {item.generation} · {item.year}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--ink-muted)' }}>
                        arXiv:{item.arxiv_id}
                      </span>
                    </div>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--ink-primary)' }}>{item.short_name}</strong>
                    <div style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)', lineHeight: 1.42 }}>
                      {item.venue}
                    </div>
                  </button>
                );
              })}
            </div>

            {jepaLineage[selectedJepaIdx] && (
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', borderLeft: '3.5px solid var(--accent-violet)', fontSize: '0.81rem', lineHeight: 1.54, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>
                    {jepaLineage[selectedJepaIdx].short_name} — {jepaLineage[selectedJepaIdx].full_title}
                  </strong>
                  {jepaLineage[selectedJepaIdx].url && (
                    <a
                      href={jepaLineage[selectedJepaIdx].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      arXiv:{jepaLineage[selectedJepaIdx].arxiv_id} <ExternalLink size={11} />
                    </a>
                  )}
                </div>
                <div style={{ color: 'var(--ink-secondary)' }}>
                  <strong>{t('核心機制：', 'Core Mechanism: ')}</strong>
                  {lang === 'zh'
                    ? jepaLineage[selectedJepaIdx].core_mechanism_zh
                    : jepaLineage[selectedJepaIdx].core_mechanism_en}
                </div>
                <div style={{ color: 'var(--ink-primary)' }}>
                  <strong style={{ color: 'var(--accent-emerald)' }}>
                    {t('對本專案 V4.1 / V5.0 的直接啟示：', 'Direct Implication for V4.1 / V5.0: ')}
                  </strong>
                  {lang === 'zh'
                    ? jepaLineage[selectedJepaIdx].relevance_to_v41_v50_zh
                    : jepaLineage[selectedJepaIdx].relevance_to_v41_v50_en}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            4. FOUR-WAY ARCHITECTURE TRADE-OFF MATRIX
           ================================================================ */}
        {fourWayTable && Array.isArray(fourWayTable.rows) && (
          <div
            data-testid="v50-four-way-matrix"
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
              <Layers size={14} style={{ color: 'var(--accent-primary)' }} />
              <span>{lang === 'zh' ? fourWayTable.title_zh : fourWayTable.title_en}</span>
            </div>
            <div className="paper-table-wrap">
              <table className="paper-table" style={{ fontSize: '0.78rem' }}>
                <thead>
                  <tr>
                    {(fourWayTable.columns ?? []).map((col: any) => (
                      <th key={col.id}>{lang === 'zh' ? col.label_zh : col.label_en}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {fourWayTable.rows.map((r: any) => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
                        {lang === 'zh' ? r.dimension_zh : r.dimension_en}
                      </td>
                      <td>{lang === 'zh' ? r.pixel_diffusion_zh : r.pixel_diffusion_en}</td>
                      <td>{lang === 'zh' ? r.vjepa2_zh : r.vjepa2_en}</td>
                      <td>{lang === 'zh' ? r.vjepa21_zh : r.vjepa21_en}</td>
                      <td style={{ background: 'color-mix(in srgb, var(--accent-emerald) 6%, transparent)', fontWeight: 600, color: 'var(--ink-primary)' }}>
                        {lang === 'zh' ? r.ours_v41_voxel_zh : r.ours_v41_voxel_en}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '資料來源：v50_go_nogo_gate.json · v50_jepa_vs_v31_benchmark_report.md · jepa_lit_addendum.json',
            'Source: v50_go_nogo_gate.json, v50_jepa_vs_v31_benchmark_report.md & jepa_lit_addendum.json'
          )}
        </span>
        <span>{t('硬閘門紀律：數據不達標即熔斷省算力 (HALT_SAVE_COMPUTE)', 'Hard-Gate Discipline: HALT_SAVE_COMPUTE when metrics miss')}</span>
      </div>

      <ZoomInspectModal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        testId="v50-sheet-zoom-modal"
        title={t('V5.0 JEPA vs. VisionV31 六欄盲測全圖檢視 (5 大類別)', 'V5.0 JEPA vs. VisionV31 6-Column Proof Sheet Inspector (5 Categories)')}
        initialViewMode="single"
        initialTileKey={activeSheet?.category || activeSheet?.id || 'day_highway'}
        stepper={{
          label: `${safeCatIdx + 1} / ${Math.max(1, categories.length)} · ${lang === 'zh' ? activeCat?.title_zh : activeCat?.title_en}`,
          onPrev: () => setCatIdx((prev) => (prev - 1 + categories.length) % Math.max(1, categories.length)),
          onNext: () => setCatIdx((prev) => (prev + 1) % Math.max(1, categories.length)),
        }}
        tiles={zoomTiles}
      />
    </div>
  );
};
