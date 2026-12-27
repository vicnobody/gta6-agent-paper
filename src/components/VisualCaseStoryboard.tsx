import React from 'react';
import { Film, ArrowRight, Maximize2, XCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { MediaItem } from '../types/paper';

function resolveImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

const EN_BADGE_REPLACEMENTS: [RegExp, string][] = [
  [/延遲/g, 'Lag'],
  [/思考中/g, 'Thinking'],
  [/行人擦肩/g, 'Near Miss'],
  [/僅移動數步/g, 'Barely Moved'],
  [/下橋/g, 'Ramp Exit'],
  [/目標/g, 'Obj'],
  [/脈衝/g, 'Pulse'],
  [/右偏失控/g, 'Right Drift'],
  [/淨空誤判/g, 'Missed Pole'],
  [/直撞路燈/g, 'Lamppost Hit'],
  [/火花四濺/g, 'Sparks'],
  [/嚴重糊化/g, 'Severe Blur'],
  [/暗處失明/g, 'Night Blind'],
  [/提早警報/g, 'Early Alert'],
  [/舊 V3\.0 誤報/g, 'Old V3.0 Miss'],
  [/舊 V3\.0/g, 'Old V3.0'],
  [/新 V3\.3/g, 'New V3.3'],
  [/鎖定/g, 'Locked'],
  [/尋車逼近/g, 'Approach Car'],
  [/QTE 開鎖/g, 'QTE Lockpick'],
  [/搶奪駕駛座/g, 'Cab Entry'],
  [/點火駛離/g, 'Drive Away'],
  [/時差/g, 'Lag'],
  [/右彎擠壓風險/g, 'Right Wall Trap'],
  [/穩居車道中線/g, 'Centered Lane'],
  [/溺水漏判/g, 'Water Miss'],
  [/跨橋/g, 'Bridge'],
  [/教材/g, 'Gold Shard'],
  [/重罰/g, 'Penalty'],
  [/舉槍拉下車/g, 'Officer Bust'],
  [/零介入/g, 'Zero-Touch'],
  [/被捕/g, 'Busted'],
  [/門邊卡死/g, 'Door Stall'],
  [/霓虹穿梭/g, 'Neon Weave'],
];

function localizeChip(raw: string | undefined, lang: 'zh' | 'en'): string {
  if (!raw) return '';
  if (lang === 'zh') return raw;
  let out = raw;
  for (const [re, rep] of EN_BADGE_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  // Safety guarantee: strip any leftover CJK glyphs in EN mode
  out = out.replace(/[\u4e00-\u9fff]+/g, '').replace(/\s{2,}/g, ' ').replace(/·\s*$/g, '').trim();
  return out;
}

interface Props {
  storyboard: any | null;
  blockId?: string;
  titleOverride?: string;
  subtitleOverride?: string;
  onExpandImage: (item: MediaItem) => void;
}

export const VisualCaseStoryboard: React.FC<Props> = ({
  storyboard,
  blockId,
  titleOverride,
  subtitleOverride,
  onExpandImage,
}) => {
  const { lang, t } = useApp();

  if (!storyboard) return null;

  const mode: 'sequence' | 'before_after' =
    storyboard.mode === 'before_after' || Array.isArray(storyboard.pairs)
      ? 'before_after'
      : 'sequence';

  const stageNum = Number(storyboard.stage ?? 1);
  const eyebrowBadge =
    (lang === 'zh' ? storyboard.badge_zh : storyboard.badge_en) ||
    (mode === 'before_after'
      ? t(`STAGE ${stageNum} · 實拍前後對照案例`, `STAGE ${stageNum} · BEFORE vs. AFTER CASE STUDY`)
      : t(`STAGE ${stageNum} · 實機連拍分鏡圖解`, `STAGE ${stageNum} · REAL GAMEPLAY STORYBOARD`));
  const title = titleOverride || (lang === 'zh' ? storyboard.title_zh : storyboard.title_en) || storyboard.id;
  const subtitle = subtitleOverride || (lang === 'zh' ? storyboard.subtitle_zh : storyboard.subtitle_en);
  const takeaway = lang === 'zh' ? storyboard.takeaway_zh : storyboard.takeaway_en;

  const openLightbox = (imgPath: string, itemTitleZh: string, itemTitleEn: string, capZh: string, capEn: string) => {
    onExpandImage({
      id: `${storyboard.id}-${imgPath}`,
      kind: 'image',
      stage: stageNum,
      category: 'storyboard',
      fallbackLocalPath: imgPath,
      title_zh: itemTitleZh,
      title_en: itemTitleEn,
      caption_zh: capZh,
      caption_en: capEn,
    });
  };

  return (
    <figure className="widget-frame storyboard-frame" id={blockId || `sb-${storyboard.id}`}>
      <div className="widget-header" style={{ padding: '14px 20px' }}>
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Film size={13} />
            <span>{eyebrowBadge}</span>
          </div>
          <h3 className="widget-title" style={{ fontSize: '1.16rem' }}>
            {title}
          </h3>
          {subtitle && (
            <p className="widget-subtitle" style={{ marginTop: 2 }}>
              {subtitle}
            </p>
          )}
        </div>
        <span className="mono-badge muted" style={{ alignSelf: 'center', fontSize: '0.68rem' }}>
          <Maximize2 size={11} />
          {t('點擊任一實拍圖可放大', 'Click any frame to zoom')}
        </span>
      </div>

      <div className="widget-body" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {mode === 'sequence' ? (
          <div className="storyboard-seq-grid">
            {(storyboard.frames ?? []).map((fr: any, idx: number) => {
              const stepRaw = fr.stepBadge || `STEP ${String(idx + 1).padStart(2, '0')}`;
              const timeRaw = fr.timeLabel || '';
              const stepTag = localizeChip(stepRaw, lang);
              const timeTag = localizeChip(timeRaw, lang);
              const combinedStep = timeTag && !stepTag.includes(timeTag) ? `${stepTag} · ${timeTag}` : stepTag;
              const metricTag = localizeChip(
                (lang === 'zh' ? fr.badge_zh : fr.badge_en) || fr.telemetryBadge || fr.metricBadge || '',
                lang
              );
              const metricTone: string = fr.telemetryTone || fr.tone || fr.status || 'info';
              const toneColor =
                metricTone === 'crimson' || metricTone === 'fail' || metricTone === 'danger'
                  ? '#fb7185'
                  : metricTone === 'emerald' || metricTone === 'pass' || metricTone === 'ok'
                  ? '#34d399'
                  : metricTone === 'amber' || metricTone === 'warn'
                  ? '#fbbf24'
                  : '#7dd3fc';
              const headText = (lang === 'zh' ? fr.headline_zh || fr.title_zh : fr.headline_en || fr.title_en) || '';
              const capText = (lang === 'zh' ? fr.caption_zh : fr.caption_en) || '';

              return (
                <div key={fr.id || idx} className="storyboard-frame-card">
                  <button
                    type="button"
                    className="storyboard-img-btn"
                    onClick={() =>
                      openLightbox(
                        fr.imagePath,
                        `${stepRaw} · ${title}`,
                        `${stepTag} · ${title}`,
                        fr.caption_zh || '',
                        fr.caption_en || ''
                      )
                    }
                    aria-label={`${t('放大檢視', 'Zoom frame')}: ${combinedStep}`}
                  >
                    <img
                      src={resolveImg(fr.imagePath)}
                      alt={capText || combinedStep}
                      loading="lazy"
                      className="storyboard-img"
                    />
                    <span className="storyboard-step-pill">{combinedStep}</span>
                    {metricTag && (
                      <span
                        className="storyboard-metric-pill"
                        style={{ color: toneColor, borderColor: `${toneColor}66` }}
                      >
                        {metricTag}
                      </span>
                    )}
                    <span className="storyboard-zoom-hint">
                      <Maximize2 size={12} />
                    </span>
                  </button>

                  <div className="storyboard-frame-meta">
                    {headText && <strong className="storyboard-frame-head">{headText}</strong>}
                    {capText && <p className="storyboard-frame-cap">{capText}</p>}
                  </div>

                  {idx < (storyboard.frames?.length ?? 0) - 1 && (
                    <span className="storyboard-seq-arrow" aria-hidden="true">
                      <ArrowRight size={14} />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* mode === 'before_after': Bold Crimson BEFORE vs Emerald AFTER Visual Contrast Pairs */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {(storyboard.pairs ?? []).map((pair: any, idx: number) => {
              const pairTitle =
                lang === 'zh'
                  ? pair.pairTitle_zh || pair.title_zh
                  : pair.pairTitle_en || pair.title_en;
              const deltaBadge =
                (lang === 'zh'
                  ? pair.deltaBadge_zh || pair.delta_zh
                  : pair.deltaBadge_en || pair.delta_en) ||
                pair.deltaBadge ||
                '';
              const before = pair.before || {};
              const after = pair.after || {};
              const note =
                lang === 'zh'
                  ? pair.causeFixNote_zh || pair.note_zh || pair.takeaway_zh
                  : pair.causeFixNote_en || pair.note_en || pair.takeaway_en;

              const beforeMetric = localizeChip(
                (lang === 'zh' ? before.metric_zh : before.metric_en) || before.telemetryBadge || before.metric,
                lang
              );
              const afterMetric = localizeChip(
                (lang === 'zh' ? after.metric_zh : after.metric_en) || after.telemetryBadge || after.metric,
                lang
              );

              return (
                <div key={pair.id || idx} className="storyboard-pair-card">
                  {(pairTitle || deltaBadge) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                      <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.0rem', color: 'var(--ink-primary)' }}>
                        {pairTitle}
                      </strong>
                      {deltaBadge && (
                        <span className="mono-badge emerald" style={{ fontSize: '0.7rem' }}>
                          {deltaBadge}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="storyboard-pair-row">
                    {/* BEFORE Panel */}
                    <div className="storyboard-side before">
                      <div className="storyboard-side-header">
                        <span className="mono-badge crimson" style={{ fontSize: '0.66rem' }}>
                          <XCircle size={11} />
                          {(lang === 'zh' ? before.badge_zh : before.badge_en) || t('BEFORE · 失敗與陷阱現場', 'BEFORE · FAILURE / TRAP')}
                        </span>
                        {beforeMetric && (
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', fontWeight: 700, color: 'var(--accent-crimson)' }}>
                            {beforeMetric}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="storyboard-img-btn"
                        onClick={() =>
                          openLightbox(
                            before.imagePath,
                            `${before.badge_zh || 'BEFORE'} · ${pair.pairTitle_zh || title}`,
                            `${before.badge_en || 'BEFORE'} · ${pair.pairTitle_en || title}`,
                            before.caption_zh || '',
                            before.caption_en || ''
                          )
                        }
                      >
                        <img
                          src={resolveImg(before.imagePath)}
                          alt={lang === 'zh' ? before.caption_zh || pairTitle : before.caption_en || pairTitle}
                          loading="lazy"
                          className="storyboard-img"
                        />
                        <span className="storyboard-zoom-hint">
                          <Maximize2 size={12} />
                        </span>
                      </button>
                      <p className="storyboard-frame-cap" style={{ marginTop: 7 }}>
                        {lang === 'zh' ? before.caption_zh : before.caption_en}
                      </p>
                    </div>

                    {/* Center Transition Arrow */}
                    <div className="storyboard-pair-arrow" aria-hidden="true">
                      <ArrowRight size={20} />
                    </div>

                    {/* AFTER Panel */}
                    <div className="storyboard-side after">
                      <div className="storyboard-side-header">
                        <span className="mono-badge emerald" style={{ fontSize: '0.66rem' }}>
                          <CheckCircle2 size={11} />
                          {(lang === 'zh' ? after.badge_zh : after.badge_en) || t('AFTER · 修復與突破實拍', 'AFTER · FIXED / BREAKTHROUGH')}
                        </span>
                        {afterMetric && (
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                            {afterMetric}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="storyboard-img-btn"
                        onClick={() =>
                          openLightbox(
                            after.imagePath,
                            `${after.badge_zh || 'AFTER'} · ${pair.pairTitle_zh || title}`,
                            `${after.badge_en || 'AFTER'} · ${pair.pairTitle_en || title}`,
                            after.caption_zh || '',
                            after.caption_en || ''
                          )
                        }
                      >
                        <img
                          src={resolveImg(after.imagePath)}
                          alt={lang === 'zh' ? after.caption_zh || pairTitle : after.caption_en || pairTitle}
                          loading="lazy"
                          className="storyboard-img"
                        />
                        <span className="storyboard-zoom-hint">
                          <Maximize2 size={12} />
                        </span>
                      </button>
                      <p className="storyboard-frame-cap" style={{ marginTop: 7 }}>
                        {lang === 'zh' ? after.caption_zh : after.caption_en}
                      </p>
                    </div>
                  </div>

                  {note && (
                    <div style={{ marginTop: 9, paddingTop: 8, borderTop: '1px dashed var(--border-hairline)', fontSize: '0.8rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
                      <strong style={{ color: 'var(--accent-primary)', marginRight: 5 }}>
                        {t('根因 → 修復：', 'Cause -> Fix:')}
                      </strong>
                      {note}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {takeaway && (
          <div
            style={{
              padding: '9px 13px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-primary-soft)',
              borderLeft: '3px solid var(--accent-primary)',
              fontSize: '0.83rem',
              color: 'var(--ink-primary)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 7,
            }}
          >
            <Sparkles size={14} style={{ color: 'var(--accent-primary)', flexShrink: 0, marginTop: 3 }} />
            <span>{takeaway}</span>
          </div>
        )}
      </div>
    </figure>
  );
};
