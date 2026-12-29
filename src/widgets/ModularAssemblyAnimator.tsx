import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Layers,
  Snowflake,
  Scissors,
  Flame,
  Cpu,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  XCircle,
  Filter,
  Gauge,
} from 'lucide-react';
import { useApp } from '../utils/i18n';

interface Props {
  titleOverride?: string;
  subtitleOverride?: string;
}

type NodeStatus = 'deployed' | 'frozen' | 'stripped' | 'hotswapped' | 'runtime_gpu_cpu' | 'halted';

interface AlignmentEntry {
  id: string;
  stepIds: number[];
  stageGroup_zh: string;
  stageGroup_en: string;
  headName: string;
  headLabel_zh: string;
  headLabel_en: string;
  params: string;
  tensorShape: string;
  teacher_zh: string;
  teacher_en: string;
  loss_zh: string;
  loss_en: string;
  status: NodeStatus;
  disposition_zh: string;
  disposition_en: string;
  why_zh: string;
  why_en: string;
}

const ALIGNMENT_ENTRIES: AlignmentEntry[] = [
  {
    id: 'vision_backbone',
    stepIds: [0, 1, 3, 4],
    stageGroup_zh: 'VisionV31 視覺主幹',
    stageGroup_en: 'VisionV31 Backbone',
    headName: 'backbone + edge_stem + fuse_18 -> z_wm',
    headLabel_zh: 'ConvNeXt-Femto 視覺主幹 + z_wm 潛空間瓶頸',
    headLabel_en: 'ConvNeXt-Femto Backbone + z_wm Latent Bottleneck',
    params: '4.62M (5.461M deploy total)',
    tensorShape: 'z_wm [1, 64, 18, 32] in (-4, 4) + f8 [1, 64, 36, 64]',
    teacher_zh: '四大離線教師聯合蒸餾 + No-Skip RGB 反向梯度 (ImageNet-1K 預訓練)',
    teacher_en: 'Joint 4-Teacher distillation + No-Skip RGB gradients (ImageNet-1K init)',
    loss_zh: '多頭聯合反傳；Stage 1-B 後完全凍結 (.eval() 0.000e+00 漂移)',
    loss_en: 'Joint multi-head backprop; locked frozen after Stage 1-B (0.000e+00 drift)',
    status: 'frozen',
    disposition_zh: '常駐 ANE（凍結鎖死 · SHA-256 位元零漂移）',
    disposition_en: 'Deployed on ANE (Frozen Bit-Exact · 0.000e+00 drift)',
    why_zh: '把 430M+ 大教師的 3D 幾何與語意壓縮進 64x18x32 潛空間，凍結後讓 Stage 2 世界模型與 DAV2 深度手術完全免重訓主幹！',
    why_en: 'Compresses >430M teachers into 64x18x32 z_wm; bit-exact freezing lets WorldModel V4.1 and DAV2 depth swap stack with zero retrain.',
  },
  {
    id: 'shared_decoder',
    stepIds: [0, 1],
    stageGroup_zh: 'VisionV31 僅訓練頭',
    stageGroup_en: 'VisionV31 Train-Only',
    headName: 'SharedLatentDecoderV3 (PixelDecoder)',
    headLabel_zh: '無跳接 RGB 像素重建解碼器 (PixelDecoder)',
    headLabel_en: 'No-Skip RGB Pixel Decoder (PixelDecoder)',
    params: '3.576M',
    tensorShape: 'recon [1, 3, 144, 256] (from z_wm only, NO s1 skip!)',
    teacher_zh: 'PS5 原生 0%-HUD 畫面自監督重建 (288x512 -> 144x256)',
    teacher_en: 'PS5 raw 0%-HUD self-supervised RGB target (288x512 -> 144x256)',
    loss_zh: '25*MSE + 30*TopK25_MSE + 5*L1 + 2.5*MSGrad3 + 0.5*SatLogPSNR (33.59 dB)',
    loss_en: '25*MSE + 30*TopK25_MSE + 5*L1 + 2.5*MSGrad3 + 0.5*SatLogPSNR (33.59 dB)',
    status: 'stripped',
    disposition_zh: 'CoreML 匯出時拔除 (0.00 ms ANE)',
    disposition_en: 'Stripped at CoreML Export (0.00 ms ANE)',
    why_zh: '訓練期不給 s1 跳接，逼迫 z_wm 獨自承載 33.59 dB 清晰車道與車輛邊界；實車控制不需重畫像素，匯出時直接切除省 39% 參數！',
    why_en: 'No-skip bottleneck forces z_wm alone to carry 33.59 dB crisp geometry; stripped at CoreML export (0.00 ms) saving 39% vision params.',
  },
  {
    id: 'matryoshka_head',
    stepIds: [0, 1],
    stageGroup_zh: 'VisionV31 僅訓練頭',
    stageGroup_en: 'VisionV31 Train-Only',
    headName: 'MatryoshkaObjectAlignHead',
    headLabel_zh: 'Matryoshka 物件語意前 16 通道對齊頭',
    headLabel_en: 'Matryoshka Object Semantic Align Head (ch 0:16)',
    params: '70K',
    tensorShape: 'z_wm[:, 0:16] -> cls[6] + clip[512]',
    teacher_zh: 'YOLO11n 類別標籤 + MobileCLIP-S1 物件語意向量',
    teacher_en: 'YOLO11n object classes + MobileCLIP-S1 semantic vectors',
    loss_zh: '0.05 * (ClsCE + 1 - cosCLIP) 輕量語意引導',
    loss_en: '0.05 * (ClsCE + 1 - cosCLIP) gentle object alignment',
    status: 'stripped',
    disposition_zh: 'CoreML 匯出時拔除 (0.00 ms ANE)',
    disposition_en: 'Stripped at CoreML Export (0.00 ms ANE)',
    why_zh: '把目標載具身分輕量刻進 z_wm 前 16 通道供 32-Slot 記憶池使用，不損 33.59 dB 幾何，推論完全拔除。',
    why_en: 'Embeds vehicle identity into z_wm[:,0:16] for 32-Slot EgoMemory without hurting 33.59 dB geometry; 0.00 ms at inference.',
  },
  {
    id: 'depth_neck',
    stepIds: [0, 3, 4],
    stageGroup_zh: 'VisionV31 深度頭 (手術熱換!)',
    stageGroup_en: 'VisionV31 Depth (Hot-Swapped!)',
    headName: 'depth_neck (ConvNeXt5ScaleDepthNeck)',
    headLabel_zh: '5 尺度單目深度頭 (Step 1: DAV2-L -> Step 4: DAV2 Metric 熱換!)',
    headLabel_en: '5-Scale FPN Depth Neck (Step 1: DAV2-L -> Step 4: DAV2 Metric Swap!)',
    params: '151,233 (151K)',
    tensorShape: 'depth [1, 1, 144, 256] (K_ref=4.5m, DEPTH_SCALE_CAL=1.33)',
    teacher_zh: 'Step 1: DepthAnythingV2-Large (335M) | Step 4 熱換: Depth-Anything-V2-Metric-Outdoor-Small',
    teacher_en: 'Step 1: DepthAnythingV2-Large (335M) | Step 4 Swap: Depth-Anything-V2-Metric-Outdoor-Small',
    loss_zh: 'SiLog + Metric Log-L1 + Disparity L1 + 2-Scale Grad + 暗牆光照增強 (100% 本地 M4 USD 0/hr)',
    loss_en: 'SiLog + Metric Log-L1 + Disparity L1 + 2-Scale Grad + Dark-Wall Aug (Local M4 USD 0/hr)',
    status: 'hotswapped',
    disposition_zh: '零漂移手術熱換 · 同 2.826 ms ANE (+0.00 ms)',
    disposition_en: 'Zero-Drift Hot-Swapped · Same 2.826 ms ANE (+0.00 ms)',
    why_zh: '鎖死其餘 8.955M 權重 (SHA-256 0.000e+00 漂移)，僅微調 151K depth_neck 就把未見暗牆 AbsRel 暴降 -64.6%、RMSE 由 20.89m 壓至 5.23m (4.0x)！',
    why_en: 'Freezing all other 8.955M params (0.000e+00 drift) and tuning only 151K depth_neck cuts unseen dark AbsRel -64.6% and RMSE 20.89m -> 5.23m (4.0x)!',
  },
  {
    id: 'sem_neck',
    stepIds: [0, 3, 4],
    stageGroup_zh: 'VisionV31 部署頭',
    stageGroup_en: 'VisionV31 Deployed',
    headName: 'sem_neck (TrueDecoupledSemSegNeck)',
    headLabel_zh: '獨立 8 類語意分割頭 (含 Class 6 水域)',
    headLabel_en: 'Decoupled 8-Class SemSeg Neck (incl. Class 6 Water)',
    params: '180K',
    tensorShape: 'sem_logits [1, 8, 144, 256]',
    teacher_zh: 'SegFormer-B0 / ADE20K-B2 (27.4M 離線快取)',
    teacher_en: 'SegFormer-B0 / ADE20K-B2 (27.4M offline cache)',
    loss_zh: '2.2 * Weighted Cross-Entropy (8 類，道路 82.72% / mIoU 75.50%)',
    loss_en: '2.2 * Weighted Cross-Entropy (8 classes; 82.72% road, 75.50% mIoU)',
    status: 'deployed',
    disposition_zh: '常駐 ANE（餵給走廊與 48x48x8 3D 體素）',
    disposition_en: 'Deployed on ANE (feeds corridor & 48x48x8 3D Voxel)',
    why_zh: '與深度頭零共享層避免梯度打架，即時分離路面、牆面、車輛與青色港灣水域，直供 BEV V3.1 與 3D 佔用體素。',
    why_en: 'Zero shared layers with depth prevent gradient fighting; cleanly separates road, walls, cars & water for BEV V3.1 and 3D Voxels.',
  },
  {
    id: 'det_heads',
    stepIds: [0, 3, 4],
    stageGroup_zh: 'VisionV31 部署頭',
    stageGroup_en: 'VisionV31 Deployed',
    headName: 'det_hm_logits + det_wh (CenterNet)',
    headLabel_zh: 'CenterNet 載具與行人熱圖偵測頭',
    headLabel_en: 'CenterNet Vehicle & Pedestrian Detection Heads',
    params: '95K',
    tensorShape: 'det_hm_logits [1, 6, 36, 64] + det_wh [1, 2, 36, 64]',
    teacher_zh: 'YOLO11n (2.6M 離線偵測熱圖快取)',
    teacher_en: 'YOLO11n (2.6M offline detection heatmap cache)',
    loss_zh: '1.2 * FocalDet + 2.0 * WH_L1 (80.93% F1)',
    loss_en: '1.2 * FocalDet + 2.0 * WH_L1 (80.93% F1)',
    status: 'deployed',
    disposition_zh: '常駐 ANE（單次前向免掛獨立 YOLO）',
    disposition_en: 'Deployed on ANE (replaces standalone YOLO)',
    why_zh: '直接自 f8 特徵吐出 6 類載具與行人中心框，省去額外 GPU 推論並即時供給 32-Slot EgoMemory 與 BEV 動態物件標記。',
    why_en: 'Emits 6-class vehicle/ped centers directly from f8, feeding 32-Slot EgoMemory and BEV dynamic boxes with zero extra YOLO pass.',
  },
  {
    id: 'clip_head',
    stepIds: [0, 3, 4],
    stageGroup_zh: 'VisionV31 部署頭',
    stageGroup_en: 'VisionV31 Deployed',
    headName: 'clip_head (512D Semantic Proj)',
    headLabel_zh: 'CLIP-512 視覺語意投影頭',
    headLabel_en: 'CLIP-512 Visual Semantic Projection Head',
    params: '148K',
    tensorShape: 'clip [1, 512] (L2-normalized)',
    teacher_zh: 'MobileCLIP-S1 Image/Text Dual-Tower (63M 離線快取)',
    teacher_en: 'MobileCLIP-S1 Image/Text Dual-Tower (63M offline cache)',
    loss_zh: '2.0 * (1 - cos(clip, teacher_clip)) (0.8949 cos 對齊)',
    loss_en: '2.0 * (1 - cos(clip, teacher_clip)) (0.8949 cos alignment)',
    status: 'deployed',
    disposition_zh: '常駐 ANE（搭配 24 KB 靜態意圖表）',
    disposition_en: 'Deployed on ANE (paired with 24 KB static intent bank)',
    why_zh: '把視覺特徵對齊至 512D 語言意圖空間，推論端徹底淘汰 63M 文字模型改用 <0.01 ms 靜態查表。',
    why_en: 'Aligns vision to the 512D intent space so runtime replaces the 63M text tower with a <0.01 ms 24 KB lookup bank.',
  },
  {
    id: 'state_qte_nav_s0',
    stepIds: [0, 3, 4],
    stageGroup_zh: 'VisionV31 狀態/互動頭 (7 頭)',
    stageGroup_en: 'VisionV31 State/UI Heads (7)',
    headName: 'game_state_logits / qte_logits / nav_aux / s0_* / cam_pose',
    headLabel_zh: '7 大遊戲狀態、QTE、導航、S0 快反應與 3-Band 鏡頭姿態頭',
    headLabel_en: '7 Heads: State13, QTE-4, NavAux, S0 Route/Act & CamPose',
    params: '185K (combined 7 heads)',
    tensorShape: 'state[13], qte[4], nav[4], s0_route[6], s0_act[6+10], cam[3]',
    teacher_zh: '125,403 幀 RT-01..09 法證清洗標籤 + Stage 1-B 凍結微調',
    teacher_en: '125,403 RT-01..09 forensic cleaned labels + Stage 1-B frozen tuning',
    loss_zh: 'Balanced BCE(State13) + CE(QTE4) + Nav L1 + PolarAct + CamPose L1',
    loss_en: 'Balanced BCE(State13) + CE(QTE4) + Nav L1 + PolarAct + CamPose L1',
    status: 'deployed',
    disposition_zh: '常駐 ANE（驅動 Skill FSM 狀態派發）',
    disposition_en: 'Deployed on ANE (drives Skill FSM dispatch)',
    why_zh: '在 Stage 1-B 凍結主幹 12 分鐘微調完成：on_foot F1 +28.16%、暗水假選單 F1 0.0 -> 1.0，零視覺退化。',
    why_en: 'Tuned in 12 min with frozen backbone during Stage 1-B: on_foot F1 +28.16%, dark-water false menu 0.0 -> 1.0, zero visual drift.',
  },
  {
    id: 'wm_phase_a',
    stepIds: [2, 4],
    stageGroup_zh: 'WorldModel V4.0/V4.1 Phase A',
    stageGroup_en: 'WorldModel V4.0/V4.1 Phase A',
    headName: 'RoPE + 18x32/9x16 Flow U-Net + Speed/Yaw/PhysRisk11',
    headLabel_zh: 'Phase A 因果物理核心 (Pred z / +1/+5/+10f 光流 / Speed / Yaw / 11D 風險)',
    headLabel_en: 'Phase A Causal Physics Core (Pred z / +1/+5/+10f Flow / Speed / Yaw / PhysRisk11)',
    params: '14.9M (200 params + 66 BN frozen in V4.1)',
    tensorShape: 'z_next[64,18,32], flow_1f[2,18,32], ego_speed[2], flow_yaw[1], risk[1]',
    teacher_zh: '357,452 幀冷快取 z_wm + OpenCV DIS 光流 (+1/+5/+10f) + 132 錨點 TTC + EMA D_IDM / D_real',
    teacher_en: '357,452 cold z_wm + OpenCV DIS Flow (+1/+5/+10f) + 132 TTC anchors + EMA D_IDM / D_real',
    loss_zh: 'K=1->5 自回歸展開 + Zero-at-Zero 動作光流殘差 + 5步反事實(-a) + 外生 SoftBCE (phys=9.4099)',
    loss_en: 'K=1->5 AR rollout + Zero-at-Zero action flow + 5-step opp-cmd (-a) + Exogenous SoftBCE (phys=9.4099)',
    status: 'frozen',
    disposition_zh: '常駐 ANE（Ep 8 冰封 0.0e+00 漂移；D_IDM/D_real 與 +5/+10f 推論拔除）',
    disposition_en: 'Deployed on ANE (Frozen at Ep 8: 0.0e+00 drift; D_IDM/D_real & +5/+10f stripped)',
    why_zh: '用冰封策略把物理動力學與政策徹底解耦：Stage 4 達成 12x 反向動作分歧，升級 V4.1 時 267 組物理權重零位移繼承！',
    why_en: 'Bit-exact Ep 8 freezing decouples physics from policy: 12x opposite-command divergence preserved identically into V4.1!',
  },
  {
    id: 'wm_critics_stripped',
    stepIds: [2],
    stageGroup_zh: 'WorldModel V4.0 僅訓練鑑別器',
    stageGroup_en: 'WorldModel V4.0 Train-Only Critics',
    headName: 'D_IDM (Inverse Dynamics) + D_real (Patch Critic) + +5/+10f Rollout',
    headLabel_zh: 'EMA 反動作鑑別器 (D_IDM) + 潛空間真實度判別器 (D_real) + +5/+10f 展開',
    headLabel_en: 'EMA Inverse-Dynamics Discriminator (D_IDM) + Realism Critic (D_real) + +5/+10f',
    params: 'Train-Only Graph (~1.4M critics)',
    tensorShape: 'D_IDM(z_0, z_+5) -> a_hat | D_real(z_t, dz) -> realism logit',
    teacher_zh: '真實 (z_0, z_+5, a) 成對軌跡 + 反向假設動作 (-a) 對比',
    teacher_en: 'Real (z_0, z_+5, a) trajectory pairs + opposite-action (-a) contrast',
    loss_zh: 'EMA D_IDM Action CE + Hinge Feature-Matching Realism Loss',
    loss_en: 'EMA D_IDM Action CE + Hinge Feature-Matching Realism Loss',
    status: 'stripped',
    disposition_zh: 'CoreML 匯出時拔除 (0.00 ms ANE)',
    disposition_en: 'Stripped at CoreML Export (0.00 ms ANE)',
    why_zh: '只在 Phase A 訓練期逼迫夢境對左右轉與煞車產生真實因果分叉、杜絕灰糊塌陷；實車推論完全移除不佔 1 微秒！',
    why_en: 'Enforces causal steering divergence and sharp latent realism during Phase A training; completely removed at CoreML export.',
  },
  {
    id: 'wm_v41_policy',
    stepIds: [2, 4],
    stageGroup_zh: 'WorldModel V4.1 Phase B 策略升級',
    stageGroup_en: 'WorldModel V4.1 Phase B Policy',
    headName: '8D nav_cond + Single-Axis pedal + H=4 ActionChunk + K6-DPO + Skill12',
    headLabel_zh: 'V4.1 導航條件 8D nav_cond + 單軸踏板 pedal + H=4 動作塊與 K6-DPO',
    headLabel_en: 'V4.1 8D nav_cond + Single-Axis pedal + H=4 ActionChunk & K6-DPO',
    params: '+138K over V4.0 (17.471M total · 33.61 MB)',
    tensorShape: 'nav_cond[1,8] -> act_cont[1,5] + act_chunk[1,4,5] + btn[10] + skill12[12]',
    teacher_zh: '404,364 幀 3 分片池 (4.5x 人類大師權重 + 40 支 SELL#3-#6 黃金片 + K6 違規負樣本)',
    teacher_en: '404,364-frame 3-shard pool (4.5x Human Weight + 40 SELL#3-#6 Gold clips + K6 negatives)',
    loss_zh: 'H=4 Chunk L1 (-71.2%) + K6 Action-DPO (92.8%) + Skill12 CE (93.0%) + r2*l2===0.0',
    loss_en: 'H=4 Chunk L1 (-71.2%) + K6 Action-DPO (92.8%) + Skill12 CE (93.0%) + r2*l2===0.0',
    status: 'deployed',
    disposition_zh: '常駐 ANE（1.97–2.66 ms live · 連 23 輪 0.0000% 雙踏板衝突）',
    disposition_en: 'Deployed on ANE (1.97-2.66 ms live · 23 rounds 0.0000% dual-pedal)',
    why_zh: '無偏置 Zero-at-Zero 8D 導航向量 + 單軸 tanh 踏板徹底根除油門煞車互咬，讓 E245 純神經轉向衝上 49.27% (中度彎 69–78%)！',
    why_en: 'Bias-free Zero-at-Zero 8D nav_cond + single-axis tanh pedal kills R2+L2 conflict, lifting E245 native neural steer to 49.27%!',
  },
  {
    id: 'bev_3d_voxel',
    stepIds: [4],
    stageGroup_zh: '實機 Metal GPU 3D 幾何雷達',
    stageGroup_en: 'Live Metal GPU 3D Radar',
    headName: 'BEV V3.1 + Cand F Local 48x48x8 3D Occupancy Voxel',
    headLabel_zh: 'Metal BEV V3.1 + Cand F 局部 48x48x8 3D 佔用體素雷達',
    headLabel_en: 'Metal BEV V3.1 + Cand F Local 48x48x8 3D Occupancy Voxel',
    params: '0 learnable params · 72.0 KB FP16 grid',
    tensorShape: 'Grid [48, 48, 8] (0.35-2.10m collision vs 2.10-2.80m overhead pass)',
    teacher_zh: '直接反投影 VisionV31 (dav2_v2) 公制深度 + 8 類語意 + CenterNet 載具框',
    teacher_en: 'Unprojects VisionV31 (dav2_v2) metric depth + 8-class SemSeg + CenterNet boxes',
    loss_zh: '零神經訓練；12 支未見零洩漏實戰影片評測 (Static Clean 99.81%, False Brake 0.78%)',
    loss_en: 'Zero training; 12-clip unseen zero-leak eval (99.81% static clean, 0.78% false brake)',
    status: 'runtime_gpu_cpu',
    disposition_zh: '常駐 Metal GPU (~0.20–0.85 ms · 與 ANE 平行執行)',
    disposition_en: 'Live on Metal GPU (~0.20-0.85 ms · runs parallel to ANE)',
    why_zh: '把扁平 2D BEV 升級為 3D 高度切片，看穿防撞柱 (0->2,933ms) 與暗庫 SUV (0->3,000ms) 且不被高架橋與路燈誤煞！',
    why_en: 'Separates 0.35-2.10m collision obstacles from 2.10-2.80m overhangs: bollards 0->2,933ms, dark garage SUV 0->3,000ms!',
  },
  {
    id: 'skill_guard_fsm',
    stepIds: [4],
    stageGroup_zh: '實機 CPU 符號編排與安全盾',
    stageGroup_en: 'Live CPU Symbolic FSM',
    headName: 'Slot-2 Skill FSM (17 SF) + Slot-1 Guard FSM (K2-K6)',
    headLabel_zh: 'Swift 17 項技能狀態機 + 60Hz K2–K6 不可變安全護盾',
    headLabel_en: 'Swift 17-Skill FSM + 60Hz Immutable Guard FSM (K2-K6)',
    params: 'Deterministic Swift (< 0.1 ms CPU · 0% GPU)',
    tensorShape: 'ctx.obs + V4.1 act_chunk + 3D Voxel -> 60Hz Virtual DualSense',
    teacher_zh: '確定性任務編排 + 9 階段動作白名單遮罩 (K6)',
    teacher_en: 'Deterministic mission orchestration + 9-stage hard allow-list (K6)',
    loss_zh: 'TriLeak 0.00% · 100% 擋下非法跳車與選單誤觸存檔',
    loss_en: 'TriLeak 0.00% · blocks illegal mid-drive bailout and save-slot hazards',
    status: 'runtime_gpu_cpu',
    disposition_zh: '常駐 CPU (< 0.1 ms · 輸出 60Hz DualSense)',
    disposition_en: 'Live on CPU (< 0.1 ms · drives 60Hz DualSense)',
    why_zh: '負責 QTE 撬鎖、噴漆賣車與危機急停，並把每次被 K6 攔截的動作回寫成 V4.1 DPO 負樣本教材。',
    why_en: 'Owns discrete QTEs, Pay-n-Spray sells, and emergency overrides while logging K6 vetoes as V4.1 DPO negatives.',
  },
  {
    id: 'v50_jepa_branch',
    stepIds: [5],
    stageGroup_zh: 'V5.0 平行消融支線 (已停損!)',
    stageGroup_en: 'V5.0 Parallel Ablation (Halted!)',
    headName: 'VisionV50_JEPADistilled + StopGrad Probes',
    headLabel_zh: 'V5.0 V-JEPA 2 純潛空間蒸餾編碼器 + 斷梯度探頭 (HALT_SAVE_COMPUTE)',
    headLabel_en: 'V5.0 V-JEPA 2 Pure-Latent Distilled Encoder + Stop-Grad Probes (HALTED)',
    params: '10.591M deploy (vs 5.461M V31)',
    tensorShape: 'z_jepa [1, 64, 18, 32] + z_motion_cue [1, 32, 18, 32]',
    teacher_zh: 'facebook/vjepa2-vitl-fpc64-256 (300M ViT-L, 16 幀時空潛空間 L1/Cos)',
    teacher_en: 'facebook/vjepa2-vitl-fpc64-256 (300M ViT-L, 16-frame latent L1/Cos)',
    loss_zh: '純潛空間對齊 (0.0 像素/深度梯度反傳) + 600 步 Stop-Grad 讀出公平對照',
    loss_en: 'Pure latent L1/Cos (0.0 pixel/depth grad into backbone) + 600-step Stop-Grad probes',
    status: 'halted',
    disposition_zh: 'HALT_SAVE_COMPUTE 熔斷停損 (VM 關機 USD 0/hr)',
    disposition_en: 'HALT_SAVE_COMPUTE Circuit-Breaker (VM TERMINATED USD 0/hr)',
    why_zh: 'Gate 2 光照恆常性全勝 (0.9877)，但 Gate 1 預測光流敗北 (10.83 vs 10.15 px, R^2=-0.261) 且幾何糊化 -6.35 dB / Depth 1.54x 惡化，果斷停損！',
    why_en: 'Won Gate 2 illumination invariance (0.9877), but failed Gate 1 predictive flow (10.83 vs 10.15 px) and blurred geometry (-6.35 dB, 1.54x Depth MAE) -> halted!',
  },
];

interface StepMeta {
  index: number;
  short_zh: string;
  short_en: string;
  title_zh: string;
  title_en: string;
  summary_zh: string;
  summary_en: string;
  defaultFocusId: string;
  accent: string;
}

const STEPS: StepMeta[] = [
  {
    index: 0,
    short_zh: '1 · 視覺多師蒸餾',
    short_en: '1 · Vision Distill',
    title_zh: 'Step 1｜VisionV31 多教師蒸餾拼裝：6 路教師各對齊哪幾顆 Student Head？',
    title_en: 'Step 1 | VisionV31 Multi-Teacher Distillation: Exact Teacher -> Student Head Alignment',
    summary_zh: '每條發光傳輸束代表一組嚴格對齊的教師與學生頭：DepthAnythingV2-L (335M) -> depth_neck (151K)、SegFormer -> sem_neck、YOLO11n -> CenterNet、MobileCLIP -> clip、125K 法證標籤 -> 7 顆狀態/QTE/姿態頭，而 PixelDecoder (3.58M) 採無跳接瓶頸逼出 33.59 dB 清晰 z_wm！',
    summary_en: 'Each glowing beam maps one teacher strictly to its student head: DepthAnythingV2-L (335M) -> depth_neck (151K), SegFormer -> sem_neck, YOLO11n -> CenterNet, MobileCLIP -> clip, 125K forensic labels -> 7 state/QTE/pose heads, while no-skip PixelDecoder (3.58M) forces 33.59 dB detail into z_wm.',
    defaultFocusId: 'depth_neck',
    accent: '#2563eb',
  },
  {
    index: 1,
    short_zh: '2 · 拔解碼器建冷快取',
    short_en: '2 · Strip & Cold Cache',
    title_zh: 'Step 2｜切除 PixelDecoder (0.00 ms) 並冰封 VisionV31 (0.000e+00) -> 磁碟冷快取',
    title_en: 'Step 2 | Strip PixelDecoder (0.00 ms) & Ice-Freeze VisionV31 -> 357K Disk Cold Cache',
    summary_zh: '匯出與下游訓練前直接切除 3.576M PixelDecoder、70K Matryoshka 與所有離線大教師 (0.00 ms)；冰封 5.461M VisionV31 一次掃過 357,452 幀寫入冷快取 (z_wm + DIS +1/+5/+10f 光流 + 42,692 人駕幀)，此後世界模型掃參 0 次重算視覺骨幹！',
    summary_en: 'Strips 3.576M PixelDecoder, 70K Matryoshka, and all offline teachers (0.00 ms), then ice-freezes 5.461M VisionV31 to stream 357,452 frames into zero-copy cold caches (z_wm + DIS +1/+5/+10f flow + 42,692 human frames) with zero backbone recompute downstream.',
    defaultFocusId: 'shared_decoder',
    accent: '#0284c7',
  },
  {
    index: 2,
    short_zh: '3 · V4.0->V4.1 兩階段拼接',
    short_en: '3 · V4.0->V4.1 Stitch',
    title_zh: 'Step 3｜兩階段冰封拼接世界模型：V4.0 (17.33M) -> V4.1 (+138K 8D 導航 + 單軸踏板)',
    title_en: 'Step 3 | Two-Phase WorldModel Stitching: V4.0 (17.33M) -> V4.1 (+138K 8D Nav & Single Pedal)',
    summary_zh: 'Phase A (Ep 1–8) 在冷快取上用 D_IDM / D_real 煉出 12x 因果分歧物理核心 (phys=9.4099)；Phase B (Ep 9–16) 對 200 組物理權重 + 66 組 BN 下達位元冰封 (0.0e+00 漂移) 並拔除鑑別器，以 4.5x 人駕權重專訓策略 (ChunkMAE -71.2%)；V4.1 再無縫接上 8D Zero-at-Zero nav_cond 與單軸 pedal (r2*l2===0.0)！',
    summary_en: 'Phase A (Ep 1-8) trains the 12x causal physics core (phys=9.4099) with train-only D_IDM/D_real critics; Phase B (Ep 9-16) bit-exact freezes all 266 physics weights/BN (0.0e+00 drift) and trains 4.5x human-weighted policies (-71.2% ChunkMAE); V4.1 plugs in 8D nav_cond + single-axis pedal (0.0000% R2+L2 conflict)!',
    defaultFocusId: 'wm_v41_policy',
    accent: '#7c3aed',
  },
  {
    index: 3,
    short_zh: '4 · 零漂移公制深度手術',
    short_en: '4 · DAV2 Depth Swap',
    title_zh: 'Step 4｜零漂移微創手術移植 (dav2_distilled_v2)：鎖死 98.3% 權重，只熱換 151K 深度頭！',
    title_en: 'Step 4 | Zero-Drift Surgical Transplant (dav2_distilled_v2): Lock 98.3% Params, Swap Only 151K depth_neck!',
    summary_zh: '100% 鎖死 backbone、z_wm 與其餘 12 顆頭 (SHA-256 驗證 0.000e+00 漂移 -> V4.1 世界模型免重訓 1 秒！)，僅於本地 M4 (USD 0/hr) 對 151K depth_neck 蒸餾 Depth-Anything-V2-Metric-Outdoor-Small (K_ref=4.5m, cal=1.33)，同 2.826 ms ANE 把暗牆誤差狂降 -64.6%、RMSE 20.89m -> 5.23m！',
    summary_en: 'SHA-256 locks 100% of backbone, z_wm, and the other 12 heads (0.000e+00 drift -> zero V4.1 retrain!), tuning ONLY the 151K depth_neck locally on M4 (USD 0/hr) against Depth-Anything-V2-Metric-Outdoor-Small (K_ref=4.5m, cal=1.33): same 2.826 ms ANE, unseen dark AbsRel -64.6%, RMSE 20.89m -> 5.23m!',
    defaultFocusId: 'depth_neck',
    accent: '#d97706',
  },
  {
    index: 4,
    short_zh: '5 · 60FPS 實機三路拼裝',
    short_en: '5 · Live 60FPS Stack',
    title_zh: 'Step 5｜實機 60 FPS 全異質拼裝：ANE (5.0 ms) + Metal GPU (0.2–0.85 ms) + CPU (<0.1 ms)',
    title_en: 'Step 5 | Live 60 FPS Production Assembly: Pure-ANE (~5.0 ms) + Metal GPU (~0.2-0.85 ms) + CPU (<0.1 ms)',
    summary_zh: '三顆晶片單元零搶佔平行開火：ANE 跑 VisionV31 (dav2_v2) -> z_wm -> WorldModel V4.1；Metal GPU 同時將公制深度 + 語意 + 載具框投影進 BEV V3.1 + Cand F 48x48x8 3D 佔用體素 (72 KB, 99.81% 靜態純淨)；CPU 以 <0.1 ms 執行 17 SF + Guard K2–K6 白名單安全盾，穩驅 60Hz DualSense！',
    summary_en: 'Three hardware engines run concurrently with zero GPU contention: Pure-ANE runs VisionV31 (dav2_v2) -> z_wm -> WM V4.1; Metal GPU lifts metric depth + SemSeg + boxes into BEV V3.1 + 48x48x8 3D Occupancy Voxels (72 KB, 99.81% static clean); CPU runs 17-SF + Guard K2-K6 (<0.1 ms) -> 60Hz DualSense!',
    defaultFocusId: 'bev_3d_voxel',
    accent: '#059669',
  },
  {
    index: 5,
    short_zh: '6 · V5.0 JEPA 熔斷停損',
    short_en: '6 · V5.0 JEPA Halt',
    title_zh: 'Step 6｜平行消融支線 V5.0 (V-JEPA 2 ViT-L) 撞上三關驗證牆 -> 觸發 HALT_SAVE_COMPUTE！',
    title_en: 'Step 6 | Rejected Parallel Branch: V5.0 (V-JEPA 2 ViT-L) Hits 3-Gate Wall -> HALT_SAVE_COMPUTE!',
    summary_zh: '同步實驗將 300M V-JEPA 2 ViT-L 純潛空間蒸餾進 10.591M VisionV50 (0.0 像素/深度梯度)：雖拿下 Gate 2 光照恆常性 (0.9877) 與 Gate 3 底線 (22.39 dB)，但在 Gate 1 預測光流敗北 (10.83 vs 10.15 px, R^2=-0.261) 且高頻剛性幾何糊化 -6.35 dB / 深度惡化 1.54x，硬閘門果斷熔斷關機 (USD 0/hr)！',
    summary_en: 'Distilling 300M V-JEPA 2 ViT-L purely in latent space into 10.591M VisionV50 (0.0 pixel/depth grad) passed Gate 2 invariance (0.9877) & Gate 3 floor (22.39 dB), but failed Gate 1 predictive flow (10.83 vs 10.15 px, R^2=-0.261) and blurred rigid geometry (-6.35 dB, 1.54x Depth MAE) -> hard circuit breaker HALT_SAVE_COMPUTE!',
    defaultFocusId: 'v50_jepa_branch',
    accent: '#e11d48',
  },
];

const STATUS_BADGE: Record<NodeStatus, { zh: string; en: string; cls: string }> = {
  deployed: { zh: '常駐 ANE', en: 'Deployed ANE', cls: 'emerald' },
  frozen: { zh: '位元冰封 0.0', en: 'Frozen 0.0', cls: 'primary' },
  stripped: { zh: '推論拔除 0ms', en: 'Stripped 0ms', cls: 'muted' },
  hotswapped: { zh: 'DAV2 手術熱換', en: 'DAV2 Hot-Swap', cls: 'amber' },
  runtime_gpu_cpu: { zh: '實機 GPU/CPU', en: 'Live GPU/CPU', cls: 'violet' },
  halted: { zh: 'V5.0 熔斷停損', en: 'V5.0 Halted', cls: 'crimson' },
};

export const ModularAssemblyAnimator: React.FC<Props> = ({ titleOverride, subtitleOverride }) => {
  const { lang, t } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [stepIdx, setStepIdx] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string>(STEPS[0].defaultFocusId);
  const [matrixFilter, setMatrixFilter] = useState<'all' | NodeStatus>('all');
  const [speedMult, setSpeedMult] = useState<0.5 | 1>(1);
  const [userPaused, setUserPaused] = useState<boolean>(false);
  const [inViewport, setInViewport] = useState<boolean>(false);
  const [tabVisible, setTabVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );

  // Viewport-aware IntersectionObserver + document.visibilitychange auto-play/auto-pause
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInViewport(entries[0].isIntersecting);
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const isAutoPlaying = inViewport && tabVisible && !userPaused;

  useEffect(() => {
    if (!isAutoPlaying) return;
    const intervalMs = speedMult === 1 ? 5200 : 9500;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        const next = (prev + 1) % STEPS.length;
        setSelectedId(STEPS[next].defaultFocusId);
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, speedMult]);

  const goStep = (next: number, manualPause = true) => {
    const clamped = ((next % STEPS.length) + STEPS.length) % STEPS.length;
    setStepIdx(clamped);
    setSelectedId(STEPS[clamped].defaultFocusId);
    if (manualPause) setUserPaused(true);
  };

  const activeStep = STEPS[stepIdx];
  const selectedEntry = useMemo(
    () => ALIGNMENT_ENTRIES.find((e) => e.id === selectedId) ?? ALIGNMENT_ENTRIES[0],
    [selectedId]
  );

  const filteredMatrix = useMemo(() => {
    if (matrixFilter === 'all') return ALIGNMENT_ENTRIES;
    return ALIGNMENT_ENTRIES.filter((e) => e.status === matrixFilter);
  }, [matrixFilter]);

  const animDur = speedMult === 1 ? '1.8s' : '3.6s';

  const pickNode = (id: string) => {
    setSelectedId(id);
    setUserPaused(true);
  };

  const ringStroke = (id: string, fallback: string) =>
    selectedId === id ? '#f59e0b' : fallback;
  const ringWidth = (id: string, base = 1.6) => (selectedId === id ? 3.2 : base);

  return (
    <div
      ref={containerRef}
      className="widget-frame"
      id="widget-modular-assembly-anim"
      data-testid="modular-assembly-anim"
      data-step={String(stepIdx + 1)}
      data-autoplay-active={String(isAutoPlaying)}
      data-in-viewport={String(inViewport)}
    >
      {/* Inline SVG pulse animation keyframes scoped cleanly */}
      <style>{`
        @keyframes asmFlowDash {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes asmPulseAmber {
          0%, 100% { filter: drop-shadow(0 0 2px rgba(245, 158, 11, 0.35)); }
          50% { filter: drop-shadow(0 0 9px rgba(245, 158, 11, 0.85)); }
        }
        @keyframes asmPulseRed {
          0%, 100% { filter: drop-shadow(0 0 2px rgba(225, 29, 72, 0.35)); }
          50% { filter: drop-shadow(0 0 10px rgba(225, 29, 72, 0.92)); }
        }
        .asm-beam {
          stroke-dasharray: 9 9;
          animation: asmFlowDash ${animDur} linear infinite;
        }
        .asm-beam-paused {
          stroke-dasharray: 9 9;
          animation: none;
        }
        .asm-glow-amber { animation: asmPulseAmber 2.2s ease-in-out infinite; }
        .asm-glow-red { animation: asmPulseRed 1.8s ease-in-out infinite; }
        .asm-clickable { cursor: pointer; transition: opacity 0.2s ease; }
        .asm-clickable:hover { opacity: 0.92; }
      `}</style>

      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>
              {t(
                '互動拼裝動畫劇場 · 6 步講透全系統訓練、零漂移熱換、實機拼裝與 V5.0 停損',
                'INTERACTIVE ASSEMBLY ANIMATOR · 6-STEP TRAINING, SURGICAL HOT-SWAP, LIVE STACK & V5.0 HALT'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '訓練與模組拼裝互動動畫：哪些 Head 對齊哪些 Teacher？如何一路零漂移拼成 60 FPS 實機系統？',
                'Modular Training & Assembly Animator: Exact Head <-> Teacher Alignment & Zero-Drift 60 FPS Stack'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '逐一播放 6 大關鍵拼裝步驟，點擊動畫裡任一 Teacher 或 Student Head 方塊，立即檢視其精確張量形狀、對齊教師、損失函數與 CoreML 匯出去留！',
                'Play through all 6 assembly steps or click any Teacher / Student Head block on stage to inspect exact tensor shapes, teacher targets, losses, and CoreML export status!'
              )}
          </p>
        </div>

        {/* Playback Controls */}
        <div className="pill-tabs" style={{ alignItems: 'center' }}>
          <button
            type="button"
            data-testid="asm-prev-btn"
            className="pill-tab"
            style={{ padding: '5px 8px' }}
            onClick={() => goStep(stepIdx - 1)}
            aria-label={t('上一步', 'Previous step')}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            data-testid="asm-play-btn"
            className={`pill-tab ${!userPaused ? 'active' : ''}`}
            onClick={() => setUserPaused((p) => !p)}
          >
            {isAutoPlaying ? <Pause size={13} /> : <Play size={13} />}
            {isAutoPlaying
              ? t(`自動播放中 ${stepIdx + 1}/6`, `Playing ${stepIdx + 1}/6`)
              : !inViewport && !userPaused
              ? t(`捲入自動播放 (${stepIdx + 1}/6)`, `Auto-Play In View (${stepIdx + 1}/6)`)
              : t(`已暫停 ${stepIdx + 1}/6`, `Paused ${stepIdx + 1}/6`)}
          </button>
          <button
            type="button"
            data-testid="asm-next-btn"
            className="pill-tab"
            style={{ padding: '5px 8px' }}
            onClick={() => goStep(stepIdx + 1)}
            aria-label={t('下一步', 'Next step')}
          >
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            data-testid="asm-speed-btn"
            className="pill-tab"
            onClick={() => setSpeedMult((s) => (s === 1 ? 0.5 : 1))}
            title={t('切換動畫速度', 'Toggle animation speed')}
          >
            <Gauge size={13} />
            {speedMult === 1 ? '1.0×' : '0.5×'}
          </button>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Phase 18 Two-Brain Contract Bar: VisionV31 <-> z_wm [64x18x32] <-> WorldModel V4.1 */}
        <div
          data-testid="asm-two-brain-contract"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 10,
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'color-mix(in srgb, var(--accent-primary) 7%, var(--bg-surface))',
            border: '1px solid color-mix(in srgb, var(--accent-primary) 30%, var(--border-hairline))',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <strong style={{ fontSize: '0.82rem', color: 'var(--ink-primary)' }}>
                {t('👁️ VisionV31（眼睛 · 單幀空間編碼器）', '👁️ VisionV31 (Eyes · Per-Frame Spatial Encoder)')}
              </strong>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', fontWeight: 700, color: '#059669' }}>
                2.83 ms ANE
              </span>
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
              {t(
                '將 288×512×3 RGB 壓縮 12× 為世界模型潛空間網格 z_wm [64×18×32]（4·tanh ∈ (-4,+4)）＋ 公制深度 depth ＋ 語意 sem ＋ 物件 det。',
                'Compresses 288×512×3 RGB 12× into World-Model Latent Grid z_wm [64×18×32] (4·tanh ∈ (-4,+4)) + metric depth + sem + det.'
              )}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, borderLeft: '1px dashed var(--border-hairline)', paddingLeft: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <strong style={{ fontSize: '0.82rem', color: 'var(--ink-primary)' }}>
                {t('🧠 WorldModel V4.1（物理引擎 ＋ 駕駛策略腦）', '🧠 WorldModel V4.1 (Physics Engine + Policy Brain)')}
              </strong>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', fontWeight: 700, color: '#0284c7' }}>
                1.89 ms ANE
              </span>
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
              {t(
                '吃入 z_wm 歷史 ＋ 過去動作 ＋ 8D 導航向量 nav_cond → 預測未來 z_{t+1..10} ＋ 光流 flow ＋ 風險 ＋ 連續動作塊。',
                'Consumes z_wm history + past actions + 8D nav_cond -> predicts future z_{t+1..10} + optical flow + risk + action chunk.'
              )}
            </span>
          </div>
        </div>

        {/* 6-Step Interactive Storyboard Stepper (Symmetric 6-col desktop / 3-col tablet / 2-col mobile) */}
        <div className="asm-step-grid">
          {STEPS.map((st, idx) => {
            const active = idx === stepIdx;
            return (
              <button
                key={st.index}
                type="button"
                data-testid={`asm-step-${idx}`}
                onClick={() => goStep(idx)}
                style={{
                  textAlign: 'left',
                  padding: '8px 11px',
                  borderRadius: 'var(--radius-sm)',
                  border: active ? `2px solid ${st.accent}` : '1px solid var(--border-hairline)',
                  background: active
                    ? `color-mix(in srgb, ${st.accent} 11%, var(--bg-surface))`
                    : 'var(--bg-elevated)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  transition: 'all 0.16s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.67rem',
                      fontWeight: 800,
                      color: active ? st.accent : 'var(--ink-muted)',
                    }}
                  >
                    STEP 0{idx + 1}
                  </span>
                  {idx === 5 && <ShieldAlert size={12} style={{ color: '#e11d48' }} />}
                  {idx === 3 && <Flame size={12} style={{ color: '#d97706' }} />}
                  {idx === 1 && <Snowflake size={12} style={{ color: '#0284c7' }} />}
                  {idx === 4 && <Cpu size={12} style={{ color: '#059669' }} />}
                </div>
                <span
                  style={{
                    fontSize: '0.77rem',
                    fontWeight: 700,
                    color: 'var(--ink-primary)',
                    lineHeight: 1.3,
                  }}
                >
                  {t(st.short_zh, st.short_en)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Step Headline Callout */}
        <div
          style={{
            padding: '12px 15px',
            borderRadius: 'var(--radius-md)',
            background: `color-mix(in srgb, ${activeStep.accent} 7%, var(--bg-elevated))`,
            borderLeft: `4px solid ${activeStep.accent}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--ink-primary)' }}>
            {t(activeStep.title_zh, activeStep.title_en)}
          </div>
          <div style={{ fontSize: '0.82rem', lineHeight: 1.54, color: 'var(--ink-secondary)' }}>
            {t(activeStep.summary_zh, activeStep.summary_en)}
          </div>
        </div>

        {/* ================================================================
            ANIMATED INTERACTIVE SVG STAGE (viewBox 1120 x 520, zero overflow!)
           ================================================================ */}
        <div
          style={{
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-medium)',
            background: '#0c1220',
            padding: '12px',
            overflowX: 'auto',
          }}
        >
          <svg
            viewBox="0 0 1120 520"
            style={{ width: '100%', minWidth: '720px', height: 'auto', display: 'block' }}
            role="img"
            aria-label={t(activeStep.title_zh, activeStep.title_en)}
          >
            <defs>
              {[
                ['blue', '#38bdf8'],
                ['emerald', '#34d399'],
                ['amber', '#fbbf24'],
                ['violet', '#a78bfa'],
                ['rose', '#fb7185'],
                ['cyan', '#22d3ee'],
                ['slate', '#94a3b8'],
              ].map(([k, col]) => (
                <marker
                  key={k}
                  id={`asmArr-${k}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={col} />
                </marker>
              ))}
            </defs>

            {/* Subtle Blueprint Grid Background */}
            <rect x="0" y="0" width="1120" height="520" rx="10" fill="#0d1526" />
            {[160, 320, 480, 640, 800, 960].map((gx) => (
              <line key={gx} x1={gx} y1="12" x2={gx} y2="508" stroke="rgba(148,163,184,0.06)" strokeWidth="1" />
            ))}
            {[130, 260, 390].map((gy) => (
              <line key={gy} x1="12" y1={gy} x2="1108" y2={gy} stroke="rgba(148,163,184,0.06)" strokeWidth="1" />
            ))}

            {/* --------------------------------------------------------------
                STEP 1: VisionV31 Multi-Teacher Distillation
               -------------------------------------------------------------- */}
            {stepIdx === 0 && (
              <g>
                <text x="28" y="30" fill="#93c5fd" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('離線教師與標注監督源 (OFFLINE TEACHERS)', 'OFFLINE TEACHERS & SUPERVISION ORACLES')}
                </text>
                <text x="415" y="30" fill="#7dd3fc" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('共享視覺主幹 (5.461M ANE)', 'SHARED VISION BACKBONE')}
                </text>
                <text x="738" y="30" fill="#6ee7b7" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('精確對齊之學生頭 (13 DEPLOY + 2 TRAIN-ONLY)', 'ALIGNED STUDENT HEADS (13 DEPLOY + 2 TRAIN)')}
                </text>

                {/* Center VisionV31 Backbone */}
                <g className="asm-clickable" onClick={() => pickNode('vision_backbone')}>
                  <rect
                    x="398"
                    y="108"
                    width="246"
                    height="294"
                    rx="14"
                    fill="#13223a"
                    stroke={ringStroke('vision_backbone', '#38bdf8')}
                    strokeWidth={ringWidth('vision_backbone', 2.2)}
                  />
                  <rect x="399" y="109" width="244" height="8" rx="4" fill="#2563eb" />
                  <text x="521" y="140" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="800" fontFamily="Inter, sans-serif">
                    VisionV31_ConvNeXtFemto
                  </text>
                  <text x="521" y="160" textAnchor="middle" fill="#93c5fd" fontSize="10" fontFamily="JetBrains Mono, monospace">
                    backbone 4.62M + edge_stem + fuse_18
                  </text>

                  {/* Input Box */}
                  <rect x="418" y="176" width="206" height="44" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                  <text x="521" y="195" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    PS5 RGB [1, 3, 288, 512]
                  </text>
                  <text x="521" y="211" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    0%-HUD · s1/s2/s3/s4 + h0
                  </text>

                  {/* Latent Bottleneck */}
                  <rect x="418" y="236" width="206" height="62" rx="8" fill="rgba(37,99,235,0.22)" stroke="#60a5fa" strokeWidth="1.5" />
                  <text x="521" y="258" textAnchor="middle" fill="#bfdbfe" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    z_wm [1, 64, 18, 32]
                  </text>
                  <text x="521" y="274" textAnchor="middle" fill="#93c5fd" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    4*tanh(0.25x) in (-4, 4)
                  </text>
                  <text x="521" y="289" textAnchor="middle" fill="#6ee7b7" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    {t('無跳接瓶頸 · 33.59 dB 保真', 'No-Skip Bottleneck · 33.59 dB')}
                  </text>

                  {/* f8 Spatial Bridge */}
                  <rect x="418" y="314" width="206" height="44" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
                  <text x="521" y="333" textAnchor="middle" fill="#7dd3fc" fontSize="10.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    f8 Bridge [1, 64, 36, 64]
                  </text>
                  <text x="521" y="349" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    {t('直通 SemSeg 與 CenterNet', 'Feeds SemSeg & CenterNet')}
                  </text>

                  <text x="521" y="384" textAnchor="middle" fill="#fbbf24" fontSize="9.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('點擊任一方塊查看精確契約', 'Click any block to inspect contract')}
                  </text>
                </g>

                {/* 6 Teacher -> Head Rows with Animated Supervision Beams */}
                {[
                  {
                    y: 48,
                    id: 'shared_decoder',
                    tTitle: 'PS5 Raw RGB Self-Recon',
                    tSub: '0%-HUD Target [3,144,256]',
                    hTitle: 'SharedLatentDecoderV3',
                    hSub: '3.576M · No-Skip · Train-Only',
                    col: '#fbbf24',
                    arr: 'amber',
                    dashed: true,
                  },
                  {
                    y: 122,
                    id: 'depth_neck',
                    tTitle: 'DepthAnythingV2-Large',
                    tSub: '335M Offline Depth Cache',
                    hTitle: 'depth_neck (5-Scale FPN)',
                    hSub: '151K · [1,1,144,256] · 82.7% d1',
                    col: '#38bdf8',
                    arr: 'blue',
                    dashed: false,
                  },
                  {
                    y: 196,
                    id: 'sem_neck',
                    tTitle: 'SegFormer-B0 / ADE20K-B2',
                    tSub: '27.4M · 8-Cls incl. Water',
                    hTitle: 'sem_neck (Decoupled)',
                    hSub: '180K · [1,8,144,256] · 75.5% mIoU',
                    col: '#34d399',
                    arr: 'emerald',
                    dashed: false,
                  },
                  {
                    y: 270,
                    id: 'det_heads',
                    tTitle: 'YOLO11n Obj Detector',
                    tSub: '2.6M · 6-Cls Vehicle/Ped',
                    hTitle: 'det_hm_logits + det_wh',
                    hSub: '95K · [6,36,64] · 80.9% F1',
                    col: '#22d3ee',
                    arr: 'cyan',
                    dashed: false,
                  },
                  {
                    y: 344,
                    id: 'clip_head',
                    tTitle: 'MobileCLIP-S1 (63M)',
                    tSub: '512D Semantic + Matryoshka',
                    hTitle: 'clip_head + Matryoshka*',
                    hSub: '148K · [1,512] · 0.895 cos',
                    col: '#a78bfa',
                    arr: 'violet',
                    dashed: false,
                  },
                  {
                    y: 418,
                    id: 'state_qte_nav_s0',
                    tTitle: '125K Forensic Telemetry',
                    tSub: 'RT-01..09 Clean + Stage 1-B',
                    hTitle: 'state13 / qte4 / nav / s0 / cam',
                    hSub: '185K · 7 Deployed Heads',
                    col: '#34d399',
                    arr: 'emerald',
                    dashed: false,
                  },
                ].map((row) => {
                  const midY = row.y + 30;
                  return (
                    <g key={row.id}>
                      {/* Teacher Box (Left) */}
                      <g className="asm-clickable" onClick={() => pickNode(row.id)}>
                        <rect
                          x="28"
                          y={row.y}
                          width="274"
                          height="60"
                          rx="10"
                          fill="#162033"
                          stroke={ringStroke(row.id, row.col)}
                          strokeWidth={ringWidth(row.id, 1.5)}
                        />
                        <text x="42" y={row.y + 24} fill="#f8fafc" fontSize="11.2" fontWeight="700" fontFamily="Inter, sans-serif">
                          {row.tTitle}
                        </text>
                        <text x="42" y={row.y + 44} fill="#94a3b8" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                          {row.tSub}
                        </text>
                      </g>

                      {/* Animated Alignment Beam: Teacher -> Backbone -> Exact Aligned Student Head */}
                      <path
                        d={`M 302 ${midY} C 350 ${midY}, 356 ${Math.min(380, Math.max(130, midY))}, 398 ${Math.min(380, Math.max(130, midY))}`}
                        fill="none"
                        stroke={row.col}
                        strokeWidth="2.1"
                        className={userPaused ? 'asm-beam-paused' : 'asm-beam'}
                        opacity="0.88"
                      />
                      <path
                        d={`M 644 ${Math.min(380, Math.max(130, midY))} C 690 ${Math.min(380, Math.max(130, midY))}, 694 ${midY}, 736 ${midY}`}
                        fill="none"
                        stroke={row.col}
                        strokeWidth="2.3"
                        className={userPaused ? 'asm-beam-paused' : 'asm-beam'}
                        markerEnd={`url(#asmArr-${row.arr})`}
                        opacity="0.95"
                      />

                      {/* Student Head Box (Right) */}
                      <g className="asm-clickable" onClick={() => pickNode(row.id)}>
                        <rect
                          x="738"
                          y={row.y}
                          width="354"
                          height="60"
                          rx="10"
                          fill={row.dashed ? 'rgba(245,158,11,0.10)' : '#132639'}
                          stroke={ringStroke(row.id, row.col)}
                          strokeWidth={ringWidth(row.id, 1.6)}
                          strokeDasharray={row.dashed ? '6 4' : undefined}
                        />
                        <text x="752" y={row.y + 24} fill="#f8fafc" fontSize="11.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                          {row.hTitle}
                        </text>
                        <text x="752" y={row.y + 44} fill={row.col} fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                          {row.hSub}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            )}

            {/* --------------------------------------------------------------
                STEP 2: Strip PixelDecoder & Ice-Freeze VisionV31 -> Cold Cache
               -------------------------------------------------------------- */}
            {stepIdx === 1 && (
              <g>
                <text x="28" y="30" fill="#94a3b8" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('推論與下游拔除區 (0.00 ms STRIPPED)', 'STRIPPED MODULES (0.00 ms AT DEPLOY)')}
                </text>
                <text x="386" y="30" fill="#7dd3fc" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('冰封視覺骨幹 (SHA-256 0.000e+00)', 'ICE-FROZEN VISIONV31')}
                </text>
                <text x="748" y="30" fill="#6ee7b7" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('零拷貝磁碟冷快取 (357,452 幀)', 'ZERO-COPY DISK COLD CACHE')}
                </text>

                {/* Stripped Low-Light Boxes */}
                {[
                  { y: 66, id: 'shared_decoder', title: '✂ SharedLatentDecoderV3', sub: '3.576M RGB Decoder · 0.00 ms' },
                  { y: 158, id: 'matryoshka_head', title: '✂ MatryoshkaObjectAlign', sub: '70K Train-Only · 0.00 ms' },
                  { y: 250, id: 'depth_neck', title: '✂ 4 Offline Teachers (~428M)', sub: 'Depth-L 335M / SegF / YOLO / CLIP' },
                ].map((item) => (
                  <g key={item.title} className="asm-clickable" opacity="0.44" onClick={() => pickNode(item.id)}>
                    <rect
                      x="28"
                      y={item.y}
                      width="298"
                      height="74"
                      rx="10"
                      fill="#141925"
                      stroke={ringStroke(item.id, '#64748b')}
                      strokeWidth={ringWidth(item.id, 1.5)}
                      strokeDasharray="6 4"
                    />
                    <text x="44" y={item.y + 30} fill="#cbd5e1" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                      {item.title}
                    </text>
                    <text x="44" y={item.y + 52} fill="#94a3b8" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                      {item.sub}
                    </text>
                  </g>
                ))}

                {/* Frozen VisionV31 Ice Cube */}
                <g className="asm-clickable" onClick={() => pickNode('vision_backbone')}>
                  <rect
                    x="374"
                    y="74"
                    width="296"
                    height="344"
                    rx="16"
                    fill="rgba(14,116,144,0.22)"
                    stroke={ringStroke('vision_backbone', '#38bdf8')}
                    strokeWidth={ringWidth('vision_backbone', 2.6)}
                  />
                  <text x="522" y="110" textAnchor="middle" fill="#e0f2fe" fontSize="13.5" fontWeight="800" fontFamily="Inter, sans-serif">
                    ❄ VisionV31 (5.461M)
                  </text>
                  <text x="522" y="132" textAnchor="middle" fill="#7dd3fc" fontSize="10.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    .eval() LOCKED · drift = 0.000e+00
                  </text>

                  <rect x="396" y="152" width="252" height="58" rx="9" fill="#0f2537" stroke="#38bdf8" strokeWidth="1.3" />
                  <text x="522" y="176" textAnchor="middle" fill="#bae6fd" fontSize="10.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    z_wm [1, 64, 18, 32] FP16
                  </text>
                  <text x="522" y="195" textAnchor="middle" fill="#94a3b8" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    {t('保留 33.59 dB 幾何與物件敏感度', 'Retains 33.59 dB geometry + objects')}
                  </text>

                  <rect x="396" y="226" width="252" height="72" rx="9" fill="#0f2537" stroke="#34d399" strokeWidth="1.2" />
                  <text x="522" y="249" textAnchor="middle" fill="#6ee7b7" fontSize="10.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('13 顆常駐精簡推論頭', '13 Compact Deployed Heads')}
                  </text>
                  <text x="522" y="268" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    depth, sem8, det6, clip512
                  </text>
                  <text x="522" y="284" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    state13, qte4, nav4, s0, cam3
                  </text>

                  <rect x="396" y="314" width="252" height="78" rx="9" fill="rgba(16,185,129,0.14)" stroke="#10b981" strokeWidth="1.2" />
                  <text x="522" y="338" textAnchor="middle" fill="#6ee7b7" fontSize="10.2" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    {t('單次前向掃描 2,418 Batches', 'Single Pass: 2,418 Batches')}
                  </text>
                  <text x="522" y="357" textAnchor="middle" fill="#e2e8f0" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    1h 07m 19s · EP_LEAK = 0
                  </text>
                  <text x="522" y="375" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    {t('下游世界模型 0 次重跑 ConvNeXt', '0 Vision forward passes in Stage 2')}
                  </text>
                </g>

                {/* Cold Cache Streaming Targets */}
                {[
                  {
                    y: 74,
                    title: '1 · Frozen z_wm Latent Cache',
                    sub1: '357,452 frames (232K new + 125K base)',
                    sub2: 'vis_v31_64x18x32 FP16 · ConcatMemmapView',
                    col: '#38bdf8',
                    arr: 'blue',
                  },
                  {
                    y: 196,
                    title: '2 · DIS Optical Flow (+1/+5/+10f)',
                    sub1: '57 chunks (46m 18s) · 0 OOB / 0 ep-cross',
                    sub2: '+1f: 173.7K · +5f: 118.1K · +10f: 71.5K',
                    col: '#34d399',
                    arr: 'emerald',
                  },
                  {
                    y: 318,
                    title: '3 · Human + 0%-HUD Gold Shards',
                    sub1: '42,692 Human frames + 168 AI Gold clips',
                    sub2: '4.674 GB packed · 29,428 audio + 8,228 gyro',
                    col: '#fbbf24',
                    arr: 'amber',
                  },
                ].map((cc, i) => {
                  const midY = cc.y + 48;
                  return (
                    <g key={i} className="asm-clickable" onClick={() => pickNode('wm_phase_a')}>
                      <path
                        d={`M 670 ${190 + i * 55} C 708 ${190 + i * 55}, 712 ${midY}, 744 ${midY}`}
                        fill="none"
                        stroke={cc.col}
                        strokeWidth="2.6"
                        className={userPaused ? 'asm-beam-paused' : 'asm-beam'}
                        markerEnd={`url(#asmArr-${cc.arr})`}
                      />
                      <rect
                        x="746"
                        y={cc.y}
                        width="346"
                        height="98"
                        rx="12"
                        fill="#132234"
                        stroke={cc.col}
                        strokeWidth="1.7"
                      />
                      <text x="764" y={cc.y + 30} fill="#f8fafc" fontSize="11.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                        {cc.title}
                      </text>
                      <text x="764" y={cc.y + 54} fill={cc.col} fontSize="9.8" fontFamily="JetBrains Mono, monospace">
                        {cc.sub1}
                      </text>
                      <text x="764" y={cc.y + 76} fill="#94a3b8" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                        {cc.sub2}
                      </text>
                    </g>
                  );
                })}

                <rect x="28" y="444" width="1064" height="50" rx="10" fill="rgba(2,132,199,0.14)" stroke="#0284c7" strokeWidth="1.2" />
                <text x="560" y="474" textAnchor="middle" fill="#bae6fd" fontSize="11.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {t(
                    '冷快取經濟學：V4.0 -> V4.1 增補 40 支黃金片直接用零拷貝 ConcatMemmapView 掛載，0 GB 重覆拷貝 RGB！',
                    'Cold Cache Economics: V4.0 -> V4.1 appends +40 Gold clips via zero-copy ConcatMemmapView with 0 GB RGB duplication!'
                  )}
                </text>
              </g>
            )}

            {/* --------------------------------------------------------------
                STEP 3: Two-Phase WorldModel Stitching (V4.0 -> V4.1)
               -------------------------------------------------------------- */}
            {stepIdx === 2 && (
              <g>
                <text x="28" y="30" fill="#c4b5fd" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('PHASE A · Ep 1–8 因果物理核心', 'PHASE A · Ep 1-8 CAUSAL PHYSICS')}
                </text>
                <text x="394" y="30" fill="#7dd3fc" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('PHASE B · Ep 9–16 冰封物理練策略', 'PHASE B · Ep 9-16 FROZEN POLICY')}
                </text>
                <text x="764" y="30" fill="#6ee7b7" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('V4.1 微創升級 (+138K · 17.47M)', 'V4.1 SURGICAL UPGRADE (+138K)')}
                </text>

                {/* Column 1: Phase A */}
                <g className="asm-clickable" onClick={() => pickNode('wm_phase_a')}>
                  <rect
                    x="28"
                    y="48"
                    width="318"
                    height="304"
                    rx="14"
                    fill="#181936"
                    stroke={ringStroke('wm_phase_a', '#a78bfa')}
                    strokeWidth={ringWidth('wm_phase_a', 2)}
                  />
                  <text x="187" y="76" textAnchor="middle" fill="#ede9fe" fontSize="12.4" fontWeight="800" fontFamily="Inter, sans-serif">
                    WorldModel V4.0 Phase A
                  </text>
                  <text x="187" y="96" textAnchor="middle" fill="#c4b5fd" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                    K=1-&gt;2-&gt;4-&gt;5 AR Rollout · phys=9.4099
                  </text>
                  {[
                    ['Pred z_next [64x18x32]', 'Cos5=0.837 · Cos10=0.754'],
                    ['+1/+5/+10f Causal Flow', 'Zero-at-Zero delta_flow = 0.0'],
                    ['Opp-Cmd (-a) Rollout', '12x Opposite-Cmd Divergence'],
                    ['ego_speed + flow_yaw + Risk11', 'Pure Exogenous · 0 Action Leak'],
                  ].map(([t1, t2], idx) => (
                    <g key={idx}>
                      <rect x="44" y={112 + idx * 56} width="286" height="46" rx="8" fill="#1f2347" stroke="rgba(167,139,250,0.45)" />
                      <text x="58" y={132 + idx * 56} fill="#f8fafc" fontSize="10.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        {t1}
                      </text>
                      <text x="58" y={149 + idx * 56} fill="#c4b5fd" fontSize="9" fontFamily="JetBrains Mono, monospace">
                        {t2}
                      </text>
                    </g>
                  ))}
                </g>

                {/* Train-only Critics stripped after Phase A */}
                <g className="asm-clickable" opacity="0.58" onClick={() => pickNode('wm_critics_stripped')}>
                  <rect
                    x="28"
                    y="368"
                    width="318"
                    height="120"
                    rx="12"
                    fill="#141824"
                    stroke={ringStroke('wm_critics_stripped', '#94a3b8')}
                    strokeWidth={ringWidth('wm_critics_stripped', 1.4)}
                    strokeDasharray="6 4"
                  />
                  <text x="44" y="394" fill="#cbd5e1" fontSize="10.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    ✂ Train-Only Critics (0.00 ms)
                  </text>
                  <text x="44" y="416" fill="#94a3b8" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    • EMA D_IDM(z_0, z_+5) -&gt; a_hat
                  </text>
                  <text x="44" y="436" fill="#94a3b8" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    • SpectralNorm D_real Patch Critic
                  </text>
                  <text x="44" y="456" fill="#94a3b8" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    • +5f / +10f Rollout Branches
                  </text>
                  <text x="44" y="476" fill="#fbbf24" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    {t('僅於 Phase A 逼出物理，匯出全拔除', 'Phase A only — stripped at export')}
                  </text>
                </g>

                {/* Beam Phase A -> Phase B */}
                <path
                  d="M 346 198 L 390 198"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="3"
                  className={userPaused ? 'asm-beam-paused' : 'asm-beam'}
                  markerEnd="url(#asmArr-blue)"
                />

                {/* Column 2: Phase B Frozen Freeze + Policy */}
                <g className="asm-clickable" onClick={() => pickNode('wm_phase_a')}>
                  <rect
                    x="394"
                    y="48"
                    width="320"
                    height="112"
                    rx="14"
                    fill="rgba(14,116,144,0.24)"
                    stroke="#38bdf8"
                    strokeWidth="2.2"
                  />
                  <text x="554" y="78" textAnchor="middle" fill="#e0f2fe" fontSize="12" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    ❄ Phase A Ice-Frozen
                  </text>
                  <text x="554" y="100" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    200 params + 66 BN + temp_risk
                  </text>
                  <text x="554" y="122" textAnchor="middle" fill="#34d399" fontSize="10.2" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    max_drift = 0.000000e+00
                  </text>
                  <text x="554" y="144" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    {t('策略梯度永不污染物理表徵', 'Policy gradients never corrupt physics')}
                  </text>
                </g>

                <g className="asm-clickable" onClick={() => pickNode('wm_v41_policy')}>
                  <rect
                    x="394"
                    y="178"
                    width="320"
                    height="310"
                    rx="14"
                    fill="#132238"
                    stroke={ringStroke('wm_v41_policy', '#60a5fa')}
                    strokeWidth={ringWidth('wm_v41_policy', 1.8)}
                  />
                  <text x="554" y="206" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">
                    V4.0 Phase B Policy Heads
                  </text>
                  <text x="554" y="226" textAnchor="middle" fill="#fbbf24" fontSize="9.6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    4.5x Human Weight · score=10.8396
                  </text>
                  {[
                    ['H=4 Action Chunking', 'ChunkMAE 0.399 -> 0.115 (-71.2%)'],
                    ['10-Button Focal + TriSup', 'BtnAP 13.6x · TriLeak 0.00%'],
                    ['K6 Action-DPO Margin', '89.6% Win Rate (V4.1: 92.8%)'],
                    ['32-Slot EgoMemory', 'Bearing Err 128.4° -> 3.35°'],
                    ['12-SF Skill Router', '87.7% Acc (V4.1: 93.0%)'],
                  ].map(([t1, t2], idx) => (
                    <g key={idx}>
                      <rect x="410" y={240 + idx * 46} width="288" height="39" rx="7" fill="#1b2c47" stroke="rgba(96,165,250,0.35)" />
                      <text x="422" y={257 + idx * 46} fill="#f8fafc" fontSize="9.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        {t1}
                      </text>
                      <text x="422" y={272 + idx * 46} fill="#7dd3fc" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                        {t2}
                      </text>
                    </g>
                  ))}
                </g>

                {/* Beam Phase B -> V4.1 */}
                <path
                  d="M 714 290 L 758 290"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="3"
                  className={userPaused ? 'asm-beam-paused' : 'asm-beam'}
                  markerEnd="url(#asmArr-emerald)"
                />

                {/* Column 3: V4.1 Surgical Upgrade */}
                <g className="asm-clickable" onClick={() => pickNode('wm_v41_policy')}>
                  <rect
                    x="762"
                    y="48"
                    width="330"
                    height="440"
                    rx="14"
                    fill="#0e2923"
                    stroke={ringStroke('wm_v41_policy', '#10b981')}
                    strokeWidth={ringWidth('wm_v41_policy', 2.4)}
                  />
                  <rect x="763" y="49" width="328" height="8" rx="4" fill="#10b981" />
                  <text x="927" y="80" textAnchor="middle" fill="#ecfdf5" fontSize="13" fontWeight="800" fontFamily="Inter, sans-serif">
                    WorldModel V4.1 (17.47M)
                  </text>
                  <text x="927" y="100" textAnchor="middle" fill="#6ee7b7" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                    33.61 MB · 404,364f (3-Shard) · 46.3m L4
                  </text>

                  <rect x="780" y="118" width="294" height="104" rx="10" fill="#11362d" stroke="#34d399" strokeWidth="1.5" />
                  <text x="794" y="140" fill="#6ee7b7" fontSize="10.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    +1 · 8D nav_cond [B, 8]
                  </text>
                  <text x="794" y="160" fill="#e2e8f0" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    [valid, conf, steer, near, far,
                  </text>
                  <text x="794" y="176" fill="#e2e8f0" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    turn_sev, turn_signed, dest_prox]
                  </text>
                  <text x="794" y="196" fill="#fbbf24" fontSize="9.1" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    Bias-Free Zero-at-Zero · 97.3% Flip
                  </text>
                  <text x="794" y="212" fill="#94a3b8" fontSize="8.6" fontFamily="JetBrains Mono, monospace">
                    ANE 32-scene Counterfactual: 100.0%
                  </text>

                  <rect x="780" y="238" width="294" height="106" rx="10" fill="#11362d" stroke="#fbbf24" strokeWidth="1.5" />
                  <text x="794" y="260" fill="#fde68a" fontSize="10.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    +2 · Single-Axis pedal in [-1,+1]
                  </text>
                  <text x="794" y="280" fill="#f8fafc" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    r2 = ReLU(pedal) · l2 = ReLU(-pedal)
                  </text>
                  <text x="794" y="300" fill="#34d399" fontSize="9.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    r2 * l2 === 0.0 (Math Impossible!)
                  </text>
                  <text x="794" y="320" fill="#cbd5e1" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    {t('實戰連續 23 輪 0.0000% 雙踏板衝突', '23 Consecutive Rounds 0.0000% R2+L2')}
                  </text>
                  <text x="794" y="335" fill="#94a3b8" fontSize="8.6" fontFamily="JetBrains Mono, monospace">
                    {t('入彎自動減速 turn_brake = -0.149', 'Auto turn braking: -0.149 on ANE')}
                  </text>

                  <rect x="780" y="360" width="294" height="110" rx="10" fill="rgba(16,185,129,0.18)" stroke="#6ee7b7" strokeWidth="1.4" />
                  <text x="927" y="384" textAnchor="middle" fill="#ecfdf5" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    {t('實機突破里程碑 (E222 -> E245)', 'LIVE BREAKTHROUGH (E222 -> E245)')}
                  </text>
                  <text x="927" y="406" textAnchor="middle" fill="#6ee7b7" fontSize="10.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    E245 totalNeuralSteer = 49.27%
                  </text>
                  <text x="927" y="426" textAnchor="middle" fill="#fde68a" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                    Med GPS Turns: 69.3%–78.1% Native
                  </text>
                  <text x="927" y="446" textAnchor="middle" fill="#e2e8f0" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    1.97–2.66 ms ANE @ 55–56 FPS Live
                  </text>
                </g>
              </g>
            )}

            {/* --------------------------------------------------------------
                STEP 4: Zero-Drift Surgical Transplant (dav2_distilled_v2)
               -------------------------------------------------------------- */}
            {stepIdx === 3 && (
              <g>
                <text x="28" y="30" fill="#fde68a" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('公制深度新教師 (本地 M4 · USD 0/hr)', 'METRIC DEPTH TEACHER (LOCAL M4 · USD 0/hr)')}
                </text>
                <text x="382" y="30" fill="#7dd3fc" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('VISIONV31 微創熱換解剖 (鎖死 98.3%)', 'VISIONV31 SURGICAL TRANSPLANT (98.3% LOCKED)')}
                </text>
                <text x="802" y="30" fill="#6ee7b7" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('零重訓效益與實測成果', 'ZERO-RETRAIN IMPACT')}
                </text>

                {/* Left: DAV2 Metric Teacher */}
                <g className="asm-clickable asm-glow-amber" onClick={() => pickNode('depth_neck')}>
                  <rect
                    x="28"
                    y="122"
                    width="298"
                    height="244"
                    rx="14"
                    fill="#2b1e0c"
                    stroke="#f59e0b"
                    strokeWidth="2.4"
                  />
                  <rect x="29" y="123" width="296" height="8" rx="4" fill="#f59e0b" />
                  <text x="177" y="156" textAnchor="middle" fill="#fef3c7" fontSize="12.2" fontWeight="800" fontFamily="Inter, sans-serif">
                    Depth-Anything-V2
                  </text>
                  <text x="177" y="176" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    Metric-Outdoor-Small
                  </text>
                  <rect x="46" y="194" width="262" height="72" rx="8" fill="#1c140a" stroke="rgba(251,191,36,0.45)" />
                  <text x="177" y="216" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    K_ref = 4.5 m · CAL = 1.33
                  </text>
                  <text x="177" y="236" textAnchor="middle" fill="#e2e8f0" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    d = clip(4.5 / max(Z, 4.5), 0, 1)
                  </text>
                  <text x="177" y="254" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    {t('完全相容既有 BEV k_scale 契約', '100% drop-in BEV k_scale match')}
                  </text>
                  <text x="177" y="294" textAnchor="middle" fill="#cbd5e1" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    ~8,000 0%-HUD GTA Frames
                  </text>
                  <text x="177" y="314" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    SiLog + Log-L1 + Grad + Dark Aug
                  </text>
                  <text x="177" y="344" textAnchor="middle" fill="#34d399" fontSize="10.2" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    Apple M4 MPS · Cost USD 0.00
                  </text>
                </g>

                {/* Amber Beam -> ONLY depth_neck! */}
                <path
                  d="M 326 244 L 386 244"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="3.4"
                  className={userPaused ? 'asm-beam-paused' : 'asm-beam'}
                  markerEnd="url(#asmArr-amber)"
                />

                {/* Center: VisionV31 with 98.3% Ice-Locked + 1.7% Glowing Amber depth_neck */}
                <g>
                  {/* Frozen Upper Block */}
                  <g className="asm-clickable" onClick={() => pickNode('vision_backbone')}>
                    <rect
                      x="388"
                      y="52"
                      width="360"
                      height="138"
                      rx="12"
                      fill="rgba(14,116,144,0.22)"
                      stroke="#38bdf8"
                      strokeWidth="2"
                    />
                    <text x="568" y="82" textAnchor="middle" fill="#e0f2fe" fontSize="12" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      🔒 ❄ FROZEN Backbone + z_wm
                    </text>
                    <text x="568" y="106" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontFamily="JetBrains Mono, monospace">
                      backbone + edge_stem + fuse_18 + to_z_wm
                    </text>
                    <text x="568" y="130" textAnchor="middle" fill="#34d399" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      SHA-256 Bit-Exact: drift = 0.000e+00
                    </text>
                    <text x="568" y="154" textAnchor="middle" fill="#cbd5e1" fontSize="9.3" fontFamily="JetBrains Mono, monospace">
                      {t('WorldModel V4.1 吃同一個 z_wm · 0 秒重訓！', 'WM V4.1 reads identical z_wm -> 0s retrain!')}
                    </text>
                  </g>

                  {/* Glowing Amber Hot-Swapped depth_neck */}
                  <g className="asm-clickable asm-glow-amber" onClick={() => pickNode('depth_neck')}>
                    <rect
                      x="388"
                      y="204"
                      width="360"
                      height="96"
                      rx="12"
                      fill="rgba(245,158,11,0.22)"
                      stroke={ringStroke('depth_neck', '#fbbf24')}
                      strokeWidth={ringWidth('depth_neck', 3)}
                    />
                    <text x="568" y="232" textAnchor="middle" fill="#fef3c7" fontSize="12.6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      🔥 ONLY TRAINABLE: depth_neck
                    </text>
                    <text x="568" y="256" textAnchor="middle" fill="#fde68a" fontSize="10.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                      151,233 params (1.66% of VisionV31)
                    </text>
                    <text x="568" y="280" textAnchor="middle" fill="#ffffff" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                      depth [1, 1, 144, 256] -&gt; dav2_distilled_v2
                    </text>
                  </g>

                  {/* Frozen Lower 12 Heads */}
                  <g className="asm-clickable" onClick={() => pickNode('sem_neck')}>
                    <rect
                      x="388"
                      y="314"
                      width="360"
                      height="156"
                      rx="12"
                      fill="rgba(14,116,144,0.20)"
                      stroke="#38bdf8"
                      strokeWidth="1.8"
                    />
                    <text x="568" y="344" textAnchor="middle" fill="#e0f2fe" fontSize="11.6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      🔒 ❄ FROZEN Other 12 Heads
                    </text>
                    <text x="568" y="368" textAnchor="middle" fill="#bae6fd" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                      sem_neck · det_hm · det_wh · clip_head
                    </text>
                    <text x="568" y="390" textAnchor="middle" fill="#bae6fd" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                      game_state · qte · nav_aux · s0_* · cam_pose
                    </text>
                    <text x="568" y="420" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                      8,954,881 / 9,106,114 params LOCKED
                    </text>
                    <text x="568" y="446" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono, monospace">
                      requires_grad = False · .eval() every epoch
                    </text>
                  </g>
                </g>

                {/* Beam -> Impact Box */}
                <path
                  d="M 748 252 L 796 252"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="3"
                  className={userPaused ? 'asm-beam-paused' : 'asm-beam'}
                  markerEnd="url(#asmArr-emerald)"
                />

                {/* Right: Verified Zero-Leak Metrics */}
                <g className="asm-clickable" onClick={() => pickNode('depth_neck')}>
                  <rect x="800" y="64" width="292" height="392" rx="14" fill="#0d2621" stroke="#10b981" strokeWidth="2.2" />
                  <text x="946" y="96" textAnchor="middle" fill="#ecfdf5" fontSize="12" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    {t('400 幀零洩漏未見評測', '400 UNSEEN ZERO-LEAK EVAL')}
                  </text>
                  {[
                    ['M4 Pure-ANE Latency', '2.826 ms (+0.00 ms!)', '#38bdf8'],
                    ['Unseen Dark AbsRel', '-64.6% Error Drop!', '#fbbf24'],
                    ['Metric RMSE (Overall)', '20.89m -> 5.23m (4.0x)', '#34d399'],
                    ['SiLog / AbsRel', '34.5->18.1 / 0.62->0.18', '#6ee7b7'],
                    ['Threshold Acc d1', '44.73% -> 76.33%', '#6ee7b7'],
                    ['E235 Dark Wall Pin', '50.7m -> 20.9m (GT 18.1m)', '#fde68a'],
                  ].map(([k, v, c], i) => (
                    <g key={i}>
                      <rect x="816" y={114 + i * 54} width="260" height="44" rx="8" fill="#13332b" stroke="rgba(52,211,153,0.35)" />
                      <text x="828" y={132 + i * 54} fill="#94a3b8" fontSize="8.9" fontFamily="JetBrains Mono, monospace">
                        {k}
                      </text>
                      <text x="828" y={149 + i * 54} fill={c} fontSize="10.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                        {v}
                      </text>
                    </g>
                  ))}
                </g>
              </g>
            )}

            {/* --------------------------------------------------------------
                STEP 5: Live 60 FPS Production Assembly (ANE + Metal GPU + CPU)
               -------------------------------------------------------------- */}
            {stepIdx === 4 && (
              <g>
                <text x="28" y="30" fill="#6ee7b7" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('APPLE M4 異質三引擎平行實機拼裝 (55–56 FPS 零搶佔)', 'APPLE M4 HETEROGENEOUS 3-ENGINE LIVE STACK (55-56 FPS · ZERO CONTENTION)')}
                </text>

                {/* Input PS5 Frame */}
                <rect x="28" y="182" width="142" height="128" rx="12" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
                <text x="99" y="216" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">
                  PS5 Chiaki
                </text>
                <text x="99" y="238" textAnchor="middle" fill="#7dd3fc" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                  720p 60Hz RGB
                </text>
                <text x="99" y="258" textAnchor="middle" fill="#34d399" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                  0%-HUD Stream
                </text>
                <text x="99" y="282" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                  288x512 FP16
                </text>

                {/* Lane 1: Apple Neural Engine (~5.0 ms) */}
                <rect x="206" y="48" width="602" height="184" rx="14" fill="rgba(37,99,235,0.13)" stroke="#38bdf8" strokeWidth="1.8" />
                <text x="224" y="72" fill="#7dd3fc" fontSize="10.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  LANE 1 · APPLE M4 PURE-ANE (~5.0 ms TOTAL · 0% METAL GPU)
                </text>

                {/* VisionV31 dav2_v2 */}
                <g className="asm-clickable" onClick={() => pickNode('depth_neck')}>
                  <rect
                    x="224"
                    y="88"
                    width="246"
                    height="126"
                    rx="11"
                    fill="#13263d"
                    stroke={ringStroke('depth_neck', '#fbbf24')}
                    strokeWidth={ringWidth('depth_neck', 2)}
                  />
                  <text x="347" y="114" textAnchor="middle" fill="#f8fafc" fontSize="11.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    VisionV31 (dav2_v2)
                  </text>
                  <text x="347" y="135" textAnchor="middle" fill="#fbbf24" fontSize="9.6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    5.461M · 2.826 ms ANE
                  </text>
                  <text x="347" y="158" textAnchor="middle" fill="#bae6fd" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    -&gt; z_wm [64x18x32]
                  </text>
                  <text x="347" y="177" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    -&gt; Metric Depth + Sem8 + Det6
                  </text>
                  <text x="347" y="196" textAnchor="middle" fill="#cbd5e1" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    -&gt; State13 + QTE4 + CamPose
                  </text>
                </g>

                {/* WM V4.1 */}
                <g className="asm-clickable" onClick={() => pickNode('wm_v41_policy')}>
                  <rect
                    x="534"
                    y="88"
                    width="256"
                    height="126"
                    rx="11"
                    fill="#0f2c27"
                    stroke={ringStroke('wm_v41_policy', '#34d399')}
                    strokeWidth={ringWidth('wm_v41_policy', 2)}
                  />
                  <text x="662" y="114" textAnchor="middle" fill="#ecfdf5" fontSize="11.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    WorldModel V4.1
                  </text>
                  <text x="662" y="135" textAnchor="middle" fill="#34d399" fontSize="9.6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    17.47M · 1.97–2.66 ms ANE
                  </text>
                  <text x="662" y="158" textAnchor="middle" fill="#fde68a" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    + 8D nav_cond + 32-Slot Mem
                  </text>
                  <text x="662" y="177" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    -&gt; act_chunk[4x5] (Single Pedal)
                  </text>
                  <text x="662" y="196" textAnchor="middle" fill="#cbd5e1" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    -&gt; flow_1f + PhysRisk11 + Skill12
                  </text>
                </g>

                {/* Lane 2: Metal GPU (~0.20-0.85 ms) */}
                <rect x="206" y="252" width="602" height="148" rx="14" fill="rgba(124,58,237,0.14)" stroke="#a78bfa" strokeWidth="1.8" />
                <text x="224" y="276" fill="#c4b5fd" fontSize="10.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  LANE 2 · APPLE M4 METAL GPU (~0.20–0.85 ms · PARALLEL 3D GEOMETRY RADAR)
                </text>

                <g className="asm-clickable" onClick={() => pickNode('bev_3d_voxel')}>
                  <rect
                    x="224"
                    y="290"
                    width="566"
                    height="94"
                    rx="11"
                    fill="#1e1738"
                    stroke={ringStroke('bev_3d_voxel', '#a78bfa')}
                    strokeWidth={ringWidth('bev_3d_voxel', 2.2)}
                  />
                  <text x="244" y="316" fill="#f5f3ff" fontSize="11.6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    BEV V3.1 (0.197 ms) + Cand F 48x48x8 3D Occupancy Voxel (72 KB FP16)
                  </text>
                  <text x="244" y="340" fill="#c4b5fd" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                    Collision Band 0.35–2.10m vs Overhead Pass-Through 2.10–2.80m
                  </text>
                  <text x="244" y="364" fill="#6ee7b7" fontSize="9.6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    12-Clip Unseen: 99.81% Static Clean · 0.78% False Brake · 1,883ms Lead!
                  </text>
                </g>

                {/* Lane 3: CPU (<0.1 ms) */}
                <rect x="206" y="418" width="602" height="76" rx="14" fill="rgba(16,185,129,0.13)" stroke="#10b981" strokeWidth="1.8" />
                <g className="asm-clickable" onClick={() => pickNode('skill_guard_fsm')}>
                  <rect
                    x="220"
                    y="428"
                    width="574"
                    height="56"
                    rx="9"
                    fill="#0d2520"
                    stroke={ringStroke('skill_guard_fsm', '#34d399')}
                    strokeWidth={ringWidth('skill_guard_fsm', 1.6)}
                  />
                  <text x="238" y="451" fill="#ecfdf5" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    LANE 3 · CPU (&lt;0.1 ms): Slot-2 Skill FSM (17 SF) + Slot-1 Guard FSM (K2–K6)
                  </text>
                  <text x="238" y="472" fill="#6ee7b7" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    0.0000% Dual-Pedal (23 rounds) · 0.00% TriLeak · 49.27% Neural Steer
                  </text>
                </g>

                {/* Right Output: 60Hz Virtual DualSense */}
                <rect x="862" y="164" width="230" height="176" rx="14" fill="#0d2922" stroke="#10b981" strokeWidth="2.4" />
                <text x="977" y="198" textAnchor="middle" fill="#ecfdf5" fontSize="12.6" fontWeight="800" fontFamily="Inter, sans-serif">
                  🎮 60Hz DualSense
                </text>
                <text x="977" y="222" textAnchor="middle" fill="#6ee7b7" fontSize="10.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  55–56 FPS Live Loop
                </text>
                <text x="977" y="248" textAnchor="middle" fill="#fde68a" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                  E222 Peak: +44,195.2
                </text>
                <text x="977" y="268" textAnchor="middle" fill="#fde68a" fontSize="9.6" fontFamily="JetBrains Mono, monospace">
                  6/6 MEGA-SELL (+USD 11,885)
                </text>
                <text x="977" y="294" textAnchor="middle" fill="#bae6fd" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                  E247 U_eff: 75.1% · 0.0s Dead
                </text>
                <text x="977" y="318" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                  Shadow-Verified &gt;= 99% Gate
                </text>

                {/* Animated Live Concurrency Pulses */}
                <path d="M 170 226 L 222 152" fill="none" stroke="#38bdf8" strokeWidth="2.6" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-blue)" />
                <path d="M 470 150 L 532 150" fill="none" stroke="#38bdf8" strokeWidth="2.6" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-blue)" />
                <path d="M 347 214 L 347 288" fill="none" stroke="#a78bfa" strokeWidth="2.6" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-violet)" />
                <path d="M 790 152 L 860 220" fill="none" stroke="#34d399" strokeWidth="2.6" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-emerald)" />
                <path d="M 790 338 L 860 262" fill="none" stroke="#a78bfa" strokeWidth="2.6" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-violet)" />
                <path d="M 794 456 C 836 456, 840 310, 860 296" fill="none" stroke="#34d399" strokeWidth="2.6" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-emerald)" />
              </g>
            )}

            {/* --------------------------------------------------------------
                STEP 6: Rejected Parallel Branch: V5.0 (V-JEPA 2) Circuit Breaker
               -------------------------------------------------------------- */}
            {stepIdx === 5 && (
              <g>
                <text x="28" y="30" fill="#fda4af" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {t('V5.0 平行消融支線 (V-JEPA 2 ViT-L 純潛空間蒸餾)', 'V5.0 PARALLEL ABLATION (V-JEPA 2 ViT-L PURE-LATENT DISTILLATION)')}
                </text>

                {/* Teacher V-JEPA 2 */}
                <g className="asm-clickable" onClick={() => pickNode('v50_jepa_branch')}>
                  <rect x="28" y="62" width="252" height="178" rx="13" fill="#231429" stroke="#c084fc" strokeWidth="2" />
                  <text x="154" y="92" textAnchor="middle" fill="#f3e8ff" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">
                    V-JEPA 2 ViT-L (300M)
                  </text>
                  <text x="154" y="114" textAnchor="middle" fill="#d8b4fe" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    vjepa2-vitl-fpc64-256
                  </text>
                  <text x="154" y="142" textAnchor="middle" fill="#e2e8f0" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    16-frame Tubelet Latent
                  </text>
                  <text x="154" y="164" textAnchor="middle" fill="#e2e8f0" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    315,006 GTA VI Frames
                  </text>
                  <text x="154" y="192" textAnchor="middle" fill="#fda4af" fontSize="9.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    0.0 Pixel / Depth Grad!
                  </text>
                  <text x="154" y="216" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    Masked-Only Latent L1/Cos
                  </text>
                </g>

                <path d="M 280 150 L 326 150" fill="none" stroke="#c084fc" strokeWidth="2.8" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-violet)" />

                {/* Student VisionV50 */}
                <g className="asm-clickable" onClick={() => pickNode('v50_jepa_branch')}>
                  <rect
                    x="328"
                    y="62"
                    width="268"
                    height="178"
                    rx="13"
                    fill="#261321"
                    stroke={ringStroke('v50_jepa_branch', '#fb7185')}
                    strokeWidth={ringWidth('v50_jepa_branch', 2)}
                  />
                  <text x="462" y="92" textAnchor="middle" fill="#fff1f2" fontSize="11.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    VisionV50_JEPADistilled
                  </text>
                  <text x="462" y="114" textAnchor="middle" fill="#fda4af" fontSize="9.6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    10.591M deploy (vs 5.461M V31)
                  </text>
                  <text x="462" y="140" textAnchor="middle" fill="#e2e8f0" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    z_jepa [64x18x32] + TemporalDelta
                  </text>
                  <text x="462" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    Matched 600-step Stop-Grad Probes
                  </text>
                  <text x="462" y="192" textAnchor="middle" fill="#fbbf24" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                    Motion Mag r: 15.4x (0.177 vs 0.012)
                  </text>
                  <text x="462" y="216" textAnchor="middle" fill="#fda4af" fontSize="9.4" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    RGB -6.35 dB · Depth MAE 1.54x Worse
                  </text>
                </g>

                <path d="M 596 150 L 642 150" fill="none" stroke="#fb7185" strokeWidth="3" className={userPaused ? 'asm-beam-paused' : 'asm-beam'} markerEnd="url(#asmArr-rose)" />

                {/* 3-Gate Circuit Breaker Wall */}
                <g className="asm-clickable asm-glow-red" onClick={() => pickNode('v50_jepa_branch')}>
                  <rect x="644" y="48" width="448" height="232" rx="14" fill="#2c0b16" stroke="#e11d48" strokeWidth="2.8" />
                  <rect x="645" y="49" width="446" height="9" rx="4" fill="#e11d48" />
                  <text x="868" y="82" textAnchor="middle" fill="#ffe4e6" fontSize="13.2" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    🛑 CIRCUIT BREAKER: HALT_SAVE_COMPUTE
                  </text>

                  {/* Gate 1 FAIL */}
                  <rect x="662" y="98" width="412" height="50" rx="8" fill="rgba(225,29,72,0.28)" stroke="#fb7185" strokeWidth="1.5" />
                  <text x="676" y="119" fill="#ffe4e6" fontSize="10.4" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    ❌ GATE 1 FAIL · +5f Flow EPE: 10.830 vs 10.146 px
                  </text>
                  <text x="676" y="138" fill="#fda4af" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    R^2 = -0.2613 · Occluded EPE 15.95 vs 11.44 px
                  </text>

                  {/* Gate 2 PASS */}
                  <rect x="662" y="156" width="200" height="46" rx="8" fill="rgba(16,185,129,0.16)" stroke="#34d399" strokeWidth="1.2" />
                  <text x="674" y="176" fill="#6ee7b7" fontSize="9.6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    ✅ GATE 2 PASS (5/5)
                  </text>
                  <text x="674" y="193" fill="#cbd5e1" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    Photo Const: 0.988 vs 0.958
                  </text>

                  {/* Gate 3 PASS */}
                  <rect x="874" y="156" width="200" height="46" rx="8" fill="rgba(16,185,129,0.16)" stroke="#34d399" strokeWidth="1.2" />
                  <text x="886" y="176" fill="#6ee7b7" fontSize="9.6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    ✅ GATE 3 PASS (&gt;20 dB)
                  </text>
                  <text x="886" y="193" fill="#cbd5e1" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                    22.39 dB (but -6.35 vs V31!)
                  </text>

                  <text x="868" y="226" textAnchor="middle" fill="#fde68a" fontSize="9.6" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {t('獨立重現 V-JEPA 2.1 論文診斷：純掩碼損失模糊密集幾何！', 'Independently reproduces V-JEPA 2.1: masked-only loss blurs dense geometry!')}
                  </text>
                  <text x="868" y="254" textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                    advanceToStage3 = false · GCP VM TERMINATED (USD 0/hr)
                  </text>
                </g>

                {/* Winning Production Stack Retained Below */}
                <rect x="28" y="316" width="1064" height="174" rx="14" fill="#0d2621" stroke="#10b981" strokeWidth="2.2" />
                <text x="50" y="348" fill="#6ee7b7" fontSize="12" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  ✅ {t('勝出並保留之量產組合 (WINNING PRODUCTION ASSEMBLY)', 'WINNING PRODUCTION ASSEMBLY RETAINED')}
                </text>
                {[
                  { x: 50, w: 238, t1: 'VisionV31 + DAV2 v2', t2: '5.461M · 2.826 ms ANE', t3: 'RMSE 5.23m · Dark -64.6%' },
                  { x: 310, w: 238, t1: 'WorldModel V4.1', t2: '17.47M · 1.97-2.66 ms ANE', t3: '8D Nav + 0.0000% R2+L2' },
                  { x: 570, w: 244, t1: '48x48x8 3D Voxel', t2: '72 KB FP16 · Metal GPU', t3: '99.81% Clean · 0.78% False' },
                  { x: 836, w: 234, t1: 'Skill FSM + Guard K6', t2: '<0.1 ms CPU · 60Hz', t3: '49.27% Steer · 6/6 Sells' },
                ].map((box, i) => (
                  <g key={i}>
                    <rect x={box.x} y="366" width={box.w} height="104" rx="10" fill="#13332b" stroke="#34d399" strokeWidth="1.4" />
                    <text x={box.x + box.w / 2} y="394" textAnchor="middle" fill="#ecfdf5" fontSize="11.2" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      {box.t1}
                    </text>
                    <text x={box.x + box.w / 2} y="420" textAnchor="middle" fill="#6ee7b7" fontSize="9.4" fontFamily="JetBrains Mono, monospace">
                      {box.t2}
                    </text>
                    <text x={box.x + box.w / 2} y="446" textAnchor="middle" fill="#fde68a" fontSize="9.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                      {box.t3}
                    </text>
                    {i < 3 && (
                      <path
                        d={`M ${box.x + box.w} 418 L ${box.x + box.w + 20} 418`}
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="2.4"
                        markerEnd="url(#asmArr-emerald)"
                      />
                    )}
                  </g>
                ))}
              </g>
            )}
          </svg>
        </div>

        {/* ================================================================
            CLICK-TO-INSPECT SELECTED MODULE / HEAD DETAIL DRAWER
           ================================================================ */}
        <div
          data-testid="asm-node-inspector"
          style={{
            padding: '15px 18px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-elevated)',
            border: '1.5px solid var(--accent-primary-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <Sparkles size={15} style={{ color: 'var(--accent-primary)' }} />
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.04rem', color: 'var(--ink-primary)' }}>
                {t(selectedEntry.headLabel_zh, selectedEntry.headLabel_en)}
              </strong>
              <span className="mono-badge muted" style={{ fontSize: '0.68rem' }}>
                {selectedEntry.params}
              </span>
            </div>
            <span className={`mono-badge ${STATUS_BADGE[selectedEntry.status].cls}`} style={{ fontSize: '0.7rem', fontWeight: 700 }}>
              {selectedEntry.status === 'halted' ? <XCircle size={12} /> : selectedEntry.status === 'stripped' ? <Scissors size={12} /> : <CheckCircle2 size={12} />}
              {t(selectedEntry.disposition_zh, selectedEntry.disposition_en)}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: '0.8rem' }}>
            <div style={{ padding: '9px 11px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 3 }}>
                {t('精確 HEAD 與張量形狀', 'EXACT HEAD & TENSOR SHAPE')}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-primary)', fontWeight: 700, wordBreak: 'break-word' }}>
                {selectedEntry.headName}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--ink-secondary)', marginTop: 3, wordBreak: 'break-word' }}>
                {selectedEntry.tensorShape}
              </div>
            </div>

            <div style={{ padding: '9px 11px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 3 }}>
                {t('對齊之教師 / 監督來源', 'ALIGNED TEACHER / SUPERVISION')}
              </div>
              <div style={{ color: 'var(--ink-primary)', lineHeight: 1.48 }}>
                {t(selectedEntry.teacher_zh, selectedEntry.teacher_en)}
              </div>
            </div>

            <div style={{ padding: '9px 11px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 3 }}>
                {t('損失函數與訓練協議', 'LOSS FUNCTION & PROTOCOL')}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--ink-secondary)', lineHeight: 1.48 }}>
                {t(selectedEntry.loss_zh, selectedEntry.loss_en)}
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.82rem', lineHeight: 1.54, color: 'var(--ink-primary)', paddingTop: 4 }}>
            <strong style={{ color: 'var(--accent-primary)', marginRight: 6 }}>
              {t('拼裝與取捨理由：', 'Why This Design:')}
            </strong>
            {t(selectedEntry.why_zh, selectedEntry.why_en)}
          </div>
        </div>

        {/* ================================================================
            INTERACTIVE HEAD <-> TEACHER ALIGNMENT REFERENCE MATRIX
           ================================================================ */}
        <div
          data-testid="asm-alignment-matrix"
          style={{
            padding: '14px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
              <Filter size={14} style={{ color: 'var(--accent-primary)' }} />
              <span>
                {t('全系統 Head ↔ Teacher 精確對齊總表（點擊任一列同步跳轉動畫步驟）', 'Complete Head <-> Teacher Alignment Matrix (Click any row to inspect & jump)')}
              </span>
            </div>

            <div className="pill-tabs">
              {(
                [
                  ['all', '全部', 'All'],
                  ['deployed', '常駐 ANE', 'Deployed ANE'],
                  ['frozen', '位元冰封', 'Frozen'],
                  ['stripped', '推論拔除', 'Stripped'],
                  ['hotswapped', 'DAV2 熱換', 'Hot-Swapped'],
                  ['runtime_gpu_cpu', 'GPU / CPU', 'GPU / CPU'],
                  ['halted', 'V5.0 停損', 'Halted V5.0'],
                ] as const
              ).map(([key, zh, en]) => (
                <button
                  key={key}
                  type="button"
                  data-testid={`asm-filter-${key}`}
                  className={`pill-tab ${matrixFilter === key ? 'active' : ''}`}
                  style={{ padding: '3px 9px', fontSize: '0.71rem' }}
                  onClick={() => setMatrixFilter(key)}
                >
                  {t(zh, en)}
                </button>
              ))}
            </div>
          </div>

          <div className="paper-table-wrap">
            <table className="paper-table" style={{ fontSize: '0.78rem' }}>
              <thead>
                <tr>
                  <th>{t('模組 / Head', 'Module / Head')}</th>
                  <th>{t('對齊 Teacher / 監督源', 'Aligned Teacher / Target')}</th>
                  <th>{t('張量形狀與參數量', 'Tensor Shape & Params')}</th>
                  <th>{t('CoreML 匯出與實機狀態', 'Deploy Disposition')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredMatrix.map((row) => {
                  const isSel = row.id === selectedId;
                  const bdg = STATUS_BADGE[row.status];
                  return (
                    <tr
                      key={row.id}
                      onClick={() => {
                        setSelectedId(row.id);
                        setUserPaused(true);
                        if (!row.stepIds.includes(stepIdx)) {
                          setStepIdx(row.stepIds[0]);
                        }
                      }}
                      style={{
                        cursor: 'pointer',
                        background: isSel ? 'var(--accent-primary-soft)' : undefined,
                      }}
                    >
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
                          {row.headName}
                        </div>
                        <div style={{ fontSize: '0.71rem', color: 'var(--ink-muted)' }}>
                          {t(row.stageGroup_zh, row.stageGroup_en)}
                        </div>
                      </td>
                      <td style={{ color: 'var(--ink-secondary)' }}>
                        {t(row.teacher_zh, row.teacher_en)}
                      </td>
                      <td>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-primary)' }}>
                          {row.params}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--ink-muted)' }}>
                          {row.tensorShape}
                        </div>
                      </td>
                      <td>
                        <span className={`mono-badge ${bdg.cls}`} style={{ fontSize: '0.67rem', whiteSpace: 'nowrap' }}>
                          {t(bdg.zh, bdg.en)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '程式碼驗證來源：models_v3.py · distill_v31_depth_dav2.py · gcp_v40_step2_world_model.py · models_v41.py · v50_models.py',
            'Code-verified from models_v3.py, distill_v31_depth_dav2.py, gcp_v40_step2_world_model.py, models_v41.py, and v50_models.py'
          )}
        </span>
        <span>
          {t('6 步互動動畫 · 14 條 Head↔Teacher 精確契約 · 點擊即查張量與去留', '6 animated steps · 14 exact Head<->Teacher contracts · click to inspect')}
        </span>
      </div>
    </div>
  );
};
