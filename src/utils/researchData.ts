import type { MediaItem } from '../types/paper';
import type {
  AblationItem,
  NormalizedMetricsData,
  ObjectiveComponent,
  SprintEpochPoint,
  StageEvolutionPoint,
} from '../widgets/BenchmarksSprintDashboard';
import type { FeasibilityRating, LiteratureEntry } from '../widgets/LiteratureAuditMatrix';

// Eagerly bundle any JSON files present under ../../research/ without failing if one is still being generated
const researchModules = import.meta.glob('../../research/*.json', { eager: true }) as Record<
  string,
  { default?: unknown } | unknown
>;

const dataOptionalModules = import.meta.glob('../data/literature_matrix.json', { eager: true }) as Record<
  string,
  { default?: unknown } | unknown
>;

function getResearchJson(filename: string): any | null {
  const key = Object.keys(researchModules).find((k) => k.endsWith(`/${filename}`));
  if (!key) return null;
  const mod = researchModules[key] as any;
  return mod?.default ?? mod ?? null;
}

function getOptionalDataJson(filename: string): any | null {
  const key = Object.keys(dataOptionalModules).find((k) => k.endsWith(`/${filename}`));
  if (!key) return null;
  const mod = dataOptionalModules[key] as any;
  return mod?.default ?? mod ?? null;
}

// ======================================================
// 1. Literature Audit Matrix Loader
// ======================================================
export interface DecisionTreeNode {
  id: string;
  is_leaf?: boolean;
  question_zh?: string;
  question_en?: string;
  yes_label_zh?: string;
  yes_label_en?: string;
  no_label_zh?: string;
  no_label_en?: string;
  yes_target?: string;
  no_target?: string;
  recommendation_zh?: string;
  recommendation_en?: string;
  papers?: string[];
}

export interface LoadedLiterature {
  hydrated: boolean;
  verdictZh?: string;
  verdictEn?: string;
  entries: LiteratureEntry[];
  decisionTree: DecisionTreeNode[];
}

export function loadLiteratureData(): LoadedLiterature {
  const raw = getOptionalDataJson('literature_matrix.json') || getResearchJson('literature_matrix.json');
  if (!raw || !Array.isArray(raw.papers)) {
    return { hydrated: false, entries: [], decisionTree: [] };
  }

  const catMap = new Map<string, { zh: string; en: string }>();
  if (Array.isArray(raw.categories)) {
    for (const c of raw.categories) {
      catMap.set(c.id, { zh: c.label_zh || c.id, en: c.label_en || c.id });
    }
  }

  // Merge Phase 13 JEPA & 3D Occupancy addendum papers without duplicating existing IDs (e.g. vjepa2_2025)
  const addendum = getResearchJson('jepa_lit_addendum.json');
  const mergedPapers: any[] = [...raw.papers];
  const seenPaperIds = new Set<string>(mergedPapers.map((p: any) => String(p.id || '')));
  if (Array.isArray(addendum?.literature_matrix_addendum_entries)) {
    for (const extra of addendum.literature_matrix_addendum_entries) {
      const eid = String(extra?.id || '');
      const existingAlias = String(extra?.existing_matrix_id || '');
      if (!eid) continue;
      if (seenPaperIds.has(eid) || (existingAlias && seenPaperIds.has(existingAlias))) {
        continue;
      }
      seenPaperIds.add(eid);
      mergedPapers.push(extra);
    }
  }

  const entries: LiteratureEntry[] = mergedPapers.map((p: any, idx: number) => {
    const catObj = catMap.get(p.category);
    const feas: FeasibilityRating =
      p.feasibility === 'direct_fit' ||
      p.feasibility === 'partial_adapt' ||
      p.feasibility === 'blocked_on_ps5'
        ? p.feasibility
        : 'partial_adapt';

    const borrowedZh = p.what_we_borrowed_zh ? `借鏡：${p.what_we_borrowed_zh}` : '';
    const missedZh = p.what_we_missed_zh ? `錯過：${p.what_we_missed_zh}` : '';
    const borrowedEn = p.what_we_borrowed_en ? `Borrowed: ${p.what_we_borrowed_en}` : '';
    const missedEn = p.what_we_missed_en ? `Missed: ${p.what_we_missed_en}` : '';

    return {
      id: p.id || `paper-${idx}`,
      name: p.short_name ? `${p.short_name} — ${p.full_title}` : p.full_title || p.title || p.id,
      authors: p.authors || '',
      year: Number(p.year) || 2024,
      venue: p.venue_org || p.venue || '',
      category: p.category || 'general',
      categoryZh: catObj ? catObj.zh : p.category || '綜合',
      categoryEn: catObj ? catObj.en : p.category || 'General',
      url: p.url,
      arxivId: p.arxiv_id,
      feasibility: feas,
      shouldHaveUsedEarlier: Boolean(p.could_have_used_earlier),
      summaryZh: p.core_idea_zh || p.summary_zh || '',
      summaryEn: p.core_idea_en || p.summary_en || '',
      ps5VerdictZh: [p.ps5_fit_or_fail_zh, p.compute_profile ? `算力規格：${p.compute_profile}` : '']
        .filter(Boolean)
        .join(' '),
      ps5VerdictEn: [p.ps5_fit_or_fail_en, p.compute_profile ? `Compute: ${p.compute_profile}` : '']
        .filter(Boolean)
        .join(' '),
      borrowedVsMissedZh: [borrowedZh, missedZh].filter(Boolean).join(' ｜ '),
      borrowedVsMissedEn: [borrowedEn, missedEn].filter(Boolean).join(' | '),
      keyConstraint: p.key_numbers,
    };
  });

  return {
    hydrated: true,
    verdictZh: raw.metadata?.verdict_zh,
    verdictEn: raw.metadata?.verdict_en,
    entries,
    decisionTree: Array.isArray(raw.decision_tree) ? raw.decision_tree : [],
  };
}

// ======================================================
// 2. Media Manifest Loader
// ======================================================
export function loadMediaManifest(): {
  hydrated: boolean;
  items: MediaItem[];
  map: Map<string, MediaItem>;
  showcaseFolderUrl?: string;
} {
  const raw = getResearchJson('media_manifest.json');
  const list: MediaItem[] = [];

  if (raw) {
    const pushNormalized = (it: any, forcedKind?: 'video' | 'image') => {
      if (!it || !it.id) return;
      const rawType = String(it.mediaType || it.kind || it.type || '').toLowerCase();
      const resolvedKind: 'video' | 'image' | undefined =
        forcedKind || (rawType === 'video' ? 'video' : rawType === 'image' || rawType === 'figure' ? 'image' : undefined);

      list.push({
        id: String(it.id),
        kind: resolvedKind,
        stage: Number(it.stage) || 1,
        category: String(it.category || 'benchmark'),
        driveFileId: it.driveFileId || it.drive_file_id,
        streamUrl: it.streamUrl || it.stream_url,
        embedUrl: it.embedUrl || it.embed_url,
        viewUrl: it.viewUrl || it.view_url,
        imageUrl: it.imageUrl || it.image_url,
        fallbackLocalPath: it.fallbackLocalPath || it.fallback_local_path,
        title_zh: it.title_zh || it.title || it.id,
        title_en: it.title_en || it.title || it.id,
        caption_zh: it.caption_zh || it.caption || '',
        caption_en: it.caption_en || it.caption || '',
        decision_note_zh: it.decision_note_zh,
        decision_note_en: it.decision_note_en,
        featuredEssential: typeof it.featuredEssential === 'boolean' ? it.featuredEssential : undefined,
        keyProblem_zh: it.keyProblem_zh,
        keyProblem_en: it.keyProblem_en,
        highlightMoment_zh: it.highlightMoment_zh,
        highlightMoment_en: it.highlightMoment_en,
        takeaway_zh: it.takeaway_zh,
        takeaway_en: it.takeaway_en,
        duration_or_dims: it.duration_or_dims,
        shared_public: Boolean(it.shared_public ?? true),
      });
    };

    if (Array.isArray(raw)) {
      raw.forEach((it) => pushNormalized(it));
    } else {
      if (Array.isArray(raw.videos)) raw.videos.forEach((it: any) => pushNormalized(it, 'video'));
      if (Array.isArray(raw.figures)) raw.figures.forEach((it: any) => pushNormalized(it, 'image'));
      if (Array.isArray(raw.images)) raw.images.forEach((it: any) => pushNormalized(it, 'image'));
      if (Array.isArray(raw.items)) raw.items.forEach((it: any) => pushNormalized(it));
    }
  }

  const map = new Map<string, MediaItem>();
  list.forEach((it) => map.set(it.id, it));
  return {
    hydrated: list.length > 0,
    items: list,
    map,
    showcaseFolderUrl: raw?.showcaseFolder?.viewUrl,
  };
}

// ======================================================
// 3. Verified Empirical Metrics Data Loader (exact schema of metrics_data.json)
// ======================================================
export function loadMetricsData(): NormalizedMetricsData {
  const raw = getResearchJson('metrics_data.json');
  if (!raw) {
    return {
      hydrated: false,
      stageEvolution: [],
      ablations: [],
      sprintEpochs: [],
      objectiveComponents: [],
      datasetStats: [],
    };
  }

  // A. Stage Evolution from raw.modelEvolution (V1.0 .. V3.3)
  const stageEvolution: StageEvolutionPoint[] = [];
  if (Array.isArray(raw.modelEvolution)) {
    for (const m of raw.modelEvolution) {
      if (String(m.id).includes('Planned')) continue; // keep planned in V4.0 roadmap
      const paramsStr = m.totalDeployParamsM
        ? `${m.totalDeployParamsM}M (${m.visionParamsM}M Vis + ${m.wmParamsM}M WM)`
        : m.id === 'V1.0'
        ? 'Cloud + Local MLX/MPS'
        : 'Legacy Baseline';

      let keyLabelZh = '關鍵指標';
      let keyLabelEn = 'Key Metric';
      let keyVal = '—';
      let hiZh = m.notes || '';
      let hiEn = m.notes || '';

      if (m.id === 'V1.0') {
        keyLabelZh = '慢迴圈 P50';
        keyLabelEn = 'Slow Vision P50';
        keyVal = '1,469–2,693 ms';
        hiZh = '雲端 Gemini (2693ms, 36.7% 錯誤) + 本地 d1-omni-600M MLX (2516ms, 爭奪 Metal GPU) + LeRobot ACT (147ms, 僅 867 幀)。';
        hiEn = 'Cloud Gemini (2693ms, 36.7% err) + Local d1-omni-600M MLX (2516ms, GPU contention) + LeRobot ACT (147ms, 867 frames).';
      } else if (m.id === 'V2.0') {
        keyLabelZh = '深度 / 碰撞召回';
        keyLabelEn = 'Depth / Live Recall';
        keyVal = '23.39 dB · 0/271 leak';
        hiZh = '首次達成 5.72ms 純 ANE，但 intent_vec 隱性洩漏風險標籤導致實車防撞召回 0/271。';
        hiEn = 'First 5.72ms Pure-ANE run, but intent_vec leaked risk05 causing 0/271 live collision recall.';
      } else if (m.id === 'V2.1.1') {
        keyLabelZh = '未見深度崩跌';
        keyLabelEn = 'Unseen Depth Drop';
        keyVal = '36.1 dB (-9.58 dB Bonus)';
        hiZh = '從零訓練消融：在未見 Bonus 場景深度崩跌 -9.58 dB，證明必須改用預訓練 ConvNeXt-Femto。';
        hiEn = 'From-scratch ablation: -9.58 dB depth collapse on unseen Bonus scenes, proving ImageNet pretraining essential.';
      } else if (m.id === 'V2.2-Final') {
        keyLabelZh = '深度 δ<1.25 / AUROC';
        keyLabelEn = 'Depth δ<1.25 / AUROC';
        keyVal = '82.68% · 0.8364 (USD 8.1)';
        hiZh = '51.60 dB 還原、82.68% 深度、4.867ms 純 ANE (0% GPU)；75% 掉幀零衰減，僅花費 USD 8.1 GCP L4。';
        hiEn = '51.60 dB Recon, 82.68% Depth, 4.867ms Pure-ANE (0% GPU); zero degradation at 75% frame drop for USD 8.1 GCP.';
      } else if (m.id === 'V3.0') {
        keyLabelZh = 'No-Skip z_wm / RoPE';
        keyLabelEn = 'No-Skip z_wm / RoPE';
        keyVal = '33.59 dB · 5.29° Mem';
        hiZh = '導入無 Skip 像素流形 + RoPE + 32-Slot 記憶，但紅隊揭露 ep=46 毒化與 Cityscapes 缺水體類。';
        hiEn = 'No-Skip pixel manifold + RoPE + 32-Slot EgoMem; Red-Team exposed ep=46 poisoning & Cityscapes water gap.';
      } else if (m.id === 'V3.1') {
        keyLabelZh = 'ep=48 操控 / TriLeak';
        keyLabelEn = 'ep=48 Control / TriLeak';
        keyVal = 'LX -29.8% · R2 -42.8% · 0.0%';
        hiZh = 'USD 0 法證清洗 125K 資料 (12/12 紅隊閘門全過)，創下 4.423 ms (226.1 FPS) 最快純 ANE 紀錄。';
        hiEn = 'USD 0 forensic cleaning of 125K frames (12/12 Gates PASS); fastest Pure-ANE runtime at 4.423 ms (226.1 FPS).';
      } else if (m.id === 'V3.2-MH') {
        keyLabelZh = '多視距風險 / 提前停訓';
        keyLabelEn = 'Multi-Horizon / Early Stop';
        keyVal = 'AUC_soft 0.805 · Blur Paradox';
        hiZh = '揭露 +10f 長視距 MSE 模糊悖論（Dumb-Blur 反而贏過 Copy-Last）後果斷於 Ep 06 停訓轉向光流。';
        hiEn = 'Exposed +10f MSE Blur Paradox (Dumb-Blur beat Copy-Last) and early-stopped at Ep 06 to pivot to Flow-Warp.';
      } else if (m.id === 'V3.3') {
        keyLabelZh = 'Unseen AUC_hard / Gate B';
        keyLabelEn = 'Unseen AUC_hard / Gate B';
        keyVal = '0.7226 (+0.36) · 100%';
        hiZh = '顯式光流扭曲 F.grid_sample + 11D 純物理外生風險頭；三視距 (+1/+5/+10) 全數擊敗 Copy-Last 與 Dumb-Blur。';
        hiEn = 'Explicit Flow-Warp + 11D Exogenous PhysRisk; beats Copy-Last & Dumb-Blur on +1/+5/+10 at 5.445 ms Pure-ANE.';
      }

      stageEvolution.push({
        id: m.id,
        stage: m.name,
        version: m.id,
        date: m.date,
        latencyMs: typeof m.aneP50Ms === 'number' ? m.aneP50Ms : null,
        fps: typeof m.maxFps === 'number' ? m.maxFps : null,
        paramsLabel: paramsStr,
        keyMetricLabelZh: keyLabelZh,
        keyMetricLabelEn: keyLabelEn,
        keyMetricValue: keyVal,
        highlightZh: hiZh,
        highlightEn: hiEn,
        source: m.source,
      });
    }
  }

  // B. Verified Ablations across V2.2, V3.1, V3.2, V3.3
  const ablations: AblationItem[] = [];
  const s2 = raw.stage2ArchitectureAndAblations;
  const s3 = raw.stage3AblationsAndFSM;

  if (s2?.m4FourBackendProfiling?.backends) {
    s2.m4FourBackendProfiling.backends.forEach((b: any, idx: number) => {
      ablations.push({
        id: `m4-be-${idx}`,
        group: 'M4 Backend Profiling',
        nameZh: b.backend,
        nameEn: b.backend,
        metricName: 'Total P50 Latency',
        value: Number(b.totalMs),
        unit: 'ms',
        delta: `${b.hz} Hz · ${b.gpuUsage}`,
        higherIsBetter: false,
        noteZh: `Vision ${b.visionMs}ms + WM ${b.wmMs}ms；CPU_AND_NE 比 CPU_AND_GPU 快 2.28× 且 0% 搶佔 Metal GPU。`,
        noteEn: `Vision ${b.visionMs}ms + WM ${b.wmMs}ms; CPU_AND_NE is 2.28x faster than GPU with 0% Metal contention.`,
      });
    });
  }

  if (s2?.step3AntiOverfitAblation) {
    const b0 = s2.step3AntiOverfitAblation.baselineEp01;
    const f3 = s2.step3AntiOverfitAblation.v22FinalEp03;
    ablations.push(
      {
        id: 'v22-act6',
        group: 'V2.2 Anti-Overfit',
        nameZh: '連續 6 軸動作誤差 (act6_mae)',
        nameEn: '6-Axis Continuous Action MAE',
        metricName: 'Held-out 7,656 seqs',
        value: f3.act6Mae,
        unit: 'MAE',
        delta: `${f3.act6DeltaPct}% vs ${b0.act6Mae}`,
        higherIsBetter: false,
        noteZh: '消除 17.5–60× 雙重梯度放大後，所有連續搖桿與油門誤差大幅收斂。',
        noteEn: 'Removing 17.5–60x double-amplification cut continuous action error by 31.4%.',
      },
      {
        id: 'v22-r2l2',
        group: 'V2.2 Anti-Overfit',
        nameZh: '油門/煞車誤差 (R2/L2 MAE)',
        nameEn: 'Throttle & Brake MAE (R2/L2)',
        metricName: 'Held-out 7,656 seqs',
        value: f3.r2L2Mae,
        unit: 'MAE',
        delta: `${f3.r2L2DeltaPct}% vs ${b0.r2L2Mae}`,
        higherIsBetter: false,
        noteZh: '大幅改善加速與煞車微調平順度，同時 ep29 誤按鍵由 31 降至 4 次。',
        noteEn: 'Nearly halved throttle/brake error while cutting ep29 false button presses from 31 to 4.',
      },
      {
        id: 'v22-drop75',
        group: 'V2.2 Anti-Overfit',
        nameZh: '75% 嚴苛掉幀容錯 (k=2/8)',
        nameEn: '75% Frame-Drop Robustness (k=2/8)',
        metricName: 'z_next Cosine Sim',
        value: 0.9441,
        unit: 'cos',
        delta: '0.0000 drop',
        higherIsBetter: true,
        noteZh: '連續丟失 75% 串流影格時 act6_mae 仍維持 0.1010、潛在預測餘弦 0.9441 零退化。',
        noteEn: 'Under 75% frame loss, act6_mae stays 0.1010 and z_next cosine remains flat at 0.9441.',
      }
    );
  }

  if (s3?.v33MultiHorizonGateC?.horizons) {
    s3.v33MultiHorizonGateC.horizons.forEach((h: any, idx: number) => {
      const marginCopy = ((h.warpSsim - h.copySsim) * 100).toFixed(2);
      ablations.push({
        id: `v33-gatec-${idx}`,
        group: 'V3.3 Multi-Horizon',
        nameZh: `Flow-Warp 預測 ${h.horizon}`,
        nameEn: `Flow-Warp Rollout ${h.horizon}`,
        metricName: 'Warp SSIM (vs Copy / Blur)',
        value: h.warpSsim,
        unit: 'SSIM',
        delta: `+${marginCopy}pp vs Copy`,
        higherIsBetter: true,
        noteZh: `Warp ${h.warpSsim} > Copy-Last ${h.copySsim} > Dumb-Blur ${h.dumbBlurSsim}（PSNR ${h.warpPsnrDb} dB, EPE ${h.epePx} px）。`,
        noteEn: `Warp ${h.warpSsim} beats Copy-Last ${h.copySsim} & Dumb-Blur ${h.dumbBlurSsim} (PSNR ${h.warpPsnrDb} dB, EPE ${h.epePx} px).`,
      });
    });
  }

  if (s3?.v33GateACounterfactual && raw.modelEvolution) {
    const v31 = raw.modelEvolution.find((x: any) => x.id === 'V3.1');
    const v33 = raw.modelEvolution.find((x: any) => x.id === 'V3.3');
    if (v31 && v33) {
      ablations.push(
        {
          id: 'v33-physrisk',
          group: 'V3.3 PhysRisk & Gates',
          nameZh: '11D 外生純物理風險 (Unseen ep=48)',
          nameEn: '11D Exogenous PhysRisk (Unseen ep=48)',
          metricName: 'Risk AUC_hard',
          value: v33.riskAurocHard,
          unit: 'AUC',
          delta: `+${(v33.riskAurocHard - v31.riskAurocHard).toFixed(4)} vs V3.1`,
          higherIsBetter: true,
          noteZh: '移除 a_last[6] 捷徑陷阱後，未見實撞風險鑑別力由 0.3611 翻倍躍升至 0.7226（ep=5016 達 0.9733）。',
          noteEn: 'Removing the a_last[6] coasting-crash shortcut doubled unseen ep=48 AUC_hard from 0.3611 to 0.7226.',
        },
        {
          id: 'v33-gateb',
          group: 'V3.3 PhysRisk & Gates',
          nameZh: 'Gate B 多尺度光流單調縮放',
          nameEn: 'Gate B Monotonic Flow Scaling (1x/2x/4x)',
          metricName: 'Pass Rate (N=100)',
          value: s3.v33GateBFlowScaling.monotonicPassPct,
          unit: '%',
          delta: '100% Accel vs Brake',
          higherIsBetter: true,
          noteZh: '1x→2x→4x 跳幀光流幅度 100% 單調遞增 (1.324→1.507→1.755 px)，油門 vs 煞車反事實通過率 100%。',
          noteEn: '1x->2x->4x skip flow scales monotonically on 100% of frames; throttle vs brake counterfactual passes 100%.',
        },
        {
          id: 'v33-gatea-honest',
          group: 'V3.3 PhysRisk & Gates',
          nameZh: '誠實限制：Gate A 橫向轉向反事實差 (+5f)',
          nameEn: 'Honest Limit: Gate A Lateral Steer Delta (+5f)',
          metricName: 'Pred vs GT (2.435 px)',
          value: s3.v33GateACounterfactual.steerLeftVsRightPredDiff5fPx,
          unit: 'px',
          delta: 'Target >1.5 px (V4.0)',
          higherIsBetter: true,
          noteZh: '~95% 光流仍由視覺歷史慣性主導；直接催生 V4.0 齊次零點解耦 flow_inertia + delta_flow_action。',
          noteEn: '~95% of flow_2d stems from visual inertia; directly motivates V4.0 Homogeneous Zero-at-Zero decomposition.',
        }
      );
    }
  }

  // C. Stage 4 12Hr Sprint Epochs 01–12
  const sprintEpochs: SprintEpochPoint[] = [];
  const sprintRaw = raw.stage4ObjectiveAndSprint?.sprint12HrEpochs;
  if (Array.isArray(sprintRaw?.epochs)) {
    sprintRaw.epochs.forEach((ep: any) => {
      sprintEpochs.push({
        epoch: `E${String(ep.epochId).padStart(2, '0')}`,
        vitalityScore: typeof ep.U_eff_pct === 'number' ? ep.U_eff_pct : null,
        s15Score: typeof ep.finalScore === 'number' ? ep.finalScore : null,
        cleanSec: typeof ep.cleanSec === 'number' ? ep.cleanSec : 0,
        deadMin: typeof ep.T_dead_min === 'number' ? ep.T_dead_min : 0,
        goldClips: ep.goldClips ?? 0,
        steals: ep.steals ?? 0,
        gpsLocks: ep.gpsLocks ?? 0,
        survivals: ep.survivals ?? 0,
        window: ep.window,
        secondaryValue: ep.finalScore,
        secondaryLabel: 'S15 Score',
        milestoneZh: `${ep.window} · 偷車 ${ep.steals} / GPS ${ep.gpsLocks} / 脫困 ${ep.survivals} / 黃金片 ${ep.goldClips} (${ep.cleanSec}s) · 主因：${ep.topFailureCause}`,
        milestoneEn: `${ep.window} · Steals ${ep.steals} / GPS ${ep.gpsLocks} / Survivals ${ep.survivals} / Gold ${ep.goldClips} (${ep.cleanSec}s) · Top Bottleneck: ${ep.topFailureCause}`,
      });
    });
  }

  // D. Objective Function S15 Milestone Weights
  const objectiveComponents: ObjectiveComponent[] = [];
  const weights = raw.stage4ObjectiveAndSprint?.objectiveFunctionS15?.milestoneWeights;
  if (Array.isArray(weights)) {
    const palette = [
      'var(--accent-primary)',
      'var(--accent-violet)',
      'var(--accent-amber)',
      'var(--accent-emerald)',
      'var(--accent-emerald)',
      'var(--accent-crimson)',
    ];
    weights.forEach((w: any, idx: number) => {
      objectiveComponents.push({
        nameZh: w.label_zh,
        nameEn: w.label_en,
        weight: `+${w.weight} pts`,
        descZh:
          w.id === 'verified_v4_clip'
            ? '強制要求 0% HUD 污染與有效動態片段，直接驅動 V4.0 高純度訓練資料產出。'
            : w.id === 'car_sold'
            ? '端到端最高權重終點目標；搭配 5 分鐘死停二次懲罰，徹底杜絕刷分作弊。'
            : '階段性推進里程碑，對應 S15 15 分鐘窗口基礎得分 B。',
        descEn:
          w.id === 'verified_v4_clip'
            ? 'Requires verified 0%-HUD clean footage, aligning live runs directly with V4.0 training quality.'
            : w.id === 'car_sold'
            ? 'Highest end-to-end payoff; paired with quadratic >=5 min dead-time zeroing to block reward hacking.'
            : 'Verified milestone contributing to the 15-minute S15 window base score B.',
        color: palette[idx % palette.length],
      });
    });
  }

  // E. Dataset & Sprint Cumulative KPIs
  const cum = sprintRaw?.cumulative;
  const v4Pack = raw.stage4ObjectiveAndSprint?.datasetInventory?.v40PackedShards;
  const audit4 = raw.stage4ObjectiveAndSprint?.datasetInventory?.videoForensicAudit4Tier;
  const datasetStats = [
    ...(cum
      ? [
          {
            labelZh: '12Hr Sprint 處理片段 / 黃金片',
            labelEn: '12Hr Sprint Clips / Gold Clips',
            valueZh: `${cum.totalClipsProcessed} 片 / ${cum.totalGoldClips} 金級`,
            valueEn: `${cum.totalClipsProcessed} Clips / ${cum.totalGoldClips} Gold`,
            detailZh: `${cum.totalCleanSeconds.toFixed(1)}s 純淨駕駛 · 100% 0%-HUD · TriLeak = 0.0s`,
            detailEn: `${cum.totalCleanSeconds.toFixed(1)}s clean · 100% 0%-HUD · TriLeak = 0.0s`,
          },
          {
            labelZh: '實機閉環動作達成 (E01–E12)',
            labelEn: 'Live Milestones (Ep 01–12)',
            valueZh: `${cum.totalSteals} 偷車 · ${cum.totalGpsLocks} GPS`,
            valueEn: `${cum.totalSteals} Steals · ${cum.totalGpsLocks} GPS`,
            detailZh: `${cum.totalSurvivals} 次主動脫困 · 27 支雲端驗證 · 賣車 ${cum.totalSells} (誠實記錄)`,
            detailEn: `${cum.totalSurvivals} survivals · 27 Drive-verified · ${cum.totalSells} sells (honest)`,
          },
        ]
      : []),
    ...(audit4
      ? [
          {
            labelZh: '四級影片法證鑑識',
            labelEn: '4-Tier Forensic Video Audit',
            valueZh: `${audit4.uniqueRawMp4} / ${audit4.totalScannedMp4} MP4`,
            valueEn: `${audit4.uniqueRawMp4} / ${audit4.totalScannedMp4} MP4`,
            detailZh: `攔截 ${audit4.fake30FpsSlideshowsCaught} 支假 30FPS 幻燈片，鎖定 PS5 60Hz 效能模式需求`,
            detailEn: `Caught ${audit4.fake30FpsSlideshowsCaught} fake-30FPS slideshows; pinpointed PS5 60Hz Performance Mode`,
          },
        ]
      : []),
    ...(v4Pack
      ? [
          {
            labelZh: 'V4.0 已打包分片 (雲端歸檔)',
            labelEn: 'V4.0 Packed Shards (Drive)',
            valueZh: `${v4Pack.totalFrames.toLocaleString()} 幀 (${v4Pack.memmapGb.toFixed(2)} GB)`,
            valueEn: `${v4Pack.totalFrames.toLocaleString()} f (${v4Pack.memmapGb.toFixed(2)} GB)`,
            detailZh: `${v4Pack.episodesPacked} 集 · ${v4Pack.riskHardPosFrames} 硬風險幀 · 目標擴至 182K 幀`,
            detailEn: `${v4Pack.episodesPacked} eps · ${v4Pack.riskHardPosFrames} hard-risk frames · target 182K frames`,
          },
        ]
      : []),
  ];

  return {
    hydrated: true,
    stageEvolution,
    ablations,
    sprintEpochs,
    objectiveComponents,
    datasetStats,
    sourceNote: `Source: research/metrics_data.json (PS5GeminiAgent 34,712 events + PS5AIStudio 46,228 events · commit dd9ac30)`,
  };
}

export function loadMetricsRaw(): any | null {
  return getResearchJson('metrics_data.json');
}

// ======================================================
// 4. Control Hierarchy & Real 24-Node FSM Call Graph Loader
// ======================================================
export function loadFsmHierarchyData(): any | null {
  return getResearchJson('fsm_callgraph_hierarchy.json');
}

// ======================================================
// 5. Phase 4 Explorable Charts & Visual Compare Loaders
// ======================================================
export function loadExplorableChartsData(): any | null {
  return getResearchJson('explorable_charts_data.json');
}

export function loadVisualCompareManifest(): any | null {
  return getResearchJson('visual_compare_manifest.json');
}

// ======================================================
// 6. Phase 5 & 6 Training Lab, Methodology & Appendix Loaders
// ======================================================
export function loadTrainingPipelineSpec(): any | null {
  return getResearchJson('training_pipeline_spec.json');
}

export function loadTrainingSamplesManifest(): any | null {
  return getResearchJson('training_samples_manifest.json');
}

export function loadAppendixDatasetSpec(): any | null {
  return getResearchJson('appendix_dataset_spec.json');
}

export function loadJournalMethodologySpec(): any | null {
  return getResearchJson('journal_methodology_spec.json');
}

export function loadAnnotationExamplesManifest(): any | null {
  return getResearchJson('annotation_examples_manifest.json');
}

export function loadEpochEvolutionManifest(): any | null {
  return getResearchJson('epoch_evolution_manifest.json');
}

export function loadPhase9ExamplesManifest(): any | null {
  return getResearchJson('phase9_examples_manifest.json');
}

export function loadPosNegMatrixManifest(): any | null {
  return getResearchJson('pos_neg_matrix_manifest.json');
}

export function loadTrainingAtlasColdCacheSpec(): any | null {
  return getResearchJson('training_atlas_coldcache_spec.json');
}

export function loadStage3FrameClipsManifest(): any | null {
  return getResearchJson('stage3_frame_clips_manifest.json');
}

// ======================================================
// 7. Phase 13 V4.0 -> V4.1 & V5.0 (V-JEPA 2) Chapter Loaders
// ======================================================
export function loadV41V50ChapterSpec(): any | null {
  return getResearchJson('v41_v50_chapter_spec.json');
}

export function loadV41V50MediaManifest(): any | null {
  return getResearchJson('v41_v50_media_manifest.json');
}

export function loadJepaLitAddendum(): any | null {
  return getResearchJson('jepa_lit_addendum.json');
}

export function loadVisualStoryboardsManifest(): {
  items: any[];
  map: Map<string, any>;
} {
  const raw = getResearchJson('visual_storyboards_manifest.json');
  const items: any[] = Array.isArray(raw?.storyboards)
    ? raw.storyboards
    : Array.isArray(raw?.items)
    ? raw.items
    : [];
  const map = new Map<string, any>();
  items.forEach((sb) => {
    if (sb?.id) map.set(String(sb.id), sb);
  });
  return { items, map };
}
