import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Layers,
  Scissors,
  Snowflake,
  Zap,
  Brain,
  ArrowRight,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../utils/i18n';

function resolveImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

interface Props {
  spec: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

const FALLBACK_STAGES = [
  {
    id: 'stage1a',
    title_zh: 'Stage 1-A · 視覺多教師蒸餾',
    title_en: 'Stage 1-A · Vision Multi-Teacher Distillation',
    subtitle_zh: '用 13.42 GiB 離線冷快取把 335M 深度 + 語意 + 重建壓進 5.315M ConvNeXt-Femto',
    subtitle_en: 'Distill 335M depth + SemSeg + RGB recon from 13.42 GiB cold cache into 5.315M ConvNeXt-Femto',
    durationAndCost_zh: '12 Epochs · ~2.1 小時 (GCP L4 · USD 2.2)',
    durationAndCost_en: '12 Epochs · ~2.1 hrs (GCP L4 · USD 2.2)',
    optimizerAndSchedule_zh: 'AdamW (lr=3e-4, wd=1e-2) + Cosine Annealing + Saturated Log-PSNR',
    optimizerAndSchedule_en: 'AdamW (lr=3e-4, wd=1e-2) + Cosine Annealing + Saturated Log-PSNR',
    batchAndSampler_zh: 'Batch 32 · 97K PS5 + 28.4K ADE20K (含青色水體類別)',
    batchAndSampler_en: 'Batch 32 · 97K PS5 + 28.4K ADE20K (incl. cyan Water class)',
    inputs: [
      { name: 'PS5 Frame x_t', shape: '[B, 3, 288, 512]', exampleValue_zh: '0%-HUD 原生畫面（剔除選單與燒字幀）', exampleValue_en: 'Clean 0%-HUD frame (menus & HUD burned frames masked)', sampleImagePath: 'media_fallback/compare/s1_day_origin.jpg' },
      { name: '4-Teacher Cold Cache', shape: '13.42 GiB FP16', exampleValue_zh: '❄️ 離線預算一次：335M 深度 + SegFormer + YOLO11n + MobileCLIP', exampleValue_en: '❄️ Computed once offline: 335M Depth + SegFormer + YOLO + CLIP', sampleImagePath: 'media_fallback/compare/s2_blvd_teacher_depth.jpg' },
    ],
    backboneBlocks: [
      { id: 'convnext', name: 'ConvNeXt-Femto (ImageNet Pretrained)', params: '5.315M', status: 'trainable', keptAtInference: true, role_zh: '產出共享空間潛碼 z_wm [1,64,18,32] 與感知特徵 f8', role_en: 'Emits shared bounded latent z_wm [1,64,18,32] & f8' },
    ],
    heads: [
      { id: 'h_rgb', name_zh: 'RGB 像素重建解碼器 (3.58M)', name_en: 'RGB Pixel Decoder (3.58M)', params: '3.58M', lossFormula: 'Sat-LogPSNR + L1', lossWeight: '1.0', whatItDoes_zh: '強迫 z_wm 保留車道標線、車窗反光與幾何細節 (51.6 dB)。', whatItDoes_en: 'Forces z_wm to preserve road lines & vehicle edges (51.6 dB).', exampleOutput_zh: '51.60 dB (w/ skip) · 33.59 dB (no-skip)', exampleOutput_en: '51.60 dB (w/ skip) · 33.59 dB (no-skip)', sampleImagePath: 'media_fallback/compare/s1_day_v22_distilled.jpg', keptAtInference: false, afterStrippedWhatModelLearned_zh: '拔除 3.58M 解碼器後，ConvNeXt-Femto 權重已永久內化細緻紋理與邊緣分辨力，即使不重畫畫面也能精準切出車輛與道路！', afterStrippedWhatModelLearned_en: 'After stripping the 3.58M decoder, ConvNeXt-Femto permanently retains fine road & vehicle boundary sharpness inside z_wm!' },
      { id: 'h_depth', name_zh: '5-Scale DPT 深度蒸餾頭 (335M 師)', name_en: '5-Scale DPT Depth Head (335M Teacher)', params: '0.42M (+335M offline)', lossFormula: 'SILog + GradMatch', lossWeight: '2.0', whatItDoes_zh: '63× 壓縮 DepthAnythingV2-Large 3D 距離感 (82.68% δ<1.25)。', whatItDoes_en: 'Compresses 335M DepthAnythingV2-Large 63x (82.68% δ<1.25).', exampleOutput_zh: 'depth_cue[6] 近中遠淨空 + 82.68% δ<1.25', exampleOutput_en: 'depth_cue[6] clearance + 82.68% δ<1.25', sampleImagePath: 'media_fallback/compare/s2_blvd_student_depth.jpg', keptAtInference: false, afterStrippedWhatModelLearned_zh: '335M 大老師與全解析 DPT 頭拔除後，僅留 6 維精簡 depth_cue[6] 探頭，卻繼承了夜間暗樹幹與橫切白車的 3D 空間距離感！', afterStrippedWhatModelLearned_en: 'Stripping the 335M teacher & full-res DPT leaves compact depth_cue[6] with full 3D obstacle distance awareness even at night!' },
      { id: 'h_semseg', name_zh: '8 類語意分割 + 精簡走廊探頭', name_en: '8-Class SemSeg + Corridor Probe', params: '0.14M', lossFormula: 'Focal + Dice (8-cls)', lossWeight: '1.5', whatItDoes_zh: '區分路面、車輛、行人與青色水體 (75.5% mIoU)。', whatItDoes_en: 'Separates drivable road, cars, peds & cyan Water (75.5% mIoU).', exampleOutput_zh: 'corridorRoad9 + 水域偵測 + 75.5% mIoU', exampleOutput_en: 'corridorRoad9 + water detection + 75.5% mIoU', sampleImagePath: 'media_fallback/compare/s1_day_v22_semseg.jpg', keptAtInference: true, afterStrippedWhatModelLearned_zh: '精簡走廊與語意探頭常駐於 3.18–3.61 ms ANE 單次前向，直接餵給 Skill FSM 做置中與避水！', afterStrippedWhatModelLearned_en: 'Compact corridor & semantic probes stay live inside the 3.18–3.61 ms ANE pass to guide lane centering & water avoidance!' },
    ],
    coldDataOutputs: ['Frozen z_wm [N, 64, 18, 32] + depth_cue[6] Cache'],
  },
  {
    id: 'stage1b',
    title_zh: 'Stage 1-B · 凍結主幹狀態探頭微調',
    title_en: 'Stage 1-B · Frozen-Backbone State Probes',
    subtitle_zh: '凍結 5.315M 視覺主幹，專訓 state13 場景狀態分類 (步行/開車/選單/落水)',
    subtitle_en: 'Freeze 5.315M vision backbone; train compact state13 context probes (on-foot/drive/menu/water)',
    durationAndCost_zh: '8 Epochs · ~14 分鐘 (重用冷特徵 · USD 0.15)',
    durationAndCost_en: '8 Epochs · ~14 min (Reuses cold features · USD 0.15)',
    optimizerAndSchedule_zh: 'AdamW (lr=1e-3) + Class-Balanced Weighted BCE',
    optimizerAndSchedule_en: 'AdamW (lr=1e-3) + Class-Balanced Weighted BCE',
    batchAndSampler_zh: 'Batch 128 · 125K 清洗資料 (RT-01 清洗後 on_foot F1 +28.2%)',
    batchAndSampler_en: 'Batch 128 · 125K cleaned pool (on_foot F1 +28.2% post RT-01 purge)',
    inputs: [
      { name: 'Frozen z_wm Feature Cache', shape: '[B, 64, 18, 32]', exampleValue_zh: '❄️ 直接讀取 Stage 1-A 凍結快取，免重跑 ConvNeXt！', exampleValue_en: '❄️ Reads Stage 1-A frozen cache directly — zero ConvNeXt recompute!' },
    ],
    backboneBlocks: [
      { id: 'convnext_f', name: 'ConvNeXt-Femto Backbone', params: '5.315M', status: 'frozen', keptAtInference: true, role_zh: '完全凍結鎖住 3D 幾何不退化', role_en: 'Frozen to preserve distilled 3D geometry intact' },
    ],
    heads: [
      { id: 'h_state13', name_zh: 'state13 場景狀態分類探頭', name_en: 'state13 Context State Probe', params: '0.14M', lossFormula: 'Balanced BCE', lossWeight: '1.0', whatItDoes_zh: '即時判斷是否在車內、步行、開選單、遇警或落水。', whatItDoes_en: 'Detects in-vehicle, on-foot, menu, wanted, and water states live.', exampleOutput_zh: 'on_foot F1 +28.16% · 0.08 ms 內輸出', exampleOutput_en: 'on_foot F1 +28.16% · <0.1 ms runtime', keptAtInference: true, afterStrippedWhatModelLearned_zh: '常駐 ANE 輸出至 ctx.obs，作為 Skill FSM 狀態切換依據。', afterStrippedWhatModelLearned_en: 'Kept live on ANE feeding ctx.obs for Skill FSM transitions.' },
    ],
    coldDataOutputs: ['Frozen VisionV3_Deploy.mlpackage + Cached Latents'],
  },
  {
    id: 'stage2',
    title_zh: 'Stage 2 · RoPE 世界模型 + 動作與自信度',
    title_en: 'Stage 2 · RoPE World Model + Action & Confidence',
    subtitle_zh: '在凍結 z_wm 潛空間訓練 3 層連續時間 RoPE Transformer + 32-Slot EgoMem',
    subtitle_en: 'Train 3-layer Continuous-Time RoPE Transformer + 32-Slot EgoMem over frozen z_wm latents',
    durationAndCost_zh: '10 Epochs · ~28 分鐘 (重用冷快取 · USD 0.45)',
    durationAndCost_en: '10 Epochs · ~28 min (Reuses cold cache · USD 0.45)',
    optimizerAndSchedule_zh: 'AdamW (lr=4e-4) + Cosine + 3-Layer Temp Calibration',
    optimizerAndSchedule_en: 'AdamW (lr=4e-4) + Cosine + 3-Layer Temp Calibration',
    batchAndSampler_zh: 'Batch 64 · 8 幀滑動視窗 (dt_seq 真實單調時鐘)',
    batchAndSampler_en: 'Batch 64 · 8-frame causal window (true monotonicNs dt_seq)',
    inputs: [
      { name: 'z_seq + a_hist + dt_seq + CLIP-512', shape: '[1,8,64,18,32] + [1,8,16] + [512]', exampleValue_zh: '❄️ 全程吃冷快取 + 24 KB 靜態意圖表（0 ms 語言編碼）', exampleValue_en: '❄️ Feeds entirely on cold caches + 24 KB static CLIP-512 bank' },
    ],
    backboneBlocks: [
      { id: 'rope_wm', name: '3-Layer Continuous-Time RoPE WorldModel + 32-Slot EgoMem', params: '2.781M', status: 'trainable', keptAtInference: true, role_zh: '因果時間注意力 + 32 槽空間方位記憶 (5.29° 誤差)', role_en: 'Causal temporal attention + 32-slot spatial memory (5.29° err)' },
    ],
    heads: [
      { id: 'h_act', name_zh: '極座標動作頭 + 3 層校準自信度', name_en: 'Polar Action + 3-Layer Calibrated Conf', params: '0.18M', lossFormula: '2.5·PolarAct + 4.0·TriSuppress + TempNLL', lossWeight: '2.5 / 4.0', whatItDoes_zh: '輸出連續 6 軸控制、不確定度降速閘門 (r=-0.33) 與 0.0% TriLeak。', whatItDoes_en: 'Outputs 6-axis action, calibrated conf gate & 0.0% TriLeak.', exampleOutput_zh: 'ep=48 LX -29.8% · R2 -42.8% · TriLeak 0.0%', exampleOutput_en: 'ep=48 LX -29.8% · R2 -42.8% · TriLeak 0.0%', keptAtInference: true, afterStrippedWhatModelLearned_zh: '部署期常駐 M4 Pure-ANE (1.24–1.84 ms)，與 Skill FSM 協同運作。', afterStrippedWhatModelLearned_en: 'Kept live on M4 Pure-ANE (1.24–1.84 ms) alongside Skill FSM.' },
      { id: 'h_clip_enc', name_zh: 'MobileCLIP-S1 Image/Text Encoder', name_en: 'MobileCLIP-S1 Image/Text Encoder', params: '63M offline', lossFormula: 'Cosine Intent Alignment', lossWeight: '0.5', whatItDoes_zh: '離線對齊 12 種高層任務意圖嵌入空間。', whatItDoes_en: 'Aligns 12 high-level mission intent embeddings offline.', exampleOutput_zh: '24 KB 靜態查表 intent_bank_clip512.json', exampleOutput_en: '24 KB static lookup bank intent_bank_clip512.json', keptAtInference: false, afterStrippedWhatModelLearned_zh: '永久拔除 63M 語言模型後，世界模型 FiLM 調變層已完整學會對 12 個靜態 512 維向量即時切換目標行為！', afterStrippedWhatModelLearned_en: 'Stripping the 63M CLIP encoder leaves FiLM layers natively conditioned on the 24 KB static 12×512 bank (<0.01 ms)!' },
    ],
    coldDataOutputs: ['Static 24 KB CLIP-512 Bank + Base WorldModel Checkpoint'],
  },
  {
    id: 'stage3',
    title_zh: 'Stage 3 · V3.3 多視距光流扭曲 + 11D 純物理風險',
    title_en: 'Stage 3 · V3.3 Multi-Horizon Flow-Warp + 11D PhysRisk',
    subtitle_zh: '顯式 F.grid_sample (+1/+5/+10f) 破解模糊悖論 + 切斷動作捷徑之 11D 外生風險頭',
    subtitle_en: 'Explicit F.grid_sample (+1/+5/+10f) beats MSE blur + 11D Exogenous PhysRisk (∂risk/∂action ≡ 0)',
    durationAndCost_zh: '12 Epochs · ~35 分鐘 (重用冷快取 · USD 0.60)',
    durationAndCost_en: '12 Epochs · ~35 min (Reuses cold cache · USD 0.60)',
    optimizerAndSchedule_zh: 'AdamW + Zero-MSE @ +10f + SoftBCE(PhysRisk)',
    optimizerAndSchedule_en: 'AdamW + Zero-MSE @ +10f + SoftBCE(PhysRisk)',
    batchAndSampler_zh: 'Batch 48 · 125K 清洗資料 + 132 撞擊錨點 TTC',
    batchAndSampler_en: 'Batch 48 · 125K clean pool + 132 verified TTC impact anchors',
    inputs: [
      { name: 'Cold DIS Flow (+1/+5/+10f) & TTC', shape: '125K Precomputed', exampleValue_zh: '❄️ 離線 CPU 算一次，免重算 2.5 小時 OpenCV 光流！', exampleValue_en: '❄️ Precomputed once on CPU — saves 2.5 CPU hrs every run!', sampleImagePath: 'media_fallback/compare/s4_fw_gt_target.jpg' },
    ],
    backboneBlocks: [
      { id: 'rope_v33', name: 'RoPE WorldModel + 576-Cell z_vel Spatial Flow Core', params: '2.781M', status: 'trainable', keptAtInference: true, role_zh: '同時輸出 +1f 光流、神經車速計 (r=0.967) 與 11D 純物理風險', role_en: 'Outputs +1f flow, neural egoSpeed (r=0.967) & 11D PhysRisk' },
    ],
    heads: [
      { id: 'h_flow1', name_zh: '+1f 顯式光流扭曲頭 (部署常駐)', name_en: '+1f Flow-Warp Head (Deployed)', params: '0.09M', lossFormula: '24·Flow1f + 3.0·Warp1f', lossWeight: '24.0', whatItDoes_zh: '鎖定近距車尾燈與路面光流膨脹 (Loom C)，SSIM 0.759。', whatItDoes_en: 'Locks near taillights & looming flow divergence (SSIM 0.759).', exampleOutput_zh: 'SSIM 0.759 · EPE 0.94 px', exampleOutput_en: 'SSIM 0.759 · EPE 0.94 px', sampleImagePath: 'media_fallback/compare/s4_fw_horizon1.jpg', keptAtInference: true, afterStrippedWhatModelLearned_zh: '部署期保留 +1f 光流頭直接輸出 flow_div[3] 餵給 11D PhysRisk 做 0.3s 提前避障！', afterStrippedWhatModelLearned_en: 'Kept live on ANE supplying flow_div[3] looming directly to 11D PhysRisk!' },
      { id: 'h_flow510', name_zh: '+5f / +10f 長視距訓練頭 (推論拔除)', name_en: '+5f / +10f Multi-Horizon Train Heads (Stripped)', params: '0.18M train-only', lossFormula: '16·Flow5f + 10·Flow10f + 0.0·MSE10f', lossWeight: '16.0 / 10.0', whatItDoes_zh: '強迫 RoPE 骨幹預見 0.36s–0.69s 遠景過彎與逼近趨勢。', whatItDoes_en: 'Forces RoPE core to anticipate 0.36s–0.69s turns & closing speed.', exampleOutput_zh: '+5f SSIM 0.563 · +10f SSIM 0.490 (全勝 Copy-Last)', exampleOutput_en: '+5f SSIM 0.563 · +10f SSIM 0.490 (Beats Copy-Last)', sampleImagePath: 'media_fallback/compare/s4_fw_horizon10.jpg', keptAtInference: false, afterStrippedWhatModelLearned_zh: '雖然實機 20Hz 閉環拔掉了 +5f/+10f 展開頭（省下 0 ms），但長視距梯度已經把「預測彎道與煞車慣性」刻進共享 RoPE 時序權重裡！', afterStrippedWhatModelLearned_en: 'Stripping +5f/+10f rollout heads costs 0 ms at deploy, yet their training gradients permanently baked medium-range velocity anticipation into the shared RoPE core!' },
      { id: 'h_physrisk', name_zh: '11D 外生純物理風險 MLP (1.9K 參數)', name_en: '11D Exogenous PhysRisk MLP (1.9K params)', params: '0.002M', lossFormula: '1.5·SoftBCE (∂risk/∂act ≡ 0)', lossWeight: '1.5', whatItDoes_zh: '僅看 depth_cue[6] + egoSpeed[2] + flow_div[3]，零油門捷徑。', whatItDoes_en: 'Reads strictly depth_cue[6]+egoSpeed[2]+flow_div[3]; zero throttle leak.', exampleOutput_zh: 'ep=48 AUC_hard 0.7226 · ep=5016 0.9733', exampleOutput_en: 'ep=48 AUC_hard 0.7226 · ep=5016 0.9733', sampleImagePath: 'media_fallback/compare/s5_v33_tbone_detect.jpg', keptAtInference: true, afterStrippedWhatModelLearned_zh: '僅 1.9K 參數常駐 ANE，提前 0.3 秒預警攔腰實撞！', afterStrippedWhatModelLearned_en: 'Tiny 1.9K MLP kept live on ANE, warning 0.3s ahead of T-bone impacts!' },
    ],
    coldDataOutputs: ['V3.3 CoreML Pure-ANE Bundle (16.8 MB · 4.75 ms live)'],
  },
];

const FALLBACK_COLD_CACHES = [
  {
    id: 'cc_4teacher',
    name_zh: '4 大視覺教師黃金快取 (13.42 GiB)',
    name_en: '4-Teacher Vision Golden Cache (13.42 GiB)',
    sizeLabel: '13.42 GiB',
    generator_zh: 'DepthAnythingV2-L (335M) + SegFormer + YOLO11n + MobileCLIP',
    generator_en: 'DepthAnythingV2-L (335M) + SegFormer + YOLO11n + MobileCLIP',
    reusedBy_zh: '所有 Vision Stage 1-A 實驗與消融',
    reusedBy_en: 'All Vision Stage 1-A runs & ablations',
    oneTimeCost_zh: '離線一次 ~5.2 L4 GPU 小時 (~USD 4.5)',
    oneTimeCost_en: 'One-time ~5.2 L4 GPU hrs (~USD 4.5)',
    hoursSavedPerRun: 5.2,
    usdSavedPerRun: 4.5,
    invalidationRule_zh: '只有新增新錄影幀或更換教師模型才需增量補算；改學生架構／Loss 權重 0 重算！',
    invalidationRule_en: 'Only append new recordings or teacher upgrades; student architecture/loss sweeps = 0 recompute!',
  },
  {
    id: 'cc_frozen_z',
    name_zh: '凍結視覺潛碼與深度快取 (z_wm + depth_cue)',
    name_en: 'Frozen Vision Latent & Depth Cache (z_wm)',
    sizeLabel: '6.8 GiB',
    generator_zh: '已收斂之 ConvNeXt-Femto 編碼器 (Stage 1-A)',
    generator_en: 'Converged ConvNeXt-Femto Encoder (Stage 1-A)',
    reusedBy_zh: 'Stage 1-B 與全部 V3.0/V3.1/V3.2/V3.3 世界模型實驗',
    reusedBy_en: 'Stage 1-B + all V3.0–V3.3 World Model experiments',
    oneTimeCost_zh: '一次前向掃描 ~18 分鐘',
    oneTimeCost_en: 'Single forward pass ~18 min',
    hoursSavedPerRun: 2.8,
    usdSavedPerRun: 2.4,
    invalidationRule_zh: '只要 Vision Encoder 凍結不動，所有世界模型掃參直接秒讀快取（35 分鐘完訓）！',
    invalidationRule_en: 'While Vision stays frozen, every WM ablation reads cache directly (35 min train)!',
  },
  {
    id: 'cc_dis_flow',
    name_zh: 'DIS 反向光流 (+1/+5/+10f) + TTC + 車速快取',
    name_en: 'DIS Optical Flow (+1/+5/+10f) + TTC + EgoSpeed',
    sizeLabel: '4.1 GiB',
    generator_zh: 'OpenCV DISOpticalFlow + 132 錨點 Steep Sigmoid (CPU)',
    generator_en: 'OpenCV DISOpticalFlow + 132-Anchor Steep Sigmoid (CPU)',
    reusedBy_zh: '所有 V3.2 / V3.3 / V4.0 動力學與物理風險訓練',
    reusedBy_en: 'All V3.2 / V3.3 / V4.0 dynamics & PhysRisk runs',
    oneTimeCost_zh: '本地 M4 CPU 離線算一次 ~2.5 小時 (USD 0)',
    oneTimeCost_en: 'Local M4 CPU one-time ~2.5 hrs (USD 0)',
    hoursSavedPerRun: 2.5,
    usdSavedPerRun: 1.5,
    invalidationRule_zh: '與模型無關之純物理真值！除非修正影片時間戳否則永久有效。',
    invalidationRule_en: 'Model-agnostic physical ground truth! Valid forever unless raw timestamps change.',
  },
  {
    id: 'cc_clip_bank',
    name_zh: '靜態 12 意圖 CLIP-512 向量表 (24 KB)',
    name_en: 'Static 12-Intent CLIP-512 Bank (24 KB)',
    sizeLabel: '24 KB',
    generator_zh: 'MobileCLIP-S1 Text Encoder (63M)',
    generator_en: 'MobileCLIP-S1 Text Encoder (63M)',
    reusedBy_zh: '全訓練與實機 CoreML Pure-ANE 零延遲部署',
    reusedBy_en: 'All training & live CoreML Pure-ANE deployment',
    oneTimeCost_zh: '一次文字編碼 < 2 秒',
    oneTimeCost_en: 'One-time text encoding < 2 sec',
    hoursSavedPerRun: 0.3,
    usdSavedPerRun: 0.2,
    invalidationRule_zh: '除非新增第 13 種任務指令，否則永久免載入 63M 語言模型！',
    invalidationRule_en: 'Never reload the 63M text encoder unless adding a 13th intent!',
  },
  {
    id: 'cc_v4_shards',
    name_zh: 'V4.0 0%-HUD 黃金與 K6-DPO 清洗分片 (3.97 GB)',
    name_en: 'V4.0 0%-HUD Gold & K6-DPO Shards (3.97 GB)',
    sizeLabel: '3.97 GB',
    generator_zh: '4-Tier 法醫清洗 + 12Hr Sprint 自動收割器',
    generator_en: '4-Tier Forensic Audit + 12Hr Sprint Harvester',
    reusedBy_zh: '所有 V4.0 Phase A/B 因果解耦與 DPO 訓練',
    reusedBy_en: 'All V4.0 Phase A/B causal flow & DPO runs',
    oneTimeCost_zh: '清洗與打包一次 ~1.2 小時 (USD 0)',
    oneTimeCost_en: 'One-time clean & pack ~1.2 hrs (USD 0)',
    hoursSavedPerRun: 1.2,
    usdSavedPerRun: 0.8,
    invalidationRule_zh: '新黃金片段採增量 Append 打包，舊分片永不重洗。',
    invalidationRule_en: 'New gold clips append incrementally—existing shards never re-clean.',
  },
];

const FALLBACK_OVERLAY_NODES = [
  { id: 'n_depth335', keptAtInference: false, name_zh: 'DepthAnythingV2-Large (335M 教師)', name_en: 'DepthAnythingV2-Large (335M Teacher)', cost: '0.00 ms (Stripped)', semanticResidue_zh: '雖然拔掉了笨重的 335M 大模型，但 63× 蒸餾已經把「暗夜棕櫚樹幹、橫切白車、近中遠 3D 斷層」的空間距離直覺永久寫進 5.3M ConvNeXt-Femto 的卷積核裡！', semanticResidue_en: 'Though the heavy 335M teacher is stripped, 63x distillation permanently baked 3D depth separation (dark night trunks, crossing cars, curb planes) into the 5.3M ConvNeXt-Femto weights!' },
  { id: 'n_segformer', keptAtInference: false, name_zh: 'SegFormer-B0/B2 (語意教師)', name_en: 'SegFormer-B0/B2 (SemSeg Teacher)', cost: '0.00 ms (Stripped)', semanticResidue_zh: '拔除離線語意教師後，編碼器已永久學會區分「可駛柏油路面 vs. 禁入青色港灣水體 vs. 目標載具」，直接驅動走廊置中與避水！', semanticResidue_en: 'After stripping the teacher, our encoder retains crisp separation of drivable road, cyan harbor water, and target vehicles inside its compact runtime probes!' },
  { id: 'n_yolo', keptAtInference: false, name_zh: 'YOLO11n (物件偵測教師)', name_en: 'YOLO11n (Object Teacher)', cost: '0.00 ms (Stripped)', semanticResidue_zh: '拔除獨立 YOLO 管線後，目標車輛與行人中心點注意力已被吸收進共享潛空間 z_wm，徹底省下獨立前處理與 Metal GPU 排隊！', semanticResidue_en: 'Stripping standalone YOLO removes redundant GPU passes while keeping vehicle/pedestrian center saliency baked right inside shared z_wm!' },
  { id: 'n_clip', keptAtInference: false, name_zh: 'MobileCLIP-S1 Encoder (63M)', name_en: 'MobileCLIP-S1 Encoder (63M)', cost: '0.00 ms (Stripped)', semanticResidue_zh: '拔除 63M 語言視覺編碼器後，世界模型 FiLM 調變層完整保留了對 12 種任務意圖的語意理解，實機改用 24 KB 靜態查表零延遲切換目標！', semanticResidue_en: 'Stripping the 63M CLIP encoder leaves FiLM conditioning intact via a 24 KB static lookup table—zero online language latency!' },
  { id: 'n_dis', keptAtInference: false, name_zh: 'OpenCV DISOpticalFlow (離線標記)', name_en: 'OpenCV DISOpticalFlow (Offline Labeler)', cost: '0.00 ms (Stripped)', semanticResidue_zh: '實機不跑笨重 CPU 光流計算；神經世界模型已經學會從 8 幀潛碼直接預測 +1f 光流膨脹與逼近率（EPE 0.94 px）！', semanticResidue_en: 'Zero CPU optical flow online; the neural world model predicts +1f flow & looming directly from 8-frame latents at 0.94 px EPE!' },
  { id: 'n_rgbdec', keptAtInference: false, name_zh: 'SharedLatentDecoderV3 (3.58M RGB 解碼)', name_en: 'SharedLatentDecoderV3 (3.58M RGB Decoder)', cost: '0.00 ms (Stripped)', semanticResidue_zh: '實車控制從來不需要「把圖重畫出來」；拔除 3.58M 像素解碼頭瞬間省下 40%+ 運算量，卻把 33.59–51.6 dB 的超高細節表徵鎖死在 z_wm 裡！', semanticResidue_en: 'Live driving never needs pixels redrawn; stripping the 3.58M decoder slashes latency while keeping 33.59–51.6 dB geometric fidelity locked inside z_wm!' },
  { id: 'n_matryoshka', keptAtInference: false, name_zh: '全解析輔助解碼與 Matryoshka 頭', name_en: 'Full-Res Aux Decoders & Matryoshka', cost: '0.00 ms (Stripped)', semanticResidue_zh: '拔除高解析度像素級輔助頭後，主幹特徵金字塔已塑造成由粗到細的多尺度層次，讓微小 6 維 depth_cue 探頭即可精準讀出障礙！', semanticResidue_en: 'Removing full-res auxiliary decoders leaves a sharp coarse-to-fine feature pyramid readable by ultra-compact runtime probes!' },
  { id: 'n_mh510', keptAtInference: false, name_zh: '+5f / +10f 多步展開訓練支路', name_en: '+5f / +10f Multi-Horizon Train Heads', cost: '0.00 ms (Stripped)', semanticResidue_zh: '實機 20Hz 閉環只需跑 +1f 即可即時避障，但訓練期 +5f/+10f 反向傳播已經教會 RoPE 核心理解「車輛慣性、彎道弧度與 0.7 秒後的逼近趨勢」！', semanticResidue_en: 'Live 20Hz control only executes +1f, yet +5f/+10f training gradients permanently taught the RoPE core inertia, curvature, and 0.7s closing momentum!' },
  { id: 'k_vision', keptAtInference: true, name_zh: 'VisionV3 ConvNeXt-Femto + 精簡探頭', name_en: 'VisionV3 ConvNeXt-Femto + Compact Probes', cost: '3.18–3.61 ms ANE', semanticResidue_zh: '實機常駐 Pure-ANE：一次前向吐出 z_wm、depth_cue[6]、corridorRoad9、state13。', semanticResidue_en: 'Live on Pure-ANE: single pass outputs z_wm, depth_cue[6], corridorRoad9, state13.' },
  { id: 'k_wm', keptAtInference: true, name_zh: 'RoPE WorldModel + 32-Slot EgoMem', name_en: 'RoPE WorldModel + 32-Slot EgoMem', cost: '1.24–1.84 ms ANE', semanticResidue_zh: '實機常駐 Pure-ANE：因果時序動力學 + 畫面外目標車方位記憶 (5.29°)。', semanticResidue_en: 'Live on Pure-ANE: causal dynamics + out-of-frame target memory (5.29°).' },
  { id: 'k_phys', keptAtInference: true, name_zh: '+1f 光流 / 11D PhysRisk / 校準自信度', name_en: '+1f Flow / 11D PhysRisk / Calibrated Conf', cost: 'Included in 4.42–5.45 ms', semanticResidue_zh: '純物理外生碰撞警報 (0.3s 預警)、神經車速計 (r=0.967) 與不確定度降速閘門。', semanticResidue_en: 'Exogenous 0.3s collision alert, neural speedometer (r=0.967) & confidence gate.' },
  { id: 'k_clipbank', keptAtInference: true, name_zh: '靜態 12-Intent CLIP-512 查表 (24 KB)', name_en: 'Static 12-Intent CLIP-512 Lookup (24 KB)', cost: '< 0.01 ms', semanticResidue_zh: '零延遲切換尋車、巡航、逃警等 12 種任務目標。', semanticResidue_en: 'Zero-latency goal switching across 12 task intents.' },
  { id: 'k_fsm', keptAtInference: true, name_zh: 'Swift Slot-2 Skill FSM + Slot-1 Guard K6', name_en: 'Swift Slot-2 Skill FSM + Slot-1 Guard K6', cost: '< 0.4 ms CPU · 0% GPU', semanticResidue_zh: '17 項技能編排 + 60Hz 硬動作白名單護盾（TriLeak 0.0s）直出 DualSense！', semanticResidue_en: '17 skills + 60Hz hard K6 allow-list shield (0.0s TriLeak) -> DualSense!' },
];

export const TrainingRecipeAndInferenceAtlas: React.FC<Props> = ({
  spec,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [stageIdx, setStageIdx] = useState<number>(0);
  const [inferenceLowLight, setInferenceLowLight] = useState<boolean>(false);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string>('');
  const [selectedHeadIdx, setSelectedHeadIdx] = useState<number>(0);
  const [retrainRuns, setRetrainRuns] = useState<number>(5);

  const stages: any[] = useMemo(() => {
    const raw = spec?.stages;
    return Array.isArray(raw) && raw.length > 0 ? raw : FALLBACK_STAGES;
  }, [spec]);

  const coldCaches: any[] = useMemo(() => {
    const raw = spec?.coldDataCacheLedger;
    return Array.isArray(raw) && raw.length > 0 ? raw : FALLBACK_COLD_CACHES;
  }, [spec]);

  const overlayNodes: any[] = useMemo(() => {
    const raw = spec?.unifiedInferenceOverlayNodes;
    return Array.isArray(raw) && raw.length > 0 ? raw : FALLBACK_OVERLAY_NODES;
  }, [spec]);

  const activeStage = stages[Math.min(stageIdx, stages.length - 1)];
  const stageHeads: any[] = activeStage?.heads ?? [];
  const activeHead = stageHeads[Math.min(selectedHeadIdx, Math.max(0, stageHeads.length - 1))];

  const strippedNodes = overlayNodes.filter((n) => !n.keptAtInference);
  const keptNodes = overlayNodes.filter((n) => Boolean(n.keptAtInference));
  const activeOverlayNode =
    overlayNodes.find((n) => n.id === selectedOverlayId) ?? strippedNodes[0] ?? overlayNodes[0];

  // Cold Data Cache Time & USD Savings Calculator across N retrain runs (runs - 1 avoided regenerations!)
  const avoidedRuns = Math.max(0, retrainRuns - 1);
  const perRunHours = coldCaches.reduce(
    (acc, c) => acc + Number(c.savedHoursPerRetrain ?? c.hoursSavedPerRun ?? 1.5),
    0
  );
  const perRunUsd = coldCaches.reduce(
    (acc, c) => acc + Number(c.savedUsdPerRetrain ?? c.usdSavedPerRun ?? 1.2),
    0
  );
  const totalHoursSaved = (perRunHours * avoidedRuns).toFixed(1);
  const totalUsdSaved = (perRunUsd * avoidedRuns).toFixed(2);

  return (
    <div className="widget-frame" id="widget-training-recipe-atlas" data-testid="training-recipe-atlas">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>
              {t(
                '統一訓練配方 × 冷資料快取經濟學 × INFERENCE LOW-LIGHT 拔除語意圖譜',
                'UNIFIED TRAINING ATLAS · COLD DATA CACHE ECONOMICS & INFERENCE LOW-LIGHT SEMANTIC RESIDUE'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                'Stage 1-A → Stage 3 完整架構輸入輸出、冷資料快取省時表與推論拔除 Low-Light 視角',
                'Stage 1-A to Stage 3 Architecture I/O, Cold Data Cache Ledger & Inference Low-Light Overlay'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '切換 4 個訓練階段細看真實 Input/Output 範例與 Loss 配方；開啟右上角「⚡ Inference 推論視角」，親眼看 8 項重型訓練元件灰暗化拔除 (0.00 ms)，並點擊任一灰暗節點看模型究竟「留下了什麼語意能力」！',
                'Explore all 4 training stages with real I/O examples and Cold Data Cache savings — then flip Inference Low-Light Mode to dim all 8 stripped nodes (0.00 ms) and inspect the exact semantic knowledge baked into the surviving Pure-ANE weights!'
              )}
          </p>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* MASTER MODE SWITCHER BAR: 4 Stages + Glowing Inference Low-Light Toggle */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '10px 13px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="pill-tabs">
            {stages.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                data-testid={`atlas-stage-${st.id}`}
                className={`pill-tab ${!inferenceLowLight && stageIdx === idx ? 'active' : ''}`}
                onClick={() => {
                  setStageIdx(idx);
                  setSelectedHeadIdx(0);
                  setInferenceLowLight(false);
                }}
              >
                {lang === 'zh'
                  ? st.shortLabel_zh || st.title_zh.split('｜')[0].split(' · ')[0]
                  : st.shortLabel_en || st.title_en.split(' | ')[0].split(' · ')[0]}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="atlas-inference-lowlight-toggle"
            aria-pressed={inferenceLowLight}
            onClick={() => setInferenceLowLight((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '7px 14px',
              borderRadius: 999,
              fontWeight: 700,
              fontSize: '0.78rem',
              cursor: 'pointer',
              border: inferenceLowLight ? '2px solid var(--accent-emerald)' : '1.5px solid var(--accent-amber)',
              background: inferenceLowLight ? 'var(--accent-emerald)' : 'var(--accent-amber-soft)',
              color: inferenceLowLight ? '#ffffff' : 'var(--ink-primary)',
              boxShadow: inferenceLowLight ? '0 0 18px rgba(16,185,129,0.45)' : 'none',
              transition: 'all 180ms ease',
            }}
          >
            <Zap size={14} />
            {inferenceLowLight
              ? t('⚡ Inference 推論視角：已開啟（8 項拔除元件 Low-Light 灰暗化）', '⚡ Inference Low-Light Mode: ON (8 Stripped Dimmed)')
              : t('⚡ 開啟 Inference 推論視角（Low-Light 灰暗化拔除元件）', '⚡ Toggle Inference Low-Light View (Dim Stripped Nodes)')}
          </button>
        </div>

        {/* ============================================================
            VIEW A: INFERENCE LOW-LIGHT SEMANTIC RESIDUE OVERLAY (13 NODES!)
           ============================================================ */}
        {inferenceLowLight ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="atlas-inference-overlay">
            <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-emerald-soft)', border: '1px solid var(--accent-emerald-border)', fontSize: '0.83rem', color: 'var(--ink-primary)', lineHeight: 1.52 }}>
              <strong style={{ color: 'var(--accent-emerald)', marginRight: 6 }}>
                ⚡ {t('Inference 實機部署視角 (Apple M4 Pure-ANE · 4.42–5.45 ms · 0% Metal GPU)：', 'Live Inference View (Apple M4 Pure-ANE · 4.42–5.45 ms · 0% GPU):')}
              </strong>
              {t(
                '左側 8 項灰暗化元件已於 CoreML 匯出時完整拔除 (0.00 ms / 0 MB)！點擊任一灰暗卡片，看拿掉它之後模型到底「永久留下了什麼語意與物理直覺」！',
                'All 8 dimmed grayscale modules on the left are stripped at CoreML export (0.00 ms / 0 MB). Click ANY dimmed node to inspect the exact semantic & physical intuition baked permanently into the 5 glowing runtime modules!'
              )}
            </div>

            <div className="pipeline-two-col">
              {/* LEFT: 8 STRIPPED TRAINING-ONLY NODES IN LOW-LIGHT GRAYSCALE! */}
              <div style={{ padding: '13px 15px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1.5px dashed var(--border-medium)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Scissors size={14} />
                    {t(`推論拔除元件 (${strippedNodes.length} 項 · Low-Light 0.00 ms)`, `STRIPPED AT INFERENCE (${strippedNodes.length} · Low-Light 0.00 ms)`)}
                  </strong>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem', color: 'var(--ink-muted)' }}>
                    {t('點擊看殘留語意 ↓', 'Click for residue ↓')}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                  {strippedNodes.map((nd) => {
                    const isSel = activeOverlayNode?.id === nd.id;
                    return (
                      <button
                        key={nd.id}
                        type="button"
                        data-testid={`stripped-node-${nd.id}`}
                        data-stripped-lowlight="true"
                        onClick={() => setSelectedOverlayId(nd.id)}
                        style={{
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: 7,
                          border: isSel ? '2px dashed var(--accent-amber)' : '1.5px dashed var(--border-medium)',
                          background: 'var(--bg-surface)',
                          cursor: 'pointer',
                          opacity: isSel ? 0.48 : 0.34,
                          filter: 'grayscale(1)',
                          transition: 'opacity 160ms ease, border-color 160ms ease',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <span className="mono-badge muted" style={{ fontSize: '0.6rem' }}>
                            ✂️ {t('推論拔除 · 0.00 ms', 'STRIPPED · 0.00 ms')}
                          </span>
                        </div>
                        <strong style={{ fontSize: '0.79rem', color: 'var(--ink-primary)', lineHeight: 1.32 }}>
                          {lang === 'zh' ? nd.name_zh : nd.name_en}
                        </strong>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: 5 DEPLOYED GLOWING PURE-ANE MODULES */}
              <div style={{ padding: '13px 15px', borderRadius: 'var(--radius-md)', background: 'var(--accent-emerald-soft)', border: '1.5px solid var(--accent-emerald)', boxShadow: '0 0 22px rgba(16,185,129,0.14)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <strong style={{ fontSize: '0.88rem', color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={15} />
                    {t(`實機常駐 Pure-ANE (${keptNodes.length} 項 · 16.8 MB · 4.42–5.45 ms)`, `LIVE PURE-ANE (${keptNodes.length} · 16.8 MB · 4.42–5.45 ms)`)}
                  </strong>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {keptNodes.map((nd) => {
                    const isSel = activeOverlayNode?.id === nd.id;
                    return (
                      <button
                        key={nd.id}
                        type="button"
                        onClick={() => setSelectedOverlayId(nd.id)}
                        style={{
                          textAlign: 'left',
                          padding: '10px 12px',
                          borderRadius: 7,
                          border: isSel ? '2px solid var(--accent-emerald)' : '1.5px solid var(--accent-emerald-border)',
                          background: 'var(--bg-surface)',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <strong style={{ fontSize: '0.82rem', color: 'var(--ink-primary)' }}>
                          ✅ {lang === 'zh' ? nd.name_zh : nd.name_en}
                        </strong>
                        <span className="mono-badge emerald" style={{ fontSize: '0.64rem' }}>
                          {nd.cost ||
                            (typeof nd.deployLatencyMs === 'number'
                              ? nd.deployLatencyMs > 0
                                ? `${nd.deployLatencyMs.toFixed(2)} ms`
                                : 'Bundled 0ms'
                              : 'Pure-ANE')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RESIDUAL SEMANTIC KNOWLEDGE INSPECTOR */}
            {activeOverlayNode && (
              <div
                data-testid="atlas-semantic-residue-card"
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: activeOverlayNode.keptAtInference ? 'var(--accent-emerald-soft)' : 'var(--accent-amber-soft)',
                  border: `1.5px solid ${activeOverlayNode.keptAtInference ? 'var(--accent-emerald-border)' : 'var(--accent-amber-border)'}`,
                  borderLeft: `4px solid ${activeOverlayNode.keptAtInference ? 'var(--accent-emerald)' : 'var(--accent-amber)'}`,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: '0.94rem', color: 'var(--ink-primary)' }}>
                    <Brain size={16} style={{ color: activeOverlayNode.keptAtInference ? 'var(--accent-emerald)' : 'var(--accent-amber)' }} />
                    <span>
                      {activeOverlayNode.keptAtInference
                        ? t(`常駐實機核心：${activeOverlayNode.name_zh}`, `Live Runtime Core: ${activeOverlayNode.name_en}`)
                        : t(`🧠 拿掉「${activeOverlayNode.name_zh}」後，模型留下了什麼語意？`, `🧠 After Stripping "${activeOverlayNode.name_en}", What Semantic Capability Remains?`)}
                    </span>
                  </div>
                  <span className={`mono-badge ${activeOverlayNode.keptAtInference ? 'emerald' : 'amber'}`}>
                    {activeOverlayNode.keptAtInference ? activeOverlayNode.cost || 'Pure-ANE' : '0.00 ms Deploy · Knowledge Baked In'}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.58, color: 'var(--ink-primary)' }}>
                  {lang === 'zh'
                    ? activeOverlayNode.semanticResidue_zh || activeOverlayNode.afterStrippedWhatModelLearned_zh
                    : activeOverlayNode.semanticResidue_en || activeOverlayNode.afterStrippedWhatModelLearned_en}
                </p>
                {(activeOverlayNode.survivingRecipient_zh || activeOverlayNode.survivingRecipient_en) && (
                  <div style={{ marginTop: 6, fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                    → {t('承接之實機模組：', 'Surviving Runtime Carrier: ')}
                    {lang === 'zh' ? activeOverlayNode.survivingRecipient_zh : activeOverlayNode.survivingRecipient_en}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ============================================================
             VIEW B: PER-STAGE TRAINING RECIPE + REAL I/O EXAMPLES
             ============================================================ */
          activeStage && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="atlas-stage-detail">
              {/* Stage Header & Hyperparameters Bar */}
              <div style={{ padding: '12px 15px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem', margin: 0, color: 'var(--ink-primary)' }}>
                      {lang === 'zh' ? activeStage.title_zh : activeStage.title_en}
                    </h4>
                    <div style={{ fontSize: '0.81rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                      {lang === 'zh' ? activeStage.subtitle_zh : activeStage.subtitle_en}
                    </div>
                  </div>
                  <span className="mono-badge primary">
                    <Clock size={11} /> {lang === 'zh' ? activeStage.durationAndCost_zh : activeStage.durationAndCost_en}
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-secondary)' }}>
                  <span className="mono-badge muted">{lang === 'zh' ? activeStage.optimizerAndSchedule_zh : activeStage.optimizerAndSchedule_en}</span>
                  <span className="mono-badge muted">{lang === 'zh' ? activeStage.batchAndSampler_zh : activeStage.batchAndSampler_en}</span>
                </div>
              </div>

              {/* Architecture Flow: Inputs -> Backbone -> Clickable Multi-Heads */}
              <div className="atlas-flow-grid">
                {/* Col 1: Concrete Inputs */}
                <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-primary-border)', display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <span className="mono-badge primary" style={{ alignSelf: 'flex-start', fontSize: '0.64rem' }}>
                    1 · {t('輸入張量與真實範例 (INPUTS)', 'CONCRETE INPUTS')}
                  </span>
                  {(activeStage.inputs ?? []).map((inp: any, i: number) => (
                    <div key={i} style={{ padding: '8px 9px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.79rem', color: 'var(--ink-primary)' }}>{inp.name}</strong>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--accent-primary)' }}>{inp.shape}</span>
                      </div>
                      {inp.sampleImagePath && (
                        <img src={resolveImg(inp.sampleImagePath)} alt={inp.name} loading="lazy" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 4 }} />
                      )}
                      <div style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)', lineHeight: 1.42 }}>
                        {lang === 'zh' ? inp.exampleValue_zh : inp.exampleValue_en}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Col 2: Backbone / Trainable vs Frozen */}
                <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-violet-border)', display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <span className="mono-badge violet" style={{ alignSelf: 'flex-start', fontSize: '0.64rem' }}>
                    2 · {t('骨幹結構 (BACKBONE)', 'BACKBONE')}
                  </span>
                  {(activeStage.backboneBlocks ?? []).map((bk: any) => (
                    <div key={bk.id} style={{ padding: '10px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                        <span className={`mono-badge ${bk.status === 'frozen' ? 'primary' : 'emerald'}`} style={{ fontSize: '0.62rem' }}>
                          {bk.status === 'frozen' ? t('❄️ 凍結 Frozen', '❄️ FROZEN') : t('🔥 訓練中 Trainable', '🔥 TRAINABLE')}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent-violet)' }}>
                          {bk.params}
                        </span>
                      </div>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>{bk.name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', lineHeight: 1.46 }}>
                        {lang === 'zh' ? bk.role_zh : bk.role_en}
                      </div>
                    </div>
                  ))}
                  {Array.isArray(activeStage.coldDataOutputs) && activeStage.coldDataOutputs.length > 0 && (
                    <div style={{ marginTop: 'auto', padding: '8px 10px', borderRadius: 6, background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.38)', fontSize: '0.73rem', color: 'var(--ink-primary)' }}>
                      <strong style={{ color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Snowflake size={12} /> {t('產出冷資料快取：', 'Produces Cold Cache:')}
                      </strong>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', marginTop: 3 }}>
                        {activeStage.coldDataOutputs.join(' · ')}
                      </div>
                    </div>
                  )}
                </div>

                {/* Col 3: Clickable Training Heads & Real Outputs */}
                <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1.5px solid var(--accent-emerald-border)', display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <span className="mono-badge emerald" style={{ alignSelf: 'flex-start', fontSize: '0.64rem' }}>
                    3 · {t('訓練頭與真實輸出範例 (點擊看拔除後留下的語意)', 'HEADS & REAL OUTPUTS (CLICK FOR RESIDUAL KNOWLEDGE)')}
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {stageHeads.map((hd: any, i: number) => (
                      <button
                        key={hd.id || i}
                        type="button"
                        className={`pill-tab ${selectedHeadIdx === i ? 'active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '0.73rem' }}
                        onClick={() => setSelectedHeadIdx(i)}
                      >
                        {hd.keptAtInference ? '✅ ' : '✂️ '}
                        {lang === 'zh' ? hd.name_zh : hd.name_en}
                      </button>
                    ))}
                  </div>

                  {activeHead && (
                    <div style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <strong style={{ fontSize: '0.86rem', color: 'var(--ink-primary)' }}>
                          {lang === 'zh' ? activeHead.name_zh : activeHead.name_en}
                        </strong>
                        <span className={`mono-badge ${activeHead.keptAtInference ? 'emerald' : 'amber'}`} style={{ fontSize: '0.64rem' }}>
                          {activeHead.keptAtInference
                            ? t('推論保留 · Pure-ANE', 'KEPT AT INFERENCE')
                            : t('推論拔除 · 0.00 ms', 'STRIPPED · 0.00 ms')}
                        </span>
                      </div>

                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                        Loss: {activeHead.lossFormula} (w={activeHead.lossWeight}) · Params: {activeHead.params}
                      </div>

                      {activeHead.sampleImagePath && (
                        <img
                          src={resolveImg(activeHead.sampleImagePath)}
                          alt={lang === 'zh' ? activeHead.name_zh : activeHead.name_en}
                          loading="lazy"
                          style={{ width: '100%', maxHeight: 155, objectFit: 'cover', borderRadius: 5 }}
                        />
                      )}

                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
                        <strong>{t('訓練作用：', 'Role: ')}</strong>
                        {lang === 'zh' ? activeHead.whatItDoes_zh : activeHead.whatItDoes_en}
                        <span style={{ display: 'block', marginTop: 3, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>
                          <ArrowRight size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                          {lang === 'zh' ? activeHead.exampleOutput_zh : activeHead.exampleOutput_en}
                        </span>
                      </div>

                      <div style={{ padding: '8px 10px', borderRadius: 5, background: 'var(--accent-amber-soft)', borderLeft: '3px solid var(--accent-amber)', fontSize: '0.76rem', color: 'var(--ink-primary)', lineHeight: 1.48 }}>
                        <strong style={{ color: 'var(--accent-amber)' }}>
                          🧠 {t('推論拿掉後留下了什麼：', 'What Remains After Stripping: ')}
                        </strong>
                        {lang === 'zh' ? activeHead.afterStrippedWhatModelLearned_zh : activeHead.afterStrippedWhatModelLearned_en}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        )}

        {/* ============================================================
            ❄️ COLD DATA CACHE LEDGER & INTERACTIVE TIME/USD SAVED CALCULATOR
           ============================================================ */}
        <div
          data-testid="atlas-cold-cache-panel"
          style={{
            padding: '15px 17px',
            borderRadius: 'var(--radius-md)',
            background: 'color-mix(in srgb, var(--accent-primary) 4.5%, var(--bg-elevated))',
            border: '1.5px solid var(--accent-primary-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <span className="mono-badge primary" style={{ fontSize: '0.65rem', marginBottom: 4 }}>
                <Snowflake size={11} /> {t('❄️ 冷資料快取經濟學 · 哪些模型產出算一次就永久免重算？', '❄️ COLD DATA CACHE ECONOMICS · COMPUTE ONCE, REUSE ACROSS ALL RUNS')}
              </span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem', margin: '3px 0 0', color: 'var(--ink-primary)' }}>
                {t('拉動重訓／消融實驗次數，即時算給你看「冷資料快取」幫我們省下多少 GPU 工時與美金！', 'Drag the Retrain Iteration Slider to Calculate Exact GPU/CPU Hours & USD Saved by Cold Caches!')}
              </h4>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span data-testid="atlas-hours-saved" className="mono-badge emerald" style={{ fontSize: '0.76rem', fontWeight: 800 }}>
                ⏱️ {t(`省下 ${totalHoursSaved} 小時`, `${totalHoursSaved} hrs Saved`)}
              </span>
              <span data-testid="atlas-usd-saved" className="mono-badge amber" style={{ fontSize: '0.76rem', fontWeight: 800 }}>
                💰 {t(`省下 USD ${totalUsdSaved}`, `USD ${totalUsdSaved} Saved`)}
              </span>
            </div>
          </div>

          {/* Interactive Retrain Runs Slider */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '8px 12px', borderRadius: 7, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', fontWeight: 700, color: 'var(--ink-primary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <SlidersHorizontal size={12} style={{ color: 'var(--accent-primary)' }} />
              {t(`假設連續進行 ${retrainRuns} 次訓練／消融掃參（免重算 ${avoidedRuns} 輪冷快取）：`, `Across ${retrainRuns} training / ablation runs (${avoidedRuns} avoided regenerations):`)}
            </span>
            <input
              type="range"
              data-testid="atlas-retrain-slider"
              className="distill-slider"
              style={{ flex: '1 1 180px' }}
              min={1}
              max={10}
              step={1}
              value={retrainRuns}
              aria-label={t('重訓實驗迭代次數', 'Number of training iterations')}
              onChange={(e) => setRetrainRuns(Number(e.target.value))}
            />
          </div>

          {/* 5 Cold Data Cache Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))', gap: 10 }}>
            {coldCaches.map((cc: any) => (
              <div
                key={cc.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                  borderTop: '3px solid var(--accent-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                  fontSize: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <span className="mono-badge primary" style={{ fontSize: '0.62rem' }}>
                    ❄️ {t('冷資料・免重算', 'COLD CACHE')}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                    {cc.diskSize || cc.sizeLabel} · -{cc.savedHoursPerRetrain ?? cc.hoursSavedPerRun}h/run
                  </span>
                </div>
                <strong style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', lineHeight: 1.32 }}>
                  {lang === 'zh' ? cc.name_zh : cc.name_en}
                </strong>
                <div style={{ color: 'var(--ink-secondary)', lineHeight: 1.42 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{t('生成源：', 'Generator: ')}</span>
                  {cc.generatorModel || (lang === 'zh' ? cc.generator_zh : cc.generator_en)}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--accent-primary)' }}>
                  {lang === 'zh' ? cc.oneTimeCost_zh : cc.oneTimeCost_en}
                </div>
                <div style={{ marginTop: 'auto', paddingTop: 5, borderTop: '1px dashed var(--border-hairline)', fontSize: '0.71rem', color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>{t('何時才需重算：', 'Invalidation: ')}</strong>
                  {lang === 'zh' ? cc.invalidationRule_zh : cc.invalidationRule_en}
                </div>
              </div>
            ))}
          </div>
          {/* V4.0 Next-Gen Critics Stripping & Zero-Copy Cold Cache Addendum */}
          <div style={{ padding: '11px 13px', borderRadius: 'var(--radius-sm)', background: 'color-mix(in srgb, var(--accent-violet) 7%, var(--bg-surface))', border: '1px solid var(--accent-violet-border)', fontSize: '0.78rem', lineHeight: 1.54, color: 'var(--ink-primary)' }}>
            <span className="mono-badge violet" style={{ marginRight: 8, fontSize: '0.64rem' }}>
              V4.0 NEXT-GEN (17.33M PURE-ANE · ZERO-COPY CACHE)
            </span>
            {t(
              '下一代 V4.0（17.33M 參數，實測 M4 Pure-ANE B=1 2.02 ms / B=3 MPC 3.27 ms）透過零拷貝 ConcatMemmapView 直接原位重用全部 125,403 幀基礎冷快取（frames_288x512_rgb.u8、335M Depth、z_wm、dis_flow_gt_v33，零歷史重算）；訓練期額外加入的 EMA D_IDM（703K 反事實動作鑑別器）與 Spectral-Norm Patch Critic D_real（814K 寫實評審）亦在 CoreML 匯出時 100% 拔除為 0.00 ms！',
              'Next-gen V4.0 (17.33M params, M4 Pure-ANE B=1 2.02 ms / B=3 MPC 3.27 ms) reuses all 125,403 base cold caches in-place via zero-copy ConcatMemmapView (frames_288x512_rgb.u8, 335M Depth, z_wm, dis_flow_gt_v33 — zero historical recomputation); its training-only EMA D_IDM (703K counterfactual critic) and Spectral-Norm Patch Critic D_real (814K) are likewise 100% stripped at CoreML export (0.00 ms)!'
            )}
          </div>
        </div>
      </div>

      <div className="widget-footer">
        <span>
          <Cpu size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          {t('冷資料快取讓整套 V2.2→V3.3 雲端訓練總花費壓在 USD 15 內；推論拔除 8 項重元件達成 4.42–5.45 ms 純 ANE！', 'Cold caches kept V2.2->V3.3 cloud compute under USD 15; stripping 8 training modules achieves 4.42–5.45 ms Pure-ANE!')}
        </span>
        <span>{t('點擊上方「⚡ Inference 推論視角」即時切換 Low-Light 拔除圖解', 'Toggle Inference Low-Light View above to inspect stripped vs. kept nodes')}</span>
      </div>
    </div>
  );
};
