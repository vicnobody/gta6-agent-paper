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
import { VisualCaseStoryboard } from './VisualCaseStoryboard';
import { LatencyWallSimulator } from '../widgets/LatencyWallSimulator';
import { SixWallsInteractiveLab } from '../widgets/SixWallsInteractiveLab';
import { Minimap3DLagSimulator } from '../widgets/Minimap3DLagSimulator';
import { RewardHackingSimulator } from '../widgets/RewardHackingSimulator';
import { PosNegVisualMatrix } from '../widgets/PosNegVisualMatrix';
import { TrainingRecipeAndInferenceAtlas } from '../widgets/TrainingRecipeAndInferenceAtlas';
import { Stage3FramePlayers } from '../widgets/Stage3FramePlayers';
import { ModularAssemblyAnimator } from '../widgets/ModularAssemblyAnimator';
import { V41BreakthroughShowcase } from '../widgets/V41BreakthroughShowcase';
import { V50JepaAblationLab } from '../widgets/V50JepaAblationLab';
import { ArchitectureExplorer } from '../widgets/ArchitectureExplorer';
import { ControlSandbox } from '../widgets/ControlSandbox';
import {
  Stage1StitchedArchDiagram,
  Stage2DualLaneArchDiagram,
  Stage4ObjectiveFlywheelDiagram,
} from '../widgets/ArchitectureDiagrams';
import { ControlHierarchyAndCallGraph } from '../widgets/ControlHierarchyAndCallGraph';
import { ModelParadigmRace } from '../widgets/ModelParadigmRace';
import { ConvergenceComparator } from '../widgets/ConvergenceComparator';
import { VisualComparisonLoupe } from '../widgets/VisualComparisonLoupe';
import { SprintScoreboardTable } from '../widgets/SprintScoreboardTable';
import { TrainingPipelineLab } from '../widgets/TrainingPipelineLab';
import { AppendixDatasetPlayer } from '../widgets/AppendixDatasetPlayer';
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
  metricsRaw: any | null;
  fsmHierarchyData: any | null;
  explorableChartsData: any | null;
  visualCompareManifest: any | null;
  visualStoryboardsMap: Map<string, any>;
  trainingPipelineSpec: any | null;
  trainingSamplesManifest: any | null;
  epochEvolutionManifest: any | null;
  phase9ExamplesManifest: any | null;
  posNegMatrixManifest: any | null;
  trainingAtlasColdCacheSpec: any | null;
  stage3FrameClipsManifest: any | null;
  v41V50ChapterSpec: any | null;
  v41V50MediaManifest: any | null;
  jepaLitAddendum: any | null;
  journalMethodologySpec: any | null;
  annotationExamplesManifest: any | null;
  appendixDatasetSpec: any | null;
  literatureEntries: LiteratureEntry[];
  literatureDecisionTree: DecisionTreeNode[];
  literatureHydrated: boolean;
  roadmapData: RoadmapV4Data;
  onExpandImage: (item: MediaItem) => void;
  onCopyBookmark: (anchorId: string) => void;
  copiedAnchorId: string | null;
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
  metricsRaw,
  fsmHierarchyData,
  explorableChartsData,
  visualCompareManifest,
  visualStoryboardsMap,
  trainingPipelineSpec,
  trainingSamplesManifest,
  epochEvolutionManifest,
  phase9ExamplesManifest,
  posNegMatrixManifest,
  trainingAtlasColdCacheSpec,
  stage3FrameClipsManifest,
  v41V50ChapterSpec,
  v41V50MediaManifest,
  jepaLitAddendum,
  journalMethodologySpec,
  annotationExamplesManifest,
  appendixDatasetSpec,
  literatureEntries,
  literatureDecisionTree,
  literatureHydrated,
  roadmapData,
  onExpandImage,
  onCopyBookmark,
  copiedAnchorId,
}) => {
  const { t } = useApp();

  switch (block.type) {
    case 'heading': {
      const Tag = block.level === 2 ? 'h3' : 'h4';
      const anchorId = block.id;
      const isCopied = Boolean(anchorId && copiedAnchorId === anchorId);
      return (
        <Tag
          id={anchorId}
          className="subsection-title rail-prose heading-anchor-row"
          style={block.level === 3 ? { fontSize: '1.12rem', marginTop: 24 } : undefined}
        >
          <span>{block.text}</span>
          {anchorId && (
            <button
              type="button"
              className={`bookmark-btn ${isCopied ? 'copied' : ''}`}
              onClick={() => onCopyBookmark(anchorId)}
              title={t(`複製本小節書籤連結 (#${anchorId})`, `Copy permalink to this subsection (#${anchorId})`)}
              aria-label={t(`複製書籤 #${anchorId}`, `Copy bookmark #${anchorId}`)}
            >
              {isCopied ? '✓' : '#'}
            </button>
          )}
        </Tag>
      );
    }

    case 'paragraph':
      return (
        <>
          <p className="prose-p rail-prose">
            <RichText text={block.text} references={references} />
          </p>
          {block.sidenote && (
            <aside className="sidenote-marginalia rail-margin" id={block.sidenote.id}>
              <span className="sidenote-label">{block.sidenote.label || 'Note'}</span>
              <RichText text={block.sidenote.text} references={references} />
            </aside>
          )}
        </>
      );

    case 'callout': {
      const st = CALLOUT_STYLE[block.variant] ?? CALLOUT_STYLE.key_insight;
      const badgeLabel = block.badge || ui.calloutLabels[block.variant] || block.variant;
      const isVic = block.variant === 'vic_decision';
      return (
        <aside
          className={`callout-card rail-prose ${st.cssClass}`}
          id={block.id}
          data-vic-decision={isVic ? 'true' : undefined}
        >
          <div className="callout-header" style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="callout-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {st.icon}
                {badgeLabel}
              </span>
              {isVic && (
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    color: 'var(--accent-amber)',
                  }}
                >
                  {t('Vic Hsu · 人類作者原創判斷', 'Vic Hsu · Human Author Insight')}
                </span>
              )}
            </div>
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
        <div className="equation-block rail-wide" id={block.id}>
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
            <div className="eq-symbol-grid">
              {block.variables.map((v, i) => (
                <div key={i} className="eq-symbol-item">
                  <div className="eq-symbol-term">
                    <LatexEquation latex={v.symbol} displayMode={false} />
                  </div>
                  <div className="eq-symbol-meaning">
                    <RichText text={v.meaning} references={references} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case 'widget': {
      let node: React.ReactNode = null;
      switch (block.widgetId) {
        case 'six_walls_interactive_lab':
          node = (
            <SixWallsInteractiveLab
              examples={phase9ExamplesManifest?.sixWallsExamples}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'latency_simulator':
          node = <LatencyWallSimulator />;
          break;
        case 'stage1_stitched_arch':
          node = (
            <Stage1StitchedArchDiagram
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'model_paradigm_race':
          node = (
            <ModelParadigmRace
              data={explorableChartsData}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'training_pipeline_lab':
          node = (
            <TrainingPipelineLab
              pipelineSpec={trainingPipelineSpec}
              samplesManifest={trainingSamplesManifest}
              visualCompareManifest={visualCompareManifest}
              epochEvolutionManifest={epochEvolutionManifest}
              phase9ExamplesManifest={phase9ExamplesManifest}
              journalSpec={journalMethodologySpec}
              annotationExamples={annotationExamplesManifest}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
              onExpandImage={onExpandImage}
            />
          );
          break;
        case 'world_model_explorer':
          node = (
            <ArchitectureExplorer
              contaminationCases={phase9ExamplesManifest?.contaminationCases}
            />
          );
          break;
        case 'stage2_dual_lane_arch':
          node = (
            <Stage2DualLaneArchDiagram
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'convergence_comparator':
          node = (
            <ConvergenceComparator
              explorableData={explorableChartsData}
              metricsRaw={metricsRaw}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'visual_ab_loupe':
          node = (
            <VisualComparisonLoupe
              manifest={visualCompareManifest}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'pos_neg_visual_matrix':
          node = (
            <PosNegVisualMatrix
              manifest={posNegMatrixManifest}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'training_recipe_inference_atlas':
          node = (
            <TrainingRecipeAndInferenceAtlas
              spec={trainingAtlasColdCacheSpec}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'stage3_frame_players':
          node = (
            <Stage3FramePlayers
              manifest={stage3FrameClipsManifest}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'minimap_3d_lag_sim':
          node = (
            <Minimap3DLagSimulator
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'stage3_control_sandbox':
          node = <ControlSandbox />;
          break;
        case 'hierarchy_fsm_callgraph':
          node = (
            <ControlHierarchyAndCallGraph
              data={fsmHierarchyData}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'reward_hacking_sim':
          node = (
            <RewardHackingSimulator
              cases={phase9ExamplesManifest?.rewardHackingCases}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'stage4_objective_flywheel':
          node = (
            <Stage4ObjectiveFlywheelDiagram
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'sprint_scoreboard_table':
          node = (
            <SprintScoreboardTable
              explorableData={explorableChartsData}
              metricsRaw={metricsRaw}
              mediaMap={mediaMap}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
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
        case 'appendix_dataset_player':
          node = (
            <AppendixDatasetPlayer
              datasetSpec={appendixDatasetSpec}
              mediaMap={mediaMap}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'modular-assembly-anim':
          node = (
            <ModularAssemblyAnimator
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'v41-breakthrough':
          node = (
            <V41BreakthroughShowcase
              chapterSpec={v41V50ChapterSpec}
              mediaManifest={v41V50MediaManifest}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
        case 'v50-jepa-ablation':
          node = (
            <V50JepaAblationLab
              chapterSpec={v41V50ChapterSpec}
              mediaManifest={v41V50MediaManifest}
              jepaAddendum={jepaLitAddendum}
              titleOverride={block.title}
              subtitleOverride={block.subtitle}
            />
          );
          break;
      }
      return (
        <div className="rail-wide" id={block.id}>
          {node}
          {block.caption && (
            <p
              style={{
                fontSize: '0.84rem',
                color: 'var(--ink-muted)',
                marginTop: -20,
                marginBottom: 24,
              }}
            >
              <RichText text={block.caption} references={references} />
            </p>
          )}
        </div>
      );
    }

    case 'visual_storyboard': {
      const sb = visualStoryboardsMap.get(block.storyboardId) ?? null;
      if (!sb) return null;
      return (
        <div className="rail-wide" id={block.id}>
          <VisualCaseStoryboard
            storyboard={sb}
            blockId={block.id}
            titleOverride={block.title}
            subtitleOverride={block.subtitle}
            onExpandImage={onExpandImage}
          />
        </div>
      );
    }

    case 'media_gallery': {
      const resolved = (block.mediaIds ?? [])
        .map((id) => mediaMap.get(id))
        .filter((x): x is MediaItem => Boolean(x));
      if (resolved.length === 0) return null;
      return (
        <div className="rail-wide" id={block.id}>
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
          className={`paper-table-figure ${block.layout === 'normal' ? 'normal-col' : ''}`}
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
          <div className="paper-table-wrap">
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
        <div className="rail-prose" style={{ margin: '16px 0 24px' }}>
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
                    <span className="mono-badge primary" style={{ flexShrink: 0, marginTop: 1 }}>
                      {item.badge || String(idx + 1).padStart(2, '0')}
                    </span>
                  ) : (
                    statusIcon || (
                      <span className="mono-badge muted" style={{ flexShrink: 0, marginTop: 1 }}>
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
        <div className="rail-wide" id={block.id} style={{ marginTop: 26, marginBottom: 34 }}>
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

          <div className="media-grid cols-2">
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
