export type PaperLang = 'zh' | 'en';

export interface HumanPivotEntry {
  id: string;
  stage: string;
  date?: string;
  title: string;
  vicQuote?: string;
  aiBlindSpot: string;
  vicInsight: string;
  outcome: string;
  sectionAnchor: string;
}

export interface HumanVsAiLedger {
  id: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  summary: string;
  divisionOfLabor?: {
    humanRoleTitle: string;
    humanRoleTraits: string[];
    aiRoleTitle: string;
    aiRoleTraits: string[];
  };
  pivots: HumanPivotEntry[];
}

export type VideoEditionId = 'story5m' | 'deep15m';

export interface VideoChapter {
  id: string;
  timeLabel?: string;
  startSec?: number;
  title: string;
  desc: string;
  vicHighlight?: boolean;
  beatTag?: string;
}

export interface VideoExplainerEdition {
  id: VideoEditionId;
  mediaId: string;
  tabLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  formatLabel: string;
  pendingNote?: string;
  chapters: VideoChapter[];
}

export interface VideoExplainerConfig {
  id: string;
  mediaId: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  formatLabel: string;
  pendingNote?: string;
  chapters: VideoChapter[];
  defaultEdition?: VideoEditionId;
  editions?: VideoExplainerEdition[];
}

export interface PaperDocument {
  lang: PaperLang;
  meta: PaperMeta;
  ui: PaperUIStrings;
  abstract: {
    heading: string;
    paragraphs: string[];
  };
  executiveSummary: {
    heading: string;
    subtitle: string;
    takeaways: ExecutiveTakeaway[];
  };
  humanVsAiLedger?: HumanVsAiLedger;
  videoExplainer?: VideoExplainerConfig;
  sections: PaperSection[];
  glossary: GlossaryEntry[];
  references: ReferenceEntry[];
  acknowledgments: {
    heading: string;
    text: string;
    citationHeading: string;
    citationBibtex: string;
  };
}

export interface PaperMeta {
  title: string;
  subtitle: string;
  shortTitle: string;
  authors: AuthorInfo[];
  publishedDate: string;
  projectSpan: string;
  version: string;
  venueBadge: string;
  readingTimeMinutes: number;
  keywords: string[];
  tldr: string;
  heroStats: HeroStat[];
  repoUrl?: string;
}

export interface AuthorInfo {
  name: string;
  handle?: string;
  role: string;
  affiliation: string;
  url?: string;
}

export interface HeroStat {
  label: string;
  value: string;
  delta?: string;
  detail?: string;
}

export interface PaperUIStrings {
  tocTitle: string;
  readingProgressLabel: string;
  languageSwitchLabel: string;
  themeLightLabel: string;
  themeDarkLabel: string;
  authorsLabel: string;
  publishedLabel: string;
  projectSpanLabel: string;
  keywordsLabel: string;
  tldrLabel: string;
  referencesHeading: string;
  glossaryHeading: string;
  copyBibtexLabel: string;
  copiedLabel: string;
  playVideoLabel: string;
  openInDriveLabel: string;
  expandFigureLabel: string;
  closeLabel: string;
  calloutLabels: {
    vic_decision: string;
    ai_discovery: string;
    dead_end: string;
    key_insight: string;
    warning: string;
  };
}

export interface ExecutiveTakeaway {
  stage: string;
  badge: string;
  headline: string;
  summary: string;
  metricHighlight: string;
}

export interface PaperSection {
  id: string;
  number: string;
  stageTag?: string;
  dateRange?: string;
  title: string;
  subtitle?: string;
  leadSummary: string;
  blocks: ContentBlock[];
}

export type ContentBlock =
  | HeadingBlock
  | ParagraphBlock
  | CalloutBlock
  | EquationBlock
  | WidgetBlock
  | VisualStoryboardBlock
  | MediaGalleryBlock
  | TableBlock
  | ListBlock
  | PlaybookCardsBlock;

export interface VisualStoryboardBlock {
  type: 'visual_storyboard';
  id: string;
  storyboardId: string;
  title: string;
  subtitle?: string;
}

export interface HeadingBlock {
  type: 'heading';
  id: string;
  level: 2 | 3;
  text: string;
}

export interface ParagraphBlock {
  type: 'paragraph';
  text: string;
  sidenote?: {
    id: string;
    label?: string;
    text: string;
  };
}

export type CalloutVariant =
  | 'vic_decision'
  | 'ai_discovery'
  | 'dead_end'
  | 'key_insight'
  | 'warning';

export interface CalloutBlock {
  type: 'callout';
  variant: CalloutVariant;
  id?: string;
  title: string;
  date?: string;
  badge?: string;
  body: string[];
  takeaway?: string;
}

export interface EquationBlock {
  type: 'equation';
  id: string;
  label: string;
  latex: string;
  caption?: string;
  variables?: {
    symbol: string;
    meaning: string;
  }[];
}

export type InteractiveWidgetId =
  | 'six_walls_interactive_lab'
  | 'latency_simulator'
  | 'stage1_stitched_arch'
  | 'model_paradigm_race'
  | 'training_pipeline_lab'
  | 'world_model_explorer'
  | 'stage2_dual_lane_arch'
  | 'convergence_comparator'
  | 'visual_ab_loupe'
  | 'pos_neg_visual_matrix'
  | 'training_recipe_inference_atlas'
  | 'stage3_frame_players'
  | 'minimap_3d_lag_sim'
  | 'stage3_control_sandbox'
  | 'hierarchy_fsm_callgraph'
  | 'reward_hacking_sim'
  | 'benchmarks_sprint_dashboard'
  | 'stage4_objective_flywheel'
  | 'sprint_scoreboard_table'
  | 'literature_audit_matrix'
  | 'roadmap_v4_board'
  | 'appendix_dataset_player'
  | 'modular-assembly-anim'
  | 'v41-breakthrough'
  | 'v50-jepa-ablation';

export interface WidgetBlock {
  type: 'widget';
  widgetId: InteractiveWidgetId;
  id?: string;
  title: string;
  subtitle: string;
  caption?: string;
  layout?: 'wide' | 'full';
}

export interface MediaGalleryBlock {
  type: 'media_gallery';
  id?: string;
  layout: 'grid_2' | 'grid_3' | 'spotlight' | 'comparison';
  title: string;
  subtitle?: string;
  mediaIds: string[];
}

export interface TableBlock {
  type: 'table';
  id?: string;
  caption: string;
  layout?: 'normal' | 'wide';
  headers: string[];
  rows: string[][];
  highlightRowIndices?: number[];
  footnote?: string;
}

export interface ListBlock {
  type: 'list';
  style: 'bullet' | 'numbered' | 'checklist' | 'timeline';
  title?: string;
  items: {
    lead: string;
    detail: string;
    badge?: string;
    status?: 'pass' | 'fail' | 'partial' | 'planned';
  }[];
}

export interface PlaybookCardsBlock {
  type: 'playbook_cards';
  id?: string;
  title: string;
  subtitle?: string;
  steps: {
    day: string;
    title: string;
    objective: string;
    doThis: string;
    avoidThis: string;
    tools: string[];
  }[];
}

export interface GlossaryEntry {
  term: string;
  symbol?: string;
  definition: string;
}

export interface ReferenceEntry {
  id: string;
  authors: string;
  year: number;
  title: string;
  venue: string;
  url?: string;
  arxivId?: string;
  relevanceNote?: string;
}

// Stage 5 Living Roadmap Schema
export type RoadmapStatus = 'planned' | 'in_progress' | 'blocked' | 'done';
export type RoadmapPriority = 'P0' | 'P1' | 'P2';
export type RoadmapOwner = 'Vic' | 'AI Swarm' | 'Joint';

export interface RoadmapV4Data {
  version: string;
  lastUpdated: string;
  exportFilename: string;
  title_zh: string;
  title_en: string;
  subtitle_zh: string;
  subtitle_en: string;
  milestones: RoadmapMilestone[];
  tasks: RoadmapTask[];
}

export interface RoadmapMilestone {
  id: string;
  code: string;
  phase: string;
  targetWindow: string;
  status: RoadmapStatus;
  title_zh: string;
  title_en: string;
  goal_zh: string;
  goal_en: string;
  exitCriteria_zh: string[];
  exitCriteria_en: string[];
}

export interface RoadmapTask {
  id: string;
  milestoneId: string;
  phase: string;
  status: RoadmapStatus;
  priority: RoadmapPriority;
  owner: RoadmapOwner;
  title_zh: string;
  title_en: string;
  desc_zh: string;
  desc_en: string;
  metric_target: string;
  dependencies: string[];
  updated_at: string;
  notes_zh?: string;
  notes_en?: string;
}

// Media Manifest Item (normalized contract with media-curator)
export interface MediaItem {
  id: string;
  kind?: 'video' | 'image';
  stage: number;
  category: 'failure' | 'breakthrough' | 'architecture' | 'benchmark' | 'sprint' | string;
  driveFileId?: string;
  streamUrl?: string;
  embedUrl?: string;
  viewUrl?: string;
  imageUrl?: string;
  fallbackLocalPath?: string;
  title_zh: string;
  title_en: string;
  caption_zh: string;
  caption_en: string;
  decision_note_zh?: string;
  decision_note_en?: string;
  featuredEssential?: boolean;
  keyProblem_zh?: string;
  keyProblem_en?: string;
  highlightMoment_zh?: string;
  highlightMoment_en?: string;
  takeaway_zh?: string;
  takeaway_en?: string;
  duration_or_dims?: string;
  shared_public?: boolean;
}
