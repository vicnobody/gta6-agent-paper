import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle2,
  Wrench,
  Ban,
  GitFork,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { DecisionTreeNode } from '../utils/researchData';

export type FeasibilityRating = 'direct_fit' | 'partial_adapt' | 'blocked_on_ps5';

export interface LiteratureEntry {
  id: string;
  name: string;
  authors: string;
  year: number;
  venue: string;
  category: string;
  categoryZh: string;
  categoryEn: string;
  url?: string;
  arxivId?: string;
  feasibility: FeasibilityRating;
  shouldHaveUsedEarlier?: boolean;
  summaryZh: string;
  summaryEn: string;
  ps5VerdictZh: string;
  ps5VerdictEn: string;
  borrowedVsMissedZh: string;
  borrowedVsMissedEn: string;
  keyConstraint?: string;
}

interface Props {
  entries: LiteratureEntry[];
  decisionTree?: DecisionTreeNode[];
  hydrated: boolean;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const LiteratureAuditMatrix: React.FC<Props> = ({
  entries,
  decisionTree = [],
  hydrated,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [viewMode, setViewMode] = useState<'matrix' | 'tree'>('matrix');
  const [filter, setFilter] = useState<'all' | FeasibilityRating>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Interactive Decision Tree state
  const [treeHistory, setTreeHistory] = useState<{ nodeId: string; choiceLabel?: string }[]>(() =>
    decisionTree.length > 0 ? [{ nodeId: decisionTree[0].id }] : []
  );

  const treeMap = useMemo(() => {
    const m = new Map<string, DecisionTreeNode>();
    decisionTree.forEach((n) => m.set(n.id, n));
    return m;
  }, [decisionTree]);

  const entryMap = useMemo(() => {
    const m = new Map<string, LiteratureEntry>();
    entries.forEach((e) => m.set(e.id, e));
    return m;
  }, [entries]);

  const currentTreeNodeId = treeHistory[treeHistory.length - 1]?.nodeId ?? decisionTree[0]?.id;
  const currentTreeNode = currentTreeNodeId ? treeMap.get(currentTreeNodeId) : undefined;

  const chooseBranch = (targetId: string | undefined, label: string) => {
    if (!targetId) return;
    setTreeHistory((prev) => {
      const updated = prev.map((step, i) =>
        i === prev.length - 1 ? { ...step, choiceLabel: label } : step
      );
      return [...updated, { nodeId: targetId }];
    });
  };

  const resetTree = () => {
    if (decisionTree.length > 0) setTreeHistory([{ nodeId: decisionTree[0].id }]);
  };

  const categories = useMemo(() => {
    const m = new Map<string, { id: string; zh: string; en: string }>();
    entries.forEach((e) => {
      if (e.category && !m.has(e.category)) {
        m.set(e.category, { id: e.category, zh: e.categoryZh, en: e.categoryEn });
      }
    });
    return Array.from(m.values());
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (filter !== 'all' && e.feasibility !== filter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (q) {
        const hay = `${e.name} ${e.authors} ${e.venue} ${e.categoryZh} ${e.categoryEn} ${e.summaryZh} ${e.summaryEn} ${e.ps5VerdictZh} ${e.ps5VerdictEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, filter, categoryFilter, query]);

  const counts = useMemo(() => {
    return {
      all: entries.length,
      direct_fit: entries.filter((e) => e.feasibility === 'direct_fit').length,
      partial_adapt: entries.filter((e) => e.feasibility === 'partial_adapt').length,
      blocked_on_ps5: entries.filter((e) => e.feasibility === 'blocked_on_ps5').length,
    };
  }, [entries]);

  const renderBadge = (f: FeasibilityRating) => {
    if (f === 'direct_fit') {
      return (
        <span className="mono-badge emerald">
          <CheckCircle2 size={11} />
          {t('早該直接套用', 'Could Use Earlier')}
        </span>
      );
    }
    if (f === 'partial_adapt') {
      return (
        <span className="mono-badge amber">
          <Wrench size={11} />
          {t('需大幅改裝適配', 'Partial Adaptation')}
        </span>
      );
    }
    return (
      <span className="mono-badge crimson">
        <Ban size={11} />
        {t('PS5 黑箱受阻', 'Blocked on PS5')}
      </span>
    );
  };

  return (
    <div className="widget-frame" id="widget-literature-audit">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <BookOpen size={13} />
            <span>
              {t(
                `互動實驗 5 · SOTA 遊戲代理與世界模型文獻審計矩陣 (${entries.length} 篇已查核論文)`,
                `INTERACTIVE LAB 5 · SOTA LITERATURE AUDIT MATRIX (${entries.length} VERIFIED PAPERS)`
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride || t('哪些現成論文早該套用？哪些在 PS5 黑箱根本跑不動？', 'Which SOTA Methods Should We Have Used Earlier — And Which Break on PS5?')}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '可篩選與展開全部 29 篇文獻對照，或切換「架構決策樹」依專案限制找出最適合的遊戲代理配方。',
                'Filter & expand all verified papers, or switch to the Interactive Architecture Router to select the optimal stack for your game constraints.'
              )}
          </p>
        </div>

        {decisionTree.length > 0 && (
          <div className="pill-tabs">
            <button
              type="button"
              className={`pill-tab ${viewMode === 'matrix' ? 'active' : ''}`}
              onClick={() => setViewMode('matrix')}
            >
              <BookOpen size={13} />
              {t('文獻審計矩陣', 'Audit Matrix')}
            </button>
            <button
              type="button"
              className={`pill-tab ${viewMode === 'tree' ? 'active' : ''}`}
              onClick={() => setViewMode('tree')}
            >
              <GitFork size={13} />
              {t('下次選型決策樹', 'Next-Time Router')}
            </button>
          </div>
        )}
      </div>

      <div className="widget-body">
        {!hydrated && (
          <div
            style={{
              padding: '10px 14px',
              marginBottom: '14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-amber-soft)',
              border: '1px solid var(--accent-amber-border)',
              fontSize: '0.82rem',
              color: 'var(--accent-amber)',
            }}
          >
            {t(
              '目前載入預覽條目；待 literature_matrix.json 完成後將自動呈現。',
              'Showing scaffold entries — full verified literature matrix hydrates from research/literature_matrix.json.'
            )}
          </div>
        )}

        {viewMode === 'tree' && currentTreeNode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Breadcrumb Trail */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', fontSize: '0.78rem' }}>
                {treeHistory.map((step, i) => {
                  const nd = treeMap.get(step.nodeId);
                  return (
                    <React.Fragment key={`${step.nodeId}-${i}`}>
                      <span className="mono-badge muted">
                        {nd?.is_leaf ? t('最終建議', 'Result') : `Q${i + 1}`}
                        {step.choiceLabel ? `: ${step.choiceLabel}` : ''}
                      </span>
                      {i < treeHistory.length - 1 && <span style={{ color: 'var(--ink-muted)' }}>→</span>}
                    </React.Fragment>
                  );
                })}
              </div>
              <button type="button" className="pill-tab" onClick={resetTree}>
                <RotateCcw size={13} />
                {t('重新測驗', 'Start Over')}
              </button>
            </div>

            {currentTreeNode.is_leaf ? (
              <div
                style={{
                  padding: '20px 22px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-emerald-soft)',
                  border: '1.5px solid var(--accent-emerald-border)',
                }}
              >
                <div className="mono-badge emerald" style={{ marginBottom: 10 }}>
                  <CheckCircle2 size={12} />
                  {t('建議技術堆疊與論文配方', 'RECOMMENDED ARCHITECTURE STACK')}
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.16rem', fontWeight: 600, color: 'var(--ink-primary)', lineHeight: 1.5, marginBottom: 14 }}>
                  {lang === 'zh' ? currentTreeNode.recommendation_zh : currentTreeNode.recommendation_en}
                </div>

                {currentTreeNode.papers && currentTreeNode.papers.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {currentTreeNode.papers.map((pid) => {
                      const found = entryMap.get(pid);
                      return (
                        <button
                          key={pid}
                          type="button"
                          className="pill-tab"
                          onClick={() => {
                            setViewMode('matrix');
                            setFilter('all');
                            setCategoryFilter('all');
                            setQuery('');
                            setExpandedId(pid);
                          }}
                        >
                          {found ? found.name.split(' — ')[0] : pid}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: '22px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-medium)',
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--accent-primary)', fontWeight: 700, marginBottom: 8 }}>
                  {t(`架構決策節點 ${treeHistory.length}`, `DECISION NODE ${treeHistory.length}`)}
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.22rem', fontWeight: 600, color: 'var(--ink-primary)', marginBottom: 18 }}>
                  {lang === 'zh' ? currentTreeNode.question_zh : currentTreeNode.question_en}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() =>
                      chooseBranch(
                        currentTreeNode.yes_target,
                        lang === 'zh'
                          ? currentTreeNode.yes_label_zh || '是 (Yes)'
                          : currentTreeNode.yes_label_en || 'Yes'
                      )
                    }
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-md)',
                      border: '1.5px solid var(--accent-primary-border)',
                      background: 'var(--bg-surface)',
                      color: 'var(--ink-primary)',
                      fontWeight: 600,
                      fontSize: '0.92rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-primary)', marginBottom: 4 }}>
                      OPTION A
                    </div>
                    {lang === 'zh'
                      ? currentTreeNode.yes_label_zh || '是（滿足此條件）'
                      : currentTreeNode.yes_label_en || 'Yes'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      chooseBranch(
                        currentTreeNode.no_target,
                        lang === 'zh'
                          ? currentTreeNode.no_label_zh || '否 (No)'
                          : currentTreeNode.no_label_en || 'No'
                      )
                    }
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-md)',
                      border: '1.5px solid var(--accent-amber-border)',
                      background: 'var(--bg-surface)',
                      color: 'var(--ink-primary)',
                      fontWeight: 600,
                      fontSize: '0.92rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-amber)', marginBottom: 4 }}>
                      OPTION B
                    </div>
                    {lang === 'zh'
                      ? currentTreeNode.no_label_zh || '否（受限於真實黑箱/邊緣）'
                      : currentTreeNode.no_label_en || 'No'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* Filter Pills + Search */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '16px',
                padding: '12px 14px',
                background: 'var(--bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                  {t(`全部 (${counts.all})`, `All (${counts.all})`)}
                </button>
                <button type="button" className={`pill-tab ${filter === 'direct_fit' ? 'active' : ''}`} onClick={() => setFilter('direct_fit')}>
                  {t(`早該套用 (${counts.direct_fit})`, `Could Have Used Earlier (${counts.direct_fit})`)}
                </button>
                <button type="button" className={`pill-tab ${filter === 'partial_adapt' ? 'active' : ''}`} onClick={() => setFilter('partial_adapt')}>
                  {t(`部分適配 (${counts.partial_adapt})`, `Partial Adaptation (${counts.partial_adapt})`)}
                </button>
                <button type="button" className={`pill-tab ${filter === 'blocked_on_ps5' ? 'active' : ''}`} onClick={() => setFilter('blocked_on_ps5')}>
                  {t(`PS5 黑箱受阻 (${counts.blocked_on_ps5})`, `Blocked on PS5 (${counts.blocked_on_ps5})`)}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                {categories.length > 1 && (
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label="Filter category"
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-medium)',
                      background: 'var(--bg-surface)',
                      color: 'var(--ink-primary)',
                      fontSize: '0.8rem',
                    }}
                  >
                    <option value="all">{t('所有領域分類', 'All Categories')}</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {lang === 'zh' ? cat.zh : cat.en}
                      </option>
                    ))}
                  </select>
                )}

                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                  <Search size={13} style={{ position: 'absolute', left: 9, color: 'var(--ink-muted)' }} />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('搜尋論文或關鍵字...', 'Search papers...')}
                    style={{
                      padding: '6px 10px 6px 28px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-medium)',
                      background: 'var(--bg-surface)',
                      color: 'var(--ink-primary)',
                      fontSize: '0.8rem',
                      width: '175px',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Interactive Expandable Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {filtered.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                  {t('沒有符合條件的文獻。', 'No papers match the current filter.')}
                </div>
              ) : (
                filtered.map((item) => {
                  const open = expandedId === item.id;
                  return (
                    <div
                      key={item.id}
                      style={{
                        border: `1px solid ${open ? 'var(--accent-primary-border)' : 'var(--border-hairline)'}`,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-surface)',
                        overflow: 'hidden',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId(open ? null : item.id)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          padding: '13px 16px',
                          cursor: 'pointer',
                          display: 'grid',
                          gridTemplateColumns: '1fr auto',
                          gap: '12px',
                          alignItems: 'center',
                          color: 'inherit',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: 4 }}>
                            <strong style={{ fontSize: '0.96rem', color: 'var(--ink-primary)' }}>{item.name}</strong>
                            <span className="mono-badge muted">{item.year}</span>
                            <span className="mono-badge violet">{lang === 'zh' ? item.categoryZh : item.categoryEn}</span>
                            {renderBadge(item.feasibility)}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                            {item.authors} · {item.venue}
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 4, lineHeight: 1.5 }}>
                            {lang === 'zh' ? item.summaryZh : item.summaryEn}
                          </div>
                        </div>
                        <div style={{ color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </button>

                      {open && (
                        <div
                          style={{
                            padding: '14px 16px 16px',
                            borderTop: '1px solid var(--border-hairline)',
                            background: 'var(--bg-elevated)',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                            gap: '14px',
                          }}
                        >
                          <div style={{ background: 'var(--bg-surface)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)' }}>
                            <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 5 }}>
                              {t('PS5 黑箱 + APPLE M4 真實適配判決', 'PS5 BLACK-BOX + APPLE M4 VERDICT')}
                            </div>
                            <div style={{ fontSize: '0.84rem', color: 'var(--ink-primary)', lineHeight: 1.58 }}>
                              {lang === 'zh' ? item.ps5VerdictZh : item.ps5VerdictEn}
                            </div>
                            {item.keyConstraint && (
                              <div style={{ marginTop: 8, fontSize: '0.77rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
                                {item.keyConstraint}
                              </div>
                            )}
                          </div>

                          <div style={{ background: 'var(--bg-surface)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)' }}>
                            <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-amber)', marginBottom: 5 }}>
                              {t('我們借鏡了什麼 vs. 錯過了什麼', 'WHAT WE BORROWED VS. MISSED')}
                            </div>
                            <div style={{ fontSize: '0.84rem', color: 'var(--ink-primary)', lineHeight: 1.58 }}>
                              {lang === 'zh' ? item.borrowedVsMissedZh : item.borrowedVsMissedEn}
                            </div>
                            {item.url && (
                              <div style={{ marginTop: 10 }}>
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}
                                >
                                  {item.arxivId ? `arXiv:${item.arxivId}` : t('查看原始論文', 'Read Paper')}
                                  <ExternalLink size={12} />
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('來源：research/literature_matrix.json（已查核真實論文與 arXiv 連結）', 'Source: research/literature_matrix.json (verified citations & arXiv links)')}</span>
        <span>{t('點擊任一列展開 PS5 適配分析，或切換上方「下次選型決策樹」', 'Expand any row for PS5 verdict, or try the Next-Time Architecture Router')}</span>
      </div>
    </div>
  );
};
