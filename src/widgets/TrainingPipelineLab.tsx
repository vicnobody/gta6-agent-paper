import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Layers,
  Activity,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  Lightbulb,
  ShieldAlert,
  Scissors,
  Zap,
  Database,
  Filter,
  Maximize2,
  Crosshair,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { MediaItem } from '../types/paper';
import { EpochEvolutionCinema } from './EpochEvolutionCinema';
import { LabelerChallengePlayground } from './LabelerChallengePlayground';
import { ZoomInspectModal, type ZoomInspectTile } from '../components/ZoomInspectModal';

function resolveLocalImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface Props {
  pipelineSpec: any | null;
  samplesManifest: any | null;
  visualCompareManifest: any | null;
  epochEvolutionManifest?: any | null;
  phase9ExamplesManifest?: any | null;
  journalSpec?: any | null;
  annotationExamples?: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
  onExpandImage?: (item: MediaItem) => void;
}

const CATEGORY_LABELS: Record<string, { zh: string; en: string }> = {
  all: { zh: '全部樣本', en: 'All Samples' },
  day: { zh: '日間道路', en: 'Daytime' },
  night: { zh: '夜間低光', en: 'Night Low-Light' },
  water: { zh: '水域海濱', en: 'Water / Harbor' },
  obstacles: { zh: '近距障礙', en: 'Obstacles' },
  driving: { zh: '實駕彎道', en: 'Active Driving' },
};

const POLARITY_META: Record<string, { zh: string; en: string; cls: 'emerald' | 'primary' | 'amber' | 'crimson' }> = {
  positive: { zh: '正樣本 Positive', en: 'Positive', cls: 'emerald' },
  easy_negative: { zh: '簡單負樣本 Easy Neg', en: 'Easy Negative', cls: 'primary' },
  hard_negative: { zh: '困難負樣本 Hard Neg', en: 'Hard Negative', cls: 'amber' },
  rejected: { zh: '剔除／作弊陷阱 Rejected', en: 'Rejected / Trap', cls: 'crimson' },
};

const FALLBACK_STRIPPED = [
  { name_zh: 'DepthAnythingV2-Large (335M 教師)', name_en: 'DepthAnythingV2-Large (335M Teacher)', params: '335M', role_zh: '離線產出 3D 黃金深度快取', role_en: 'Offline 3D golden depth cache', whySafe_zh: '已 61–63× 蒸餾進 5.315M(V2.2)/5.461M(V3) 編碼器', whySafe_en: 'Distilled 61-63x into 5.315M(V2.2)/5.461M(V3) backbone' },
  { name_zh: 'SegFormer-B0 / B2 (語意教師)', name_en: 'SegFormer-B0/B2 (SemSeg Teacher)', params: '3.7M–27M', role_zh: '離線標註 8 類路面／水體遮罩', role_en: 'Offline 8-class road/water masks', whySafe_zh: '輕量語意投影頭已內建於 VisionV3', whySafe_en: 'Lightweight student head built in' },
  { name_zh: 'YOLO11n (物件偵測教師)', name_en: 'YOLO11n (Object Teacher)', params: '2.6M', role_zh: '產生 6 類載具／行人中心熱圖', role_en: '6-class vehicle/ped center heatmaps', whySafe_zh: '由共享 CenterNet 頭取代', whySafe_en: 'Replaced by shared CenterNet head' },
  { name_zh: 'MobileCLIP-S1 Image Encoder', name_en: 'MobileCLIP-S1 Image Encoder', params: '21.5M', role_zh: '對齊 12 意圖語意向量空間', role_en: 'Aligns 12-intent semantic embeddings', whySafe_zh: '部署端改以靜態 12×512 查表', whySafe_en: 'Static 12x512 lookup bank at runtime' },
  { name_zh: 'OpenCV DISOpticalFlow 標記器', name_en: 'OpenCV DISOpticalFlow Labeler', params: 'CPU Offline', role_zh: '離線計算 +1/+5/+10 反向光流真值', role_en: 'Offline +1/+5/+10 backward flow GT', whySafe_zh: '推論由世界模型神經光流取代', whySafe_en: 'Replaced by neural +1f flow head' },
  { name_zh: 'SharedLatentDecoderV3 (RGB 解碼器)', name_en: 'SharedLatentDecoderV3 (RGB Decoder)', params: '3.58M', role_zh: '訓練期強迫 z_wm 保留 33.59 dB 幾何', role_en: 'Forces z_wm to retain 33.59 dB geometry', whySafe_zh: '實車控制不需重畫像素影像', whySafe_en: 'Live control never needs RGB redraw' },
  { name_zh: '全解析輔助解碼頭與 Matryoshka 頭', name_en: 'Full-Res Aux Decoders & Matryoshka', params: '~1.2M', role_zh: '強化共享特徵層次與邊界銳利度', role_en: 'Sharpens shared latent hierarchy', whySafe_zh: '實機僅需精簡走廊與 6D 深度線索', whySafe_en: 'Runtime reads compact probes only' },
  { name_zh: '+5f / +10f 多步展開訓練支路', name_en: '+5f / +10f Multi-Horizon Train Heads', params: 'Train Rollout', role_zh: '訓練動力學長距前瞻與反事實敏感度', role_en: 'Trains long-horizon & counterfactual dynamics', whySafe_zh: '實機 20Hz 閉環僅跑 +1f flow_1f', whySafe_en: 'Live 20Hz loop runs +1f flow_1f only' },
];

const FALLBACK_KEPT = [
  { name_zh: 'VisionV3 ConvNeXt-Femto + 精簡探頭', name_en: 'VisionV3 ConvNeXt-Femto + Compact Probes', budget: '5.46M · 3.18–3.61 ms ANE', role_zh: '單次前向吐出 z_wm、depth_cue[6]、corridorRoad9、state13', role_en: 'Single pass emits z_wm, depth_cue[6], corridorRoad9, state13' },
  { name_zh: 'RoPE WorldModel + 32-Slot EgoMem', name_en: 'RoPE WorldModel + 32-Slot EgoMem', budget: '2.78M · 1.24–1.84 ms ANE', role_zh: '因果時間注意力追蹤運動軌跡與畫面外載具方向', role_en: 'Causal temporal attention + out-of-frame vehicle memory' },
  { name_zh: '+1f 光流 / 11D PhysRisk / 校準自信度', name_en: '+1f Flow / 11D PhysRisk / Calibrated Conf', budget: 'Included in 4.42–5.45 ms', role_zh: '即時純物理碰撞風險、自車車速計與不確定度降速閘門', role_en: 'Pure-physics collision alert, neural speedometer & conf gate' },
  { name_zh: '靜態 12-Intent CLIP-512 向量查表', name_en: 'Static 12-Intent CLIP-512 Lookup Table', budget: '24 KB · < 0.01 ms', role_zh: '零延遲切換尋車、巡航、逃警等高層目標條件', role_en: 'Zero-latency FiLM goal conditioning without online VLM' },
  { name_zh: 'Swift Slot-2 Skill FSM + Slot-1 Guard K6', name_en: 'Swift Slot-2 Skill FSM + Slot-1 Guard K6', budget: '< 0.4 ms CPU · 0% GPU', role_zh: '17 項技能排程 + 逐幀白名單安全盾（TriLeak 0.0s）→ DualSense', role_en: '17 skills + per-frame K6 hard mask (0.0s TriLeak) -> DualSense' },
];

export const TrainingPipelineLab: React.FC<Props> = ({
  pipelineSpec,
  samplesManifest,
  visualCompareManifest,
  epochEvolutionManifest,
  phase9ExamplesManifest,
  journalSpec,
  annotationExamples,
  titleOverride,
  subtitleOverride,
  onExpandImage,
}) => {
  const { lang, t } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sampleIdx, setSampleIdx] = useState<number>(0);
  const [exFilter, setExFilter] = useState<string>('all');
  const [activeLeverIdx, setActiveLeverIdx] = useState<number>(0);
  // Phase 8 Block 1: Synchronized 5-tile crosshair + RGB contour overlay on Depth/SemSeg
  const [tileCrosshair, setTileCrosshair] = useState<{ x: number; y: number } | null>(null);
  const [block1RgbOverlay, setBlock1RgbOverlay] = useState<boolean>(false);
  const [block1OverlayPct, setBlock1OverlayPct] = useState<number>(40);
  // Phase 11 Block 4: Interactive Inference Low-Light Stripping Mode
  const [block4LowLight, setBlock4LowLight] = useState<boolean>(true);
  // Phase 10: Unified 82vh Synchronized Zoom-In Inspection Modal (Block 1 & Block 3!)
  const [zoomModalOpen, setZoomModalOpen] = useState<boolean>(false);
  const [zoomModalTarget, setZoomModalTarget] = useState<'block1' | 'block3_flow' | 'block3_risk'>('block1');
  const [zoomModalMode, setZoomModalMode] = useState<'grid' | 'single'>('grid');
  const [zoomModalTile, setZoomModalTile] = useState<string>('student_depth');

  const openBlock1Zoom = (mode: 'grid' | 'single' = 'grid', tile: string = 'student_depth') => {
    setZoomModalTarget('block1');
    setZoomModalMode(mode);
    setZoomModalTile(tile);
    setZoomModalOpen(true);
  };

  const openBlock3Zoom = (kind: 'block3_flow' | 'block3_risk', tileKey: string) => {
    setZoomModalTarget(kind);
    setZoomModalMode('grid');
    setZoomModalTile(tileKey);
    setZoomModalOpen(true);
  };

  // Hydrate 25 real validation samples
  const allSamples: any[] = useMemo(() => {
    const rawList = samplesManifest?.samples;
    if (Array.isArray(rawList) && rawList.length > 0) return rawList;
    return [];
  }, [samplesManifest]);

  const categories = useMemo(() => {
    const present = new Set<string>(['all']);
    allSamples.forEach((s) => {
      if (s.category) present.add(String(s.category));
    });
    return Array.from(present);
  }, [allSamples]);

  const filteredSamples = useMemo(() => {
    if (categoryFilter === 'all') return allSamples;
    const f = allSamples.filter((s) => s.category === categoryFilter);
    return f.length > 0 ? f : allSamples;
  }, [allSamples, categoryFilter]);

  const safeSampleIdx = Math.min(sampleIdx, Math.max(0, filteredSamples.length - 1));
  const activeSample = filteredSamples[safeSampleIdx];

  const flowSet = useMemo(
    () => (visualCompareManifest?.sets ?? []).find((s: any) => s.id === 'cmp_v33_flow_warp_horizon'),
    [visualCompareManifest]
  );
  const crashSet = useMemo(
    () => (visualCompareManifest?.sets ?? []).find((s: any) => s.id === 'cmp_v3_false_safe_vs_physrisk'),
    [visualCompareManifest]
  );

  const flowImg = (layerId: string) =>
    resolveLocalImg(flowSet?.layers?.find((l: any) => l.id === layerId)?.imagePath);
  const crashImg = (layerId: string) =>
    resolveLocalImg(crashSet?.layers?.find((l: any) => l.id === layerId)?.imagePath);

  const stage1Spec = pipelineSpec?.stage1VisionTraining;
  const levers: any[] = useMemo(() => {
    const raw = pipelineSpec?.howToStrengthenTrainingNext;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return [];
  }, [pipelineSpec]);

  // Block 2 Data Annotation Steps & Real Positive/Negative Examples
  const annotationSteps: any[] = useMemo(() => {
    const raw = journalSpec?.dataAnnotationSteps;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return [
      { step: 1, title_zh: '實錄對齊與紅隊清洗 (29.72 Hz)', title_en: 'Raw 29.72 Hz Capture & RT-01..09 Purge', summary_zh: '修正 50fps 標頭飄移，剔除假 30FPS 幻燈片與 HUD 污染幀。', summary_en: 'Fix 50fps header drift; purge fake-30FPS slideshows & HUD-burned frames.' },
      { step: 2, title_zh: '4 大教師離線視覺快取 (13.42 GiB)', title_en: 'Offline 4-Teacher Vision Cache (13.42 GiB)', summary_zh: '335M DepthAnythingV2 + SegFormer + YOLO11n + MobileCLIP-S1。', summary_en: '335M DepthAnythingV2 + SegFormer + YOLO11n + MobileCLIP-S1.' },
      { step: 3, title_zh: '132 錨點 TTC + 11D 外生碰撞風險', title_en: '132-Anchor TTC + 11D Exogenous Risk', summary_zh: '倒推 2.0s Steep Sigmoid TTC；嚴守 ∂risk/∂action ≡ 0 杜絕滑行作弊。', summary_en: 'Backward 2.0s Steep Sigmoid TTC with ∂risk/∂action ≡ 0 anti-shortcut.' },
      { step: 4, title_zh: 'DIS 反向光流 (+1/+5/+10f) 與車速', title_en: 'DIS Optical Flow (+1/+5/+10f) & Speed', summary_zh: '預存精準 F.grid_sample 座標光流與 RX 補償車速 ego_speed_gt (r=0.967)。', summary_en: 'Cache grid_sample-aligned DIS flow & RX-cancelled ego_speed_gt (r=0.967).' },
      { step: 5, title_zh: '人駕 / Gold SF vs. 441 筆 K6 負樣本', title_en: 'Human/Gold SF vs. 441 GF K6 Negatives', summary_zh: '100% 潔淨人駕與 14 支黃金片為正樣本；K6 攔截誤觸為對比 DPO 負樣本。', summary_en: 'Clean human & 14 gold clips as positives; K6-vetoed actions as DPO negatives.' },
    ];
  }, [journalSpec]);

  const rawExampleCards: any[] = useMemo(() => {
    const list = annotationExamples?.examples || annotationExamples?.items;
    if (Array.isArray(list) && list.length > 0) return list;
    // Fallback using existing verified compare crops so Block 2 always displays real images
    return [
      {
        id: 'ex-pos-tbone',
        domain: 'risk',
        polarity: 'positive',
        imagePath: 'media_fallback/compare/s5_v33_tbone_detect.jpg',
        labelTag: 'y_risk = 0.95 (Tier-2 Anchor)',
        title_zh: '正樣本：攔腰實撞前夕 (ep=5016)',
        title_en: 'Positive: T-Bone Pre-Impact (ep=5016)',
        why_zh: '橫切紅車導致中央深度驟縮 + 光流劇烈膨脹，標為高風險正樣本教會 V3.3 提前 0.3s 煞車預警。',
        why_en: 'Crossing car triggers rapid depth contraction + optical looming, teaching V3.3 0.3s early evasion.',
      },
      {
        id: 'ex-easy-neg',
        domain: 'risk',
        polarity: 'easy_negative',
        imagePath: 'media_fallback/compare/s2_blvd_origin.jpg',
        labelTag: 'y_risk = 0.00 (Tier-0 Calm)',
        title_zh: '簡單負樣本：開闊陽光大道巡航',
        title_en: 'Easy Negative: Clear Boulevard Cruise',
        why_zh: '前方淨空充足、無光流收斂，確保模型平穩巡航時風險中位維持低檔（calm p50 = 0.150）。',
        why_en: 'Wide clearance & smooth radial flow keep calm-cruising false alarms low (calm p50 = 0.150).',
      },
      {
        id: 'ex-hard-neg',
        domain: 'vision',
        polarity: 'hard_negative',
        imagePath: 'media_fallback/compare/s3_night_origin.jpg',
        labelTag: 'Hard Neg: Dark Glare & Shadow',
        title_zh: '困難負樣本：夜間深色車漆與路邊暗影',
        title_en: 'Hard Negative: Night Glare & Dark Trunk',
        why_zh: '強反光與地面黑影極易誤觸假碰撞或遮蔽真實樹幹，靠 335M 深度教師區分真障礙與假陰影。',
        why_en: 'Specular paint & dark shadows trick naive RGB; 335M depth teacher separates real trunks from flat shadows.',
      },
      {
        id: 'ex-rejected',
        domain: 'risk',
        polarity: 'rejected',
        imagePath: 'media_fallback/compare/s5_v30_false_safe.jpg',
        labelTag: 'Confounded Shortcut Removed',
        title_zh: '剔除陷阱：放手滑行 (R2=0) 誤判安全',
        title_en: 'Purged Trap: Hands-Off Coasting Shortcut',
        why_zh: 'V3.1 (AUC 0.3611) 與仍含 a_last[6] 之 V3.3 Run 1 (0.292) 偷看玩家動作訊號，導致 53/53 放手撞車漏報（對照 V3.0 ep=48 為 0.6274）；改為 11D 外生純物理風險強制 ∂risk/∂action ≡ 0 後躍升至 0.7226！',
        why_en: 'V3.1 (AUC_hard 0.3611) & V3.3 Run 1 (0.292, still carrying a_last[6]) shortcutted on throttle/action, missing 53/53 coasting crashes (V3.0 on ep=48 was 0.6274); enforcing ∂risk/∂action ≡ 0 lifted AUC_hard to 0.7226!',
      },
    ];
  }, [annotationExamples]);

  const filteredExamples = useMemo(() => {
    if (exFilter === 'all') return rawExampleCards;
    const f = rawExampleCards.filter((ex) => String(ex.polarity || ex.type || '').toLowerCase() === exFilter);
    return f.length > 0 ? f : rawExampleCards;
  }, [rawExampleCards, exFilter]);

  // Block 4 Stripped vs Kept Components from journal_methodology_spec.json
  const strippedList: any[] = useMemo(() => {
    const raw = journalSpec?.inferenceComponentStripping?.strippedAtInference;
    return Array.isArray(raw) && raw.length > 0 ? raw : FALLBACK_STRIPPED;
  }, [journalSpec]);

  const keptList: any[] = useMemo(() => {
    const raw = journalSpec?.inferenceComponentStripping?.keptAtInference;
    return Array.isArray(raw) && raw.length > 0 ? raw : FALLBACK_KEPT;
  }, [journalSpec]);

  const stepSample = (delta: number) => {
    if (filteredSamples.length === 0) return;
    setSampleIdx((prev) => (prev + delta + filteredSamples.length) % filteredSamples.length);
  };

  const scrollToSubBlock = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasSemSeg = Boolean(activeSample?.goldenSemSeg);
  const fifthTileSrc = resolveLocalImg(activeSample?.goldenSemSeg || activeSample?.decodedRgbOld || activeSample?.decodedRgbNew);

  return (
    <div className="widget-frame" id="widget-training-pipeline-lab">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>
              {t('全展開訓練與資料標注視覺化實驗室 · 期刊級可重現圖解', 'UNFOLDED TRAINING & ANNOTATION LAB · JOURNAL-GRADE REPRODUCIBILITY')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '全展開四段視覺管線：Stage 1 學生/老師並排 → 標注正負樣本 → 世界模型訓練 → Inference 元件拔除',
                'Full 4-Block Visual Pipeline: Student vs. Teacher Side-by-Side -> Pos/Neg Annotation -> World Model -> Inference Stripping'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '四大訓練與部署階段全部展開呈現（絕不隱藏於分頁後）：同一樣本直接並排對比學生解碼與 335M 老師真值、逐例拆解正負樣本標注，並精確列舉 Inference 拔除的 8 項重型元件！',
                'All 4 training-to-deployment stages unfolded in full view: zero-toggle Student vs. 335M Teacher side-by-side, real positive/negative annotation gallery, full World Model +1/+5/+10f flow/risk training, and exact 8-component inference stripping.'
              )}
          </p>
        </div>

        {/* Quick-Jump Block Pills (Scroll helpers — ALL blocks remain visible simultaneously!) */}
        <div className="pill-tabs">
          <button type="button" className="pill-tab active" onClick={() => scrollToSubBlock('tpl-block-1-vision')}>
            {t('① 視覺與老師並排', '1 · Vision & Teacher')}
          </button>
          <button type="button" className="pill-tab" onClick={() => scrollToSubBlock('widget-epoch-evolution-cinema')}>
            {t('📈 Epoch 學習動畫', '📈 Epoch Cinema')}
          </button>
          <button type="button" className="pill-tab" onClick={() => scrollToSubBlock('tpl-block-2-annotation')}>
            {t('② 標注測驗與樣本', '2 · Quiz & Labels')}
          </button>
          <button type="button" className="pill-tab" onClick={() => scrollToSubBlock('tpl-block-3-worldmodel')}>
            {t('③ 世界模型訓練', '3 · World Model')}
          </button>
          <button type="button" className="pill-tab" onClick={() => scrollToSubBlock('tpl-block-4-stripping')}>
            {t('④ Inference 拔除表', '4 · Inference Strip')}
          </button>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* =================================================================
            BLOCK 1 (ALWAYS VISIBLE): STAGE 1 VISION — ZERO-TOGGLE SIDE-BY-SIDE
           ================================================================= */}
        <div className="pipeline-block-card" id="tpl-block-1-vision">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <span className="mono-badge emerald" style={{ marginBottom: 4 }}>
                BLOCK 1 · STAGE 1-A VISION DISTILLATION
              </span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', margin: '4px 0 2px', color: 'var(--ink-primary)' }}>
                {t(
                  'Stage 1 視覺編碼器訓練：Input → ConvNeXt-Femto (V2.2 5.315M / V3 5.461M) → z_wm → 學生解碼與 335M 老師真值「同排並排・免切換」',
                  'Stage 1 Vision Training: Input -> ConvNeXt-Femto (V2.2 5.315M / V3 5.461M) -> z_wm -> Student & 335M Teacher Side-by-Side'
                )}
              </h4>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span className="mono-badge primary">
                <CheckCircle2 size={12} />
                {t('Depth (335M) & SemSeg (8類) 就在 Stage 1 訓練！', 'Depth (335M) & SemSeg (8-Cls) trained in Stage 1!')}
              </span>
              <button
                type="button"
                data-testid="block1-open-zoom-modal"
                className="pill-tab active"
                style={{ fontWeight: 700, padding: '6px 12px', fontSize: '0.76rem' }}
                onClick={() => openBlock1Zoom('grid', 'student_depth')}
              >
                <Maximize2 size={13} />
                {t('🔍 放大檢視 (80% 高度 · 同步縮放)', '🔍 Zoom-In Modal (82vh · Sync Zoom)')}
              </button>
            </div>
          </div>

          {/* 25-Sample Category Filter + Stepper + Filmstrip */}
          {filteredSamples.length > 0 && (
            <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div className="pill-tabs">
                  {categories.map((cat) => {
                    const lbl = CATEGORY_LABELS[cat] || { zh: cat, en: cat };
                    const count = cat === 'all' ? allSamples.length : allSamples.filter((s) => s.category === cat).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        className={`pill-tab ${categoryFilter === cat ? 'active' : ''}`}
                        style={{ padding: '3px 9px', fontSize: '0.73rem' }}
                        onClick={() => {
                          setCategoryFilter(cat);
                          setSampleIdx(0);
                        }}
                      >
                        {t(lbl.zh, lbl.en)} ({count})
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <button type="button" className="pill-tab" style={{ padding: '3px 9px', fontSize: '0.74rem' }} onClick={() => stepSample(-1)}>
                    <ChevronLeft size={13} /> {t('上一張', 'Prev')}
                  </button>
                  <span className="mono-badge primary">
                    #{String(safeSampleIdx + 1).padStart(2, '0')} / {filteredSamples.length}
                  </span>
                  <button type="button" className="pill-tab" style={{ padding: '3px 9px', fontSize: '0.74rem' }} onClick={() => stepSample(1)}>
                    {t('下一張', 'Next')} <ChevronRight size={13} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="range"
                  className="distill-slider"
                  style={{ flex: 1, minWidth: 160 }}
                  min={0}
                  max={Math.max(0, filteredSamples.length - 1)}
                  value={safeSampleIdx}
                  aria-label={t('切換未見測試樣本', 'Switch validation sample')}
                  onChange={(e) => setSampleIdx(Number(e.target.value))}
                />
                {activeSample && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--ink-secondary)' }}>
                    {activeSample.sourceLabel} · <strong>{lang === 'zh' ? activeSample.title_zh : activeSample.title_en}</strong>
                  </span>
                )}
              </div>

              <div className="sample-filmstrip">
                {filteredSamples.map((s, idx) => {
                  const active = idx === safeSampleIdx;
                  return (
                    <button
                      key={s.id || idx}
                      type="button"
                      onClick={() => setSampleIdx(idx)}
                      title={`${s.sourceLabel}`}
                      style={{
                        flexShrink: 0,
                        width: 64,
                        padding: 2,
                        borderRadius: 5,
                        border: active ? '2px solid var(--accent-primary)' : '1px solid var(--border-hairline)',
                        background: active ? 'var(--accent-primary-soft)' : 'var(--bg-surface)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                      }}
                    >
                      <img
                        src={resolveLocalImg(s.inputRgb)}
                        alt={s.sourceLabel || `Sample ${idx + 1}`}
                        loading="lazy"
                        style={{ width: '100%', aspectRatio: '2 / 1', objectFit: 'cover', borderRadius: 3, display: 'block' }}
                      />
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: active ? 'var(--accent-primary)' : 'var(--ink-muted)', textAlign: 'center' }}>
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Phase 8 Teacher Bar: RGB Overlay Peek on Depth + Sync 5-Tile Crosshair Tip */}
          {activeSample && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 14px', padding: '8px 12px', borderRadius: 'var(--radius-sm)', background: 'color-mix(in srgb, var(--accent-primary) 5%, var(--bg-elevated))', border: '1px solid var(--accent-primary-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="block1-rgb-overlay-toggle"
                  className={`toggle-chip ${block1RgbOverlay ? 'on-primary' : ''}`}
                  onClick={() => setBlock1RgbOverlay((v) => !v)}
                >
                  <Layers size={12} />
                  {block1RgbOverlay
                    ? t(`疊合原圖輪廓對照深度：開 (${block1OverlayPct}%)`, `RGB Contour Overlay on Depth: ON (${block1OverlayPct}%)`)
                    : t('疊合原圖輪廓對照深度 (RGB Peek)', 'Overlay RGB Contours on Depth (Peek)')}
                </button>
                {block1RgbOverlay && (
                  <input
                    type="range"
                    className="distill-slider"
                    style={{ width: 110 }}
                    min={15}
                    max={75}
                    step={5}
                    value={block1OverlayPct}
                    aria-label={t('Block 1 原圖疊合透明度', 'Block 1 RGB overlay opacity')}
                    onChange={(e) => setBlock1OverlayPct(Number(e.target.value))}
                  />
                )}
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Crosshair size={12} style={{ color: 'var(--accent-primary)' }} />
                {tileCrosshair
                  ? t(`五格同步準心 ⊕ (${tileCrosshair.x.toFixed(0)}%, ${tileCrosshair.y.toFixed(0)}%)`, `5-Tile Sync Crosshair ⊕ (${tileCrosshair.x.toFixed(0)}%, ${tileCrosshair.y.toFixed(0)}%)`)
                  : t('滑鼠移過任一畫面，五格同步顯示 ⊕ 準心精準對位原圖與 335M 深度！', 'Hover any tile to sync ⊕ pixel crosshair across RGB, Student Depth & 335M Teacher!')}
              </span>
            </div>
          )}

          {/* 5-TILE SIMULTANEOUS SIDE-BY-SIDE STRIP: INPUT | STUDENT RGB | STUDENT DEPTH | 335M TEACHER DEPTH | SEMSEG / V2.0 */}
          {activeSample && (() => {
            const onTilePointer = (e: React.PointerEvent<HTMLDivElement>) => {
              const r = e.currentTarget.getBoundingClientRect();
              setTileCrosshair({
                x: Math.max(0, Math.min(100, ((e.clientX - r.left) / Math.max(1, r.width)) * 100)),
                y: Math.max(0, Math.min(100, ((e.clientY - r.top) / Math.max(1, r.height)) * 100)),
              });
            };
            const renderTileCrosshair = () =>
              tileCrosshair ? (
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}>
                  <div style={{ position: 'absolute', left: `${tileCrosshair.x}%`, top: 0, bottom: 0, width: 1, background: 'rgba(56,189,248,0.88)' }} />
                  <div style={{ position: 'absolute', top: `${tileCrosshair.y}%`, left: 0, right: 0, height: 1, background: 'rgba(56,189,248,0.88)' }} />
                  <div
                    style={{
                      position: 'absolute',
                      left: `${tileCrosshair.x}%`,
                      top: `${tileCrosshair.y}%`,
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      border: '2px solid #38bdf8',
                      boxShadow: '0 0 0 1.5px rgba(0,0,0,0.72)',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                </div>
              ) : null;
            const rawInputSrc = resolveLocalImg(activeSample.inputRgb);
            return (
              <div className="pipeline-five-strip">
                {/* Tile 1: Raw Input RGB */}
                <div style={{ padding: 9, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-primary-border)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className="mono-badge primary" style={{ fontSize: '0.62rem', whiteSpace: 'nowrap' }}>1 · INPUT RGB</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>PS5 Raw</span>
                  </div>
                  <div
                    onClick={() => openBlock1Zoom('grid', 'input')}
                    onPointerMove={onTilePointer}
                    onPointerLeave={() => setTileCrosshair(null)}
                    title={t('點擊開啟 80% 高度同步放大視窗', 'Click to open 82vh synchronized zoom modal')}
                    style={{ position: 'relative', width: '100%', aspectRatio: '2 / 1', borderRadius: 4, overflow: 'hidden', cursor: 'zoom-in', background: '#090d14' }}
                  >
                    <img src={rawInputSrc} alt="Input PS5 RGB" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    {renderTileCrosshair()}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--ink-secondary)', lineHeight: 1.38 }}>
                    {t('原始輸入送入 ConvNeXt-Femto 壓縮成 z_wm [1,64,18,32]', 'Raw frame encoded into shared latent z_wm [1,64,18,32]')}
                  </div>
                </div>

                {/* Tile 2: Student Decoded RGB */}
                <div style={{ padding: 9, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-emerald-border)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className="mono-badge emerald" style={{ fontSize: '0.62rem', whiteSpace: 'nowrap' }}>2 · STUDENT RGB</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 700, color: 'var(--accent-emerald)', whiteSpace: 'nowrap' }}>
                      {activeSample.psnrNewDb ? `${Number(activeSample.psnrNewDb).toFixed(1)} dB` : '51.6 dB'}
                    </span>
                  </div>
                  <div
                    onClick={() => openBlock1Zoom('grid', 'student_rgb')}
                    onPointerMove={onTilePointer}
                    onPointerLeave={() => setTileCrosshair(null)}
                    title={t('點擊開啟 80% 高度同步放大視窗', 'Click to open 82vh synchronized zoom modal')}
                    style={{ position: 'relative', width: '100%', aspectRatio: '2 / 1', borderRadius: 4, overflow: 'hidden', cursor: 'zoom-in', background: '#090d14' }}
                  >
                    <img src={resolveLocalImg(activeSample.decodedRgbNew)} alt="Student Decoded RGB" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    {renderTileCrosshair()}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--ink-secondary)', lineHeight: 1.38 }}>
                    {t('學生 z_wm 解碼還原 (Sat-LogPSNR + L1；部署拔除 0ms)', 'Decoded from z_wm (Sat-LogPSNR + L1; stripped at deploy)')}
                  </div>
                </div>

                {/* Tile 3: Student Distilled Depth (V2.2 5.315M vs V3.1/V3.3 5.461M) */}
                {(() => {
                  const isV2Sample = String(activeSample.modelTrack || '').includes('V2.2');
                  const paramBadge = isV2Sample ? 'V2.2 · 5.315M' : 'V3 · 5.461M';
                  const ratioLabel = isV2Sample ? '63×' : '61×';
                  return (
                    <div style={{ padding: 9, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-amber-border)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                        <span className="mono-badge amber" style={{ fontSize: '0.62rem', whiteSpace: 'nowrap' }}>3 · STUDENT DEPTH</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 700, color: 'var(--accent-amber)', whiteSpace: 'nowrap' }}>{paramBadge}</span>
                      </div>
                      <div
                        onClick={() => openBlock1Zoom('grid', 'student_depth')}
                        onPointerMove={onTilePointer}
                        onPointerLeave={() => setTileCrosshair(null)}
                        title={t('點擊開啟 80% 高度同步放大視窗', 'Click to open 82vh synchronized zoom modal')}
                        style={{ position: 'relative', width: '100%', aspectRatio: '2 / 1', borderRadius: 4, overflow: 'hidden', cursor: 'zoom-in', background: '#090d14' }}
                      >
                        <img src={resolveLocalImg(activeSample.decodedDepthNew)} alt="Student Distilled Depth" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        {block1RgbOverlay && (
                          <img src={rawInputSrc} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: block1OverlayPct / 100, filter: 'contrast(1.12)', pointerEvents: 'none' }} />
                        )}
                        {renderTileCrosshair()}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--ink-secondary)', lineHeight: 1.38 }}>
                        {t(
                          `學生 5-Scale DPT 蒸餾深度 (${paramBadge} · 82.7% δ<1.25 · ${ratioLabel} 壓縮)`,
                          `${paramBadge} student DPT distilled depth (82.7% δ<1.25 · ${ratioLabel} smaller)`
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Tile 4: 335M Teacher Depth Oracle (ALWAYS SIDE-BY-SIDE — ZERO TOGGLE!) */}
                <div style={{ padding: 9, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-violet-border)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className="mono-badge violet" style={{ fontSize: '0.62rem', whiteSpace: 'nowrap' }}>4 · TEACHER DEPTH</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 700, color: 'var(--accent-violet)', whiteSpace: 'nowrap' }}>335M GT</span>
                  </div>
                  <div
                    onClick={() => openBlock1Zoom('grid', 'teacher_depth')}
                    onPointerMove={onTilePointer}
                    onPointerLeave={() => setTileCrosshair(null)}
                    title={t('點擊開啟 80% 高度同步放大視窗', 'Click to open 82vh synchronized zoom modal')}
                    style={{ position: 'relative', width: '100%', aspectRatio: '2 / 1', borderRadius: 4, overflow: 'hidden', cursor: 'zoom-in', background: '#090d14' }}
                  >
                    <img src={resolveLocalImg(activeSample.teacherDepth || activeSample.decodedDepthNew)} alt="335M DepthAnythingV2 Teacher Target" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    {block1RgbOverlay && (
                      <img src={rawInputSrc} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: block1OverlayPct / 100, filter: 'contrast(1.12)', pointerEvents: 'none' }} />
                    )}
                    {renderTileCrosshair()}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--ink-secondary)', lineHeight: 1.38 }}>
                    {t('離線 335M DepthAnythingV2-L 老師真值（直接並排比對！）', 'Offline 335M DepthAnythingV2-L teacher target (side-by-side!)')}
                  </div>
                </div>

                {/* Tile 5: V3 Teacher/Student SemSeg OR V2.0 Old Baseline Side-by-Side */}
                <div style={{ padding: 9, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: `1.5px solid ${hasSemSeg ? 'var(--accent-primary-border)' : 'var(--accent-crimson-border)'}`, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className={`mono-badge ${hasSemSeg ? 'primary' : 'crimson'}`} style={{ fontSize: '0.62rem', whiteSpace: 'nowrap' }}>
                      {hasSemSeg ? '5 · SEMSEG 8-CLS' : '5 · OLD V2.0 RGB'}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', fontWeight: 700, color: hasSemSeg ? 'var(--accent-primary)' : 'var(--accent-crimson)', whiteSpace: 'nowrap' }}>
                      {hasSemSeg ? 'SegFormer' : activeSample.psnrOldDb ? `${Number(activeSample.psnrOldDb).toFixed(1)} dB` : 'Old'}
                    </span>
                  </div>
                  <div
                    onClick={() => openBlock1Zoom('grid', 'fifth')}
                    onPointerMove={onTilePointer}
                    onPointerLeave={() => setTileCrosshair(null)}
                    title={t('點擊開啟 80% 高度同步放大視窗', 'Click to open 82vh synchronized zoom modal')}
                    style={{ position: 'relative', width: '100%', aspectRatio: '2 / 1', borderRadius: 4, overflow: 'hidden', cursor: 'zoom-in', background: '#090d14' }}
                  >
                    <img src={fifthTileSrc} alt={hasSemSeg ? '8-Class SemSeg' : 'Old V2.0 Baseline'} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    {block1RgbOverlay && hasSemSeg && (
                      <img src={rawInputSrc} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: block1OverlayPct / 100, pointerEvents: 'none' }} />
                    )}
                    {renderTileCrosshair()}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--ink-secondary)', lineHeight: 1.38 }}>
                    {hasSemSeg
                      ? t('SegFormer 8 類語意分割（含青色水體類別 · 75.5% mIoU）', 'SegFormer 8-class SemSeg incl. cyan Water (75.5% mIoU)')
                      : t('V2.0 舊污染基線糊化對照（切換 #13–#25 可看 V3 語意圖！）', 'V2.0 blurry baseline contrast (select #13-#25 for V3 SemSeg!)')}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Near/Far Depth Colorbar Legend right under Tiles 3 & 4 */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 12px', padding: '7px 11px', borderRadius: 6, background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', fontFamily: 'var(--font-mono)', fontSize: '0.69rem' }}>
            <span style={{ color: '#818cf8', fontWeight: 700, whiteSpace: 'nowrap' }}>
              🌌 {t('遠景安全 · 深紫/黑藍', 'Far Safe · Deep Purple')}
            </span>
            <div style={{ flex: '1 1 180px', height: 8, borderRadius: 999, background: 'linear-gradient(90deg, #1b0c41 0%, #56106e 25%, #a52c60 52%, #ed6925 78%, #fcffa4 100%)' }} />
            <span style={{ color: '#d97706', fontWeight: 700, whiteSpace: 'nowrap' }}>
              ⚠️ {t('近處障礙警告 · 亮橘/亮黃', 'Near Obstacle · Bright Yellow')}
            </span>
          </div>

          {activeSample && (activeSample.diagnosticNote_zh || activeSample.diagnosticNote_en) && (
            <div style={{ padding: '9px 13px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-emerald-soft)', borderLeft: '3px solid var(--accent-emerald)', fontSize: '0.82rem', color: 'var(--ink-primary)' }}>
              <strong style={{ color: 'var(--accent-emerald)', marginRight: 6 }}>
                {t('本樣本師生蒸餾對照診斷：', 'Teacher-Student Diagnosis:')}
              </strong>
              {lang === 'zh' ? activeSample.diagnosticNote_zh : activeSample.diagnosticNote_en}
            </div>
          )}

          {Array.isArray(stage1Spec?.semClassPalette) && stage1Spec.semClassPalette.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}>
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700, marginRight: 2 }}>
                {t('V3 8類語意色票：', 'V3 SEMSEG PALETTE:')}
              </span>
              {stage1Spec.semClassPalette.map((c: any) => (
                <span key={c.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px', borderRadius: 999, background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: c.hex }} />
                  {lang === 'zh' ? c.name_zh : c.name_en}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* =================================================================
            PHASE 8 EPOCH-BY-EPOCH LEARNING CINEMA (BETWEEN BLOCK 1 AND BLOCK 2!)
           ================================================================= */}
        <EpochEvolutionCinema manifest={epochEvolutionManifest} />

        {/* =================================================================
            BLOCK 2 (ALWAYS VISIBLE): STEP-BY-STEP ANNOTATION + QUIZ + POS/NEG GALLERY
           ================================================================= */}
        <div className="pipeline-block-card" id="tpl-block-2-annotation">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <span className="mono-badge amber" style={{ marginBottom: 4 }}>
                <Database size={11} /> BLOCK 2 · REPRODUCIBLE DATA ANNOTATION &amp; POS/NEG SAMPLES
              </span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', margin: '4px 0 2px', color: 'var(--ink-primary)' }}>
                {t(
                  'Step-by-Step 資料標注全流程：正樣本 vs. 簡單負樣本 vs. 困難負樣本 vs. 剔除陷阱實例',
                  'Step-by-Step Offline Annotation Pipeline: Concrete Positive, Easy-Neg, Hard-Neg & Rejected Examples'
                )}
              </h4>
            </div>
            <div className="pill-tabs">
              {(['all', 'positive', 'easy_negative', 'hard_negative', 'rejected'] as const).map((pf) => (
                <button
                  key={pf}
                  type="button"
                  className={`pill-tab ${exFilter === pf ? 'active' : ''}`}
                  style={{ padding: '4px 9px', fontSize: '0.73rem' }}
                  onClick={() => setExFilter(pf)}
                >
                  <Filter size={11} />
                  {pf === 'all' ? t('全部實例', 'All') : t(POLARITY_META[pf].zh, POLARITY_META[pf].en)}
                </button>
              ))}
            </div>
          </div>

          {/* 5 Reproducible Annotation Steps Strip */}
          <div className="pipeline-five-strip">
            {annotationSteps.slice(0, 5).map((st: any, idx: number) => (
              <div
                key={st.step || idx}
                style={{
                  padding: '10px 11px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                  borderTop: '3px solid var(--accent-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                  STEP {st.step ?? idx + 1}
                </span>
                <strong style={{ fontSize: '0.8rem', color: 'var(--ink-primary)', lineHeight: 1.35 }}>
                  {lang === 'zh' ? st.title_zh : st.title_en}
                </strong>
                <div style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)', lineHeight: 1.46 }}>
                  {lang === 'zh'
                    ? st.rulesSummary_zh ||
                      st.formula_zh ||
                      st.keyHonestDisclosure_zh ||
                      (Array.isArray(st.details)
                        ? st.details.map((d: any) => d.teacher).join(' · ')
                        : st.summary_zh || st.outputArtifact)
                    : st.rulesSummary_en ||
                      st.formula_en ||
                      st.keyHonestDisclosure_en ||
                      (Array.isArray(st.details)
                        ? st.details.map((d: any) => d.teacher).join(' · ')
                        : st.summary_en || st.outputArtifact)}
                </div>
                {st.outputArtifact && (
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: 'var(--ink-muted)', marginTop: 'auto', paddingTop: 5, borderTop: '1px dashed var(--border-hairline)', lineHeight: 1.42, overflowWrap: 'anywhere' }}>
                    → {String(st.outputArtifact)}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Phase 8 & 9 Interactive Teacher Tools: Live Steep Sigmoid TTC Slider + 8-Frame Real Labeler Challenge */}
          <LabelerChallengePlayground quizBank={phase9ExamplesManifest?.labelerQuizBank} />

          {/* Concrete Positive / Negative / Hard-Negative / Rejected Real Visual Cards */}
          <div className="annotation-examples-grid">
            {filteredExamples.map((ex: any, idx: number) => {
              const polKey = String(ex.polarity || ex.type || 'positive').toLowerCase();
              const pm = POLARITY_META[polKey] || POLARITY_META.positive;
              const borderVar = `var(--accent-${pm.cls}-border)`;
              return (
                <div
                  key={ex.id || idx}
                  style={{
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    background: 'var(--bg-elevated)',
                    border: `1.5px solid ${borderVar}`,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {ex.imagePath && (
                    <button
                      type="button"
                      className="storyboard-img-btn"
                      onClick={() =>
                        onExpandImage?.({
                          id: ex.id || `ann-${idx}`,
                          kind: 'image',
                          stage: 2,
                          category: 'annotation',
                          fallbackLocalPath: ex.imagePath,
                          title_zh: ex.title_zh || '',
                          title_en: ex.title_en || '',
                          caption_zh: `${ex.labelValue || ''} — ${ex.criteria_zh || ''} ${ex.whyItMatters_zh || ''}`.trim(),
                          caption_en: `${ex.labelValue || ''} — ${ex.criteria_en || ''} ${ex.whyItMatters_en || ''}`.trim(),
                        })
                      }
                      aria-label={`${t('放大檢視標注樣本', 'Zoom annotation example')}: ${lang === 'zh' ? ex.title_zh : ex.title_en}`}
                    >
                      <img
                        src={resolveLocalImg(ex.imagePath)}
                        alt={lang === 'zh' ? ex.title_zh : ex.title_en}
                        loading="lazy"
                        className="storyboard-img"
                      />
                      <span
                        className={`mono-badge ${pm.cls}`}
                        style={{ position: 'absolute', top: 7, left: 7, background: 'rgba(10,14,22,0.88)', fontSize: '0.62rem' }}
                      >
                        {ex.polarityBadge_zh
                          ? lang === 'zh'
                            ? ex.polarityBadge_zh
                            : ex.polarityBadge_en
                          : t(pm.zh, pm.en)}
                      </span>
                      <span className="storyboard-zoom-hint">
                        <Maximize2 size={12} />
                      </span>
                    </button>
                  )}
                  <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 5, flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', fontWeight: 700, color: `var(--accent-${pm.cls})` }}>
                        {ex.labelValue || ex.labelTag || ex.groundTruthLabel}
                      </span>
                      {ex.sourceRef && (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.63rem', color: 'var(--ink-muted)' }}>
                          {ex.sourceRef}
                        </span>
                      )}
                    </div>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--ink-primary)', lineHeight: 1.35 }}>
                      {lang === 'zh' ? ex.title_zh : ex.title_en}
                    </strong>
                    {(ex.criteria_zh || ex.criteria_en) && (
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-secondary)', lineHeight: 1.46 }}>
                        <strong style={{ color: 'var(--ink-primary)' }}>{t('標注規則：', 'Rule: ')}</strong>
                        {lang === 'zh' ? ex.criteria_zh : ex.criteria_en}
                      </p>
                    )}
                    <p style={{ margin: 'auto 0 0', paddingTop: 5, borderTop: '1px dashed var(--border-hairline)', fontSize: '0.75rem', color: 'var(--ink-primary)', lineHeight: 1.46 }}>
                      <strong style={{ color: `var(--accent-${pm.cls})` }}>{t('訓練作用：', 'Why it matters: ')}</strong>
                      {lang === 'zh'
                        ? ex.whyItMatters_zh || ex.why_zh || ex.rationale_zh
                        : ex.whyItMatters_en || ex.why_en || ex.rationale_en}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* =================================================================
            BLOCK 3 (ALWAYS VISIBLE): STAGE 2 & 3 WORLD MODEL TRAINING PIPELINE
           ================================================================= */}
        <div className="pipeline-block-card" id="tpl-block-3-worldmodel">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <span className="mono-badge primary" style={{ marginBottom: 4 }}>
                <Activity size={11} /> BLOCK 3 · STAGE 2 &amp; 3 WORLD MODEL TRAINING (UNFOLDED)
              </span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', margin: '4px 0 2px', color: 'var(--ink-primary)' }}>
                {t(
                  '世界模型完整訓練管線：(z_t + DualSense Action + 32-Slot EgoMem + Δt) → RoPE World Model → 多步光流扭曲 (+1/+5/+10f) + 11D 純物理風險',
                  'Full World Model Training: (z_t + DualSense Action + 32-Slot EgoMem + Δt) -> RoPE World Model -> Multi-Horizon Flow-Warp (+1/+5/+10f) + 11D PhysRisk'
                )}
              </h4>
            </div>
            <span className="mono-badge crimson">
              <ShieldAlert size={11} /> ∂(PhysRisk) / ∂(action) ≡ 0
            </span>
          </div>

          {/* World Model Input -> Core -> Composite Loss Banner */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
            <div style={{ padding: '11px 13px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--accent-primary-border)' }}>
              <span className="mono-badge primary" style={{ fontSize: '0.65rem' }}>INPUT TENSORS</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-primary)', marginTop: 6, lineHeight: 1.55 }}>
                z_seq [1,8,64,18,32] + a_hist [1,8,16] + dt_seq [1,8] + intent [512] + depth_cue [6] + EgoMem [32,32]
              </div>
            </div>
            <div style={{ padding: '11px 13px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--accent-violet-border)' }}>
              <span className="mono-badge violet" style={{ fontSize: '0.65rem' }}>ROPE DYNAMICS CORE (2.78M)</span>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', marginTop: 6, lineHeight: 1.48 }}>
                {t(
                  '3 層連續時間 RoPE 因果 Transformer (d=256) + 576 格空間速度注意力 + FiLM 反向光流扭曲 (F.grid_sample) + 1.9K 外生純物理風險 MLP。',
                  '3-layer Continuous-Time RoPE Causal Transformer (d=256) + 576-cell z_vel attention + FiLM F.grid_sample Flow-Warp + 1.9K 11D Exogenous PhysRisk MLP.'
                )}
              </div>
            </div>
            <div style={{ padding: '11px 13px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--accent-emerald-border)' }}>
              <span className="mono-badge emerald" style={{ fontSize: '0.65rem' }}>COMPOSITE LOSS WEIGHTS</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', color: 'var(--ink-primary)', marginTop: 6, lineHeight: 1.55 }}>
                24·Flow1f + 16·Flow5f + 10·Flow10f + 3.0·Warp1f + 2.5·Warp5f + 0.0·MSE10f + 1.5·SoftBCE(PhysRisk) + 2.5·PolarAct + 4.0·TriSuppress
              </div>
            </div>
          </div>

          {/* ALL 3 HORIZONS (+1f / +5f / +10f) + GROUND TRUTH T* SIDE-BY-SIDE SIMULTANEOUSLY */}
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                {t(
                  'HEAD 1 · 多視距顯式光流扭曲預測（+1f / +5f / +10f 同時展開對照真實目標 T*，全面擊敗 Copy-Last 與 MSE 灰霧）',
                  'HEAD 1 · Multi-Horizon Flow-Warp Forecasts (+1f / +5f / +10f side-by-side vs. Ground Truth T* — beating Copy-Last & MSE Blur)'
                )}
              </div>
              <button
                type="button"
                data-testid="block3-flow-zoom-btn"
                className="pill-tab"
                style={{ padding: '4px 10px', fontSize: '0.72rem', fontWeight: 700 }}
                onClick={() => openBlock3Zoom('block3_flow', 'warp_1f')}
              >
                <Maximize2 size={12} /> {t('🔍 82vh 同步放大光流 (+1/+5/+10f)', '🔍 Zoom 82vh Flow (+1/+5/+10f)')}
              </button>
            </div>
            <div className="pipeline-four-strip">
              {[
                { id: 'warp_1f', tag: '+1f (0.07s · Deploy)', stat: 'SSIM 0.759 · EPE 0.94px', col: 'emerald' as const, noteZh: '推論常駐主幹，鎖定近距尾燈與路面光流', noteEn: 'Kept at ANE deploy; locks taillights & road flow' },
                { id: 'warp_5f', tag: '+5f (0.36s · Train-Only)', stat: 'SSIM 0.563 · EPE 2.53px', col: 'primary' as const, noteZh: '訓練期塑形彎道與逼近速度；部署剝離 0ms', noteEn: 'Shapes turning & closing speed; 0ms at deploy' },
                { id: 'warp_10f', tag: '+10f (0.69s · Train-Only)', stat: 'SSIM 0.490 · Zero MSE!', col: 'amber' as const, noteZh: '取消像素 MSE 改純光流監督，破解長距灰霧', noteEn: 'Zero pixel MSE — pure flow loss defeats blur' },
                { id: 'golden_gt', tag: 'GROUND TRUTH T*', stat: 'Real DIS Optical Flow', col: 'violet' as const, noteZh: '同一未見高速路口目標幀 + 真實 DIS 向量場', noteEn: 'Unseen target frame T* + real DIS flow vectors' },
              ].map((h) => (
                <div key={h.id} style={{ padding: 9, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: `1.5px solid var(--accent-${h.col}-border)`, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <span className={`mono-badge ${h.col}`} style={{ fontSize: '0.62rem', whiteSpace: 'nowrap' }}>{h.tag}</span>
                  </div>
                  {flowImg(h.id) && (
                    <img
                      src={flowImg(h.id)}
                      alt={h.tag}
                      loading="lazy"
                      onClick={() => openBlock3Zoom('block3_flow', h.id)}
                      title={t('點擊開啟 82vh 同步放大比對', 'Click to open 82vh sync zoom')}
                      style={{ width: '100%', aspectRatio: '930 / 424', objectFit: 'cover', borderRadius: 4, cursor: 'zoom-in' }}
                    />
                  )}
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', fontWeight: 700, color: `var(--accent-${h.col})` }}>{h.stat}</div>
                  <div style={{ fontSize: '0.71rem', color: 'var(--ink-secondary)', lineHeight: 1.38 }}>{t(h.noteZh, h.noteEn)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* HEAD 2: 11D EXOGENOUS PHYSRISK vs OLD V3.0 FALSE-SAFE */}
          <div className="pipeline-two-col">
            <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-crimson-border)', display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="mono-badge crimson">BEFORE · V3.0 FALSE-SAFE (8.5%)</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-crimson)', fontWeight: 700 }}>ep5016 AUC 0.068</span>
              </div>
              {crashImg('old_v30_false_safe') && (
                <img
                  src={crashImg('old_v30_false_safe')}
                  alt="V3.0 False Safe Crash Failure"
                  loading="lazy"
                  onClick={() => openBlock3Zoom('block3_risk', 'v30_false_safe')}
                  title={t('點擊開啟 82vh 同步放大比對', 'Click to open 82vh sync zoom')}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 5, cursor: 'zoom-in' }}
                />
              )}
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                {t('未切斷動作捷徑前：車頭已撞上橫向紅車仍亮綠燈 SAFE 8.5%，持續踩 88% 油門。', 'Before cutting action shortcuts: flashes green SAFE 8.5% mid-impact while holding 88% throttle.')}
              </div>
            </div>

            <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-emerald-border)', display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="mono-badge emerald">HEAD 2 · V3.3 11D PHYSRISK (67.3%→74.0%)</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>AUC 0.973 / ep48 0.723</span>
              </div>
              {crashImg('distilled_v33_detect') && (
                <img
                  src={crashImg('distilled_v33_detect')}
                  alt="V3.3 11D Exogenous PhysRisk Alert"
                  loading="lazy"
                  onClick={() => openBlock3Zoom('block3_risk', 'v33_physrisk')}
                  title={t('點擊開啟 82vh 同步放大比對', 'Click to open 82vh sync zoom')}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 5, cursor: 'zoom-in' }}
                />
              )}
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                {t('僅餵 depth_cue[6] + egoSpeed[2] + flow_div[3]（零動作／紋理捷徑），提前 0.3s 警報並準確鎖定撞擊峰值，同時輸出校準自信度 (T=0.45) 與神經車速 (r=0.967)。', 'Fed strictly depth_cue[6] + egoSpeed[2] + flow_div[3] (zero action/texture shortcuts): warns 0.3s early alongside calibrated confidence (T=0.45) & neural speedometer (r=0.967).')}
              </div>
            </div>
          </div>
        </div>

        {/* =================================================================
            BLOCK 4 (ALWAYS VISIBLE): TRAIN vs. INFERENCE COMPONENT STRIPPING
           ================================================================= */}
        <div className="pipeline-block-card" id="tpl-block-4-stripping">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <span className="mono-badge crimson" style={{ marginBottom: 4 }}>
                <Scissors size={11} /> BLOCK 4 · TRAIN vs. INFERENCE COMPONENT STRIPPING
              </span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', margin: '4px 0 2px', color: 'var(--ink-primary)' }}>
                {t(
                  'Inference 部署究竟拔掉哪些 Component？（8 項重型訓練元件全數剝離為 0.00 ms vs. 5 項純 ANE 實機常駐）',
                  'Exact Train-to-Inference Stripping: 8 Heavy Training Components Removed (0.00 ms) vs. 5 Pure-ANE Modules Kept'
                )}
              </h4>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                data-testid="block4-lowlight-toggle"
                className={`toggle-chip ${block4LowLight ? 'on-emerald' : 'on-amber'}`}
                onClick={() => setBlock4LowLight((v) => !v)}
              >
                <Scissors size={12} />
                {block4LowLight
                  ? t('⚡ Inference 低亮視角：已灰階拔除 8 元件', '⚡ Inference Low-Light: 8 Stripped Grayed Out')
                  : t('🧪 訓練期全亮對照（點擊切換低亮拔除）', '🧪 Full Train Brightness (Click to Dim Stripped)')}
              </button>
              <span className="mono-badge emerald">
                <Cpu size={12} />
                4.42–5.45 ms CoreML Pure-ANE · 0% Metal GPU
              </span>
            </div>
          </div>

          <div className="pipeline-two-col">
            {/* LEFT: 8 STRIPPED AT INFERENCE */}
            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--accent-crimson-soft)', border: '1.5px dashed var(--accent-crimson-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.92rem', color: 'var(--accent-crimson)' }}>
                  ✂️ {t(`Inference 完全拔除 (${strippedList.length} 項 · 0.00 ms / 0 MB)`, `STRIPPED AT INFERENCE (${strippedList.length} items · 0.00 ms / 0 MB)`)}
                </strong>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {strippedList.map((item: any, idx: number) => (
                  <div
                    key={item.id || idx}
                    className={block4LowLight ? 'inference-stripped-dim-interactive' : undefined}
                    style={{ padding: '8px 10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px dashed var(--border-medium)', fontSize: '0.77rem', transition: 'all 0.25s ease' }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '4px 8px' }}>
                      <strong style={{ color: 'var(--ink-primary)' }}>{lang === 'zh' ? item.name_zh : item.name_en}</strong>
                      <span className="mono-badge crimson" style={{ fontSize: '0.63rem', whiteSpace: 'normal', maxWidth: '100%', lineHeight: 1.3 }}>
                        {item.paramsOrSize || item.params || '0.00 ms'}
                      </span>
                    </div>
                    <div style={{ color: 'var(--ink-secondary)', marginTop: 3, lineHeight: 1.44 }}>
                      <span style={{ color: 'var(--ink-muted)' }}>{t('訓練作用：', 'Train: ')}</span>
                      {lang === 'zh' ? item.trainRole_zh || item.trainingRole_zh || item.role_zh : item.trainRole_en || item.trainingRole_en || item.role_en}
                      {' · '}
                      <strong style={{ color: 'var(--accent-emerald)' }}>{t('為何可拔：', 'Safe to strip: ')}</strong>
                      {lang === 'zh' ? item.whySafeToStrip_zh || item.whySafe_zh : item.whySafeToStrip_en || item.whySafe_en}
                    </div>
                    {item.latencySavedNote && (
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--accent-crimson)', marginTop: 3 }}>
                        ✂ 0.00 ms deploy · {item.latencySavedNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: 5 KEPT LIVE ON APPLE M4 PURE-ANE */}
            <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--accent-emerald-soft)', border: '1.5px solid var(--accent-emerald-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.92rem', color: 'var(--accent-emerald)' }}>
                  <Zap size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  {t(`實機部署保留 (${keptList.length} 項 · ~16.8 MB · 4.42–5.45 ms)`, `KEPT AT LIVE INFERENCE (${keptList.length} items · ~16.8 MB · 4.42–5.45 ms)`)}
                </strong>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {keptList.map((item: any, idx: number) => (
                  <div key={item.id || idx} style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--accent-emerald-border)', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '4px 8px' }}>
                      <strong style={{ color: 'var(--ink-primary)' }}>{lang === 'zh' ? item.name_zh : item.name_en}</strong>
                      <span className="mono-badge emerald" style={{ fontSize: '0.64rem', whiteSpace: 'normal', maxWidth: '100%', lineHeight: 1.3 }}>
                        {item.latencyMs || item.budget || item.paramsOrSize || 'Pure-ANE'}
                      </span>
                    </div>
                    {item.paramsOrSize && (
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--accent-primary)', marginTop: 2 }}>
                        {item.paramsOrSize} {item.hardware ? `· ${item.hardware}` : ''}
                      </div>
                    )}
                    <div style={{ color: 'var(--ink-secondary)', marginTop: 4, lineHeight: 1.45 }}>
                      {lang === 'zh' ? item.runtimeRole_zh || item.role_zh : item.runtimeRole_en || item.role_en}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* =================================================================
            V4.0 5 HIGH-LEVERAGE TRAINING UPGRADES DRAWER
           ================================================================= */}
        {levers.length > 0 && (
          <div
            style={{
              padding: '16px 18px',
              borderRadius: 'var(--radius-md)',
              background: 'color-mix(in srgb, var(--accent-amber) 5.5%, var(--bg-elevated))',
              border: '1px solid var(--accent-amber-border)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lightbulb size={16} style={{ color: 'var(--accent-amber)' }} />
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem', color: 'var(--ink-primary)' }}>
                  {t('💡 給下一代的實戰藍圖：如何強化 V4.0 訓練模型？（5 大高槓桿升級）', '💡 How to Strengthen Next-Gen V4.0 Training? (5 High-Leverage Upgrades)')}
                </strong>
              </div>
              <span className="mono-badge amber">
                <Sparkles size={11} />
                {t('點擊各槓桿看根因與解方', 'Click any lever to inspect')}
              </span>
            </div>

            <div className="pill-tabs" style={{ marginBottom: 12 }}>
              {levers.map((lv: any, i: number) => (
                <button
                  key={lv.id || i}
                  type="button"
                  className={`pill-tab ${activeLeverIdx === i ? 'active' : ''}`}
                  style={{ padding: '5px 11px', fontSize: '0.76rem' }}
                  onClick={() => setActiveLeverIdx(i)}
                >
                  {(lang === 'zh' ? lv.title_zh : lv.title_en)?.slice(0, 28)}
                </button>
              ))}
            </div>

            {levers[activeLeverIdx] && (
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '0.82rem' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-crimson)', fontWeight: 700, marginBottom: 4 }}>
                    {t('現行實測瓶頸', 'CURRENT BOTTLENECK')}
                  </div>
                  <div style={{ color: 'var(--ink-secondary)', lineHeight: 1.52 }}>
                    {lang === 'zh' ? levers[activeLeverIdx].currentBottleneck_zh : levers[activeLeverIdx].currentBottleneck_en}
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-primary)', fontWeight: 700, marginBottom: 4 }}>
                    {t('V4.0 具體強化做法', 'V4.0 ACTIONABLE UPGRADE')}
                  </div>
                  <div style={{ color: 'var(--ink-primary)', lineHeight: 1.52 }}>
                    {lang === 'zh' ? levers[activeLeverIdx].upgradeDesign_zh : levers[activeLeverIdx].upgradeDesign_en}
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-emerald)', fontWeight: 700, marginBottom: 4 }}>
                    {t('目標檢核指標與程式位置', 'TARGET METRIC & CODE REF')}
                  </div>
                  <div style={{ color: 'var(--accent-emerald)', fontWeight: 600, lineHeight: 1.52 }}>
                    {levers[activeLeverIdx].targetMetric}
                  </div>
                  {levers[activeLeverIdx].codeRef && (
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                      {levers[activeLeverIdx].codeRef}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('四段全展開可重現圖解：學生與 335M 老師並排 + 正負樣本實例 + 世界模型多步訓練 + 8 項 Inference 拔除元件', 'Full 4-block reproducible pipeline: Student+335M Teacher side-by-side + Pos/Neg examples + World Model + 8 stripped inference components')}</span>
        <span>{t(`${allSamples.length} 組真實未見解碼樣本`, `${allSamples.length} real unseen validation samples`)}</span>
      </div>

      {/* Phase 10: Unified 82vh Synchronized Zoom-In Inspection Modal (Block 1 & Block 3!) */}
      {(() => {
        if (!zoomModalOpen) return null;
        if (zoomModalTarget === 'block3_flow') {
          const flowTiles: ZoomInspectTile[] = (
            [
              { key: 'warp_1f', badge: '+1f Flow-Warp (0.07s · Deploy)', metric: 'SSIM 0.759 · EPE 0.94px', cls: 'emerald' as const, src: flowImg('warp_1f') },
              { key: 'warp_5f', badge: '+5f Flow-Warp (0.36s · Train)', metric: 'SSIM 0.563 · EPE 2.53px', cls: 'primary' as const, src: flowImg('warp_5f') },
              { key: 'warp_10f', badge: '+10f Flow-Warp (0.69s · Zero MSE)', metric: 'SSIM 0.490 · Beats Copy', cls: 'amber' as const, src: flowImg('warp_10f') },
              { key: 'golden_gt', badge: 'GROUND TRUTH T* (DIS Flow)', metric: 'Unseen Val ep=5017', cls: 'violet' as const, src: flowImg('golden_gt') },
            ] as ZoomInspectTile[]
          ).filter((x) => Boolean(x.src));
          return (
            <ZoomInspectModal
              open={zoomModalOpen}
              onClose={() => setZoomModalOpen(false)}
              testId="block3-flow-zoom-modal"
              title={t('V3.3 多視距光流扭曲同步放大比對 (+1f / +5f / +10f vs. GT T*)', 'V3.3 Multi-Horizon Flow-Warp Sync Zoom (+1f / +5f / +10f vs. GT T*)')}
              initialViewMode="grid"
              initialTileKey={zoomModalTile}
              tiles={flowTiles}
            />
          );
        }
        if (zoomModalTarget === 'block3_risk') {
          const riskTiles: ZoomInspectTile[] = (
            [
              { key: 'v30_false_safe', badge: 'BEFORE · V3.0 FALSE-SAFE (8.5%)', metric: 'ep5016 AUC 0.068', cls: 'crimson' as const, src: crashImg('old_v30_false_safe') },
              { key: 'v33_physrisk', badge: 'AFTER · V3.3 11D PHYSRISK (67.3%→74.0%)', metric: 'AUC 0.973 / ep48 0.723', cls: 'emerald' as const, src: crashImg('distilled_v33_detect') },
            ] as ZoomInspectTile[]
          ).filter((x) => Boolean(x.src));
          return (
            <ZoomInspectModal
              open={zoomModalOpen}
              onClose={() => setZoomModalOpen(false)}
              testId="block3-risk-zoom-modal"
              title={t('同場攔腰實撞前後放大對決：V3.0 假安全 vs. V3.3 11D 純物理風險', 'Same T-Bone Crash Zoom Showdown: V3.0 False-Safe vs. V3.3 11D PhysRisk')}
              initialViewMode="grid"
              initialTileKey={zoomModalTile}
              tiles={riskTiles}
            />
          );
        }
        if (!activeSample) return null;
        const isV2Modal = String(activeSample.modelTrack || '').includes('V2.2');
        const modalParamLabel = isV2Modal ? 'V2.2 5.315M ANE' : 'V3 5.461M ANE';
        const modalRatioLabel = isV2Modal ? '63× Smaller' : '61× Smaller';
        const b1RawSrc = resolveLocalImg(activeSample.inputRgb);
        const b1Tiles: ZoomInspectTile[] = [
          { key: 'input', badge: '1 · INPUT RGB', metric: 'PS5 Raw', cls: 'primary', src: b1RawSrc },
          { key: 'student_rgb', badge: '2 · STUDENT RGB', metric: activeSample.psnrNewDb ? `${Number(activeSample.psnrNewDb).toFixed(1)} dB` : '51.6 dB', cls: 'emerald', src: resolveLocalImg(activeSample.decodedRgbNew) },
          { key: 'fifth', badge: hasSemSeg ? '5 · SEMSEG 8-CLS' : '5 · OLD V2.0 RGB', metric: hasSemSeg ? 'SegFormer 75.5%' : activeSample.psnrOldDb ? `${Number(activeSample.psnrOldDb).toFixed(1)} dB` : 'Old V2.0', cls: hasSemSeg ? 'primary' : 'crimson', src: fifthTileSrc, supportsRgbOverlay: hasSemSeg },
          { key: 'student_depth', badge: `3 · STUDENT DEPTH (${modalParamLabel})`, metric: `82.7% δ<1.25 · ${modalRatioLabel}`, cls: 'amber', src: resolveLocalImg(activeSample.decodedDepthNew), supportsRgbOverlay: true },
          { key: 'teacher_depth', badge: '4 · 335M TEACHER DEPTH ORACLE', metric: 'DepthAnythingV2-Large GT', cls: 'violet', src: resolveLocalImg(activeSample.teacherDepth || activeSample.decodedDepthNew), supportsRgbOverlay: true },
        ];
        return (
          <ZoomInspectModal
            open={zoomModalOpen}
            onClose={() => setZoomModalOpen(false)}
            testId="block1-zoom-modal"
            title={`${activeSample.sourceLabel} · ${lang === 'zh' ? activeSample.title_zh : activeSample.title_en}`}
            initialViewMode={zoomModalMode}
            initialTileKey={zoomModalTile}
            showRgbOverlayControl={true}
            rgbOverlaySrc={b1RawSrc}
            initialRgbOverlayPct={block1RgbOverlay ? block1OverlayPct : 0}
            showDepthLegend={true}
            stepper={{
              label: `#${String(safeSampleIdx + 1).padStart(2, '0')} / ${filteredSamples.length}`,
              onPrev: () => stepSample(-1),
              onNext: () => stepSample(1),
            }}
            tiles={b1Tiles}
          />
        );
      })()}
    </div>
  );
};
