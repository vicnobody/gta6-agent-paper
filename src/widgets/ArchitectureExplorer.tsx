import React, { useState } from 'react';
import { Layers, Sparkles, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../utils/i18n';
import { LatexEquation } from '../components/MathText';

type NodeId = 'frame' | 'encoder' | 'latent' | 'intent' | 'action' | 'wm' | 'heads';

interface PipelineNode {
  id: NodeId;
  x: number;
  y: number;
  w: number;
  h: number;
  labelZh: string;
  labelEn: string;
  subZh: string;
  subEn: string;
  tensor: string;
  latency: string;
  color: string;
  roleZh: string;
  roleEn: string;
  whyZh: string;
  whyEn: string;
  contaminationNoteZh: string;
  contaminationNoteEn: string;
}

const NODES: PipelineNode[] = [
  {
    id: 'frame',
    x: 20,
    y: 92,
    w: 118,
    h: 74,
    labelZh: 'PS5 原始畫面',
    labelEn: 'PS5 Frame x_t',
    subZh: 'libchiaki 60FPS',
    subEn: 'libchiaki 60FPS',
    tensor: '[1, 3, 288, 512] FP16',
    latency: '720p H.264 VT',
    color: '#3b82f6',
    roleZh: '從原生 libchiaki + VideoToolbox 截取並縮放至 [1, 3, 288, 512] FP16，完全零遊戲記憶體 (RAM) 或內部 API 存取。',
    roleEn: 'Captured from native libchiaki + VideoToolbox at [1, 3, 288, 512] FP16 — strictly zero game-RAM or engine API access.',
    whyZh: '16:9 寬高比完整保留左右車道與小地圖幾何，並確保系統完全黑盒通用。',
    whyEn: 'Preserves 16:9 lane peripheral geometry and minimap cues under a pure black-box visual contract.',
    contaminationNoteZh: '畫面本身來自 PS5 物理渲染引擎，永遠是「零污染」的客觀真實（但需嚴格保證 0% HUD 疊加燒錄！）。',
    contaminationNoteEn: 'Pixels come directly from the PS5 rendering engine (always uncorrupted physics — provided 0% HUD overlay burn-in!).',
  },
  {
    id: 'encoder',
    x: 170,
    y: 84,
    w: 152,
    h: 90,
    labelZh: 'ConvNeXt-Femto',
    labelEn: 'ConvNeXt-Femto',
    subZh: 'VisionV2_2 (5.315M)',
    subEn: 'VisionV2_2 (5.315M)',
    tensor: '5.315M → f8 + z_wm',
    latency: '3.677 ms (ANE)',
    color: '#1e40af',
    roleZh: 'ImageNet 預訓練 ConvNeXt-Femto 骨幹，同步產出雙分支潛空間：感知層 f8 [1,64,36,64]（語意分割 75.5% mIoU + 深度 82.68% δ<1.25）與邊界世界潛碼 z_wm [1,64,18,32]。',
    roleEn: 'Pretrained ConvNeXt-Femto producing dual latents: perception f8 [1,64,36,64] (75.5% mIoU, 82.68% depth δ<1.25) and bounded z_wm [1,64,18,32].',
    whyZh: '消融證明從零訓練 (V2.1.1) 在未見 Bonus 場景深度崩跌 -9.58 dB；預訓練 + 飽和對數 PSNR 徹底消除 >41 dB 梯度爆炸！',
    whyEn: 'From-scratch V2.1.1 collapsed -9.58 dB on unseen depth; pretraining + saturated log-PSNR stopped 3,000–10,000x gradient explosions.',
    contaminationNoteZh: '雙潛空間橋接 + 深度/重建多任務梯度迫使編碼器學出堅實 3D 幾何，即使動作標籤含噪也不會摧毀空間表徵！',
    contaminationNoteEn: 'Dual-latent perception & depth supervision anchors 3D road geometry even when action labels carry contamination.',
  },
  {
    id: 'latent',
    x: 356,
    y: 94,
    w: 112,
    h: 70,
    labelZh: '有界潛碼 z_wm',
    labelEn: 'Bounded z_wm',
    subZh: '576 空間格 × 8幀',
    subEn: '576 cells × 8f',
    tensor: '[1, 8, 64, 18, 32]',
    latency: '4·tanh(0.25x)',
    color: '#6d28d9',
    roleZh: '以 4·tanh(0.25·x) 嚴格限制於 (-4, 4) 的 18×32 (576 格) 空間潛碼，透過 8 幀滑動視窗餵入世界模型。',
    roleEn: 'Bounded 18×32 (576 spatial cell) latent clamped via 4·tanh(0.25·x) into (-4, 4), buffered across an 8-frame causal window.',
    whyZh: '相較像素擴散模型快兩個數量級，且在 75% 嚴苛掉幀測試下 z_next 餘弦相似度仍維持 0.9441 零退化！',
    whyEn: 'Over 100x faster than pixel diffusion and holds z_next cosine = 0.9441 with zero degradation even under 75% frame drop!',
    contaminationNoteZh: 'V3.0 進一步移除 Skip 捷徑達成 33.59 dB 無 Skip 還原，迫使 z_wm 攜帶完整物理流形資訊。',
    contaminationNoteEn: 'V3.0 later removed skip connections (33.59 dB no-skip recon), forcing z_wm to carry full physical manifold fidelity.',
  },
  {
    id: 'intent',
    x: 356,
    y: 12,
    w: 112,
    h: 58,
    labelZh: 'CLIP-512 意圖庫',
    labelEn: 'CLIP-512 Bank',
    subZh: '12 種離散意圖',
    subEn: '12 Task Intents',
    tensor: '[1, 512] + nav[1,2]',
    latency: '0 ms Lookup',
    color: '#047857',
    roleZh: '預計算 12 種任務意圖嵌入（drive_straight、overtake_avoid、approach_car、interact_unlock 等）搭配 2D 導航提示。',
    roleEn: '12 precomputed CLIP-512 intent vectors (drive_straight, overtake_avoid, approach_car, interact_unlock, etc.) plus 2D nav_hint.',
    whyZh: '零線上文字推論成本；但 V2.0 曾踩過「intent_vec 隱性洩漏 risk05 標籤」的大雷，導致實車防撞召回 0/271！',
    whyEn: 'Zero online text cost — after catching V2.0’s catastrophic intent_vec risk leakage (0/271 recall) and enforcing strictly exogenous intents.',
    contaminationNoteZh: '★ 污染教訓 #1 (V2.0)：清除 intent_vec 標籤洩漏並加上 has_risk_lbl 遮罩後，碰撞風險 AUROC 立刻躍升至 0.8364！',
    contaminationNoteEn: '★ Contamination Case #1 (V2.0): Stripping intent_vec leakage & masking 84K false-zero risk lifted AUROC to 0.8364!',
  },
  {
    id: 'action',
    x: 356,
    y: 190,
    w: 112,
    h: 58,
    labelZh: '因果動作 a[t-1]',
    labelEn: 'Causal a[t-1]',
    subZh: '6 連續 + 10 按鍵',
    subEn: '6 Cont + 10 Btn',
    tensor: 'a_hist [1, 8, 16]',
    latency: 'Strict Causal',
    color: '#b45309',
    roleZh: '嚴格因果對齊的前一時刻手把動作 a[t-1]（6 連續軸 + 10 離散按鍵），搭配時間間隔 dt_seq [1,8] 與有效遮罩。',
    roleEn: 'Strictly causal previous DualSense action a[t-1] (6 continuous axes + 10 buttons) paired with dt_seq [1,8] & valid_mask.',
    whyZh: '提供動作條件以預測下一幀動態；V3.1 法證抓出 ep=46 竟含 3,346 假 dpad_right、534 假 triangle 與 1.78× 假時鐘！',
    whyEn: 'Enables action-conditioned rollout; V3.1 forensics later caught 3,346 fake dpad_right, 534 fake triangle & 1.78x clock drift in ep=46!',
    contaminationNoteZh: '★ 污染教訓 #2 (V3.1)：法證清掉 9 大毒化 Bug (USD 0 GCP) 後，ep=48 LX 誤差降 -29.8%、R2 降 -42.8%、TriLeak 歸零 0.0%！',
    contaminationNoteEn: '★ Contamination Case #2 (V3.1): Fixing 9 poisoning bugs at USD 0 cut ep=48 LX -29.8%, R2 -42.8%, and TriLeak to 0.0%!',
  },
  {
    id: 'wm',
    x: 506,
    y: 74,
    w: 162,
    h: 110,
    labelZh: 'WorldModel V2.2→V3',
    labelEn: 'WorldModel V2.2→V3',
    subZh: '2.437M → 2.781M (RoPE)',
    subEn: '2.437M → 2.781M (RoPE)',
    tensor: 'Causal Latent Dynamics',
    latency: '1.19–1.84 ms ANE',
    color: '#0f766e',
    roleZh: '核心時序世界模型（V2.2 為 2.437M；V3 加入 RoPE + 32-Slot EgoMem 與顯式 Flow-Warp 達 2.781M），在 1.19–1.84 ms 內完成純 ANE 推演。',
    roleEn: 'Core temporal World Model (2.437M in V2.2; 2.781M with RoPE + 32-Slot EgoMem + Flow-Warp in V3.3) running in 1.19–1.84 ms on ANE.',
    whyZh: '移除 17.5–60× 雙重梯度放大過擬合後，V2.2 測試集 act6_mae 暴降 -31.4% (0.1482→0.1016)、R2/L2 暴降 -48.4%！',
    whyEn: 'Fixing 17.5–60x double-amplification overfit slashed held-out act6_mae by -31.4% and R2/L2 MAE by -48.4%!',
    contaminationNoteZh: '未來幀潛在真實狀態 z(t+1) 不受動作標籤雜訊污染！自監督動力學梯度充當物理正則化器，讓整體駕控仍大幅超越 Stage 1。',
    contaminationNoteEn: 'Future ground-truth z(t+1) is uncorrupted by action noise — latent dynamics loss acts as a physics regularizer rescuing control.',
  },
  {
    id: 'heads',
    x: 702,
    y: 66,
    w: 158,
    h: 126,
    labelZh: '校準多任務輸出頭',
    labelEn: 'Calibrated Multi-Heads',
    subZh: '3 層校準自信度 + 風險',
    subEn: '3-Layer Cal Conf + Risk',
    tensor: 'act6 + conf + risk + ẑ',
    latency: 'Total 4.867 ms',
    color: '#be123c',
    roleZh: '輸出 act_cont[6]、act_conf[1] (誤差相關 r=-0.3294)、溫度校準 btn_prob[10] & risk_prob (ECE=0.0961, T_risk=2.367)、traj5 與 z_next_pred。',
    roleEn: 'Outputs act_cont[6], act_conf (err corr r=-0.3294), temp-calibrated btn_prob & risk_prob (ECE=0.0961), traj5, and z_next_pred.',
    whyZh: '三層溫度縮放僅增 1.2K 參數就把驗證風險 NLL 從 0.5922 壓至 0.5170，為 Stage 3 信心/風險安全閘門鋪路。',
    whyEn: '3-layer calibration (+1.2K params) cut risk NLL from 0.5922 to 0.5170, laying the groundwork for Stage 3 safety gates.',
    contaminationNoteZh: 'V3.3 紅隊進一步抓出 53/53「放手滑行撞車」捷徑陷阱，移除 a_last[6] 改為 11D 純物理外生風險頭使 ep=48 AUC_hard 翻倍至 0.7226！',
    contaminationNoteEn: 'V3.3 Red-Team later caught the 53/53 coasting-crash shortcut; switching to 11D Exogenous PhysRisk doubled ep=48 AUC_hard to 0.7226!',
  },
];

function resolveContamImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface ContaminationCase {
  id: string;
  code: string;
  titleZh: string;
  titleEn: string;
  imagePath: string;
  symptomZh: string;
  symptomEn: string;
  fixMetricZh: string;
  fixMetricEn: string;
}

const DEFAULT_CONTAMINATION_CASES: ContaminationCase[] = [
  {
    id: 'rt01',
    code: 'RT-01',
    titleZh: 'ep=46 毒化：3,346 次幽靈 dpad_right 假按鍵',
    titleEn: 'ep=46 Poison: 3,346 Phantom dpad_right Fake Keys',
    imagePath: 'media_fallback/annotation_examples/ann_06_vision_rejected_menu.jpg',
    symptomZh: '擷取管線在背景選單輪詢時意外寫入 3,346 筆偽造 dpad_right 動作，誤導動作頭在無關畫面亂切電台與選單。',
    symptomEn: 'Background polling injected 3,346 bogus dpad_right presses, teaching the policy head to trigger random menu/radio inputs.',
    fixMetricZh: 'V3.1 零成本清洗後：未見測試集 ep=48 LX 轉向誤差直降 -29.8%',
    fixMetricEn: 'After USD 0 V3.1 purge: Unseen ep=48 LX steer MAE dropped -29.8%',
  },
  {
    id: 'rt02',
    code: 'RT-02',
    titleZh: '534 次偽造 △ 跳車鍵毒化（導致高速自殺跳車！）',
    titleEn: '534 Phantom Triangle Bailout Keys (Mid-Speed Self-Eject!)',
    imagePath: 'media_fallback/annotation_examples/ann_08_policy_k6_neg_trap.jpg',
    symptomZh: '離散按鍵紀錄混入 534 筆無故按下的 △ 鍵，讓模型在正常駕駛中途突然跳車摔地，浪費 90 秒重來。',
    symptomEn: '534 spurious Triangle presses in training data made the agent bail out of moving cars mid-cruise.',
    fixMetricZh: '清洗 + TriSuppress + K6 護盾 → TriLeak 徹底歸零 (0.0%)！',
    fixMetricEn: 'Purge + TriSuppress + K6 Shield -> TriLeak hit 0.0% across 12Hr Sprint!',
  },
  {
    id: 'rt03',
    code: 'RT-03',
    titleZh: 'ep=48 轉向與油門時鐘 1.78× 飄移錯位',
    titleEn: 'ep=48 1.78x Timestamp Drift & Steer/Pedal Desync',
    imagePath: 'media_fallback/annotation_examples/ann_02_risk_pos_coasting_trap.jpg',
    symptomZh: '50fps 標頭飄移導致畫面與手把指令差了半秒以上，模型把「撞車後的補煞車」錯配到前幾幀畫面。',
    symptomEn: '50fps container header drift misaligned video and controller logs by >0.5s, pairing post-crash braking with earlier frames.',
    fixMetricZh: '修正 29.72 Hz 實幀對齊後：ep=48 R2 油門誤差暴降 -42.8%！',
    fixMetricEn: 'Restoring 29.72 Hz 1:1 alignment slashed ep=48 R2 throttle MAE by -42.8%!',
  },
  {
    id: 'rt04',
    code: 'RT-04',
    titleZh: '2.5h 馬拉松紅字 COLLISION ALERT 除錯層燒錄污染',
    titleEn: '2.5h Marathon HUD Burn-In (Red COLLISION ALERT Leak)',
    imagePath: 'media_fallback/annotation_examples/ann_11_vision_rejected_hud_burned.jpg',
    symptomZh: '把除錯文字與偵測框直接燒進唯一錄影 MP4，導致神經網路偷看紅字作弊而不是看真實 3D 車輛距離！',
    symptomEn: 'Baking debug HUD banners into the sole MP4 let the vision backbone cheat by reading red text instead of 3D cars!',
    fixMetricZh: '確立 Stage 3–4「100% 原生 0%-HUD 錄影」與 12/12 紅隊閘門全過！',
    fixMetricEn: 'Enforced 100% native 0%-HUD recording & passed 12/12 Red-Team gates!',
  },
];

interface Props {
  contaminationCases?: any[] | null;
}

export const ArchitectureExplorer: React.FC<Props> = ({ contaminationCases }) => {
  const { lang, t } = useApp();
  const [selected, setSelected] = useState<NodeId>('wm');
  const [contaminated, setContaminated] = useState<boolean>(false);
  const [archMode, setArchMode] = useState<'selfsup' | 'noisy' | 'deploy'>('selfsup');
  const [noisePct, setNoisePct] = useState<number>(22);
  const [rtIdx, setRtIdx] = useState<number>(0);

  const rtCases: ContaminationCase[] =
    Array.isArray(contaminationCases) && contaminationCases.length >= 4
      ? contaminationCases.map((c: any, idx: number) => ({
          id: c.id || `rt-${idx + 1}`,
          code: c.code || c.id || `RT-0${idx + 1}`,
          titleZh: c.title_zh || DEFAULT_CONTAMINATION_CASES[idx % 4].titleZh,
          titleEn: c.title_en || DEFAULT_CONTAMINATION_CASES[idx % 4].titleEn,
          imagePath: c.imagePath || DEFAULT_CONTAMINATION_CASES[idx % 4].imagePath,
          symptomZh: c.symptom_zh || c.poisonedSymptom_zh || DEFAULT_CONTAMINATION_CASES[idx % 4].symptomZh,
          symptomEn: c.symptom_en || c.poisonedSymptom_en || DEFAULT_CONTAMINATION_CASES[idx % 4].symptomEn,
          fixMetricZh: c.forensicFix_zh || c.fixMetric_zh || DEFAULT_CONTAMINATION_CASES[idx % 4].fixMetricZh,
          fixMetricEn: c.forensicFix_en || c.fixMetric_en || DEFAULT_CONTAMINATION_CASES[idx % 4].fixMetricEn,
        }))
      : DEFAULT_CONTAMINATION_CASES;

  const activeRt = rtCases[Math.min(rtIdx, rtCases.length - 1)];

  const selectMode = (m: 'selfsup' | 'noisy' | 'deploy') => {
    setArchMode(m);
    setContaminated(m === 'noisy');
    if (m === 'noisy') setSelected('action');
    else if (m === 'deploy') setSelected('heads');
    else setSelected('wm');
  };

  const activeNode = NODES.find((n) => n.id === selected) ?? NODES[0];

  // Illustrative behavior curves under label contamination: pure BC degrades steeply vs. WM latent regularization
  const pureBcScore = Math.max(18, Math.round(74 - noisePct * 1.65));
  const wmScore = Math.max(52, Math.round(86 - noisePct * 0.48));

  return (
    <div className="widget-frame" id="widget-architecture-explorer">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>{t('互動實驗 2 · STAGE 2 視覺編碼器 ↔ 世界模型架構探索器', 'INTERACTIVE LAB 2 · STAGE 2 VISION ENCODER ↔ WORLD MODEL EXPLORER')}</span>
          </div>
          <h3 className="widget-title">
            {t('點擊模組拆解 ConvNeXt-Femto × RoPE World Model，並模擬「污染標籤」效應', 'Inspect ConvNeXt-Femto × RoPE World Model & Simulate Label Contamination')}
          </h3>
          <p className="widget-subtitle">
            {t(
              '點擊管線中任意模組查看張量契約與設計理由；切換「污染標籤模擬」觀察為何早期資料含噪時，World Model 仍能大幅超越純模仿學習。',
              'Click any pipeline module for tensor contracts & design rationale; toggle Label Contamination to see why latent dynamics rescue performance despite noisy action labels.'
            )}
          </p>
        </div>

        <button
          type="button"
          className={`toggle-chip ${contaminated ? 'on-crimson' : 'on-emerald'}`}
          onClick={() => setContaminated((c) => !c)}
        >
          {contaminated ? <ShieldAlert size={15} /> : <CheckCircle2 size={15} />}
          {contaminated
            ? t('污染標籤模擬：開啟 (含噪訓練)', 'Label Contamination: ON')
            : t('污染標籤模擬：關閉 (理想標籤)', 'Label Contamination: OFF')}
        </button>
      </div>

      <div className="widget-body">
        {/* Role Mode Bar */}
        <div className="role-bar-row">
          <span className="role-bar-label">{t('切換運作視角：', 'HIGHLIGHT MODE:')}</span>
          <button type="button" className={`pill-tab ${archMode === 'selfsup' ? 'active' : ''}`} style={{ padding: '4px 11px', fontSize: '0.76rem' }} onClick={() => selectMode('selfsup')}>
            {t('🟢 乾淨自監督表徵 (Clean Dynamics)', '🟢 Clean Self-Sup Dynamics')}
          </button>
          <button type="button" className={`pill-tab ${archMode === 'noisy' ? 'active' : ''}`} style={{ padding: '4px 11px', fontSize: '0.76rem' }} onClick={() => selectMode('noisy')}>
            {t('🔴 污染標籤干擾 (Label Noise)', '🔴 Label Contamination')}
          </button>
          <button type="button" className={`pill-tab ${archMode === 'deploy' ? 'active' : ''}`} style={{ padding: '4px 11px', fontSize: '0.76rem' }} onClick={() => selectMode('deploy')}>
            {t('⚡ M4 純 ANE 部署 (剝離解碼頭 4.87ms)', '⚡ Pure-ANE Deploy (4.87ms)')}
          </button>
        </div>

        {/* Interactive Pipeline SVG */}
        <div
          style={{
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-hairline)',
            background: 'var(--bg-elevated)',
            padding: '14px',
            overflowX: 'auto',
          }}
        >
          <svg viewBox="0 0 880 264" style={{ width: '100%', minWidth: '680px', height: 'auto', display: 'block' }}>
            <defs>
              <marker id="arrowMain" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
              </marker>
              <marker id="arrowClean" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-emerald)" />
              </marker>
              <marker id="arrowNoisy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-crimson)" />
              </marker>
            </defs>

            {/* Connecting Paths (Live animated signal flow!) */}
            <path d="M 138 129 L 166 129" className="svg-flow-animated" stroke="var(--accent-emerald)" strokeWidth="2.6" markerEnd="url(#arrowClean)" />
            <path d="M 322 129 L 352 129" className="svg-flow-animated" stroke="var(--accent-emerald)" strokeWidth="2.6" markerEnd="url(#arrowClean)" />
            <path d="M 468 129 L 502 129" className="svg-flow-animated" stroke="var(--accent-emerald)" strokeWidth="2.6" markerEnd="url(#arrowClean)" />
            <path d="M 468 41 C 490 41, 486 96, 502 96" fill="none" className={archMode === 'deploy' ? 'svg-flow-animated' : undefined} stroke="var(--ink-muted)" strokeWidth="2" markerEnd="url(#arrowMain)" />
            <path
              d="M 468 219 C 490 219, 486 164, 502 164"
              fill="none"
              className="svg-flow-animated"
              stroke={contaminated ? 'var(--accent-crimson)' : 'var(--accent-amber)'}
              strokeWidth={contaminated ? '3' : '2.2'}
              markerEnd={contaminated ? 'url(#arrowNoisy)' : 'url(#arrowMain)'}
            />
            <path d="M 668 129 L 698 129" className="svg-flow-animated" stroke="var(--accent-primary)" strokeWidth="2.6" markerEnd="url(#arrowMain)" />

            {/* Self-supervised clean dynamics feedback arc from future z(t+1) (hidden/dimmed in pure deploy mode!) */}
            <path
              d="M 780 66 C 780 18, 246 18, 246 80"
              fill="none"
              className={archMode !== 'deploy' ? 'svg-flow-animated' : undefined}
              stroke="var(--accent-emerald)"
              strokeWidth="2.2"
              opacity={archMode === 'deploy' ? 0.2 : 1}
              markerEnd="url(#arrowClean)"
            />
            <rect x="440" y="8" width="330" height="22" rx="11" fill="var(--bg-surface)" stroke="var(--accent-emerald)" strokeWidth="1" opacity={archMode === 'deploy' ? 0.35 : 1} />
            <text x="605" y="23" textAnchor="middle" fill="var(--accent-emerald)" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" opacity={archMode === 'deploy' ? 0.4 : 1}>
              {archMode === 'deploy'
                ? t('部署期：訓練解碼頭已剝離 (0.00 ms · 純前向推論)', 'Deploy Mode: Train Decoders Stripped (0.00 ms)')
                : t('乾淨自監督梯度: ||ẑ(t+1) - sg(z(t+1))||²', 'Clean Self-Sup Grad: ||ẑ(t+1) - sg(z(t+1))||²')}
            </text>

            {/* Contamination warning badge near Action node when ON */}
            {contaminated && (
              <g transform="translate(506, 206)">
                <rect width="354" height="44" rx="8" fill="var(--accent-crimson-soft)" stroke="var(--accent-crimson)" strokeWidth="1.2" />
                <text x="12" y="19" fill="var(--accent-crimson)" fontSize="10.5" fontWeight="700" fontFamily="Inter, sans-serif">
                  {t(`⚠ 動作/事件標籤含噪 (${noisePct}%) → Policy Head 梯度受污染`, `⚠ Noisy Action/Event Labels (${noisePct}%) → Policy Head jitter`)}
                </text>
                <text x="12" y="35" fill="var(--ink-secondary)" fontSize="9.8" fontFamily="Inter, sans-serif">
                  {t('但綠色自監督路徑仍直接從真實下一幀學習道路幾何與物理動力學！', 'Yet green dynamics gradient still learns true road physics from uncorrupted x(t+1)!')}
                </text>
              </g>
            )}

            {/* Pipeline Nodes */}
            {NODES.map((node) => {
              const isSelected = node.id === selected;
              const isNoisyNode = contaminated && (node.id === 'action' || node.id === 'heads');
              return (
                <g
                  key={node.id}
                  onClick={() => setSelected(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx={10}
                    fill="var(--bg-surface)"
                    stroke={isNoisyNode ? 'var(--accent-crimson)' : isSelected ? 'var(--accent-primary)' : 'var(--border-medium)'}
                    strokeWidth={isSelected ? 2.6 : 1.3}
                  />
                  {/* Top color accent bar */}
                  <rect
                    x={node.x + 1}
                    y={node.y + 1}
                    width={node.w - 2}
                    height={6}
                    rx={4}
                    fill={isNoisyNode ? 'var(--accent-crimson)' : node.color}
                  />
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + 27}
                    textAnchor="middle"
                    fill="var(--ink-primary)"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="Inter, sans-serif"
                  >
                    {t(node.labelZh, node.labelEn)}
                  </text>
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + 43}
                    textAnchor="middle"
                    fill="var(--ink-muted)"
                    fontSize="9.5"
                    fontFamily="Inter, sans-serif"
                  >
                    {t(node.subZh, node.subEn)}
                  </text>
                  {node.h >= 70 && (
                    <text
                      x={node.x + node.w / 2}
                      y={node.y + node.h - 12}
                      textAnchor="middle"
                      fill={isNoisyNode ? 'var(--accent-crimson)' : 'var(--accent-primary)'}
                      fontSize="9"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.latency}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Lower Split: Selected Node Inspector + Label Contamination Impact Comparison */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '16px',
            marginTop: '18px',
          }}
        >
          {/* Node Details Card */}
          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: '16px 18px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <span className="mono-badge primary">
                <Sparkles size={12} />
                {t(activeNode.labelZh, activeNode.labelEn)}
              </span>
              <span className="mono-badge muted">{activeNode.tensor}</span>
            </div>

            <div style={{ fontSize: '0.88rem', color: 'var(--ink-primary)', lineHeight: 1.62, marginBottom: '10px' }}>
              <strong>{t('模組職責：', 'Module Role: ')}</strong>
              {t(activeNode.roleZh, activeNode.roleEn)}
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)', lineHeight: 1.58, marginBottom: '12px' }}>
              <strong>{t('設計理由：', 'Why This Design: ')}</strong>
              {t(activeNode.whyZh, activeNode.whyEn)}
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: contaminated ? 'var(--accent-crimson-soft)' : 'var(--accent-emerald-soft)',
                borderLeft: `3px solid ${contaminated ? 'var(--accent-crimson)' : 'var(--accent-emerald)'}`,
                fontSize: '0.82rem',
                lineHeight: 1.52,
                color: 'var(--ink-primary)',
              }}
            >
              <strong>{t('污染標籤影響分析：', 'Contamination Analysis: ')}</strong>
              {t(activeNode.contaminationNoteZh, activeNode.contaminationNoteEn)}
            </div>
          </div>

          {/* Contamination Diagnostic Panel */}
          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                  {t('為什麼「有污染標籤」表現卻依然大幅進步？', 'Why Performance Still Jumped Despite Label Contamination')}
                </span>
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                  <span style={{ color: 'var(--ink-secondary)' }}>
                    {t('模擬動作標籤污染比例 (串流延遲 / 自動標註誤差)', 'Simulated Action Label Noise Rate')}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-crimson)' }}>
                    {contaminated ? `${noisePct}%` : '0% (Ideal)'}
                  </span>
                </div>
                <input
                  type="range"
                  className="distill-slider"
                  min={5}
                  max={40}
                  step={1}
                  value={noisePct}
                  onChange={(e) => {
                    setNoisePct(Number(e.target.value));
                    if (!contaminated) setContaminated(true);
                  }}
                />
              </div>

              {/* Comparative Robustness Bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                    <span>{t('純 Behavioral Cloning (只看動作標籤)', 'Pure BC (Action Labels Only)')}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-crimson)' }}>
                      {contaminated ? `${pureBcScore}%` : '74%'} {t('穩定度', 'stability')}
                    </span>
                  </div>
                  <div style={{ height: 10, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${contaminated ? pureBcScore : 74}%`,
                        height: '100%',
                        background: 'var(--accent-crimson)',
                        transition: 'width 0.25s ease',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                    <span>{t('World Model 聯合訓練 (乾淨潛在動態正則化)', 'World Model Joint Loss (Clean Latent Dynamics)')}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                      {contaminated ? `${wmScore}%` : '86%'} {t('穩定度', 'stability')}
                    </span>
                  </div>
                  <div style={{ height: 10, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${contaminated ? wmScore : 86}%`,
                        height: '100%',
                        background: 'var(--accent-emerald)',
                        transition: 'width 0.25s ease',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '10px 12px',
                background: 'var(--bg-surface)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-hairline)',
                fontSize: '0.8rem',
                color: 'var(--ink-secondary)',
                lineHeight: 1.52,
              }}
            >
              <LatexEquation
                latex="\mathcal{L}_{\text{total}} = \underbrace{\|\hat{z}_{t+1} - \mathrm{sg}(z_{t+1})\|_2^2}_{\text{Zero Label Noise (PS5 Physics)}} + \lambda_{\text{act}}\mathcal{L}_{\text{action}} + \lambda_{\text{risk}}\mathcal{L}_{\text{risk}}"
                displayMode={false}
              />
              <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                <ArrowRight size={13} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                <span>
                  {t(
                    '結論：污染標籤限制了天花板（促使我們在 Stage 3–4 全面重做清理與 Objective），但自監督潛在空間仍讓 V2.2 實現決定性突破。',
                    'Takeaway: Label noise capped ceiling precision (motivating Stage 3–4 data hygiene), yet self-supervised latent dynamics still delivered V2.2’s leap.'
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Phase 9: Interactive 4-Case Real Contamination Inspector (RT-01..RT-04) */}
        <div
          data-testid="contamination-cases-inspector"
          style={{
            marginTop: 18,
            padding: '14px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'color-mix(in srgb, var(--accent-crimson) 4%, var(--bg-elevated))',
            border: '1.5px solid var(--accent-crimson-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <span className="mono-badge crimson" style={{ fontSize: '0.65rem', marginBottom: 4 }}>
                <ShieldAlert size={11} /> {t('紅隊法醫實證 · 4 大真實資料污染案卷 (RT-01 ~ RT-04)', 'RED-TEAM FORENSICS · 4 REAL LABEL CONTAMINATION CASES (RT-01..RT-04)')}
              </span>
              <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--ink-primary)' }}>
                {t('點擊下方 4 件真實踩坑證物，看毒化症狀與 USD 0 法證清洗成效！', 'Inspect all 4 real contamination cases caught by Red-Team forensics & their USD 0 fix impact!')}
              </div>
            </div>
            <div className="pill-tabs">
              {rtCases.map((rc, i) => (
                <button
                  key={rc.id}
                  type="button"
                  data-testid={`rt-case-tab-${i}`}
                  className={`pill-tab ${i === rtIdx ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.73rem', fontFamily: 'var(--font-mono)' }}
                  onClick={() => {
                    setRtIdx(i);
                    setContaminated(true);
                  }}
                >
                  {rc.code}
                </button>
              ))}
            </div>
          </div>

          <div className="six-wall-grid">
            <div style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-medium)', background: '#090d14' }}>
              <img
                src={resolveContamImg(activeRt.imagePath)}
                alt={lang === 'zh' ? activeRt.titleZh : activeRt.titleEn}
                style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                <span className="mono-badge crimson" style={{ marginRight: 7 }}>{activeRt.code}</span>
                {lang === 'zh' ? activeRt.titleZh : activeRt.titleEn}
              </div>
              <div style={{ fontSize: '0.81rem', color: 'var(--ink-secondary)', lineHeight: 1.54 }}>
                <strong style={{ color: 'var(--accent-crimson)' }}>{t('污染症狀：', 'Poisoned Symptom: ')}</strong>
                {lang === 'zh' ? activeRt.symptomZh : activeRt.symptomEn}
              </div>
              <div style={{ padding: '8px 11px', borderRadius: 6, background: 'var(--accent-emerald-soft)', borderLeft: '3px solid var(--accent-emerald)', fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-primary)' }}>
                <strong style={{ color: 'var(--accent-emerald)' }}>{t('法證修復實測：', 'Forensic Fix Impact: ')}</strong>
                {lang === 'zh' ? activeRt.fixMetricZh : activeRt.fixMetricEn}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="widget-footer">
        <span>{t('提示：點擊上方 7 個管線方塊切換模組詳情', 'Tip: Click any of the 7 pipeline blocks above to inspect tensor shapes & rationale')}</span>
        <span>{t('示意穩定度曲線用於直覺解釋聯合損失的抗噪機制；實際實測數據見互動實驗 4', 'Illustrative robustness bars explain joint-loss denoising; verified benchmarks are in Lab 4')}</span>
      </div>
    </div>
  );
};
