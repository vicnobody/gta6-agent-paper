import React, { useMemo, useState } from 'react';
import { Trophy, Sparkles, ArrowUpDown, ChevronDown, ChevronUp, Play, X, ShieldAlert } from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { MediaItem } from '../types/paper';

function resolveMediaUrl(path?: string): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface Props {
  explorableData: any | null;
  metricsRaw?: any | null;
  mediaMap: Map<string, MediaItem>;
  titleOverride?: string;
  subtitleOverride?: string;
}

type SortKey = 'epoch' | 's15Score' | 'uEffPct' | 'cleanGoldSec' | 'steals' | 'survivals';

const STATUS_BADGE: Record<string, { zh: string; en: string; cls: 'muted' | 'amber' | 'crimson' | 'primary' | 'emerald' | 'violet' }> = {
  baseline: { zh: '基準起跑', en: 'Baseline', cls: 'primary' },
  trap: { zh: '環境陷阱', en: 'Trap Exposed', cls: 'amber' },
  collapse: { zh: '崩盤定位', en: 'Collapse', cls: 'crimson' },
  patch: { zh: '熱修反彈', en: 'Hotfix', cls: 'violet' },
  breakthrough: { zh: '關鍵突破', en: 'Breakthrough', cls: 'emerald' },
  gold: { zh: '黃金收官', en: 'Peak Gold', cls: 'emerald' },
};

export const SprintScoreboardTable: React.FC<Props> = ({
  explorableData,
  metricsRaw,
  mediaMap,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [chartMetric, setChartMetric] = useState<'s15' | 'ueff' | 'clean'>('s15');
  const [sortKey, setSortKey] = useState<SortKey>('epoch');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [expandedEpoch, setExpandedEpoch] = useState<number | null>(12);
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>('hm-e12');
  const [previewMediaId, setPreviewMediaId] = useState<string | null>(null);

  const rawScoreboard = explorableData?.sprintScoreboardTable;

  const epochs: any[] = useMemo(() => {
    const rawTable = rawScoreboard?.epochs;
    if (Array.isArray(rawTable) && rawTable.length > 0) return rawTable;

    const rawMet = metricsRaw?.stage4ObjectiveAndSprint?.sprint12HrEpochs?.epochs;
    if (!Array.isArray(rawMet)) return [];
    return rawMet.map((ep: any) => ({
      epoch: Number(ep.epochId),
      timeWindow: ep.window,
      scoringRegime: Number(ep.epochId) <= 5 ? 'legacy_loose' : 'strict_anticheat',
      s15Score: ep.finalScore,
      uEffPct: ep.U_eff_pct,
      cleanGoldSec: ep.cleanSec,
      deadWallSec: ep.deadWallSec ?? 0,
      tDeadMin: ep.T_dead_min,
      goldClips: ep.goldClips,
      steals: ep.steals,
      gpsLocks: ep.gpsLocks,
      survivals: ep.survivals,
      sells: ep.sells,
      triLeakSec: ep.deadBreakdownSec?.tri_leak ?? 0,
      deadBreakdownSec: ep.deadBreakdownSec,
      statusTag: Number(ep.epochId) === 12 ? 'gold' : Number(ep.epochId) >= 8 && Number(ep.epochId) <= 9 ? 'collapse' : 'patch',
      keyEvent_zh: `${ep.steals} 偷車 / ${ep.gpsLocks} GPS / ${ep.survivals} 脫困`,
      keyEvent_en: `${ep.steals} steals / ${ep.gpsLocks} GPS / ${ep.survivals} escapes`,
      rootCause_zh: ep.topFailureCause,
      rootCause_en: ep.topFailureCause,
      vicOrPatchAction_zh: '依 S15 誠實目標函數進行進站修補。',
      vicOrPatchAction_en: 'Applied pit-stop hotfix driven by S15 anti-cheat diagnostics.',
      linkedMediaId: null,
      evidenceMediaId: null,
    }));
  }, [rawScoreboard, metricsRaw]);

  const highlightMoments: any[] = useMemo(() => {
    const rawHm = rawScoreboard?.highlightMoments;
    if (Array.isArray(rawHm) && rawHm.length > 0) return rawHm;
    return [];
  }, [rawScoreboard]);

  const activeHighlight = highlightMoments.find((h) => h.id === activeHighlightId) ?? null;

  const sortedEpochs = useMemo(() => {
    const arr = [...epochs];
    arr.sort((a, b) => {
      const av = Number(a[sortKey] ?? 0);
      const bv = Number(b[sortKey] ?? 0);
      return sortAsc ? av - bv : bv - av;
    });
    return arr;
  }, [epochs, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(key === 'epoch');
    }
  };

  // Chronological SVG trend series (E01..E12)
  const chronoEpochs = useMemo(() => [...epochs].sort((a, b) => a.epoch - b.epoch), [epochs]);
  const getVal = (ep: any) =>
    chartMetric === 'ueff'
      ? Number(ep.uEffPct ?? 0)
      : chartMetric === 'clean'
      ? Number(ep.cleanGoldSec ?? 0)
      : Number(ep.s15Score ?? 0);

  const vals = chronoEpochs.map(getVal);
  const maxV = Math.max(chartMetric === 'ueff' ? 100 : 10, ...vals);
  const minV = Math.min(0, ...vals);
  const W = 820;
  const H = 212;
  const padL = 54;
  const padR = 24;
  const padT = 26;
  const padB = 30;
  const xAt = (i: number) =>
    chronoEpochs.length <= 1 ? padL + (W - padL - padR) / 2 : padL + (i / (chronoEpochs.length - 1)) * (W - padL - padR);
  const yAt = (v: number) => H - padB - ((v - minV) / Math.max(1, maxV - minV)) * (H - padT - padB);

  // Regime divider between Epoch 5 (idx 4) and Epoch 6 (idx 5)
  const strictSplitX = chronoEpochs.length >= 6 ? (xAt(4) + xAt(5)) / 2 : null;
  const highlightEpochSet = new Set(highlightMoments.map((h) => Number(h.epoch)));
  const previewMedia = previewMediaId ? mediaMap.get(previewMediaId) : undefined;

  return (
    <div className="widget-frame" id="widget-sprint-scoreboard-table">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Trophy size={13} />
            <span>{t('內嵌互動計分板 · 12 小時衝刺 EPOCH 01–12 戰績與重點時光', 'INTERACTIVE SCOREBOARD · 12HR SPRINT EPOCH 01–12 & HIGHLIGHT MOMENTS')}</span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '12Hr Sprint 全 12 回合計分板：重點時光標記 × 動態曲線 × 可排序實測表',
                '12Hr Sprint Interactive Scoreboard: Highlight Moments, Animated Trend & Sortable Table'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              (rawScoreboard
                ? lang === 'zh'
                  ? rawScoreboard.snapshotNote_zh
                  : rawScoreboard.snapshotNote_en
                : t(
                    '點選「重點時光」立即定位崩跌與修補轉折，展開任一回合查看根因並直接播放該回合黃金／修復前影片！',
                    'Click Highlight Moments to inspect collapse & recovery turns, sort any column, and play linked gold/before-fix clips inline!'
                  ))}
          </p>
        </div>

        <div className="pill-tabs">
          <button type="button" className={`pill-tab ${chartMetric === 's15' ? 'active' : ''}`} onClick={() => setChartMetric('s15')}>
            S15 Score
          </button>
          <button type="button" className={`pill-tab ${chartMetric === 'ueff' ? 'active' : ''}`} onClick={() => setChartMetric('ueff')}>
            U_eff %
          </button>
          <button type="button" className={`pill-tab ${chartMetric === 'clean' ? 'active' : ''}`} onClick={() => setChartMetric('clean')}>
            {t('黃金純淨秒數', 'Gold Clean (s)')}
          </button>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        {/* Focus Highlight Moments Pills ("重點時光") */}
        {highlightMoments.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="role-bar-row" style={{ marginBottom: 0 }}>
              <span className="role-bar-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Sparkles size={12} />
                {t('重點時光：', 'HIGHLIGHT MOMENTS:')}
              </span>
              {highlightMoments.map((hm) => {
                const active = activeHighlightId === hm.id;
                return (
                  <button
                    key={hm.id}
                    type="button"
                    className={`pill-tab ${active ? 'active' : ''}`}
                    style={{ padding: '4px 11px', fontSize: '0.76rem' }}
                    onClick={() => {
                      setActiveHighlightId(active ? null : hm.id);
                      setExpandedEpoch(Number(hm.epoch));
                    }}
                  >
                    {lang === 'zh' ? hm.label_zh : hm.label_en}
                  </button>
                );
              })}
            </div>

            {activeHighlight && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-amber-soft)',
                  borderLeft: '3.5px solid var(--accent-amber)',
                  fontSize: '0.84rem',
                  color: 'var(--ink-primary)',
                }}
              >
                <strong style={{ color: 'var(--accent-amber)', marginRight: 6 }}>
                  ★ {lang === 'zh' ? activeHighlight.label_zh : activeHighlight.label_en}:
                </strong>
                {lang === 'zh' ? activeHighlight.note_zh : activeHighlight.note_en}
              </div>
            )}
          </div>
        )}

        {/* Animated SVG Trend Curve with Legacy vs Strict Anti-Cheat Regime Split */}
        {chronoEpochs.length > 1 && (
          <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '12px', overflowX: 'auto' }}>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: '580px', height: 'auto', display: 'block' }}>
              {/* Shaded Strict Anti-Cheat Era (E06..E12) */}
              {strictSplitX !== null && (
                <g>
                  <rect
                    x={strictSplitX}
                    y={padT}
                    width={W - padR - strictSplitX}
                    height={H - padT - padB}
                    fill="rgba(5, 150, 105, 0.06)"
                  />
                  <line x1={strictSplitX} y1={padT} x2={strictSplitX} y2={H - padB} stroke="#059669" strokeWidth="1.5" strokeDasharray="4 4" />
                  <text x={strictSplitX - 8} y={16} textAnchor="end" fill="var(--ink-muted)" fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('← 舊版寬鬆計分 (E01–E05)', '<- LEGACY LOOSE (E01-E05)')}
                  </text>
                  <text x={strictSplitX + 8} y={16} textAnchor="start" fill="#059669" fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('STRICT ANTI-CHEAT 誠實計分 (E06–E12) →', 'STRICT ANTI-CHEAT ERA (E06-E12) ->')}
                  </text>
                </g>
              )}

              {[0, 0.5, 1].map((f, idx) => {
                const v = minV + f * (maxV - minV);
                const y = yAt(v);
                return (
                  <g key={idx}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--border-hairline)" strokeDasharray="3 3" />
                    <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--ink-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                      {chartMetric === 's15' && Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : chartMetric === 'ueff' ? `${v.toFixed(0)}%` : v.toFixed(0)}
                    </text>
                  </g>
                );
              })}

              {minV < 0 && (
                <line x1={padL} y1={yAt(0)} x2={W - padR} y2={yAt(0)} stroke="#e11d48" strokeWidth="1.1" strokeDasharray="4 3" opacity="0.65" />
              )}

              <path
                d={chronoEpochs.map((ep, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(getVal(ep)).toFixed(1)}`).join(' ')}
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="2.8"
                className="svg-draw-line"
              />

              {chronoEpochs.map((ep, i) => {
                const v = getVal(ep);
                const cx = xAt(i);
                const cy = yAt(v);
                const isExp = expandedEpoch === ep.epoch;
                const isHm = highlightEpochSet.has(ep.epoch);
                const col = v < 0 ? '#e11d48' : ep.epoch === 12 ? '#059669' : isHm ? '#d97706' : 'var(--accent-primary)';
                return (
                  <g
                    key={ep.epoch}
                    onClick={() => {
                      setExpandedEpoch(ep.epoch);
                      const matchedHm = highlightMoments.find((h) => Number(h.epoch) === ep.epoch);
                      setActiveHighlightId(matchedHm ? matchedHm.id : null);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {isExp && <circle cx={cx} cy={cy} r={11} fill={col} opacity="0.22" />}
                    <circle cx={cx} cy={cy} r={isExp ? 6.5 : isHm ? 5 : 3.8} fill={isExp ? col : 'var(--bg-surface)'} stroke={col} strokeWidth="2.3" />
                    <text x={cx} y={H - 10} textAnchor="middle" fill={isExp ? 'var(--accent-primary)' : 'var(--ink-muted)'} fontSize="9.5" fontWeight={isExp ? '700' : '500'} fontFamily="JetBrains Mono, monospace">
                      E{String(ep.epoch).padStart(2, '0')}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Inline Video Quick Preview Drawer */}
        {previewMedia && (
          <div style={{ padding: '14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-primary-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <strong style={{ fontSize: '0.9rem' }}>
                ▶ {lang === 'zh' ? previewMedia.title_zh : previewMedia.title_en}
              </strong>
              <button type="button" className="icon-btn" onClick={() => setPreviewMediaId(null)} aria-label={t('關閉影片預覽', 'Close video preview')}>
                <X size={14} />
              </button>
            </div>
            <div className="media-poster-wrap" style={{ maxHeight: 380, borderRadius: 'var(--radius-sm)' }}>
              {previewMedia.streamUrl ? (
                <video
                  key={previewMedia.streamUrl}
                  className="media-iframe"
                  controls
                  playsInline
                  autoPlay
                  preload="metadata"
                  src={resolveMediaUrl(previewMedia.streamUrl)}
                  style={{ background: '#05070c', objectFit: 'contain' }}
                />
              ) : previewMedia.embedUrl ? (
                <iframe className="media-iframe" src={previewMedia.embedUrl} title={previewMedia.title_en} allow="autoplay; fullscreen" allowFullScreen />
              ) : null}
            </div>
          </div>
        )}

        {/* Embedded Sortable Interactive Scoreboard Table */}
        <div className="paper-table-wrap">
          <table className="paper-table">
            <thead>
              <tr>
                {[
                  { key: 'epoch' as SortKey, zh: '回合', en: 'Epoch' },
                  { key: 's15Score' as SortKey, zh: 'S15 分數', en: 'S15 Score' },
                  { key: 'uEffPct' as SortKey, zh: '有效動作率 U_eff', en: 'U_eff %' },
                  { key: 'cleanGoldSec' as SortKey, zh: '黃金純淨秒', en: 'Gold (s)' },
                  { key: 'steals' as SortKey, zh: '偷車 / GPS', en: 'Steals/GPS' },
                  { key: 'survivals' as SortKey, zh: '脫困', en: 'Escapes' },
                ].map((col) => (
                  <th key={col.key}>
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: sortKey === col.key ? 'var(--accent-primary)' : 'inherit',
                        font: 'inherit',
                        textTransform: 'inherit',
                        letterSpacing: 'inherit',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: 0,
                      }}
                    >
                      {t(col.zh, col.en)}
                      <ArrowUpDown size={11} />
                    </button>
                  </th>
                ))}
                <th>{t('狀態 & 關鍵事件', 'Status & Key Event')}</th>
              </tr>
            </thead>
            <tbody>
              {sortedEpochs.map((ep) => {
                const isExp = expandedEpoch === ep.epoch;
                const badge = STATUS_BADGE[ep.statusTag] ?? STATUS_BADGE.patch;
                const linkedGold = ep.linkedMediaId ? mediaMap.get(ep.linkedMediaId) : undefined;
                const linkedEvidence = ep.evidenceMediaId ? mediaMap.get(ep.evidenceMediaId) : undefined;
                const scoreNeg = Number(ep.s15Score) < 0;
                const isStrict = ep.scoringRegime === 'strict_anticheat';

                return (
                  <React.Fragment key={ep.epoch}>
                    <tr
                      onClick={() => setExpandedEpoch(isExp ? null : ep.epoch)}
                      style={{
                        cursor: 'pointer',
                        background: isExp
                          ? 'var(--accent-primary-soft)'
                          : scoreNeg
                          ? 'color-mix(in srgb, var(--accent-crimson) 5%, transparent)'
                          : ep.epoch === 12
                          ? 'color-mix(in srgb, var(--accent-emerald) 6%, transparent)'
                          : undefined,
                      }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          E{String(ep.epoch).padStart(2, '0')}
                        </span>
                        <div style={{ fontSize: '0.67rem', color: isStrict ? 'var(--accent-emerald)' : 'var(--ink-muted)', fontWeight: 500 }}>
                          {ep.timeWindow} · {isStrict ? 'Strict' : 'Legacy'}
                        </div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: scoreNeg ? 'var(--accent-crimson)' : 'var(--ink-primary)' }}>
                        {Number(ep.s15Score).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                      </td>
                      <td style={{ minWidth: 112 }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600 }}>
                          {Number(ep.uEffPct).toFixed(1)}%
                        </div>
                        <div style={{ height: 5, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden', marginTop: 3 }}>
                          <div style={{ width: `${Math.min(100, Number(ep.uEffPct))}%`, height: '100%', background: Number(ep.uEffPct) >= 60 ? 'var(--accent-emerald)' : Number(ep.uEffPct) >= 40 ? 'var(--accent-amber)' : 'var(--accent-crimson)' }} />
                        </div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: Number(ep.cleanGoldSec) > 0 ? 'var(--accent-emerald)' : 'var(--ink-muted)' }}>
                        {Number(ep.cleanGoldSec).toFixed(1)}s
                        {ep.deadWallSec === 0 && (
                          <div style={{ fontSize: '0.66rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                            0.0s wall!
                          </div>
                        )}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                        {ep.steals} / {ep.gpsLocks}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{ep.survivals}</td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                          <span className={`mono-badge ${badge.cls}`} style={{ fontSize: '0.67rem' }}>
                            {t(badge.zh, badge.en)}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                            {lang === 'zh' ? ep.keyEvent_zh : ep.keyEvent_en}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {isExp && (
                      <tr style={{ background: 'var(--bg-elevated)' }}>
                        <td colSpan={7} style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                            <div style={{ flex: 1, minWidth: 250, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.83rem' }}>
                              <div>
                                <strong style={{ color: 'var(--accent-crimson)', marginRight: 6 }}>{t('主要瓶頸／根因：', 'Primary Bottleneck:')}</strong>
                                {lang === 'zh' ? ep.rootCause_zh : ep.rootCause_en}
                              </div>
                              <div>
                                <strong style={{ color: 'var(--accent-amber)', marginRight: 6 }}>{t('進站決策與修補：', 'Pit-Stop Decision / Patch:')}</strong>
                                {lang === 'zh' ? ep.vicOrPatchAction_zh : ep.vicOrPatchAction_en}
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                                <span className="mono-badge muted">Gold: {ep.goldClips ?? 0} ({Number(ep.cleanGoldSec).toFixed(1)}s)</span>
                                <span className="mono-badge muted">DeadWall: {Number(ep.deadWallSec ?? 0).toFixed(1)}s</span>
                                <span className="mono-badge emerald">TriLeak: {ep.triLeakSec ?? 0}s</span>
                                {ep.deadBreakdownSec && (
                                  <>
                                    {ep.deadBreakdownSec.water > 0 && <span className="mono-badge crimson">Water: {ep.deadBreakdownSec.water}s</span>}
                                    {ep.deadBreakdownSec.busted_wasted > 0 && <span className="mono-badge crimson">Busted: {ep.deadBreakdownSec.busted_wasted}s</span>}
                                    {ep.deadBreakdownSec.wall_pin > 0 && <span className="mono-badge amber">WallPin: {ep.deadBreakdownSec.wall_pin}s</span>}
                                    {ep.deadBreakdownSec.stationary_stall > 0 && <span className="mono-badge amber">Stall: {ep.deadBreakdownSec.stationary_stall}s</span>}
                                    {ep.deadBreakdownSec.unintended_pause > 0 && <span className="mono-badge violet">Pause: {ep.deadBreakdownSec.unintended_pause}s</span>}
                                  </>
                                )}
                              </div>
                            </div>

                            {(linkedGold || linkedEvidence) && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flexShrink: 0 }}>
                                {linkedGold && (
                                  <button
                                    type="button"
                                    className="pill-tab active"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPreviewMediaId(linkedGold.id);
                                    }}
                                  >
                                    <Play size={13} />
                                    {t('播放本回合黃金實機片', 'Play Gold Live Clip')}
                                  </button>
                                )}
                                {linkedEvidence && (
                                  <button
                                    type="button"
                                    className="pill-tab"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPreviewMediaId(linkedEvidence.id);
                                    }}
                                  >
                                    <ShieldAlert size={13} />
                                    {t('播放修復前失敗證據', 'Play Before-Fix Evidence')}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="widget-footer">
        <span>{t('總計 E01–E12：94 處理片段 · 14 金級片 (523.6s · 100% 0%-HUD) · 24 偷車 · 17 GPS · 19 脫困 · TriLeak 0.0s', 'Cumulative E01–E12: 94 clips · 14 Gold (523.6s · 100% 0%-HUD) · 24 steals · 17 GPS · 19 escapes · 0.0s TriLeak')}</span>
        <span>{t('點選表頭排序或點擊任一列展開診斷與實機影片', 'Click column headers to sort or click any row for diagnosis & live playback')}</span>
      </div>
    </div>
  );
};
