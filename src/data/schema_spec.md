# GTA VI PS5 Agent Interactive Research Paper — Data Schema Specification

This document defines the exact TypeScript interfaces and JSON contracts for:
1. `src/data/paper_zh.json` & `src/data/paper_en.json` (`PaperDocument`)
2. `src/data/roadmap_v4.json` (`RoadmapV4Data`)

And documents how `PaperDocument` integrates with the research JSONs produced by sibling agents:
- `research/metrics_data.json` (owned by `@historian`)
- `research/literature_matrix.json` (owned by `@lit-reviewer`)
- `research/media_manifest.json` (owned by `@media-curator`)

> **Phase A → Phase B Contract Stability Guarantee:**
> `@paper-writer` guarantees that the final Phase B JSON files will strictly conform to the interfaces below. `@web-builder` may build all TypeScript types, layout components, KaTeX renderer, callout cards, marginalia sidenotes, interactive widgets, and the living Stage 5 roadmap board directly against this spec.

---

## 1. `PaperDocument` (`paper_zh.json` & `paper_en.json`)

Both `paper_zh.json` (Taiwan Traditional Chinese, `lang: "zh"`) and `paper_en.json` (academic English, `lang: "en"`) share the **exact same structure, section IDs, widget IDs, reference IDs, and media IDs**. Switching languages simply swaps the active `PaperDocument` object while preserving scroll position, URL hash, and interactive widget state.

```ts
export type PaperLang = "zh" | "en";

export interface PaperDocument {
  lang: PaperLang;
  meta: PaperMeta;
  ui: PaperUIStrings;
  abstract: {
    heading: string;
    paragraphs: string[]; // Supports inline markdown + $katex$ + [@refId]
  };
  executiveSummary: {
    heading: string;
    subtitle: string;
    takeaways: ExecutiveTakeaway[];
  };
  /** Featured 15-min deep-dive animated explainer video metadata (renders near top of paper) */
  videoExplainer: VideoExplainerBlock;
  /** Dedicated Human Author's Thinking vs. AI Execution ledger spotlighting Vic Hsu's pivots */
  humanVsAiLedger: HumanVsAiLedger;
  /** 9 core research sections (sec-1-problem .. sec-8-reflections incl. sec-6-stage5-v41-v50) + independent Appendix A (appendix-dataset-player) */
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

export type VideoEditionId = "story5m" | "deep15m";

export interface VideoExplainerChapter {
  id: string;            // Matches @script-tts scene IDs ("01_intro".."06_takeaway" or "01_hook".."09_stage5_v4_outro")
  timeLabel: string;     // e.g. "00:00–00:40"
  startSec: number;      // Exact seek timestamp in seconds for native HTML5 <video> chapter jumping (e.g. 0, 67, 146)
  title: string;
  desc: string;
  vicHighlight?: boolean;
  beatTag?: string;      // Optional plain-language beat pill ("問題" | "解法" | "生活類比" | "結果")
}

export interface VideoExplainerEdition {
  id: VideoEditionId;
  mediaId: "vid_explainer_5min_zh" | "vid_explainer_15min_zh";
  tabLabel: string;      // e.g. "5 分鐘白話實機版（推薦）" / "15 分鐘深度技術版"
  badge: string;         // Short pill badge
  title: string;
  subtitle: string;
  durationLabel: string; // Exact mastered duration e.g. "05:02" or "15:21"
  formatLabel: string;
  pendingNote: string;
  chapters: VideoExplainerChapter[];
}

export interface VideoExplainerBlock {
  id: string;            // "sec-video-explainer"
  mediaId: "vid_explainer_5min_zh" | "vid_explainer_15min_zh";
  eyebrow: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  formatLabel: string;
  pendingNote: string;
  chapters: VideoExplainerChapter[];
  /** Dual-edition support: defaultEdition="story5m" with [story5m, deep15m] */
  defaultEdition?: VideoEditionId;
  editions?: VideoExplainerEdition[];
}

export interface HumanPivotItem {
  id: string;            // e.g. "pivot-01-libchiaki"
  stage: string;         // e.g. "Stage 1" .. "Stage 5"
  date: string;          // e.g. "2026-12-16"
  title: string;
  vicQuote?: string;     // Redacted verbatim/translated quote grounded in project_dossier.md §6.1
  aiBlindSpot: string;   // Where AI was stuck, tunnel-visioned, or gaming proxy metrics
  vicInsight: string;    // Vic's exact human intuition, diagnostic question, or directive
  outcome: string;       // Verified empirical/architectural result
  sectionAnchor: string; // Target element id (callout id or PaperSection.id) for smooth jump
}

export interface HumanVsAiLedger {
  id: string;            // "sec-human-vs-ai"
  eyebrow: string;
  title: string;
  subtitle: string;
  summary: string;
  divisionOfLabor: {
    humanRoleTitle: string;
    humanRoleTraits: string[];
    aiRoleTitle: string;
    aiRoleTraits: string[];
  };
  pivots: HumanPivotItem[]; // 10 signature transcript-backed Vic turning points
}

export interface PaperMeta {
  title: string;
  subtitle: string;
  shortTitle: string;
  authors: AuthorInfo[];
  publishedDate: string;      // ISO date e.g. "2026-12-25"
  projectSpan: string;        // e.g. "2026-12-16 — 2026-12-25"
  version: string;            // e.g. "v1.0-interactive"
  venueBadge: string;         // e.g. "Interactive Systems Paper · Distill Style"
  readingTimeMinutes: number;
  keywords: string[];
  tldr: string;
  heroStats: HeroStat[];      // 4–5 headline empirical KPIs displayed in hero strip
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
    vic_decision: string;   // e.g. "作者關鍵決策 · Vic's Decision"
    ai_discovery: string;   // e.g. "AI 實作發現 · AI Engineering Discovery"
    dead_end: string;       // e.g. "實測不可行 · Verified Dead End"
    key_insight: string;    // e.g. "核心洞見 · Key Insight"
    warning: string;        // e.g. "實驗警訊 · Empirical Caveat"
  };
}

export interface ExecutiveTakeaway {
  stage: string;           // e.g. "Stage 1"
  badge: string;           // e.g. "Model Stitching"
  headline: string;
  summary: string;
  metricHighlight: string; // Short bold telemetry highlight
}

export interface PaperSection {
  id: string;              // Stable hash anchor across both langs
  number: string;          // "01" .. "08"
  stageTag?: string;       // Pill badge e.g. "Stage 2 · V2.0–V2.2"
  dateRange?: string;      // e.g. "Dec 18–20, 2026"
  title: string;
  subtitle?: string;
  leadSummary: string;     // Editorial deck paragraph under section title
  blocks: ContentBlock[];
}
```

### 1.1 `ContentBlock` Discriminated Union

```ts
export type ContentBlock =
  | HeadingBlock
  | ParagraphBlock
  | CalloutBlock
  | EquationBlock
  | WidgetBlock
  | MediaGalleryBlock
  | VisualStoryboardBlock
  | TableBlock
  | ListBlock
  | PlaybookCardsBlock;

export interface HeadingBlock {
  type: "heading";
  /**
   * Required permanent, semantic ASCII bookmark slug (identical across zh and en!),
   * e.g. "sec-3-stage2-vision-training", "sec-4-stage3-control-hierarchy", "appendix-frame-player".
   * Frontend attaches `#` permalink copy buttons, `scroll-margin-top`, and nested TOC links to every HeadingBlock.id.
   */
  id: string;
  level: 2 | 3;
  text: string;
}

export interface ParagraphBlock {
  type: "paragraph";
  /**
   * Inline syntax conventions (safe to parse with a lightweight inline parser):
   * - **bold**, *italic*, `inline code`
   * - Inline KaTeX math: `$...$` (never unescaped currency; write `USD 50` instead of `$50`)
   * - Citation chip: `[@refId]` -> links smoothly to `#ref-<refId>` with hover tooltip
   */
  text: string;
  /** Optional Distill-style right-margin sidenote (collapses inline on mobile) */
  sidenote?: {
    id: string;
    label?: string; // e.g. "Note 2.1" or "註 2.1"
    text: string;
  };
}

export type CalloutVariant =
  | "vic_decision"
  | "ai_discovery"
  | "dead_end"
  | "key_insight"
  | "warning";

export interface CalloutBlock {
  type: "callout";
  variant: CalloutVariant;
  id?: string;
  title: string;
  date?: string;
  badge?: string;
  body: string[];      // Paragraphs (supports inline markdown / $katex$ / [@refId])
  takeaway?: string;   // Concise 1-line bottom-line summary
}

export interface EquationBlock {
  type: "equation";
  id: string;
  label: string;       // e.g. "Eq. (1)"
  latex: string;       // Display-mode KaTeX string (without outer $$ delimiters)
  caption?: string;
  variables?: {
    symbol: string;    // Inline KaTeX symbol without $ delimiters, e.g. "\\mathbf{z}_t"
    meaning: string;   // Plain-language explanation
  }[];
}

export type InteractiveWidgetId =
  | "six_walls_interactive_lab"       // Widget 0A: Section 1 Playable 6-Wall Visual Stress Simulator (1x Clock, RAM vs Pixels, 3D Pan, 3-Mode, Penalties, M4 16GB)
  | "latency_simulator"               // Widget 1A: Stage 1 Real-Time Latency & Resource Wall Simulator
  | "stage1_stitched_arch"            // Widget 1B: Stage 1 Interactive HTML/SVG 4-Tier Stitched Architecture & Contention Map
  | "model_paradigm_race"             // Widget 2A: Two-Track Proportional-Time Stitched vs Unified Vision/WM Multi-Head Race (1:1 Exact Slow-Mo & Fast-Forward)
  | "training_pipeline_lab"           // Widget 2B: Unfolded 4-Block Visual Training Lab (Side-by-Side Student+Teacher + 82vh Zoom, 5-Scene Epoch Cinema, 8-Case Labeler Challenge + TTC Slider, 12 Pos/Neg Cards, World Model, 8-Stripped Inference Ledger)
  | "world_model_explorer"            // Widget 2C: Stage 2 Vision Encoder <-> World Model Explorer + 4-Case Real Contamination Inspector (RT-01..RT-04)
  | "stage2_dual_lane_arch"           // Widget 2D: Stage 2 Interactive HTML/SVG 3-Lane Hardware Isolation & V2.2 Train-vs-Deploy Compute Graph
  | "visual_ab_loupe"                 // Widget 3A: Zoomable 2x/4x Split-Slider Origin / Teacher / Student Depth / Flow-Warp Comparator + RGB Overlay, Crosshair & 82vh Modal
  | "convergence_comparator"          // Widget 3B: Animated Redrawn Multi-Model Convergence & V3.0/V3.1/V3.3 Collision Risk Waveform Scrubber
  | "pos_neg_visual_matrix"           // Widget 3C: Stage 3 4x4 Visual Positive / Easy-Negative / Hard-Negative / Rejected Taxonomy Matrix (16 Real Clickable Thumbnails -> 82vh Zoom)
  | "training_recipe_inference_atlas" // Widget 3D: Stage 3 Unified 4-Stage Training Architecture & Real I/O Atlas + Cold Data Cache Savings Calculator + Inference Low-Light Stripping Mode
  | "hierarchy_fsm_callgraph"         // Widget 3E: Full 5-Tier Control Hierarchy + Viewport-Aware Auto-Playing 24-Node FSM Call Graph (Default Call Graph Tab)
  | "minimap_3d_lag_sim"              // Widget 3F: Stage 3 Interactive Minimap (+243ms) vs 3D Vision (+88ms) Desync & Corridor Fusion Simulator
  | "stage3_control_sandbox"          // Widget 3G: Stage 3 Multi-Horizon (+1/+5/+10) + Flow-Warp + Confidence Gate + Skill FSM
  | "stage3_frame_players"            // Widget 3H: Stage 3 All-Intra Frame-by-Frame Breakthrough Players (+1/+5/+10 Flow-Warp, QTE Lockpick, Live Carjack) w/ Optical-Flow Frame-Diff Inspector
  | "reward_hacking_sim"              // Widget 4A: Stage 4 Anti-Cheat S15 Reward Hacking Simulator (4 Real Cases + Old Loose vs Strict S15 + Live Vitality Sparkline)
  | "stage4_objective_flywheel"       // Widget 4B: Stage 4 Interactive HTML/SVG Anti-Reward-Hacking S15 Objective & V4.0 DAgger Data Flywheel
  | "sprint_scoreboard_table"         // Widget 4C: Embedded Interactive Epoch 01–12 Sprint Scoreboard Table + Animated Trend + Highlight Moments
  | "benchmarks_sprint_dashboard"     // Widget 4D: Empirical Benchmarks, Ablations & 12Hr Sprint Telemetry Dashboard
  | "literature_audit_matrix"         // Widget 5A: Filterable SOTA Literature Audit Matrix (Section 7)
  | "roadmap_v4_board"                // Widget 5B: Living Stage 5 (V4.0/V4.2+) Roadmap Board + V3.3 vs V4.0 Causal Flow Virtual Steering Sandbox (Section 7)
  | "modular-assembly-anim"           // Widget 5C: Stage 5 Live Animated 6-Step Modular Assembly Lab (Vision+Heads <-> Teacher, 14-Row Alignment Matrix, Bit-Exact Freeze, CoreML Strip & Live M4 ANE) (Section 6)
  | "v41-breakthrough"                // Widget 5D: Stage 5 Live V4.0 -> V4.1 Neural Driving Breakthrough Lab (Cross-Dream Matrix, Gate E 5-Col Video, 8D nav_cond Counterfactual, Single-Axis Pedal, E12->E247) (Section 6)
  | "v50-jepa-ablation"               // Widget 5E: Stage 5 Live V5.0 (V-JEPA 2) 4-Axis Stop-Grad Ablation & HALT_SAVE_COMPUTE Lab + Local USD 0 DAV2 & 48x48x8 3D Occupancy Voxel Inspector (Section 6)
  | "appendix_dataset_player";        // Widget A1: Appendix A Frame-by-Frame Human Driving Video (Clips A/B/C) + Authentic PS5AIStudio DualSense Action Overlay & Timeline Player

export interface WidgetBlock {
  type: "widget";
  widgetId: InteractiveWidgetId;
  id?: string;
  title: string;
  subtitle: string;
  caption?: string;
  layout?: "wide" | "full"; // Defaults to "wide" (~1120px Distill breakout)
}

export interface MediaGalleryBlock {
  type: "media_gallery";
  id?: string;
  layout: "grid_2" | "grid_3" | "spotlight" | "comparison";
  title: string;
  subtitle?: string;
  /**
   * Exact `id` strings from `research/media_manifest.json`.
   * Frontend SHOULD gracefully skip unknown IDs (e.g. during early Phase A scaffold)
   * and render video cards (poster thumbnail -> Drive iframe on click) or zoomable figure cards.
   */
  mediaIds: string[];
}

export interface VisualStoryboardBlock {
  type: "visual_storyboard";
  id: string;
  /**
   * Exact `id` from `research/visual_storyboards_manifest.json`:
   * "sb_s1_cloud_blind_drive" | "sb_s1_stitched_crash_seq" | "sb_s2_contamination_vs_distill" |
   * "sb_s3_coasting_shortcut_vs_physrisk" | "sb_s3_fsm_steal_car_comic" |
   * "sb_s3_minimap_3d_lag_case" | "sb_s4_before_after_failures" | "sb_s5_human_vs_ai_driving_cases"
   */
  storyboardId: string;
  title: string;
  subtitle?: string;
}

export interface TableBlock {
  type: "table";
  id?: string;
  caption: string;
  layout?: "normal" | "wide";
  headers: string[];
  rows: string[][]; // Cell strings may include inline markdown / `code` / $math$
  highlightRowIndices?: number[];
  footnote?: string;
}

export interface ListBlock {
  type: "list";
  style: "bullet" | "numbered" | "checklist" | "timeline";
  title?: string;
  items: {
    lead: string;
    detail: string;
    badge?: string;
    status?: "pass" | "fail" | "partial" | "planned";
  }[];
}

export interface PlaybookCardsBlock {
  type: "playbook_cards";
  id?: string;
  title: string;
  subtitle?: string;
  steps: {
    day: string;         // e.g. "Day 0" / "Day 1–2"
    title: string;
    objective: string;
    doThis: string;
    avoidThis: string;
    tools: string[];
  }[];
}

export interface GlossaryEntry {
  term: string;
  symbol?: string;       // Optional KaTeX symbol (without $ delimiters)
  definition: string;
}

export interface ReferenceEntry {
  id: string;            // Matches [@id] citations in prose
  authors: string;
  year: number;
  title: string;
  venue: string;
  url?: string;
  arxivId?: string;
  relevanceNote?: string;
}
```

### 1.2 Canonical 10 Section IDs (9 Core Sections + Appendix A) & Embedded Widget Anchors

| # | Section `id` | Stage / Theme | Embedded Interactive HTML/SVG Widget Anchor(s) |
|---|---|---|---|
| 01 | `sec-1-problem` | Problem Formulation & The 6 Structural Walls | `six_walls_interactive_lab` |
| 02 | `sec-2-stage1` | Stage 1: Model Stitching (`PS5GeminiAgent`) | `stage1_stitched_arch`, `latency_simulator` |
| 03 | `sec-3-stage2` | Stage 2: Custom World Model V2 (`V2.0 → V2.2`) & Visual Training Lab | `model_paradigm_race`, `training_pipeline_lab`, `world_model_explorer`, `stage2_dual_lane_arch` |
| 04 | `sec-4-stage3` | Stage 3: Scaling & Hardening V3 (`V3.0 → V3.3`) + Skill FSM & Call Graph | `visual_ab_loupe`, `convergence_comparator`, `pos_neg_visual_matrix`, `training_recipe_inference_atlas`, `hierarchy_fsm_callgraph`, `minimap_3d_lag_sim`, `stage3_control_sandbox`, `stage3_frame_players` |
| 05 | `sec-5-stage4` | Stage 4: Objective-Function-First Scoring, 12Hr Sprint & V4.0 Data Engine | `reward_hacking_sim`, `stage4_objective_flywheel`, `sprint_scoreboard_table`, `benchmarks_sprint_dashboard` |
| 06 | `sec-6-stage5-v41-v50` | Stage 5 Live Evolution: Modular Assembly, V4.0 → V4.1 Breakthrough, V5.0 (V-JEPA 2) HALT & 3D Occupancy Voxel | `modular-assembly-anim`, `v41-breakthrough`, `v50-jepa-ablation` |
| 07 | `sec-6-stage5` | Stage 5 Living Roadmap (V4.0/V4.1 Graduated → V4.2 Metal 3D Voxel & V5.1 Dense-JEPA Next) | `roadmap_v4_board` |
| 08 | `sec-7-related-work` | Related Work & Honest Red-Team Academic Audit (35 SOTA Papers) | `literature_audit_matrix` |
| 09 | `sec-8-reflections` | Human–AI Reflections & Next-Time Game Agent Playbook | *(Playbook cards block)* |
| A | `appendix-dataset-player` | Appendix A: Human Demonstration Dataset & Frame-by-Frame Action Player | `appendix_dataset_player` |

---

## 2. `RoadmapV4Data` (`src/data/roadmap_v4.json`)

Designed as a **living Stage 5 tracker**: the web UI renders milestones and tasks, lets Vic filter by `status`, `priority`, `phase`, or `owner`, toggle task statuses locally in the browser, and click **"Export Updated roadmap_v4.json"** to commit back to git cleanly.

```ts
export type RoadmapStatus = "planned" | "in_progress" | "blocked" | "done";
export type RoadmapPriority = "P0" | "P1" | "P2";
export type RoadmapOwner = "Vic" | "AI Swarm" | "Joint";

export interface RoadmapV4Data {
  version: string;
  lastUpdated: string; // ISO date "YYYY-MM-DD"
  exportFilename: "roadmap_v4.json";
  title_zh: string;
  title_en: string;
  subtitle_zh: string;
  subtitle_en: string;
  milestones: RoadmapMilestone[];
  tasks: RoadmapTask[];
}

export interface RoadmapMilestone {
  id: string;
  code: string;        // e.g. "M1", "M2", "M3", "M4"
  phase: string;       // e.g. "Phase 4.0-A: Data Engine"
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
  id: string;          // e.g. "V4-01"
  milestoneId: string; // Links to RoadmapMilestone.id
  phase: string;
  status: RoadmapStatus;
  priority: RoadmapPriority;
  owner: RoadmapOwner;
  title_zh: string;
  title_en: string;
  desc_zh: string;
  desc_en: string;
  metric_target: string;
  dependencies: string[]; // Array of RoadmapTask.id
  updated_at: string;     // ISO date "YYYY-MM-DD"
  notes_zh?: string;
  notes_en?: string;
}
```

---

## 3. Inline Formatting & Math Parsing Guidelines for `@web-builder`

1. **No Raw `$` Leaks**: Every equation in `EquationBlock.latex` is raw LaTeX rendered via `katex.renderToString(latex, { displayMode: true, throwOnError: false })`. Inline math in prose/tables/callouts uses single-dollar `$...$` delimiters; currency values in prose always use `USD` instead of `$` so naive single-dollar regex matching never misfires!
2. **Citations**: Inline `[@refId]` matches `ReferenceEntry.id`. Render as clickable superscript chip `[1]` (1-indexed by appearance or reference order) with hover popover and smooth scroll to `#ref-<refId>`.
3. **Media Resolution**: `MediaGalleryBlock.mediaIds` references items in `research/media_manifest.json` by `item.id`. When rendering images, load `item.fallbackLocalPath` (prefixed cleanly with Vite `import.meta.env.BASE_URL` or `./`) OR `item.imageUrl` with `onError` automatic fallback to `item.fallbackLocalPath`. For videos, display the poster thumbnail first and mount `<iframe src={item.embedUrl} allow="autoplay; fullscreen" />` **only after clicking Play**.
4. **Defensive Hydration**: During Phase A development, `metrics_data.json`, `literature_matrix.json`, and `media_manifest.json` may not yet exist or may be partial; `@web-builder` should gracefully handle empty/loading arrays until Phase B populates all final verified files.
