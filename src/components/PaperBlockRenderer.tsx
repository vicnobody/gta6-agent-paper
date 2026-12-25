import React from 'react';
import {
  User,
  Bot,
  Ban,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Wrench,
} from 'lucide-react';
import type {
  CalloutVariant,
  ContentBlock,
  MediaItem,
  PaperUIStrings,
  ReferenceEntry,
  RoadmapV4Data,
} from '../types/paper';
import { LatexEquation, RichText } from './MathText';
import { InlineMediaGallery } from './MediaGallery';
import { LatencyWallSimulator } from '../widgets/LatencyWallSimulator';
import { ArchitectureExplorer } from '../widgets/ArchitectureExplorer';
import { ControlSandbox } from '../widgets/ControlSandbox';
import {
  BenchmarksSprintDashboard,
  type NormalizedMetricsData,
} from '../widgets/BenchmarksSprintDashboard';
import {
  LiteratureAuditMatrix,
  type LiteratureEntry,
} from '../widgets/LiteratureAuditMatrix';
import type { DecisionTreeNode } from '../utils/researchData';
import { RoadmapV4Board } from '../widgets/RoadmapV4Board';
import { useApp } from '../utils/i18n';

interface BlockRendererProps {
  block: ContentBlock;
  ui: PaperUIStrings;
  references: ReferenceEntry[];
  mediaMap: Map<string, MediaItem>;
  metricsData: NormalizedMetricsData;
  literatureEntries: LiteratureEntry[];
  literatureDecisionTree: DecisionTreeNode[];
  literatureHydrated: boolean;
  roadmapData: RoadmapV4Data;
  onExpandImage: (item: MediaItem) => void;
}

const CALLOUT_STYLE: Record<CalloutVariant, { cssClass: string; icon: React.ReactNode }> = {
  vic_decision: { cssClass: 'vic_decision', icon: <User size={13} /> },
  ai_discovery: { cssClass: 'ai_discovery', icon: <Bot size={13} /> },
  dead_end: { cssClass: 'dead_end', icon: <Ban size={13} /> },
  key_insight: { cssClass: 'key_takeaway', icon: <Lightbulb size={13} /> },
  warning: { cssClass: 'dead_end', icon: <AlertTriangle size={13} /> },
};

export const PaperBlockRenderer: React.FC<BlockRendererProps> = ({
  block,
  ui,
  references,
  mediaMap,
  metricsData,
  literatureEntries,
  literatureDecisionTree,
  literatureHydrated,
  roadmapData,
  onExpandImage,
}) => {
  const { t } = useApp();

  switch (block.type) {
    case 'heading': {
      const Tag = block.level === 2 ? 'h3' : 'h4';
      return (
        <div className="distill-prose">
          <Tag
            id={block.id}
            className="subsection-title"
            style={block.level === 3 ? { fontSize: '1.12rem', marginTop: 26 } : undefined}
          >
            {block.text}
          </Tag>
        </div>
      );
    }

    case 'paragraph':
      return (
        <div className="distill-prose">
          <p className="prose-p">
            <RichText text={block.text} references={references} />
          </p>
          {block.sidenote && (
            <aside className="sidenote-box" id={block.sidenote.id}>
              <span className="sidenote-label">{block.sidenote.label || 'Note'}</span>
              <RichText text={block.sidenote.text} references={references} />
            </aside>
          )}
        </div>
      );

    case 'callout': {
      const st = CALLOUT_STYLE[block.variant] ?? CALLOUT_STYLE.key_insight;
      const badgeLabel = block.badge || ui.calloutLabels[block.variant] || block.variant;
      return (
        <aside className={`callout-card ${st.cssClass}`} id={block.id}>
          <div className="callout-header" style={{ flexWrap: 'wrap' }}>
            <span className="callout-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              {st.icon}
              {badgeLabel}
            </span>
            {block.date && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                {block.date}
              </span>
            )}
          </div>
          <h4 className="callout-title" style={{ marginBottom: 8 }}>
            {block.title}
          </h4>
          <div className="callout-body">
            {block.body.map((p, idx) => (
              <p key={idx}>
                <RichText text={p} references={references} />
              </p>
            ))}
          </div>
          {block.takeaway && (
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: '1px dashed var(--border-medium)',
                fontSize: '0.86rem',
                fontWeight: 600,
                color: 'var(--ink-primary)',
              }}
            >
              → <RichText text={block.takeaway} references={references} />
            </div>
          )}
        </aside>
      );
    }

    case 'equation':
      return (
        <div className="equation-block" id={block.id}>
          <div className="equation-inner">
            <div className="equation-math">
              <LatexEquation latex={block.latex} displayMode={true} />
            </div>
            <div className="equation-tag">{block.label}</div>
          </div>
          {block.caption && (
            <div className="equation-caption">
              <RichText text={block.caption} references={references} />
            </div>
          )}
          {block.variables && block.variables.length > 0 && (
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: '1px solid var(--border-hairline)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '8px 16px',
                fontSize: '0.82rem',
                color: 'var(--ink-secondary)',
              }}
            >
              {block.variables.map((v, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontWeight: 600, color: 'var(--ink-primary)', flexShrink: 0 }}>
                    <LatexEquation latex={v.symbol} displayMode={false} />
                  </span>
                  <span>
                    <RichText text={v.meaning} references={references} />
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case 'widget': {
      let node: React.ReactNode = null;
      switch (block.widgetId) {
        case 'latency_simulator':
          node = <LatencyWallSimulator />;
          break;
        case 'world_model_explorer':
          node = <ArchitectureExplorer />;
          break;
        case 'stage3_control_sandbox':
          node = <ControlSandbox />;
          break;
        case 'benchmarks_sprint_dashboard':
          node = (
            <BenchmarksSprintDashboard
              data={metricsData}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'literature_audit_matrix':
          node = (
            <LiteratureAuditMatrix
              entries={literatureEntries}
              decisionTree={literatureDecisionTree}
              hydrated={literatureHydrated}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'roadmap_v4_board':
          node = (
            <RoadmapV4Board
              data={roadmapData}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
      }
      return (
        <div id={block.id}>
          {node}
          {block.caption && (
            <p
              className="distill-prose"
              style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginTop: -24, marginBottom: 28, textAlign: 'center' }}
            >
              <RichText text={block.caption} references={references} />
            </p>
          )}
        </div>
      );
    }

    case 'media_gallery': {
      const resolved = (block.mediaIds ?? [])
        .map((id) => mediaMap.get(id))
        .filter((x): x is MediaItem => Boolean(x));
      if (resolved.length === 0) return null;
      return (
        <div id={block.id}>
          <InlineMediaGallery
            title={block.title}
            subtitle={block.subtitle}
            layout={block.layout}
            items={resolved}
            onExpandImage={onExpandImage}
          />
        </div>
      );
    }

    case 'table':
      return (
        <figure
          id={block.id}
          style={{
            margin: '26px auto 32px',
            maxWidth: block.layout === 'normal' ? 'var(--prose-max)' : 'var(--wide-max)',
          }}
        >
          <figcaption
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--ink-secondary)',
              marginBottom: 8,
            }}
          >
            {block.caption}
          </figcaption>
          <div className="paper-table-wrap" style={{ margin: 0 }}>
            <table className="paper-table">
              <thead>
                <tr>
                  {block.headers.map((h, i) => (
                    <th key={i}>
                      <RichText text={h} references={references} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rIdx) => {
                  const hi = block.highlightRowIndices?.includes(rIdx);
                  return (
                    <tr
                      key={rIdx}
                      style={
                        hi
                          ? { background: 'var(--accent-primary-soft)', fontWeight: 600 }
                          : undefined
                      }
                    >
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>
                          <RichText text={cell} references={references} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {block.footnote && (
            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 8 }}>
              <RichText text={block.footnote} references={references} />
            </div>
          )}
        </figure>
      );

    case 'list':
      return (
        <div className="distill-prose" style={{ margin: '20px auto 26px' }}>
          {block.title && (
            <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 600, fontSize: '1.06rem', marginBottom: 12 }}>
              {block.title}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {block.items.map((item, idx) => {
              const statusIcon =
                item.status === 'pass' ? (
                  <CheckCircle2 size={15} style={{ color: 'var(--accent-emerald)', flexShrink: 0, marginTop: 3 }} />
                ) : item.status === 'fail' ? (
                  <XCircle size={15} style={{ color: 'var(--accent-crimson)', flexShrink: 0, marginTop: 3 }} />
                ) : item.status === 'partial' ? (
                  <Wrench size={15} style={{ color: 'var(--accent-amber)', flexShrink: 0, marginTop: 3 }} />
                ) : item.status === 'planned' ? (
                  <Clock size={15} style={{ color: 'var(--accent-primary)', flexShrink: 0, marginTop: 3 }} />
                ) : null;

              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '12px 15px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {block.style === 'numbered' || block.style === 'timeline' ? (
                    <span
                      className="mono-badge primary"
                      style={{ flexShrink: 0, marginTop: 1 }}
                    >
                      {item.badge || String(idx + 1).padStart(2, '0')}
                    </span>
                  ) : (
                    statusIcon || (
                      <span
                        className="mono-badge muted"
                        style={{ flexShrink: 0, marginTop: 1 }}
                      >
                        {item.badge || '•'}
                      </span>
                    )
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-primary)', marginBottom: 3 }}>
                      <RichText text={item.lead} references={references} />
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', lineHeight: 1.62 }}>
                      <RichText text={item.detail} references={references} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );

    case 'playbook_cards':
      return (
        <div className="distill-wide" id={block.id} style={{ marginTop: 28, marginBottom: 36 }}>
          <div style={{ marginBottom: 16 }}>
            <div className="widget-eyebrow" style={{ marginBottom: 4 }}>
              <span>{t('實戰劇本 · NEXT-TIME GAME AGENT PLAYBOOK', 'ENGINEERING BLUEPRINT · NEXT-TIME GAME AGENT PLAYBOOK')}</span>
            </div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.36rem', margin: '0 0 6px' }}>
              {block.title}
            </h3>
            {block.subtitle && (
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{block.subtitle}</p>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
            {block.steps.map((st, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-medium)',
                  borderRadius: 'var(--radius-md)',
                  padding: '18px',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono-badge primary">{st.day}</span>
                </div>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', margin: 0, color: 'var(--ink-primary)' }}>
                  {st.title}
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-secondary)', lineHeight: 1.54 }}>
                  <RichText text={st.objective} references={references} />
                </p>

                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-emerald-soft)',
                    borderLeft: '3px solid var(--accent-emerald)',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                  }}
                >
                  <strong style={{ color: 'var(--accent-emerald)', display: 'block', marginBottom: 2 }}>
                    ✓ {t('應該這麼做', 'Do This')}
                  </strong>
                  <RichText text={st.doThis} references={references} />
                </div>

                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-crimson-soft)',
                    borderLeft: '3px solid var(--accent-crimson)',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                  }}
                >
                  <strong style={{ color: 'var(--accent-crimson)', display: 'block', marginBottom: 2 }}>
                    ✕ {t('避開這個坑', 'Avoid This')}
                  </strong>
                  <RichText text={st.avoidThis} references={references} />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                  {st.tools.map((tool, ti) => (
                    <span key={ti} className="mono-badge muted">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    default:
      return null;
  }
};
