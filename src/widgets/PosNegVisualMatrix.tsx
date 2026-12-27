import React, { useMemo, useState } from 'react';
import { CheckCircle2, Filter, Layers, Maximize2, ShieldAlert, Sparkles } from 'lucide-react';
import { useApp } from '../utils/i18n';
import { ZoomInspectModal, type ZoomInspectTile } from '../components/ZoomInspectModal';

function resolveLocalImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

type PolarityKey = 'positive' | 'easy_negative' | 'hard_negative' | 'rejected';

interface CellVisualSpec {
  polarity: PolarityKey;
  imagePath: string;
  labelTag: string;
  sourceRef: string;
  titleZh: string;
  titleEn: string;
  ruleZh: string;
  ruleEn: string;
}

interface DomainRowSpec {
  id: string;
  domainCode: string;
  titleZh: string;
  titleEn: string;
  thresholdBadge: string;
  accentColor: string;
  cells: Record<PolarityKey, CellVisualSpec>;
}

const POLARITY_COLS: {
  key: PolarityKey;
  cls: 'emerald' | 'primary' | 'amber' | 'crimson';
  zh: string;
  en: string;
  shortZh: string;
  shortEn: string;
}[] = [
  { key: 'positive', cls: 'emerald', zh: '正樣本 Positive', en: 'Positive', shortZh: '正樣本', shortEn: 'Positive' },
  { key: 'easy_negative', cls: 'primary', zh: '簡單負樣本 Easy Neg', en: 'Easy Negative', shortZh: '簡單負樣本', shortEn: 'Easy Neg' },
  { key: 'hard_negative', cls: 'amber', zh: '困難負樣本 Hard Neg', en: 'Hard Negative', shortZh: '困難負樣本', shortEn: 'Hard Neg' },
  { key: 'rejected', cls: 'crimson', zh: '剔除樣本 Rejected', en: 'Rejected / Purged', shortZh: '剔除／作弊', shortEn: 'Rejected' },
];

const MATRIX_ROWS: DomainRowSpec[] = [
  {
    id: 'tax_collision_risk',
    domainCode: 'AXIS A · PHYSRISK 11D',
    titleZh: 'A. 碰撞風險（11D 外生純物理風險 · ∂risk/∂action ≡ 0）',
    titleEn: 'A. Collision Risk (11D Exogenous PhysRisk · ∂risk/∂action ≡ 0)',
    thresholdBadge: 'T2 Pos ≥ 0.80 (132 anchors = 1.00) · T1 [0.12, 0.78] · T0 Neg < 0.12 · has_risk_lbl = 0 Excluded',
    accentColor: 'var(--accent-crimson)',
    cells: {
      positive: {
        polarity: 'positive',
        imagePath: 'media_fallback/annotation_examples/ann_01_risk_pos_tbone.jpg',
        labelTag: 'y_risk = 0.95 (TTC −0.3s)',
        sourceRef: 'ep=5016 t=58.02s (+ ep=48 Coasting)',
        titleZh: '攔腰切入前 0.3s / 空檔滑行撞擊',
        titleEn: '0.3s Pre-Impact T-Bone / Coasting Crash',
        ruleZh: '132 撞擊錨點 = 1.00，回溯 2.0s 陡峭 Sigmoid TTC（k=5.5, mid=0.90s）；包含放開 R2 油門之 53/53 滑行實撞。',
        ruleEn: '132 impact anchors = 1.00 with 2.0s steep Sigmoid TTC (k=5.5, mid=0.90s), including 53/53 R2=0 coasting crashes.',
      },
      easy_negative: {
        polarity: 'easy_negative',
        imagePath: 'media_fallback/annotation_examples/ann_03_risk_easy_neg_highway.jpg',
        labelTag: 'y_risk = 0.00 (T0 Calm)',
        sourceRef: 'ep=80 Day Bridge · clrC > 0.65',
        titleZh: '開闊陽光高架橋穩定巡航',
        titleEn: 'Open Sunlit Bridge Cruising',
        ruleZh: '距任一撞擊錨點 > 2.0s、三區深度淨空充足且接近率趨近 0（6,507 幀實測 p50=0.043），防止幽靈急煞。',
        ruleEn: '>2.0s from any impact with open depth clearance & ~0 closing rate (N=6,507 calm p50=0.043), preventing phantom braking.',
      },
      hard_negative: {
        polarity: 'hard_negative',
        imagePath: 'media_fallback/annotation_examples/ann_04_risk_hard_neg_night_glare.jpg',
        labelTag: 'y_risk ≤ 0.05 (Safe Night)',
        sourceRef: 'ep=5010 Night Glare & Cross-Traffic',
        titleZh: '夜間強頭燈眩光與安全交叉車流',
        titleEn: 'Night Headlight Glare & Safe Cross-Traffic',
        ruleZh: '視覺高對比反光、暗處樹影或激烈閃避但保有物理淨空（Maneuver 封頂 ≤ 0.78，絕不誤拉實撞 T2 紅區）。',
        ruleEn: 'Intense headlights, dark shadows, or crisp evasions with safe physical clearance (capped <=0.78, never T2 red).',
      },
      rejected: {
        polarity: 'rejected',
        imagePath: 'media_fallback/annotation_examples/ann_13_risk_rejected_boat_mask0.jpg',
        labelTag: 'has_risk_lbl = 0 (Masked)',
        sourceRef: 'Boat/Water 1,974f + On-Foot/Menu',
        titleZh: '水域游泳／船隻／選單強制遮罩',
        titleEn: 'Water Swim / Boat / Menu Strictly Masked',
        ruleZh: 'has_risk_lbl=0 剔除船隻 (1,974 幀)、落水、步行、車庫與上車 2s 門晃動；並自輸入剔除 a_last[6] 根除滑行作弊！',
        ruleEn: 'has_risk_lbl=0 masks boats (1,974f), water, on-foot, garages & 2s boarding shake; dropping a_last[6] kills coasting cheat.',
      },
    },
  },
  {
    id: 'tax_vision_depth_semseg',
    domainCode: 'AXIS B · STAGE 1-A VISION',
    titleZh: 'B. 視覺表徵、單目深度與 8 類語意（Stage 1-A / 1-B）',
    titleEn: 'B. Vision Representation, Depth & 8-Class SemSeg (Stage 1-A / 1-B)',
    thresholdBadge: 'dep_valid = (!menu & !map & !loading) · 0%-HUD Clean · Per-Frame p2..p98 Depth',
    accentColor: 'var(--accent-primary)',
    cells: {
      positive: {
        polarity: 'positive',
        imagePath: 'media_fallback/annotation_examples/ann_05_vision_pos_clean_0hud.jpg',
        labelTag: 'mask_3d = 1.0 (0%-HUD)',
        sourceRef: 'ep47 #158 · 13.42 GiB 4-Teacher Cache',
        titleZh: '0%-HUD 原生 3D 畫面 + 4 教師監督',
        titleEn: 'Clean 0%-HUD 3D Frame + 4 Teachers',
        ruleZh: '無任何文字覆蓋層之日/夜/水岸 3D 影格，具完整 335M Depth-L、SegFormer 8 類、YOLO11n 與 CLIP-512 黃金快取。',
        ruleEn: 'Overlay-free 3D frames paired with 335M Depth-L, SegFormer-8 (incl. Water Class 6), YOLO11n, and CLIP-512 caches.',
      },
      easy_negative: {
        polarity: 'easy_negative',
        imagePath: 'media_fallback/annotation_examples/ann_14_vision_easy_neg_paynspray_menu.jpg',
        labelTag: 'dep_valid = 0 · Stage 1-B UI',
        sourceRef: 'Pay \'n\' Spray Sell Menu (Stage 1-B)',
        titleZh: '非 3D 介面隔離（噴漆店／地圖選單）',
        titleEn: 'Non-3D UI Isolation (Pay \'n\' Spray / Map)',
        ruleZh: 'Stage 1-A 透過 dep_valid=0 遮蔽深度與姿態損失，僅留作 Stage 1-B 訓練 13 態 is_menu/is_map 偵測器。',
        ruleEn: 'Masked via dep_valid=0 in Stage 1-A depth/pose loss; used solely in Stage 1-B to classify state13 menu/map states.',
      },
      hard_negative: {
        polarity: 'hard_negative',
        imagePath: 'media_fallback/storyboards/sb7_a_before.jpg',
        labelTag: 'Hard OOD · Murky Green Water',
        sourceRef: 'Ep 08 Harbor + ep5005 Dark Water',
        titleZh: '混濁綠港灣水色與暗水假選單',
        titleEn: 'Murky Olive Harbor & Dark-Water False Menu',
        ruleZh: '補入 ADE20K Class 6 水體語意與 ground_top50 ≥ 0.35 條件，將暗水假選單 F1 由 0.0 拉升至 1.0。',
        ruleEn: 'ADE20K Class 6 Water + ground_top50 >= 0.35 cured green harbor misses and lifted dark-water menu F1 from 0.0 -> 1.0.',
      },
      rejected: {
        polarity: 'rejected',
        imagePath: 'media_fallback/annotation_examples/ann_11_vision_rejected_hud_burned.jpg',
        labelTag: 'PURGED · HUD Burn-In',
        sourceRef: 'V2.2 2.5h Marathon (203,670f) / Corrupt',
        titleZh: '燒入除錯紅框 HUD 與損毀廢片',
        titleEn: 'HUD-Burned Debug Overlay & Corrupt Frames',
        ruleZh: '畫面燒入 COLLISION ALERT 紅字或偵測框會誘發編碼器捷徑偷看文字，與純黑/損毀幀一律永久隔離 TIER_D。',
        ruleEn: 'Baked-in COLLISION ALERT boxes cause shortcut cheating; permanently quarantined alongside corrupt frames in TIER_D.',
      },
    },
  },
  {
    id: 'tax_flow_multihorizon',
    domainCode: 'AXIS C · +1/+5/+10 FLOW-WARP',
    titleZh: 'C. 光流扭曲與 +1/+5/+10 多視距動態（Stage 2–3）',
    titleEn: 'C. Optical Flow-Warp & +1/+5/+10 Multi-Horizon Dynamics (Stage 2–3)',
    thresholdBadge: 'Same-Ep Non-Dropped · egoSpeed > 0.05 · MAD ≥ 0.05 · Unique FPS ≥ 22 · Zero +10f MSE',
    accentColor: 'var(--accent-violet)',
    cells: {
      positive: {
        polarity: 'positive',
        imagePath: 'media_fallback/annotation_examples/ann_07_flow_pos_active_motion.jpg',
        labelTag: 'DIS |flow| = 2.49 px (+1/+5/+10)',
        sourceRef: 'ep=5017 Active Motion (EPE 0.65–0.94px)',
        titleZh: '連續主動運動真實 DIS 光流對',
        titleEn: 'Continuous Active-Motion DIS Flow Pairs',
        ruleZh: '通過 4 層法證過濾之同集無斷層 (I_t, I_{t+1,5,10}) 動態幀，實測三視距 Warp SSIM 全數雙殺 Copy-Last 與 Blur。',
        ruleEn: 'Gap-free active-motion tuples with real DIS backward flow; Warp SSIM beats both Copy-Last & Dumb-Blur at +1/+5/+10.',
      },
      easy_negative: {
        polarity: 'easy_negative',
        imagePath: 'media_fallback/annotation_examples/ann_16_flow_easy_neg_zero_anchor.jpg',
        labelTag: 'v_ego = 0.00 (Zero-Speed Anchor)',
        sourceRef: '185 SysID Zero Anchors + 227 Calib Frames',
        titleZh: '靜止車輛零位移基準錨點',
        titleEn: 'Stationary Vehicle Zero-Motion Anchor',
        ruleZh: '車輛完全靜止時監督光流趨近 0 且 egoSpeed → 0，專治 V3.3 在原地怠速時 +0.173 幻覺車速偏高。',
        ruleEn: 'Supervises near-zero flow & egoSpeed -> 0 on stationary cars, curing V3.3 +0.173 idle speedometer hallucination.',
      },
      hard_negative: {
        polarity: 'hard_negative',
        imagePath: 'media_fallback/annotation_examples/ann_15_flow_hard_neg_counterfactual.jpg',
        labelTag: 'Counterfactual +a vs −a (Gate A)',
        sourceRef: 'V3.3 Gate A (0.236px) → V4.0 Auto-SysID',
        titleZh: '反事實相反轉向測試與開迴路擾動',
        titleEn: 'Counterfactual +a vs -a & Open-Loop Sweeps',
        ruleZh: '固定同一初始畫面注入相反轉向 a_cf 測試因果分叉；揭露 V3.3 95% 慣性偏誤，催生 V4.0 齊次零點解耦。',
        ruleEn: 'Feeds inverted steering a_cf on identical frames to test causality; exposed 95% inertia bias motivating V4.0 decoupling.',
      },
      rejected: {
        polarity: 'rejected',
        imagePath: 'media_fallback/annotation_examples/ann_06_vision_rejected_menu.jpg',
        labelTag: 'PURGED · MAD < 0.05 / <22 FPS',
        sourceRef: '34 Fake-30FPS Slideshows + Hard Cuts',
        titleZh: '偽 30FPS 重複幀幻燈片與鏡頭硬切',
        titleEn: 'Fake-30FPS Duplicate Slideshows & Hard Cuts',
        ruleZh: '459 支片法證掃描揪出 34 支重複幀幻燈片 (<22 unique FPS) 與鏡頭跳切，強制 drop_frame_mask 阻斷跨段流。',
        ruleEn: '459-clip forensic audit caught 34 duplicate-frame slideshows (<22 unique FPS) & camera cuts; blocked by drop_frame_mask.',
      },
    },
  },
  {
    id: 'tax_policy_k6_dpo',
    domainCode: 'AXIS D · POLICY & K6-DPO',
    titleZh: 'D. 動作策略與 Guard FSM K6 對比 DPO 標記',
    titleEn: 'D. Action Policy & Guard FSM K6 Contrastive DPO',
    thresholdBadge: 'Pos: 100% Human / 0%-HUD Gold SF (TriLeak=0s) · Neg: 441 K6 Vetoes + 67 Waste Clips',
    accentColor: 'var(--accent-emerald)',
    cells: {
      positive: {
        polarity: 'positive',
        imagePath: 'media_fallback/annotation_examples/ann_12_policy_pos_human_trailbrake.jpg',
        labelTag: 'L2=1.00 · LX=+1.00 · R2=0.00',
        sourceRef: 'Human Demo B f=105 + 0%-HUD Gold SF',
        titleZh: '人類帶煞閃避與 0%-HUD 黃金軌跡',
        titleEn: 'Human Trail-Brake & 0%-HUD Gold SF Runs',
        ruleZh: '100% 人類實機接管（含帶煞右切閃避）與通過零卡牆審查之黃金 SF 軌跡，賦予 policy_weight=1.0 納入專家池。',
        ruleEn: '100% human takeover demos (trail-braking evasion) & clean 0%-HUD Gold SF runs assigned policy_weight=1.0.',
      },
      easy_negative: {
        polarity: 'easy_negative',
        imagePath: 'media_fallback/interactive_cases/rh_pillar_pin_stall.jpg',
        labelTag: 'Quarantined · Dead-Wall > 10s',
        sourceRef: '67 Waste Clips (Ep 01/05 Pillar & Railing)',
        titleZh: '逾 10 秒推牆卡死與欄杆空轉廢片',
        titleEn: '>10s Dead-Wall Grinding & Railing Loops',
        ruleZh: '持續 > 10s 推牆冒煙、陽台欄杆原地空轉等低品質片段自動丟入檢疫區，絕不污染正例行為複製池。',
        ruleEn: 'Continuous >10s pillar grinding or balcony railing loops auto-quarantined so waste never enters imitation training.',
      },
      hard_negative: {
        polarity: 'hard_negative',
        imagePath: 'media_fallback/annotation_examples/ann_09_policy_hard_neg_sunlit_roof.jpg',
        labelTag: 'QTE = 0 (Sunlit White Roof)',
        sourceRef: 'V3.3 Test A5 / Ep 10 Roof Glare Trap',
        titleZh: '烈日白車車頂反光誤觸開鎖環',
        titleEn: 'Sunlit White Roof Glare (QTE Hard Neg)',
        ruleZh: '強光白／黃車頂易偽裝成粉色開鎖環；顯式標為 QTE=0 並加 K6 門前驗證，根治原地狂轉右搖桿卡死。',
        ruleEn: 'Bright sunlit roofs mimic pink R-ring lockpick prompts; labeled QTE=0 + K6 door-prompt check cured right-stick stall.',
      },
      rejected: {
        polarity: 'rejected',
        imagePath: 'media_fallback/annotation_examples/ann_08_policy_k6_neg_trap.jpg',
        labelTag: '441 K6 Vetoes + ep=46 Shadow Leak',
        sourceRef: 'GF K6 Clipped + RT-01 Shadow Purge',
        titleZh: 'GF K6 攔截非法按鍵與 AI 影子污染',
        titleEn: 'GF K6 Illegal Actions & AI Shadow Pollution',
        ruleZh: '清除 ep=46 混入之 3,346 假按鍵；441 幀遭 K6 擋下的跳車／誤鍵配對 (y_chosen, y_rejected) 轉為 V4.0 K6-DPO 負例！',
        ruleEn: 'Scrubbed 3,346 ep=46 fake shadow buttons; 441 K6-clipped bailout proposals pair into V4.0 K6-DPO (chosen, rejected)!',
      },
    },
  },
];

interface Props {
  titleOverride?: string;
  subtitleOverride?: string;
}

export const PosNegVisualMatrix: React.FC<Props> = ({ titleOverride, subtitleOverride }) => {
  const { t } = useApp();
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [polarityFilter, setPolarityFilter] = useState<'all' | PolarityKey>('all');
  const [zoomRowId, setZoomRowId] = useState<string | null>(null);
  const [zoomInitialKey, setZoomInitialKey] = useState<string>('positive');

  const visibleRows = useMemo(
    () => (domainFilter === 'all' ? MATRIX_ROWS : MATRIX_ROWS.filter((r) => r.id === domainFilter)),
    [domainFilter]
  );

  const visibleCols = useMemo(
    () => (polarityFilter === 'all' ? POLARITY_COLS : POLARITY_COLS.filter((c) => c.key === polarityFilter)),
    [polarityFilter]
  );

  const zoomRow = useMemo(() => MATRIX_ROWS.find((r) => r.id === zoomRowId) ?? null, [zoomRowId]);

  const zoomTiles: ZoomInspectTile[] = useMemo(() => {
    if (!zoomRow) return [];
    return POLARITY_COLS.map((col) => {
      const cell = zoomRow.cells[col.key];
      return {
        key: col.key,
        badge: `${t(col.zh, col.en)} · ${cell.labelTag}`,
        metric: cell.sourceRef,
        cls: col.cls,
        src: resolveLocalImg(cell.imagePath),
        caption: `${t(cell.titleZh, cell.titleEn)} — ${t(cell.ruleZh, cell.ruleEn)}`,
      };
    });
  }, [zoomRow, t]);

  return (
    <div className="widget-frame" id="widget-pos-neg-visual-matrix" data-testid="pos-neg-visual-matrix">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>
              {t(
                '4×4 實拍標注視覺對照矩陣 · 16 張真實影格 × 精確數值門檻',
                '4×4 EMPIRICAL ANNOTATION MATRIX · 16 REAL FRAMES × EXACT THRESHOLDS'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '四大監督軸 × 四類樣本實拍圖鑑：正樣本／簡單負樣本／困難負樣本／剔除樣本（點擊任一圖 82vh 同步放大）',
                '4 Supervision Axes × 4 Sample Classes Visual Gallery: Positive / Easy-Neg / Hard-Neg / Rejected (Click Any Tile for 82vh Zoom)'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '每一個樣本類別皆附上 PS5 實機擷取原圖與精確數學門檻，零抽象空談；點擊任一格可於 82vh 視窗將同一軸的四類實例並排放大比對！',
                'Every category pairs verified PS5 gameplay evidence with exact numeric gates—click any tile to open all 4 classes of that supervision axis side-by-side in 82vh ZoomInspectModal!'
              )}
          </p>
        </div>

        <span className="mono-badge emerald">
          <CheckCircle2 size={12} />
          {t('16/16 真實實拍 · 零假圖', '16/16 Real Captures · Zero Placeholders')}
        </span>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Filter Bar: Domain + Polarity */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="pill-tabs">
            <button
              type="button"
              className={`pill-tab ${domainFilter === 'all' ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              onClick={() => setDomainFilter('all')}
            >
              <Filter size={11} /> {t('全部 4 軸 (16 圖)', 'All 4 Axes (16)')}
            </button>
            {MATRIX_ROWS.map((r, i) => (
              <button
                key={r.id}
                type="button"
                className={`pill-tab ${domainFilter === r.id ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                onClick={() => setDomainFilter(r.id)}
              >
                {String.fromCharCode(65 + i)} · {r.domainCode.split('·')[1]?.trim() || r.domainCode}
              </button>
            ))}
          </div>

          <div className="pill-tabs">
            <button
              type="button"
              className={`pill-tab ${polarityFilter === 'all' ? 'active' : ''}`}
              style={{ padding: '4px 9px', fontSize: '0.73rem' }}
              onClick={() => setPolarityFilter('all')}
            >
              {t('4 類並排', 'All 4 Polarities')}
            </button>
            {POLARITY_COLS.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`pill-tab ${polarityFilter === c.key ? 'active' : ''}`}
                style={{ padding: '4px 9px', fontSize: '0.73rem' }}
                onClick={() => setPolarityFilter(c.key)}
              >
                {t(c.shortZh, c.shortEn)}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Supervision Rows × 4 Visual Polarity Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {visibleRows.map((row) => (
            <div
              key={row.id}
              style={{
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderLeft: `4px solid ${row.accentColor}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 11,
              }}
            >
              {/* Row Header + Numeric Gate */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="mono-badge muted" style={{ fontSize: '0.67rem' }}>{row.domainCode}</span>
                    <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.03rem', color: 'var(--ink-primary)' }}>
                      {t(row.titleZh, row.titleEn)}
                    </strong>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--ink-secondary)' }}>
                    <ShieldAlert size={11} style={{ verticalAlign: '-1px', marginRight: 4, color: row.accentColor }} />
                    {row.thresholdBadge}
                  </div>
                </div>
                <button
                  type="button"
                  className="pill-tab"
                  style={{ padding: '4px 10px', fontSize: '0.72rem', fontWeight: 700 }}
                  onClick={() => {
                    setZoomRowId(row.id);
                    setZoomInitialKey('positive');
                  }}
                >
                  <Maximize2 size={12} /> {t('4 格同步 82vh 放大', '4-Tile 82vh Zoom')}
                </button>
              </div>

              {/* 4 Polarity Visual Tiles */}
              <div
                className={visibleCols.length === 1 ? 'media-grid cols-1' : 'pos-neg-matrix-grid'}
              >
                {visibleCols.map((col) => {
                  const cell = row.cells[col.key];
                  return (
                    <article
                      key={col.key}
                      style={{
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-elevated)',
                        border: `1.5px solid var(--accent-${col.cls}-border)`,
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <button
                        type="button"
                        className="storyboard-img-btn"
                        onClick={() => {
                          setZoomRowId(row.id);
                          setZoomInitialKey(col.key);
                        }}
                        aria-label={`${t('放大檢視', 'Inspect')} ${t(col.zh, col.en)}: ${t(cell.titleZh, cell.titleEn)}`}
                      >
                        <img
                          src={resolveLocalImg(cell.imagePath)}
                          alt={t(cell.titleZh, cell.titleEn)}
                          loading="lazy"
                          className="storyboard-img"
                        />
                        <span
                          className={`mono-badge ${col.cls}`}
                          style={{
                            position: 'absolute',
                            top: 6,
                            left: 6,
                            background: 'rgba(10, 14, 22, 0.90)',
                            fontSize: '0.62rem',
                          }}
                        >
                          {t(col.zh, col.en)}
                        </span>
                        <span className="storyboard-zoom-hint">
                          <Maximize2 size={12} />
                        </span>
                      </button>

                      <div style={{ padding: '9px 11px 11px', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', fontWeight: 700, color: `var(--accent-${col.cls})` }}>
                            {cell.labelTag}
                          </span>
                        </div>
                        <strong style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', lineHeight: 1.32 }}>
                          {t(cell.titleZh, cell.titleEn)}
                        </strong>
                        <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--ink-secondary)', lineHeight: 1.46 }}>
                          {t(cell.ruleZh, cell.ruleEn)}
                        </p>
                        <div style={{ marginTop: 'auto', paddingTop: 5, borderTop: '1px dashed var(--border-hairline)', fontFamily: 'var(--font-mono)', fontSize: '0.63rem', color: 'var(--ink-muted)' }}>
                          <Sparkles size={10} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                          {cell.sourceRef}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '來源：annotation_examples_manifest.json (16 實例) + journal_methodology_spec.json (RT-01..RT-09 門檻)',
            'Source: annotation_examples_manifest.json (16 real frames) + journal_methodology_spec.json (RT-01..RT-09 gates)'
          )}
        </span>
        <span>
          {t('點擊任一圖可開啟 82vh ZoomInspectModal 4 格同步對比與 5× 縮放', 'Click any tile to inspect all 4 classes side-by-side at 82vh with 5x zoom')}
        </span>
      </div>

      {zoomRow && (
        <ZoomInspectModal
          open={true}
          onClose={() => setZoomRowId(null)}
          testId="pos-neg-matrix-zoom-modal"
          title={`${zoomRow.domainCode} · ${t(zoomRow.titleZh, zoomRow.titleEn)}`}
          subtitle={zoomRow.thresholdBadge}
          initialViewMode="grid"
          initialTileKey={zoomInitialKey}
          tiles={zoomTiles}
        />
      )}
    </div>
  );
};
