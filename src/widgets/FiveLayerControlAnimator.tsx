import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Target,
  Brain,
  Camera,
  Cpu,
  Zap,
  ShieldCheck,
  Gauge,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { SlideLang } from '../slides/slideI18n';

interface Props {
  slideLang?: SlideLang;
  titleOverride?: string;
}

interface StepCopy {
  stepTag: string;
  shortTitle: string;
  headline: string;
  analogy: string;
  signalLabel: string;
  detail: string;
  metric: string;
}

interface StepDef {
  id: number;
  accent: string;
  activeNodes: string[];
  activeEdges: string[];
  copy: Record<SlideLang, StepCopy>;
}

const STEPS: StepDef[] = [
  {
    id: 0,
    accent: '#818cf8',
    activeNodes: ['goal'],
    activeEdges: ['e_goal_s2'],
    copy: {
      zh: {
        stepTag: 'STEP 1 · 目標生成',
        shortTitle: '1. 目標生成',
        headline: '頂層任務意圖進入：從「偷車 → 逃逸 → 賣車」生成高階任務目標',
        analogy: '就像你坐進副駕先說一句：「去偷一台超跑開到修車廠賣掉！」',
        signalLabel: 'Mission Intent: Steal & Sell Car',
        detail: '任務目標不直接碰任何手把按鍵，而是把長程意圖交給 S2 戰略大腦拆解為有序子目標鏈。',
        metric: 'Long-Horizon Intent',
      },
      en: {
        stepTag: 'STEP 1 · GOAL GENERATION',
        shortTitle: '1. Goal Intent',
        headline: 'Top-Level Mission Intent Enters: "Steal & Sell Car" Dispatched Downward',
        analogy: 'Like telling your co-driver: "Grab a fast car and deliver it to Pay \'n\' Spray!"',
        signalLabel: 'Mission Intent: Steal & Sell Car',
        detail: 'The mission layer never touches DualSense sticks directly; it hands the high-level objective to the S2 strategic brain.',
        metric: 'Long-Horizon Intent',
      },
      kr: {
        stepTag: 'STEP 1 · 목표 생성',
        shortTitle: '1. 목표 생성',
        headline: '최상위 미션 의도 입력: "차량 탈취 → 도주 → 매각" 장기 목표 하달',
        analogy: '조수석에서 "스포츠카를 훔쳐 정비소로 가서 팔자!"라고 지시하는 것과 같습니다.',
        signalLabel: 'Mission Intent: Steal & Sell Car',
        detail: '목표 계층은 DualSense 스틱을 직접 조작하지 않고, 장기 의도를 S2 전략 두뇌에 전달해 하위 목표로 분해합니다.',
        metric: 'Long-Horizon Intent',
      },
      jp: {
        stepTag: 'STEP 1 · 目標生成',
        shortTitle: '1. 目標生成',
        headline: '最上位ミッション意図の生成：「車両奪取 → 逃走 → 売却」を下位へ指示',
        analogy: '助手席から「スーパーカーを奪って整備工場で売ろう！」と方針を出す段階です。',
        signalLabel: 'Mission Intent: Steal & Sell Car',
        detail: '目標層はコントローラを直接触らず、長期タスクを S2 戦略脳へ渡して段階的なサブ目標へ分解します。',
        metric: 'Long-Horizon Intent',
      },
    },
  },
  {
    id: 1,
    accent: '#a78bfa',
    activeNodes: ['goal', 's2', 's1'],
    activeEdges: ['e_goal_s2', 'e_s2_s1', 'e_s1_sf'],
    copy: {
      zh: {
        stepTag: 'STEP 2 · S2 戰略 + S1 狀態機',
        shortTitle: '2. S2 + S1 判斷',
        headline: 'S2 戰略 VLM (0.5–1 Hz) ＋ S1 13 類語意狀態拆解子目標',
        analogy: '大腦皮質確認「我現在走路還是在車裡？有沒有掉水裡？」再派發下一個任務！',
        signalLabel: 'Sub-Goal: Find Car -> Lockpick -> Drive to Pay \'n\' Spray',
        detail: 'S2 慢思考規劃戰略（找車 → 撬鎖 → 開往修車廠），S1 精準辨識 13 類場景（on_foot / in_vehicle / water / menu）杜絕跨階段亂按。',
        metric: 'S2 0.5–1 Hz · S1 13-Class',
      },
      en: {
        stepTag: 'STEP 2 · S2 VLM + S1 SEMANTIC STATE',
        shortTitle: '2. S2 + S1 State',
        headline: 'S2 Strategic VLM (0.5–1 Hz) + S1 13-Class Semantic State Dispatch Sub-Goal',
        analogy: 'The cortex checks "Am I on foot, inside a car, in water, or in a menu?" before picking the next step.',
        signalLabel: 'Sub-Goal: Find Car -> Lockpick -> Drive to Pay \'n\' Spray',
        detail: 'S2 decomposes long-horizon strategy while S1 classifies 13 live game states so driving logic never fires on foot or inside menus.',
        metric: 'S2 0.5–1 Hz · S1 13-Class',
      },
      kr: {
        stepTag: 'STEP 2 · S2 전략 + S1 상태 분류',
        shortTitle: '2. S2 + S1 판단',
        headline: 'S2 전략 VLM (0.5–1 Hz) + S1 13클래스 시맨틱 상태가 하위 목표 배정',
        analogy: '대뇌 피질이 "지금 도보인가, 차 안인가, 물속인가, 메뉴인가?"를 확인한 뒤 다음 단계를 지시합니다.',
        signalLabel: 'Sub-Goal: Find Car -> Lockpick -> Drive to Pay \'n\' Spray',
        detail: 'S2가 전략을 분해하고 S1이 13종 게임 상태(on_foot/in_vehicle/water/menu)를 판별해 오동작을 차단합니다.',
        metric: 'S2 0.5–1 Hz · S1 13-Class',
      },
      jp: {
        stepTag: 'STEP 2 · S2 戦略 + S1 意味状態',
        shortTitle: '2. S2 + S1 判断',
        headline: 'S2 戦略 VLM (0.5–1 Hz) ＋ S1 13クラス意味状態がサブ目標を配信',
        analogy: '大脳皮質が「今は徒歩？乗車中？水中？メニュー画面？」を確認してから次の手順を指示します。',
        signalLabel: 'Sub-Goal: Find Car -> Lockpick -> Drive to Pay \'n\' Spray',
        detail: 'S2 が長期戦略を分解し、S1 が 13 種の場面状態（on_foot / in_vehicle / water / menu）を識別して誤爆を防ぎます。',
        metric: 'S2 0.5–1 Hz · S1 13-Class',
      },
    },
  },
  {
    id: 2,
    accent: '#38bdf8',
    activeNodes: ['ps5', 'rgb'],
    activeEdges: ['e_ps5_rgb', 'e_rgb_vision', 'e_rgb_audio'],
    copy: {
      zh: {
        stepTag: 'STEP 3 · 60 FPS RGB + 48 kHz 串流進入',
        shortTitle: '3. RGB + 音訊輸入',
        headline: 'PS5 原生畫面（60 FPS RGB）＋ 48 kHz 音訊經 libchiaki（~20 ms）注入感知脊柱',
        analogy: '把原本 380 ms 的雲端近視眼，換成 ~20 ms 零延遲的高速視神經＋耳蝸！',
        signalLabel: 'RGB [3×288×512] @ 60 Hz + 48 kHz Int16 PCM Audio',
        detail: '完全不碰 PS5 記憶體與 API！僅靠 Vic 移植的原生 C libchiaki 串流，每秒 60 幀畫面與 48 kHz 音訊同步流入 Apple M4。',
        metric: '~20 ms libchiaki · 60 FPS',
      },
      en: {
        stepTag: 'STEP 3 · 60 FPS RGB + 48 kHz AUDIO INGRESS',
        shortTitle: '3. RGB + Audio',
        headline: 'PS5 60 FPS RGB Frame + 48 kHz Audio Stream via Native libchiaki (~20 ms)',
        analogy: 'Replacing a 380 ms laggy window capture with a ~20 ms optic + auditory nerve!',
        signalLabel: 'RGB [3×288×512] @ 60 Hz + 48 kHz Int16 PCM Audio',
        detail: 'Zero PS5 RAM or game APIs! Native C libchiaki streams 60 Hz raw RGB frames and 48 kHz PCM audio directly into Apple M4 memory.',
        metric: '~20 ms libchiaki · 60 FPS',
      },
      kr: {
        stepTag: 'STEP 3 · 60 FPS RGB + 48 kHz 오디오 입력',
        shortTitle: '3. RGB + 오디오',
        headline: 'PS5 60 FPS RGB 프레임 + 48 kHz 오디오가 네이티브 libchiaki (~20 ms)로 유입',
        analogy: '380 ms 지연 화면 캡처를 ~20 ms 초저지연 시신경과 청신경으로 교체한 것입니다!',
        signalLabel: 'RGB [3×288×512] @ 60 Hz + 48 kHz Int16 PCM Audio',
        detail: 'PS5 메모리나 API 접근 없이 네이티브 C libchiaki로 60 Hz 영상과 48 kHz 오디오가 Apple M4 지각 파이프라인에 들어옵니다.',
        metric: '~20 ms libchiaki · 60 FPS',
      },
      jp: {
        stepTag: 'STEP 3 · 60 FPS RGB + 48 kHz 音声入力',
        shortTitle: '3. RGB + 音声入力',
        headline: 'PS5 の 60 FPS RGB 映像＋48 kHz 音声がネイティブ libchiaki（~20 ms）で流入',
        analogy: '380 ms 遅れの画面キャプチャを、~20 ms の高速な視神経・聴神経へ刷新！',
        signalLabel: 'RGB [3×288×512] @ 60 Hz + 48 kHz Int16 PCM Audio',
        detail: 'PS5 のメモリや API には一切触れず、ネイティブ C 版 libchiaki 経由で 60 Hz 映像と 48 kHz 音声を Apple M4 へ同期供給します。',
        metric: '~20 ms libchiaki · 60 FPS',
      },
    },
  },
  {
    id: 3,
    accent: '#10b981',
    activeNodes: ['rgb', 'vision', 'wm', 'bev', 'audio'],
    activeEdges: ['e_rgb_vision', 'e_rgb_audio', 'e_vision_wm', 'e_vision_bev', 'e_wm_sf', 'e_bev_sf', 'e_audio_sf'],
    copy: {
      zh: {
        stepTag: 'STEP 4 · VisionV31 → z_wm → 三路並行感知腦',
        shortTitle: '4. 視覺/世界/3D/音訊',
        headline: 'VisionV31 (2.83 ms ANE) 吐出 z_wm [64×18×32] ＋ 深度 → 同步餵給世界模型、3D 體素與音訊 FFT',
        analogy: '單張畫面一進來，ANE 算未來物理＋動作、GPU 建 3D 體素地圖、CPU 聽撞擊聲——三顆晶片零互搶！',
        signalLabel: 'z_wm [64×18×32] + Depth -> WM V4.1 (1.89ms ANE) | BEV 3D (0.22ms GPU) | FFT (0.15ms CPU)',
        detail: 'VisionV31 壓縮 12× 潛空間 z_wm 與公制深度；WorldModel V4.1 預測未來 10 步與動作塊；BEV V3.4 建 48×64×8 3D 體素；48 kHz FFT 偵測 7 類音效。',
        metric: '4.72 ms ANE · 0.22 ms GPU · 0.15 ms CPU',
      },
      en: {
        stepTag: 'STEP 4 · VISIONV31 -> z_wm -> TRI-BRAIN PERCEPTION',
        shortTitle: '4. Vision/WM/3D/Audio',
        headline: 'VisionV31 (2.83 ms ANE) Outputs z_wm [64×18×32] + Depth -> Feeds WorldModel, 3D Voxels & Audio FFT',
        analogy: 'One frame triggers ANE physics+policy, GPU 3D voxels, and CPU audio FFT in parallel with zero silicon contention!',
        signalLabel: 'z_wm [64×18×32] + Depth -> WM V4.1 (1.89ms ANE) | BEV 3D (0.22ms GPU) | FFT (0.15ms CPU)',
        detail: 'VisionV31 encodes compact 64×18×32 z_wm + metric depth; WorldModel V4.1 predicts future dynamics + action chunks; BEV V3.4 maps 3D voxels; Audio FFT flags 7 events.',
        metric: '4.72 ms ANE · 0.22 ms GPU · 0.15 ms CPU',
      },
      kr: {
        stepTag: 'STEP 4 · VisionV31 → z_wm → 3중 병렬 지각 두뇌',
        shortTitle: '4. 비전/월드/3D/오디오',
        headline: 'VisionV31 (2.83 ms ANE)이 z_wm [64×18×32] + 깊이 출력 → 월드모델·3D 복셀·오디오 FFT 병렬 구동',
        analogy: '한 프레임이 ANE 물리 예측, GPU 3D 복셀 지도, CPU 음향 FFT를 자원 충돌 0%로 동시 실행합니다!',
        signalLabel: 'z_wm [64×18×32] + Depth -> WM V4.1 (1.89ms ANE) | BEV 3D (0.22ms GPU) | FFT (0.15ms CPU)',
        detail: 'VisionV31이 z_wm과 미터 깊이를 생성하고 WorldModel V4.1이 미래·행동을 예측, BEV V3.4가 3D 복셀 장애물을 매핑하며 FFT가 7종 음향을 탐지합니다.',
        metric: '4.72 ms ANE · 0.22 ms GPU · 0.15 ms CPU',
      },
      jp: {
        stepTag: 'STEP 4 · VisionV31 → z_wm → 3系統並列知覚脳',
        shortTitle: '4. 視覚/世界/3D/音響',
        headline: 'VisionV31 (2.83 ms ANE) が z_wm [64×18×32]＋深度を出力 → 世界モデル・3Dボクセル・音響FFTへ並列供給',
        analogy: '1フレームで ANE の物理予測、GPU の 3D 空間地図、CPU の衝突音解析が競合ゼロで同時稼働します！',
        signalLabel: 'z_wm [64×18×32] + Depth -> WM V4.1 (1.89ms ANE) | BEV 3D (0.22ms GPU) | FFT (0.15ms CPU)',
        detail: 'VisionV31 が z_wm とメートル深度を抽出し、WorldModel V4.1 が未来と操舵を予測、BEV V3.4 が 3D ボクセルを構築、FFT が 7 種音響を検出します。',
        metric: '4.72 ms ANE · 0.22 ms GPU · 0.15 ms CPU',
      },
    },
  },
  {
    id: 4,
    accent: '#f59e0b',
    activeNodes: ['s1', 'wm', 'bev', 'audio', 'sf'],
    activeEdges: ['e_s1_sf', 'e_wm_sf', 'e_bev_sf', 'e_audio_sf', 'e_sf_gf'],
    copy: {
      zh: {
        stepTag: 'STEP 5 · SF 技能狀態機（17 熱重載 JS 技能）',
        shortTitle: '5. SF 熱重載技能',
        headline: 'SF 技能大腦（17 支熱重載 JS 技能）融合神經建議與 3D 障礙，執行戰術動作',
        analogy: '就像賽車手的小腦肌肉記憶：何時繞過堆高機、何時撬鎖轉 6 次、何時轉頭掃描 3D 空間！',
        signalLabel: '17 Hot-Reloadable JS Skills: Corridor Weave | 6-Step QTE Lockpick | Active 3D Orbit',
        detail: '熱重載 JS 讓策略調整 0 秒重編即可上車，同時把純 Swift 程式碼大幅瘦身 -74.1%（95,368 → 24,711 行）。',
        metric: '17 JS Skills · 0s Hot-Reload',
      },
      en: {
        stepTag: 'STEP 5 · SF SKILL FSM (17 HOT-RELOAD JS SKILLS)',
        shortTitle: '5. SF Skill FSM',
        headline: 'SF Tactical Brain (17 Hot-Reloadable JS Skills) Fuses Neural Policy & 3D Obstacles',
        analogy: 'Like a race driver\'s cerebellum: weaving past forklifts, solving 6-step lockpick QTEs, or orbiting the camera in 3D!',
        signalLabel: '17 Hot-Reloadable JS Skills: Corridor Weave | 6-Step QTE Lockpick | Active 3D Orbit',
        detail: 'Hot-reloadable JS enables 0-second tactic iteration while slimming core Swift by -74.1% (95,368 -> 24,711 lines).',
        metric: '17 JS Skills · 0s Hot-Reload',
      },
      kr: {
        stepTag: 'STEP 5 · SF 스킬 FSM (17개 핫리로드 JS 스킬)',
        shortTitle: '5. SF 스킬 FSM',
        headline: 'SF 전술 두뇌(17개 핫리로드 JS 스킬)가 신경 정책과 3D 장애물을 융합해 행동 실행',
        analogy: '레이서의 소뇌처럼 지게차 회피, 6단계 자물쇠 QTE, 능동 3D 카메라 회전을 즉각 실행합니다!',
        signalLabel: '17 Hot-Reloadable JS Skills: Corridor Weave | 6-Step QTE Lockpick | Active 3D Orbit',
        detail: '핫리로드 JS로 0초 만에 전술을 수정하고 Swift 코어 코드를 -74.1%(95,368 → 24,711줄) 경량화했습니다.',
        metric: '17 JS Skills · 0s Hot-Reload',
      },
      jp: {
        stepTag: 'STEP 5 · SF スキル FSM（17本のホットリロード JS）',
        shortTitle: '5. SF スキル FSM',
        headline: 'SF 戦術脳（17本の即時再読込 JS スキル）がニューラル操舵と 3D 障害物を統合実行',
        analogy: 'レーサーの小脳のように、フォークリフト回避・6段階ピッキング QTE・能動 3D 首振りを自在に実行！',
        signalLabel: '17 Hot-Reloadable JS Skills: Corridor Weave | 6-Step QTE Lockpick | Active 3D Orbit',
        detail: 'ホットリロード JS により再コンパイル 0 秒で戦術を改善し、Swift コアを -74.1%（95,368 → 24,711行）削減しました。',
        metric: '17 JS Skills · 0s Hot-Reload',
      },
    },
  },
  {
    id: 5,
    accent: '#fb7185',
    activeNodes: ['sf', 'gf', 'dualsense', 'ps5'],
    activeEdges: ['e_sf_gf', 'e_gf_ds', 'e_ds_ps5'],
    copy: {
      zh: {
        stepTag: 'STEP 6 · GF 不可變硬護欄 → DualSense 閉環',
        shortTitle: '6. GF 護欄 & 閉環',
        headline: 'GF 不可變 Swift 硬護欄（K2–K6, 60 Hz）強制安全審查 → 虛擬 DualSense 回傳 PS5 閉環！',
        analogy: '就像脊髓條件反射：無論上層怎麼喊，高速絕不准按 △ 跳車，撞前 <0.10 秒強制斷油煞車！',
        signalLabel: 'GF K2–K6 (0.00% Bailout · <0.10s Throttle Cut) -> Virtual DualSense -> PS5 @ 60 Hz',
        detail: 'K6 9 階段按鍵白名單把誤跳車壓到 0.00%；FSM v213 撞前斷油在 SELL #11 攔截 131 幀、0/21 走廊誤觸；48 輪連續嚴格 0.0000% 雙踩！',
        metric: '0.00% Bailout · <0.10s Cut · 60 Hz Loop',
      },
      en: {
        stepTag: 'STEP 6 · GF IMMUTABLE GUARD -> DUALSENSE CLOSED LOOP',
        shortTitle: '6. GF Guard & Loop',
        headline: 'GF Immutable Swift Guards (K2–K6, 60 Hz) Enforce Hard Safety -> Virtual DualSense -> PS5!',
        analogy: 'Spinal reflex arc: blocks accidental △ bailout at speed (0.00%) and cuts throttle <0.10s before impact!',
        signalLabel: 'GF K2–K6 (0.00% Bailout · <0.10s Throttle Cut) -> Virtual DualSense -> PS5 @ 60 Hz',
        detail: 'K6 9-stage action mask keeps bailouts at 0.00%; FSM v213 pre-impact cut saved 131 frames on SELL #11 (0/21 corridor FP); 48 straight 0.0000% dual-pedal!',
        metric: '0.00% Bailout · <0.10s Cut · 60 Hz Loop',
      },
      kr: {
        stepTag: 'STEP 6 · GF 불변 안전 가드 → DualSense 폐루프',
        shortTitle: '6. GF 가드 & 폐루프',
        headline: 'GF 불변 Swift 가드(K2–K6, 60 Hz)가 물리 안전을 강제 → 가상 DualSense → PS5 폐루프!',
        analogy: '척수 반사처럼 고속 중 △ 하차 실수를 0.00%로 봉쇄하고 충돌 <0.10초 전 스로틀을 즉시 차단합니다!',
        signalLabel: 'GF K2–K6 (0.00% Bailout · <0.10s Throttle Cut) -> Virtual DualSense -> PS5 @ 60 Hz',
        detail: 'K6 9단계 화이트리스트로 오탈출 0.00%, FSM v213 충돌 전 차단으로 SELL #11 131프레임 보호(오작동 0/21), 연속 48R 0.0000% 이중 페달!',
        metric: '0.00% Bailout · <0.10s Cut · 60 Hz Loop',
      },
      jp: {
        stepTag: 'STEP 6 · GF 不変ガード → DualSense 閉ループ',
        shortTitle: '6. GF ガード & 閉ループ',
        headline: 'GF 不変 Swift ガード（K2–K6, 60 Hz）が物理安全を強制 → 仮想 DualSense → PS5 閉ループ！',
        analogy: '脊髄反射のように高速中の △ 誤降車を 0.00% に封鎖し、衝突 <0.10秒前に強制スロットルカット！',
        signalLabel: 'GF K2–K6 (0.00% Bailout · <0.10s Throttle Cut) -> Virtual DualSense -> PS5 @ 60 Hz',
        detail: 'K6 の 9 段階マスクで誤降車 0.00%、FSM v213 衝突前カットが SELL #11 で 131 フレーム保護（誤作動 0/21）、連続 48 周 0.0000% 両ペダル干渉！',
        metric: '0.00% Bailout · <0.10s Cut · 60 Hz Loop',
      },
    },
  },
];

const UI_CHROME: Record<
  SlideLang,
  {
    eyebrow: string;
    title: string;
    playing: string;
    paused: string;
    loopBadge: string;
    activeFlow: string;
    nodeGoal: [string, string];
    nodeS2: [string, string];
    nodeS1: [string, string];
    nodePs5: [string, string];
    nodeRgb: [string, string];
    nodeVision: [string, string];
    nodeWm: [string, string];
    nodeBev: [string, string];
    nodeAudio: [string, string];
    nodeSf: [string, string];
    nodeGf: [string, string];
    nodeDs: [string, string];
  }
> = {
  zh: {
    eyebrow: '互動五層控制流程動畫 · 從目標生成 → S2/S1 → RGB 進入 → 雙腦/3D → SF → GF → PS5 閉環',
    title: '五層神經符號大腦即時訊號流動畫（點擊任一步驟或方塊逐步演練）',
    playing: '自動演練中',
    paused: '已暫停',
    loopBadge: '60 Hz 全閉環回饋',
    activeFlow: '當前訊號流',
    nodeGoal: ['🎯 頂層目標生成', 'Steal & Sell Car 任務意圖'],
    nodeS2: ['🧠 S2 戰略 VLM', '0.5–1 Hz 長程規劃'],
    nodeS1: ['🏷️ S1 語意狀態機', '13 類場景 · 防跨態誤觸'],
    nodePs5: ['🎮 黑盒 PS5 主機', '1× 真實物理 · 0 RAM API'],
    nodeRgb: ['📷 libchiaki 串流', '60 FPS RGB + 48 kHz (~20ms)'],
    nodeVision: ['👁️ VisionV31 (ANE)', '2.83 ms · z_wm [64×18×32] + 深度'],
    nodeWm: ['🌀 WorldModel V4.1', '1.89 ms ANE · 物理預測 + 8D 導航'],
    nodeBev: ['🧊 BEV V3.4 3D 體素', '0.22 ms GPU · 48×64×8 避障'],
    nodeAudio: ['🔊 48 kHz 音訊 FFT', '0.15 ms CPU · 7 類事件偵測'],
    nodeSf: ['⚡ SF 技能 FSM', '17 支熱重載 JS 技能 (-74.1% Swift)'],
    nodeGf: ['🛡️ GF 不可變護欄', 'Swift K2–K6 · 0% 誤跳 · <0.10s 斷油'],
    nodeDs: ['🕹️ 虛擬 DualSense', '60 Hz 舵角 + 單軸踏板輸出'],
  },
  en: {
    eyebrow: 'INTERACTIVE 5-LAYER CONTROL FLOW · GOAL -> S2/S1 -> RGB INGRESS -> TRI-BRAIN -> SF -> GF -> PS5',
    title: '5-Layer Neuro-Symbolic Closed-Loop Signal Animator (Click Any Step or Block)',
    playing: 'Auto-Playing',
    paused: 'Paused',
    loopBadge: '60 Hz Closed-Loop Feedback',
    activeFlow: 'Active Signal Bus',
    nodeGoal: ['🎯 Top-Level Goal', 'Steal & Sell Car Mission Intent'],
    nodeS2: ['🧠 S2 Strategic VLM', '0.5–1 Hz Sub-Goal Planner'],
    nodeS1: ['🏷️ S1 Semantic State', '13 Classes · Phase Guard'],
    nodePs5: ['🎮 Black-Box PS5', '1x Real-Time · 0 RAM API'],
    nodeRgb: ['📷 libchiaki Ingress', '60 FPS RGB + 48 kHz (~20ms)'],
    nodeVision: ['👁️ VisionV31 (ANE)', '2.83 ms · z_wm [64×18×32] + Depth'],
    nodeWm: ['🌀 WorldModel V4.1', '1.89 ms ANE · Dynamics + 8D Nav'],
    nodeBev: ['🧊 BEV V3.4 3D Voxel', '0.22 ms GPU · 48×64×8 Obstacles'],
    nodeAudio: ['🔊 48 kHz Audio FFT', '0.15 ms CPU · 7 Event Classes'],
    nodeSf: ['⚡ SF Skill FSM', '17 Hot-Reload JS (-74.1% Swift)'],
    nodeGf: ['🛡️ GF Hard Guards', 'Swift K2–K6 · 0% Bail · <0.10s Cut'],
    nodeDs: ['🕹️ Virtual DualSense', '60 Hz Steer + Single-Axis Pedal'],
  },
  kr: {
    eyebrow: '인터랙티브 5계층 제어 흐름 애니메이션 · 목표 → S2/S1 → RGB 유입 → 3중 지각 → SF → GF → PS5',
    title: '5계층 뉴로-심볼릭 폐루프 신호 애니메이션 (단계 또는 블록 클릭)',
    playing: '자동 재생',
    paused: '일시정지',
    loopBadge: '60 Hz 완전 폐루프 피드백',
    activeFlow: '활성 신호 버스',
    nodeGoal: ['🎯 최상위 목표 생성', 'Steal & Sell Car 미션 의도'],
    nodeS2: ['🧠 S2 전략 VLM', '0.5–1 Hz 장기 계획'],
    nodeS1: ['🏷️ S1 시맨틱 상태', '13종 장면 · 오동작 차단'],
    nodePs5: ['🎮 블랙박스 PS5', '1× 실시간 · RAM API 없음'],
    nodeRgb: ['📷 libchiaki 스트림', '60 FPS RGB + 48 kHz (~20ms)'],
    nodeVision: ['👁️ VisionV31 (ANE)', '2.83 ms · z_wm [64×18×32] + 깊이'],
    nodeWm: ['🌀 WorldModel V4.1', '1.89 ms ANE · 미래예측 + 8D 내비'],
    nodeBev: ['🧊 BEV V3.4 3D 복셀', '0.22 ms GPU · 48×64×8 장애물'],
    nodeAudio: ['🔊 48 kHz 오디오 FFT', '0.15 ms CPU · 7종 음향 이벤트'],
    nodeSf: ['⚡ SF 스킬 FSM', '17개 핫리로드 JS (-74.1% Swift)'],
    nodeGf: ['🛡️ GF 불변 가드', 'Swift K2–K6 · 0% 오탈출 · <0.10s 차단'],
    nodeDs: ['🕹️ 가상 DualSense', '60 Hz 조향 + 단축 페달 출력'],
  },
  jp: {
    eyebrow: 'インタラクティブ5層制御フロー動画 · 目標 → S2/S1 → RGB流入 → 3並列知覚 → SF → GF → PS5',
    title: '5層ニューロシンボリック閉ループ信号アニメ（各ステップ・ブロックをクリック）',
    playing: '自動再生中',
    paused: '一時停止',
    loopBadge: '60 Hz 完全閉ループ',
    activeFlow: '現在の信号バス',
    nodeGoal: ['🎯 最上位目標生成', 'Steal & Sell Car ミッション'],
    nodeS2: ['🧠 S2 戦略 VLM', '0.5–1 Hz 長期プラン'],
    nodeS1: ['🏷️ S1 意味状態機', '13種状態・誤動作防止'],
    nodePs5: ['🎮 ブラックボックス PS5', '1倍速実機・RAM API 0'],
    nodeRgb: ['📷 libchiaki 入力', '60 FPS RGB + 48 kHz (~20ms)'],
    nodeVision: ['👁️ VisionV31 (ANE)', '2.83 ms · z_wm [64×18×32]＋深度'],
    nodeWm: ['🌀 WorldModel V4.1', '1.89 ms ANE · 物理予測＋8D航法'],
    nodeBev: ['🧊 BEV V3.4 3D ボクセル', '0.22 ms GPU · 48×64×8 障害物'],
    nodeAudio: ['🔊 48 kHz 音響 FFT', '0.15 ms CPU · 7種イベント検出'],
    nodeSf: ['⚡ SF スキル FSM', '17本ホットリロード JS (-74.1% Swift)'],
    nodeGf: ['🛡️ GF 不変ガード', 'Swift K2–K6 · 0% 誤降車 · <0.10s 遮断'],
    nodeDs: ['🕹️ 仮想 DualSense', '60 Hz 操舵＋単軸ペダル出力'],
  },
};

const NODE_TO_STEP: Record<string, number> = {
  goal: 0,
  s2: 1,
  s1: 1,
  ps5: 2,
  rgb: 2,
  vision: 3,
  wm: 3,
  bev: 3,
  audio: 3,
  sf: 4,
  gf: 5,
  dualsense: 5,
};

export const FiveLayerControlAnimator: React.FC<Props> = ({ slideLang, titleOverride }) => {
  const { lang: appLang } = useApp();
  const lang: SlideLang = slideLang ?? (appLang === 'zh' ? 'zh' : 'en');
  const chrome = UI_CHROME[lang];

  const [stepIdx, setStepIdx] = useState<number>(0);
  const [userPaused, setUserPaused] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<number>(1);
  const [inViewport, setInViewport] = useState<boolean>(true);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInViewport(entries[0].isIntersecting);
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isPlaying = !userPaused && inViewport;

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % STEPS.length);
    }, Math.round(3400 / speedMult));
    return () => window.clearInterval(id);
  }, [isPlaying, speedMult]);

  const step = STEPS[stepIdx];
  const copy = step.copy[lang];

  const goStep = (idx: number) => {
    setUserPaused(true);
    setStepIdx((idx + STEPS.length) % STEPS.length);
  };

  const isNodeOn = (id: string) => step.activeNodes.includes(id);
  const isEdgeOn = (id: string) => step.activeEdges.includes(id);

  const stepIcons = [
    <Target size={13} key="0" />,
    <Brain size={13} key="1" />,
    <Camera size={13} key="2" />,
    <Cpu size={13} key="3" />,
    <Zap size={13} key="4" />,
    <ShieldCheck size={13} key="5" />,
  ];

  const renderBox = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    lines: [string, string]
  ) => {
    const on = isNodeOn(id);
    return (
      <g
        key={id}
        style={{ cursor: 'pointer' }}
        onClick={() => goStep(NODE_TO_STEP[id] ?? 0)}
        data-testid={`fl-node-${id}`}
      >
        {on && (
          <rect
            x={x - 4}
            y={y - 4}
            width={w + 8}
            height={h + 8}
            rx={13}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            opacity={0.55}
            className="fl-pulse-ring"
          />
        )}
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={10}
          fill={on ? 'rgba(15, 23, 42, 0.96)' : 'rgba(15, 23, 42, 0.62)'}
          stroke={on ? color : 'rgba(148, 163, 184, 0.28)'}
          strokeWidth={on ? 2.4 : 1.2}
        />
        <rect x={x} y={y} width={6} height={h} rx={3} fill={color} opacity={on ? 1 : 0.45} />
        <text
          x={x + 15}
          y={y + h * 0.42}
          fill={on ? '#f8fafc' : '#cbd5e1'}
          fontSize="13.5"
          fontWeight="800"
          fontFamily="Inter, Noto Sans TC, Noto Sans KR, Noto Sans JP, sans-serif"
        >
          {lines[0]}
        </text>
        <text
          x={x + 15}
          y={y + h * 0.74}
          fill={on ? color : '#94a3b8'}
          fontSize="10.8"
          fontWeight="600"
          fontFamily="JetBrains Mono, Inter, sans-serif"
        >
          {lines[1]}
        </text>
      </g>
    );
  };

  const renderEdge = (id: string, d: string, color: string, label?: { x: number; y: number; text: string }) => {
    const on = isEdgeOn(id);
    return (
      <g key={id}>
        <path
          d={d}
          fill="none"
          stroke={on ? color : 'rgba(148, 163, 184, 0.22)'}
          strokeWidth={on ? 3.2 : 1.5}
          strokeDasharray={on ? '9 5' : undefined}
          className={on ? 'fl-flow-dash' : undefined}
          markerEnd={on ? 'url(#fl-arrow-on)' : 'url(#fl-arrow-off)'}
        />
        {label && (
          <text
            x={label.x}
            y={label.y}
            textAnchor="middle"
            fill={on ? color : '#64748b'}
            fontSize="10"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {label.text}
          </text>
        )}
      </g>
    );
  };

  return (
    <div
      ref={rootRef}
      className="widget-frame"
      id="widget-five-layer-anim"
      data-testid="five-layer-control-anim"
      data-step={String(stepIdx)}
    >
      <style>{`
        @keyframes flDashMove {
          from { stroke-dashoffset: 28; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes flPulse {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.85; }
        }
        .fl-flow-dash { animation: flDashMove 0.85s linear infinite; }
        .fl-pulse-ring { animation: flPulse 1.5s ease-in-out infinite; }
        .fl-step-strip {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 7px;
        }
        @media (max-width: 960px) {
          .fl-step-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
      `}</style>

      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <RefreshCw size={13} />
            <span>{chrome.eyebrow}</span>
          </div>
          <h3 className="widget-title">{titleOverride || chrome.title}</h3>
        </div>

        <div className="pill-tabs" style={{ alignItems: 'center' }}>
          <button type="button" className="pill-tab" style={{ padding: '5px 8px' }} onClick={() => goStep(stepIdx - 1)} data-testid="fl-prev-btn" aria-label="Previous step">
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className={`pill-tab ${!userPaused ? 'active' : ''}`}
            onClick={() => setUserPaused((p) => !p)}
            data-testid="fl-play-btn"
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? `${chrome.playing} ${stepIdx + 1}/6` : `${chrome.paused} ${stepIdx + 1}/6`}</span>
          </button>
          <button type="button" className="pill-tab" style={{ padding: '5px 8px' }} onClick={() => goStep(stepIdx + 1)} data-testid="fl-next-btn" aria-label="Next step">
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            className="pill-tab"
            onClick={() => setSpeedMult((s) => (s === 1 ? 0.5 : 1))}
            data-testid="fl-speed-btn"
          >
            <Gauge size={13} />
            <span>{speedMult === 1 ? '1.0×' : '0.5×'}</span>
          </button>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* 6-Step Interactive Storyboard Bar */}
        <div className="fl-step-strip">
          {STEPS.map((st, idx) => {
            const active = idx === stepIdx;
            const c = st.copy[lang];
            return (
              <button
                key={st.id}
                type="button"
                data-testid={`fl-step-${idx}`}
                onClick={() => goStep(idx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  textAlign: 'left',
                  padding: '7px 10px',
                  borderRadius: 9,
                  border: active ? `2px solid ${st.accent}` : '1px solid var(--border-hairline)',
                  background: active ? `color-mix(in srgb, ${st.accent} 16%, var(--bg-surface))` : 'var(--bg-surface)',
                  color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                  fontSize: 'clamp(0.7rem, 0.84vw, 0.88rem)',
                  fontWeight: active ? 800 : 600,
                  cursor: 'pointer',
                  minWidth: 0,
                }}
              >
                <span style={{ color: st.accent, flexShrink: 0 }}>{stepIcons[idx]}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.shortTitle}</span>
              </button>
            );
          })}
        </div>

        {/* Full-Stage Animated SVG Signal Architecture */}
        <div
          style={{
            borderRadius: 14,
            background: '#080e1c',
            border: '1px solid rgba(148, 163, 184, 0.24)',
            padding: '10px 12px',
          }}
        >
          <svg
            viewBox="0 0 1120 435"
            className="fl-diagram-svg"
            style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '47vh' }}
            role="img"
            aria-label={chrome.title}
          >
            <defs>
              <marker id="fl-arrow-on" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill={step.accent} />
              </marker>
              <marker id="fl-arrow-off" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(148,163,184,0.35)" />
              </marker>
            </defs>

            {/* Zone Backgrounds */}
            <rect x="14" y="10" width="1092" height="86" rx="10" fill="rgba(129,140,248,0.06)" stroke="rgba(129,140,248,0.2)" strokeDasharray="4 4" />
            <rect x="14" y="112" width="1092" height="190" rx="10" fill="rgba(16,185,129,0.05)" stroke="rgba(16,185,129,0.2)" strokeDasharray="4 4" />
            <rect x="14" y="316" width="1092" height="108" rx="10" fill="rgba(251,113,133,0.06)" stroke="rgba(251,113,133,0.22)" strokeDasharray="4 4" />

            {/* Edges */}
            {renderEdge('e_goal_s2', 'M 332 53 L 388 53', '#818cf8')}
            {renderEdge('e_s2_s1', 'M 698 53 L 754 53', '#a78bfa')}
            {renderEdge('e_ps5_rgb', 'M 255 152 L 306 152', '#38bdf8', { x: 280, y: 142, text: '60Hz' })}
            {renderEdge('e_rgb_vision', 'M 556 152 L 610 152', '#38bdf8', { x: 583, y: 142, text: 'RGB' })}
            {renderEdge('e_rgb_audio', 'M 433 184 L 433 199 L 927 199 L 927 224', '#38bdf8', { x: 855, y: 216, text: '48 kHz PCM' })}
            {renderEdge('e_vision_wm', 'M 685 184 L 685 212 L 220 212 L 220 226', '#10b981', { x: 420, y: 206, text: 'z_wm [64×18×32]' })}
            {renderEdge('e_vision_bev', 'M 770 184 L 770 212 L 560 212 L 560 226', '#10b981', { x: 660, y: 206, text: 'Depth + Pose' })}
            {renderEdge('e_s1_sf', 'M 920 84 L 920 105 L 1084 105 L 1084 328 L 315 328 L 315 342', '#a78bfa', { x: 990, y: 100, text: 'Sub-Goal + 13-State' })}
            {renderEdge('e_wm_sf', 'M 190 288 L 190 342', '#f59e0b')}
            {renderEdge('e_bev_sf', 'M 560 288 L 560 310 L 235 310 L 235 342', '#f59e0b')}
            {renderEdge('e_audio_sf', 'M 935 288 L 935 310 L 275 310 L 275 342', '#f59e0b')}
            {renderEdge('e_sf_gf', 'M 366 376 L 414 376', '#f59e0b', { x: 390, y: 366, text: 'Action' })}
            {renderEdge('e_gf_ds', 'M 756 376 L 804 376', '#fb7185', { x: 780, y: 366, text: 'Safe' })}
            {renderEdge('e_ds_ps5', 'M 940 408 L 940 424 L 30 424 L 30 152 L 36 152', '#fb7185', { x: 485, y: 419, text: chrome.loopBadge })}

            {/* Row 1: Goal -> S2 -> S1 */}
            {renderBox('goal', 38, 22, 294, 62, '#818cf8', chrome.nodeGoal)}
            {renderBox('s2', 392, 22, 306, 62, '#a78bfa', chrome.nodeS2)}
            {renderBox('s1', 758, 22, 326, 62, '#c084fc', chrome.nodeS1)}

            {/* Row 2A: PS5 -> libchiaki -> VisionV31 */}
            {renderBox('ps5', 38, 122, 216, 62, '#38bdf8', chrome.nodePs5)}
            {renderBox('rgb', 310, 122, 246, 62, '#0ea5e9', chrome.nodeRgb)}
            {renderBox('vision', 614, 122, 470, 62, '#10b981', chrome.nodeVision)}

            {/* Row 2B: Tri-Brain Parallel (WM ANE | BEV 3D GPU | Audio FFT CPU) */}
            {renderBox('wm', 38, 228, 342, 60, '#10b981', chrome.nodeWm)}
            {renderBox('bev', 404, 228, 342, 60, '#22d3ee', chrome.nodeBev)}
            {renderBox('audio', 770, 228, 314, 60, '#f472b6', chrome.nodeAudio)}

            {/* Row 3: SF Skill FSM -> GF Immutable Guard -> Virtual DualSense */}
            {renderBox('sf', 38, 344, 328, 64, '#f59e0b', chrome.nodeSf)}
            {renderBox('gf', 418, 344, 338, 64, '#fb7185', chrome.nodeGf)}
            {renderBox('dualsense', 808, 344, 276, 64, '#34d399', chrome.nodeDs)}
          </svg>
        </div>

        {/* Live Step Narrator Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.45fr) minmax(240px, 0.85fr)',
            gap: 12,
            padding: '10px 14px',
            borderRadius: 12,
            background: `color-mix(in srgb, ${step.accent} 10%, var(--bg-surface))`,
            border: `1.5px solid color-mix(in srgb, ${step.accent} 44%, var(--border-hairline))`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', fontWeight: 800, color: step.accent }}>
                {copy.stepTag}
              </span>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', fontWeight: 700, padding: '1px 8px', borderRadius: 999, background: 'rgba(15,23,42,0.45)', color: '#e2e8f0' }}>
                {copy.metric}
              </span>
            </div>
            <strong style={{ fontSize: 'clamp(0.9rem, 1.12vw, 1.16rem)', color: 'var(--ink-primary)', lineHeight: 1.3 }}>
              {copy.headline}
            </strong>
            <span style={{ fontSize: 'clamp(0.78rem, 0.92vw, 0.96rem)', color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
              {copy.detail}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, paddingLeft: 12, borderLeft: '1px dashed var(--border-hairline)', minWidth: 0 }}>
            <div style={{ fontSize: 'clamp(0.76rem, 0.9vw, 0.94rem)', fontWeight: 600, color: 'var(--ink-primary)', lineHeight: 1.35 }}>
              💡 {copy.analogy}
            </div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.7rem', color: step.accent, fontWeight: 700, overflowWrap: 'anywhere' }}>
              {chrome.activeFlow}: {copy.signalLabel}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
