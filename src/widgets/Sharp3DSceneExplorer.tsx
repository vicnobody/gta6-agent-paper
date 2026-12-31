import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Grid as GridIcon,
  Layers,
  LayoutGrid,
  Maximize2,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Image as ImageIcon,
  X,
  EyeOff,
  Zap,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import { resolvePublicAsset } from '../utils/assetUrl';
import { pickText, type SlideLang } from '../slides/slideI18n';

export interface BevGridSpec {
  nx: number;
  ny: number;
  nz: number;
  xMin: number;
  yMin: number;
  zMin: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface SceneForensics {
  obstacleIoU?: number;
  agreeVoxels?: number;
  bevOnlyPhantomVoxels?: number;
  dav2OnlyMissedVoxels?: number;
  overheadVoxels?: number;
  stripeVoxels?: number;
  carVoxels?: number;
  poleVoxels?: number;
  severityScore?: number;
  diagnosisTag?: any;
  diagnosisNote?: any;
  // Phase 21 SHARP vs DAV2 quantitative gap metrics
  dav2VsSharpMedianErrM?: number;
  dav2VsSharpNearErrM?: number;
  dav2VsSharpMidErrM?: number;
  dav2VsSharpFarErrM?: number;
  dav2ScaleRatio?: number;
  // Phase 22 V1 SHARP-distilled vs Apple SHARP quantitative metrics
  v1VsSharpMedianErrM?: number;
  v1VsSharpNearErrM?: number;
  v1VsSharpMidErrM?: number;
  v1VsSharpFarErrM?: number;
  v1ScaleRatio?: number;
  // Phase 22 V2 Full-Blood vs Apple SHARP quantitative metrics
  v2VsSharpMedianErrM?: number;
  v2VsSharpNearErrM?: number;
  v2VsSharpMidErrM?: number;
  v2VsSharpFarErrM?: number;
  v2ScaleRatio?: number;
  // Phase 24/25 Old FlashOccM4 v3 BEV vs New FlashOccM4 V4 BEV vs New V2-GeoBEV (vs Apple SHARP 3D GT)
  oldBevPhantomVsSharp?: number;
  v4BevPhantomVsSharp?: number;
  v2BevPhantomVsSharp?: number;
  oldBevMissedVsSharp?: number;
  v4BevMissedVsSharp?: number;
  v2BevMissedVsSharp?: number;
  oldBevIoUVsSharp?: number;
  v4BevIoUVsSharp?: number;
  v2BevIoUVsSharp?: number;
}

export interface SharpSceneMeta {
  id: string;
  index?: number;
  category?: string;
  label?: any;
  title?: any;
  subtitle?: any;
  note?: any;
  sourceType?: 'apple_sharp_3dgs' | 'dav2_metric_lift' | string;
  sourceBadge?: any;
  dav2BinPath?: string;
  dav2Count?: number;
  v1BinPath?: string;
  v1Count?: number;
  v1GroundRmsCm?: number;
  v2BinPath?: string;
  v2Count?: number;
  v2GroundRmsCm?: number;
  bevBinPath?: string;
  bevVoxelCount?: number;
  v4BevBinPath?: string;
  v4BevVoxelCount?: number;
  v2BevBinPath?: string;
  v2BevVoxelCount?: number;
  sharpBinPath?: string;
  sharpCount?: number;
  sharpGroundRmsCm?: number;
  binPath?: string;
  count?: number;
  refImage?: string;
  format?: string;
  encoding?: string;
  strideBytes?: number;
  scaleM?: number;
  boundsMin?: [number, number, number];
  boundsMax?: [number, number, number];
  groundRmsCm?: number;
  camHeightM?: number;
  focalPx?: number;
  sizeMB?: number;
  defaultCam?: { yaw?: number; pitch?: number; dist?: number; tx?: number; ty?: number; tz?: number };
  forensics?: SceneForensics;
}

interface DecodedCloud {
  positions: Float32Array;
  colors: Uint8Array;
  count: number;
}

interface DecodedBevVoxels {
  raw: Uint8Array; // 4 bytes per voxel: [ix, iy, iz, clsAndFlags]
  count: number;
}

interface CamState {
  yaw: number;
  pitch: number;
  dist: number;
  tx: number;
  ty: number;
  tz: number;
}

type PresetId = 'chase' | 'iso' | 'bev' | 'curb';
type BevMode = 'off' | 'old' | 'v4' | 'v2';
type DepthEngineId = 'sharp' | 'v2' | 'v1' | 'dav2';
type CategoryFilter =
  | 'all'
  | 'top_diff'
  | 'parking_sharp'
  | 'night_glare'
  | 'obstacles_alley'
  | 'garage_bridge'
  | 'turns_curb'
  | 'highway_traffic';

const DEFAULT_BEV_GRID: BevGridSpec = {
  nx: 64,
  ny: 135,
  nz: 8,
  xMin: -12.0,
  yMin: -10.0,
  zMin: 0.0,
  vx: 0.375,
  vy: 0.3125,
  vz: 0.35,
};

const DIAG_TAG_LABELS: Record<string, Record<SlideLang, string>> = {
  bev_far_glare_phantom: {
    zh: '遠距/反光 BEV 幻影',
    en: 'Far/Glare BEV Phantom',
    kr: '원거리·반사 BEV 허상',
    jp: '遠距離・反射 BEV 幻影',
  },
  lot_volume_completion: {
    zh: '停車場立體補全',
    en: 'Lot 3D Volume Completion',
    kr: '주차장 3D 체적 보완',
    jp: '駐車場 3D 体積補完',
  },
  indoor_overhead_domain_gap: {
    zh: '室內屋頂/橋下域偏移',
    en: 'Indoor/Overhead Domain Gap',
    kr: '실내 천장·교각 도메인 갭',
    jp: '屋内天井・高架ドメイン差',
  },
  night_glare_dark_miss: {
    zh: '夜間眩光/暗物漏報',
    en: 'Night Glare / Dark Miss',
    kr: '야간 눈부심·암부 누락',
    jp: '夜間眩光・暗部見逃し',
  },
  close_obstacle_bev_miss: {
    zh: '近距細柱/護欄 BEV 漏報',
    en: 'Close Obstacle BEV Miss',
    kr: '근거리 장애물 BEV 누락',
    jp: '近距離障害物 BEV 見逃し',
  },
  high_cross_sensor_lock: {
    zh: '雙感測高精度鎖定',
    en: 'High Cross-Sensor Lock',
    kr: '이중 센서 고정밀 정합',
    jp: '両センサ高精度一致',
  },
};

function formatDiagTag(tag: any, lang: SlideLang): string {
  if (!tag) return '';
  if (typeof tag === 'string' && DIAG_TAG_LABELS[tag]) {
    return DIAG_TAG_LABELS[tag][lang];
  }
  return pickText(tag, lang);
}

const PRESETS: Record<PresetId, CamState> = {
  chase: { yaw: 0.0, pitch: 0.32, dist: 11.5, tx: 0.0, ty: 8.5, tz: 1.0 },
  iso: { yaw: -0.45, pitch: 0.55, dist: 18.0, tx: 0.0, ty: 10.0, tz: 0.6 },
  bev: { yaw: 0.0, pitch: 1.54, dist: 28.0, tx: 0.0, ty: 10.5, tz: 0.0 },
  curb: { yaw: 0.65, pitch: 0.14, dist: 12.0, tx: 0.5, ty: 9.0, tz: 0.9 },
};

const SEM_RGB: Record<number, [number, number, number]> = {
  1: [0.30, 0.36, 0.45],
  2: [0.94, 0.96, 1.00],
  3: [0.96, 0.62, 0.05],
  4: [0.22, 0.74, 0.97],
  5: [0.94, 0.27, 0.27],
  6: [0.75, 0.52, 0.99],
  7: [0.13, 0.77, 0.37],
  8: [0.98, 0.44, 0.52],
  9: [0.51, 0.55, 0.97],
  10: [0.99, 0.88, 0.28],
};

const COLOR_PHANTOM: [number, number, number] = [0.95, 0.25, 0.62];
const COLOR_MISSED: [number, number, number] = [0.99, 0.88, 0.28];
const COLOR_AGREE: [number, number, number] = [0.06, 0.73, 0.51];
const COLOR_DIM: [number, number, number] = [0.28, 0.33, 0.42];

const VIEWER_I18N: Record<
  SlideLang,
  {
    loadingIndex: string;
    loadingScene: string;
    noData: string;
    inputPhotoTag: string;
    inputPhotoHint: string;
    presets: Record<PresetId, string>;
    autoOrbit: string;
    orbiting: string;
    pointSize: string;
    bevOpacity: string;
    gridToggle: string;
    reset: string;
    controlsHint: string;
    railKbdHint: string;
    railToggleHide: string;
    railToggleShow: string;
    pointsLbl: string;
    rmsLbl: string;
    camHLbl: string;
    badgeSharp: string;
    badgeV2: string;
    badgeV1: string;
    badgeDav2: string;
    badgeBevOld: string;
    badgeBevV4: string;
    badgeBevV2: string;
    fallbackMode: string;
    layerSharp: string;
    layerV2: string;
    layerV2Pending: string;
    layerV2PendingTip: string;
    layerV1: string;
    layerDav2: string;
    layerBevOld: string;
    layerBevV4: string;
    layerBevV2: string;
    layerCompare: string;
    layerDiff: string;
    layerHideRoad: string;
    bevCmpLabel: string;
    bevCmpOld: string;
    bevCmpV4: string;
    bevCmpNew: string;
    bevCmpIou: string;
    galleryBtn: (n: number) => string;
    galleryTitle: (n: number) => string;
    close: string;
    iouLbl: string;
    agreeLbl: string;
    phantomLbl: string;
    missedLbl: string;
    overheadLbl: string;
    sharpGapLbl: string;
    farLbl: string;
    scaleLbl: string;
    scoreTitle: string;
    rowDav2: string;
    rowV1: string;
    rowV2: string;
    compareHint: string;
    sharpRgbLbl: string;
    v2ColorLbl: string;
    v1ColorLbl: string;
    dav2ColorLbl: string;
    cats: Record<CategoryFilter, string>;
    legend: {
      car: string;
      wall: string;
      pole: string;
      stripe: string;
      foliage: string;
      phantom: string;
      missed: string;
    };
  }
> = {
  zh: {
    loadingIndex: '正在載入 50 景 3D 索引...',
    loadingScene: '正在串流 3D 點雲與 BEV 體素...',
    noData: '尚未載入 3D 場景索引（public/sharp_scenes/scenes_index.json）',
    inputPhotoTag: '輸入：單張 2D 截圖',
    inputPhotoHint: '點擊放大原圖 (85vh)',
    presets: { chase: '後視跟拍', iso: '45° 等軸', bev: '正俯視 BEV', curb: '貼地路緣' },
    autoOrbit: '自動擺動',
    orbiting: '擺動中',
    pointSize: '點雲',
    bevOpacity: '體素透明',
    gridToggle: '2m 網格 + 車框',
    reset: '重置',
    controlsHint: '左鍵：360°旋轉 · Shift/右鍵：平移 · 滾輪：縮放 · 雙擊：重置',
    railKbdHint: 'PgUp / PgDn · ↑↓ 切換場景',
    railToggleHide: '收合清單',
    railToggleShow: '展開清單',
    pointsLbl: '點雲',
    rmsLbl: '地面 RMS',
    camHLbl: '相機高',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeV2: 'V2 滿血 3D',
    badgeV1: 'V1 SHARP 3D',
    badgeDav2: '舊 DAV2-v2',
    badgeBevOld: '舊 BEV (v3)',
    badgeBevV4: '新 BEV (FlashOcc V4)',
    badgeBevV2: '新 BEV (V2幾何)',
    fallbackMode: 'Canvas2D 備援',
    layerSharp: 'Apple SHARP',
    layerV2: 'V2 滿血 3D',
    layerV2Pending: 'V2 滿血 (訓練中 ~21:10)',
    layerV2PendingTip: '288×512 64-Bin + Confidence Mask — GCP L4 訓練中 (~21:10 CST)，完訓即自動接上',
    layerV1: 'V1 SHARP 3D',
    layerDav2: '舊 DAV2-v2',
    layerBevOld: '舊 BEV (v3)',
    layerBevV4: '新 BEV (FlashOcc V4)',
    layerBevV2: '新 BEV (V2幾何)',
    layerCompare: 'vs SHARP 疊圖',
    layerDiff: '誤判透視',
    layerHideRoad: '隱藏路面',
    bevCmpLabel: 'BEV 幻影',
    bevCmpOld: '舊 v3',
    bevCmpV4: 'V4',
    bevCmpNew: 'V2幾何',
    bevCmpIou: 'IoU',
    galleryBtn: (n) => `全覽 (${n})`,
    galleryTitle: (n) => `點擊任一場景即時載入 4 引擎 3D ＋ BEV 比對（目前篩選 ${n} 景）`,
    close: '關閉',
    iouLbl: '障礙 IoU',
    agreeLbl: '一致',
    phantomLbl: 'BEV 幻影',
    missedLbl: 'BEV 漏報',
    overheadLbl: '高空',
    sharpGapLbl: 'SHARP↔DAV2 Δ',
    farLbl: 'Far',
    scaleLbl: 'Scale',
    scoreTitle: 'vs Apple SHARP 真值',
    rowDav2: '舊 DAV2-v2',
    rowV1: '新 V1 SHARP',
    rowV2: 'V2 滿血',
    compareHint: '疊圖模式：Apple SHARP 真彩 ＋ 學生全像對照（V2 亮綠 · V1 天藍 · 舊 DAV2 琥珀）',
    sharpRgbLbl: 'SHARP 真彩',
    v2ColorLbl: 'V2 亮綠',
    v1ColorLbl: 'V1 天藍',
    dav2ColorLbl: '舊 DAV2 琥珀',
    cats: {
      all: '全部',
      top_diff: 'Top 誤判',
      parking_sharp: '停車場',
      night_glare: '夜間反光',
      obstacles_alley: '窄巷障礙',
      garage_bridge: '車庫橋樑',
      turns_curb: '急彎路緣',
      highway_traffic: '高速車流',
    },
    legend: {
      car: '車輛',
      wall: '牆/路緣',
      pole: '細柱',
      stripe: '白線',
      foliage: '植栽',
      phantom: '洋紅=BEV幻影',
      missed: '亮黃=BEV漏報',
    },
  },
  en: {
    loadingIndex: 'Loading 50-scene 3D index...',
    loadingScene: 'Streaming 3D point cloud & BEV voxels...',
    noData: '3D scene index not found (public/sharp_scenes/scenes_index.json)',
    inputPhotoTag: 'INPUT: 2D FRAME',
    inputPhotoHint: 'Click to inspect (85vh)',
    presets: { chase: 'Chase', iso: 'Isometric', bev: 'Top BEV', curb: 'Low Curb' },
    autoOrbit: 'Auto-Sway',
    orbiting: 'Swaying',
    pointSize: 'Pts',
    bevOpacity: 'BEV Alpha',
    gridToggle: '2m Grid + Car',
    reset: 'Reset',
    controlsHint: 'Left-drag: 360° Orbit · Shift/Right: Pan · Wheel: Zoom · Double-click: Reset',
    railKbdHint: 'PgUp / PgDn · ↑↓ Switch Scene',
    railToggleHide: 'Hide Rail',
    railToggleShow: 'Scenes',
    pointsLbl: 'Pts',
    rmsLbl: 'RMS',
    camHLbl: 'Cam H',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeV2: 'V2 Full 3D',
    badgeV1: 'V1 SHARP 3D',
    badgeDav2: 'Old DAV2-v2',
    badgeBevOld: 'Old BEV (v3)',
    badgeBevV4: 'New BEV (FlashOcc V4)',
    badgeBevV2: 'New BEV (V2 Geo)',
    fallbackMode: 'Canvas2D Fallback',
    layerSharp: 'Apple SHARP',
    layerV2: 'V2 Full 3D',
    layerV2Pending: 'V2 Full (Training ~21:10)',
    layerV2PendingTip: '288×512 64-Bin + Confidence Mask — training on GCP L4 (~21:10 CST), wired for instant drop-in',
    layerV1: 'V1 SHARP',
    layerDav2: 'Old DAV2',
    layerBevOld: 'Old BEV (v3)',
    layerBevV4: 'New BEV (V4)',
    layerBevV2: 'New BEV (V2)',
    layerCompare: 'vs SHARP',
    layerDiff: 'Diff',
    layerHideRoad: 'Hide Road',
    bevCmpLabel: 'BEV Phantom',
    bevCmpOld: 'v3',
    bevCmpV4: 'V4',
    bevCmpNew: 'V2',
    bevCmpIou: 'IoU',
    galleryBtn: (n) => `Grid (${n})`,
    galleryTitle: (n) => `Click any scene to compare all 4 3D depth engines + BEV (${n} shown)`,
    close: 'Close',
    iouLbl: 'Obs IoU',
    agreeLbl: 'Agree',
    phantomLbl: 'Phantom',
    missedLbl: 'Missed',
    overheadLbl: 'Overhead',
    sharpGapLbl: 'SHARP↔DAV2 Δ',
    farLbl: 'Far',
    scaleLbl: 'Scale',
    scoreTitle: 'vs Apple SHARP GT',
    rowDav2: 'Old DAV2',
    rowV1: 'New V1',
    rowV2: 'V2 Full',
    compareHint: 'Hologram Compare: SHARP true RGB + student tint (V2 emerald · V1 cyan · Old DAV2 amber)',
    sharpRgbLbl: 'SHARP RGB',
    v2ColorLbl: 'V2 Emerald',
    v1ColorLbl: 'V1 Cyan',
    dav2ColorLbl: 'Old DAV2 Amber',
    cats: {
      all: 'All',
      top_diff: 'Top Diff',
      parking_sharp: 'Parking',
      night_glare: 'Night Glare',
      obstacles_alley: 'Alley Obs',
      garage_bridge: 'Garage/Bridge',
      turns_curb: 'Turns/Curb',
      highway_traffic: 'Highway',
    },
    legend: {
      car: 'Cars',
      wall: 'Wall/Curb',
      pole: 'Poles',
      stripe: 'Stripes',
      foliage: 'Foliage',
      phantom: 'Magenta=BEV-Only',
      missed: 'Yellow=BEV Missed',
    },
  },
  kr: {
    loadingIndex: '50장면 3D 인덱스 로딩 중...',
    loadingScene: '3D 점군 및 BEV 복셀 스트리밍 중...',
    noData: '3D 장면 인덱스를 찾을 수 없습니다 (public/sharp_scenes/scenes_index.json)',
    inputPhotoTag: '입력: 2D 프레임',
    inputPhotoHint: '클릭해 확대 (85vh)',
    presets: { chase: '후방 추적', iso: '45° 등각', bev: '수직 BEV', curb: '노면 근접' },
    autoOrbit: '자동 회전',
    orbiting: '회전 중',
    pointSize: '점 크기',
    bevOpacity: '복셀 투명',
    gridToggle: '2m 격자 + 차량',
    reset: '초기화',
    controlsHint: '좌드래그: 360° 회전 · Shift/우드래그: 이동 · 휠: 줌 · 더블클릭: 초기화',
    railKbdHint: 'PgUp / PgDn · ↑↓ 장면 전환',
    railToggleHide: '목록 접기',
    railToggleShow: '장면 목록',
    pointsLbl: '점군',
    rmsLbl: '지면 RMS',
    camHLbl: '카메라 고',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeV2: 'V2 풀모델 3D',
    badgeV1: 'V1 SHARP 3D',
    badgeDav2: '구 DAV2-v2',
    badgeBevOld: '구 BEV (v3)',
    badgeBevV4: '신 BEV (FlashOcc V4)',
    badgeBevV2: '신 BEV (V2 기하)',
    fallbackMode: 'Canvas2D 폴백',
    layerSharp: 'Apple SHARP',
    layerV2: 'V2 풀 3D',
    layerV2Pending: 'V2 풀 (학습 중 ~21:10)',
    layerV2PendingTip: '288×512 64-Bin + 신뢰도 마스크 — GCP L4 학습 중 (~21:10 CST), 완료 즉시 자동 연결',
    layerV1: 'V1 SHARP',
    layerDav2: '구 DAV2',
    layerBevOld: '구 BEV (v3)',
    layerBevV4: '신 BEV (V4)',
    layerBevV2: '신 BEV (V2)',
    layerCompare: 'vs SHARP 중첩',
    layerDiff: '오탐 투시',
    layerHideRoad: '노면 숨김',
    bevCmpLabel: 'BEV 허상',
    bevCmpOld: 'v3',
    bevCmpV4: 'V4',
    bevCmpNew: 'V2',
    bevCmpIou: 'IoU',
    galleryBtn: (n) => `전체 (${n})`,
    galleryTitle: (n) => `장면을 클릭해 4개 3D 깊이 엔진 + BEV 정합 비교 (${n}개 표시)`,
    close: '닫기',
    iouLbl: '장애물 IoU',
    agreeLbl: '일치',
    phantomLbl: '허상',
    missedLbl: '누락',
    overheadLbl: '상공',
    sharpGapLbl: 'SHARP↔DAV2 Δ',
    farLbl: '원거리',
    scaleLbl: '스케일',
    scoreTitle: 'vs Apple SHARP 기준',
    rowDav2: '구 DAV2',
    rowV1: '신 V1',
    rowV2: 'V2 풀모델',
    compareHint: '홀로그램 비교: SHARP 실색 + 학생 모델 틴트 (V2 에메랄드 · V1 시안 · 구 DAV2 앰버)',
    sharpRgbLbl: 'SHARP 실색',
    v2ColorLbl: 'V2 에메랄드',
    v1ColorLbl: 'V1 시안',
    dav2ColorLbl: '구 DAV2 앰버',
    cats: {
      all: '전체',
      top_diff: '상위 오탐',
      parking_sharp: '주차장',
      night_glare: '야간 반사',
      obstacles_alley: '골목 장애물',
      garage_bridge: '차고·교량',
      turns_curb: '급커브·연석',
      highway_traffic: '고속도로',
    },
    legend: {
      car: '차량',
      wall: '벽/연석',
      pole: '기둥',
      stripe: '주차선',
      foliage: '수목',
      phantom: '자홍=BEV허상',
      missed: '노랑=BEV누락',
    },
  },
  jp: {
    loadingIndex: '50シーン 3D 目録を読込中...',
    loadingScene: '3D 点群と BEV ボクセルを配信中...',
    noData: '3D シーン目録が見つかりません (public/sharp_scenes/scenes_index.json)',
    inputPhotoTag: '入力：単一 2D 画像',
    inputPhotoHint: 'クリックで拡大 (85vh)',
    presets: { chase: 'チェイス', iso: '45° 等角', bev: '真上 BEV', curb: '縁石視点' },
    autoOrbit: '自動揺動',
    orbiting: '揺動中',
    pointSize: '点径',
    bevOpacity: 'ボクセル透過',
    gridToggle: '2m 格子 + 車枠',
    reset: 'リセット',
    controlsHint: '左ドラッグ：360°回転 · Shift/右：移動 · ホイール：拡大 · ダブルクリック：リセット',
    railKbdHint: 'PgUp / PgDn · ↑↓ シーン切替',
    railToggleHide: '一覧を隠す',
    railToggleShow: '一覧表示',
    pointsLbl: '点群',
    rmsLbl: '路面 RMS',
    camHLbl: 'カメラ高',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeV2: 'V2 フル 3D',
    badgeV1: 'V1 SHARP 3D',
    badgeDav2: '旧 DAV2-v2',
    badgeBevOld: '旧 BEV (v3)',
    badgeBevV4: '新 BEV (FlashOcc V4)',
    badgeBevV2: '新 BEV (V2 幾何)',
    fallbackMode: 'Canvas2D 描画',
    layerSharp: 'Apple SHARP',
    layerV2: 'V2 フル 3D',
    layerV2Pending: 'V2 フル (学習中 ~21:10)',
    layerV2PendingTip: '288×512 64-Bin + 信頼度マスク — GCP L4 学習中 (~21:10 CST)、完了次第自動接続',
    layerV1: 'V1 SHARP',
    layerDav2: '旧 DAV2',
    layerBevOld: '旧 BEV (v3)',
    layerBevV4: '新 BEV (V4)',
    layerBevV2: '新 BEV (V2)',
    layerCompare: 'vs SHARP 重畳',
    layerDiff: '誤検出透過',
    layerHideRoad: '路面非表示',
    bevCmpLabel: 'BEV 幻影',
    bevCmpOld: 'v3',
    bevCmpV4: 'V4',
    bevCmpNew: 'V2',
    bevCmpIou: 'IoU',
    galleryBtn: (n) => `一覧 (${n})`,
    galleryTitle: (n) => `シーンをクリックして 4 つの 3D 深度エンジン + BEV を比較（${n}件表示）`,
    close: '閉じる',
    iouLbl: '障害物 IoU',
    agreeLbl: '一致',
    phantomLbl: '幻影',
    missedLbl: '見逃し',
    overheadLbl: '頭上',
    sharpGapLbl: 'SHARP↔DAV2 Δ',
    farLbl: '遠距離',
    scaleLbl: '縮尺',
    scoreTitle: 'vs Apple SHARP 基準',
    rowDav2: '旧 DAV2',
    rowV1: '新 V1',
    rowV2: 'V2 フル',
    compareHint: 'ホログラム比較：SHARP 実色 ＋ 学生モデル着色（V2 緑・V1 青・旧 DAV2 琥珀）',
    sharpRgbLbl: 'SHARP 実色',
    v2ColorLbl: 'V2 緑',
    v1ColorLbl: 'V1 シアン',
    dav2ColorLbl: '旧 DAV2 琥珀',
    cats: {
      all: '全て',
      top_diff: '誤検出順',
      parking_sharp: '駐車場',
      night_glare: '夜間反射',
      obstacles_alley: '路地障害物',
      garage_bridge: '車庫・高架',
      turns_curb: '急カーブ',
      highway_traffic: '高速交通',
    },
    legend: {
      car: '車両',
      wall: '壁/縁石',
      pole: '細柱',
      stripe: '白線',
      foliage: '植栽',
      phantom: '桃=BEV幻影',
      missed: '黄=BEV見逃し',
    },
  },
};

function decodePointCloudBin(
  buf: ArrayBuffer,
  meta: SharpSceneMeta,
  countOverride?: number
): DecodedCloud {
  const bytes = new Uint8Array(buf);
  const dv = new DataView(buf);
  const fmt = String(meta.format || meta.encoding || 'int16_split_rgb').toLowerCase();
  const bMin = meta.boundsMin;
  const bMax = meta.boundsMax;
  const hasBounds = Array.isArray(bMin) && bMin.length === 3 && Array.isArray(bMax) && bMax.length === 3;
  const scaleM = typeof meta.scaleM === 'number' && meta.scaleM > 0 ? meta.scaleM : 0.002;

  const dequantI16 = (q: number, axis: 0 | 1 | 2): number => {
    if (hasBounds) {
      const t = (q + 32768) / 65535;
      return bMin![axis] + t * (bMax![axis] - bMin![axis]);
    }
    return q * scaleM;
  };

  const expectedCount = Math.max(0, Number(countOverride ?? meta.dav2Count ?? meta.count) || 0);
  const bpp = meta.strideBytes || (expectedCount > 0 ? Math.round(bytes.byteLength / expectedCount) : 9);

  if (fmt.includes('float32') || bpp === 16 || bpp === 15) {
    if (fmt.includes('split') || fmt.includes('planar')) {
      const maxN = Math.floor(bytes.byteLength / 15);
      const n = expectedCount > 0 ? Math.min(expectedCount, maxN) : maxN;
      const pos = new Float32Array(n * 3);
      const col = new Uint8Array(n * 3);
      pos.set(new Float32Array(buf, 0, n * 3));
      col.set(bytes.subarray(n * 12, n * 12 + n * 3));
      return { positions: pos, colors: col, count: n };
    }
    const stride = bpp === 15 ? 15 : 16;
    const maxN = Math.floor(bytes.byteLength / stride);
    const n = expectedCount > 0 ? Math.min(expectedCount, maxN) : maxN;
    const pos = new Float32Array(n * 3);
    const col = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) {
      const off = i * stride;
      pos[i * 3] = dv.getFloat32(off, true);
      pos[i * 3 + 1] = dv.getFloat32(off + 4, true);
      pos[i * 3 + 2] = dv.getFloat32(off + 8, true);
      col[i * 3] = bytes[off + 12];
      col[i * 3 + 1] = bytes[off + 13];
      col[i * 3 + 2] = bytes[off + 14];
    }
    return { positions: pos, colors: col, count: n };
  }

  if (fmt.includes('split') || fmt.includes('planar')) {
    const maxN = Math.floor(bytes.byteLength / 9);
    const n = expectedCount > 0 ? Math.min(expectedCount, maxN) : maxN;
    const pos = new Float32Array(n * 3);
    const col = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) {
      const off = i * 6;
      pos[i * 3] = dequantI16(dv.getInt16(off, true), 0);
      pos[i * 3 + 1] = dequantI16(dv.getInt16(off + 2, true), 1);
      pos[i * 3 + 2] = dequantI16(dv.getInt16(off + 4, true), 2);
    }
    col.set(bytes.subarray(n * 6, n * 6 + n * 3));
    return { positions: pos, colors: col, count: n };
  }

  const stride = bpp === 10 ? 10 : 9;
  const maxN = Math.floor(bytes.byteLength / stride);
  const n = expectedCount > 0 ? Math.min(expectedCount, maxN) : maxN;
  const pos = new Float32Array(n * 3);
  const col = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const off = i * stride;
    pos[i * 3] = dequantI16(dv.getInt16(off, true), 0);
    pos[i * 3 + 1] = dequantI16(dv.getInt16(off + 2, true), 1);
    pos[i * 3 + 2] = dequantI16(dv.getInt16(off + 4, true), 2);
    col[i * 3] = bytes[off + 6];
    col[i * 3 + 1] = bytes[off + 7];
    col[i * 3 + 2] = bytes[off + 8];
  }
  return { positions: pos, colors: col, count: n };
}

function buildBevVoxelMesh(
  bev: DecodedBevVoxels,
  spec: BevGridSpec,
  hideRoad: boolean,
  diffMode: boolean,
  baseOpacity: number
): { pos: Float32Array; col: Uint8Array; vertCount: number } {
  const raw = bev.raw;
  const n = bev.count;

  let visCount = 0;
  for (let i = 0; i < n; i++) {
    const cf = raw[i * 4 + 3];
    const cls = cf & 0x0f;
    const isPhantom = (cf & 0x10) !== 0;
    const isMissed = (cf & 0x40) !== 0 || cls === 10;
    if (cls === 0) continue;
    if (!diffMode && isMissed && cls === 10) continue;
    if (hideRoad && cls === 1 && !isPhantom && !isMissed) continue;
    visCount++;
  }

  if (visCount === 0) {
    return { pos: new Float32Array(0), col: new Uint8Array(0), vertCount: 0 };
  }

  const pos = new Float32Array(visCount * 36 * 3);
  const col = new Uint8Array(visCount * 36 * 4);
  let pOff = 0;
  let cOff = 0;

  const pushFace = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
    r: number, g: number, b: number, a: number,
    shade: number
  ) => {
    const sr = Math.min(255, Math.round(r * shade * 255));
    const sg = Math.min(255, Math.round(g * shade * 255));
    const sb = Math.min(255, Math.round(b * shade * 255));
    const sa = Math.min(255, Math.round(a * 255));
    pos[pOff++] = ax; pos[pOff++] = ay; pos[pOff++] = az;
    pos[pOff++] = bx; pos[pOff++] = by; pos[pOff++] = bz;
    pos[pOff++] = cx; pos[pOff++] = cy; pos[pOff++] = cz;
    pos[pOff++] = ax; pos[pOff++] = ay; pos[pOff++] = az;
    pos[pOff++] = cx; pos[pOff++] = cy; pos[pOff++] = cz;
    pos[pOff++] = dx; pos[pOff++] = dy; pos[pOff++] = dz;

    for (let k = 0; k < 6; k++) {
      col[cOff++] = sr;
      col[cOff++] = sg;
      col[cOff++] = sb;
      col[cOff++] = sa;
    }
  };

  const padX = spec.vx * 0.06;
  const padY = spec.vy * 0.06;
  const padZ = spec.vz * 0.05;

  for (let i = 0; i < n; i++) {
    const off4 = i * 4;
    const ix = raw[off4];
    const iy = raw[off4 + 1];
    const iz = raw[off4 + 2];
    const cf = raw[off4 + 3];
    const cls = cf & 0x0f;
    const isPhantom = (cf & 0x10) !== 0;
    const isAgree = (cf & 0x20) !== 0;
    const isMissed = (cf & 0x40) !== 0 || cls === 10;

    if (cls === 0) continue;
    if (!diffMode && isMissed && cls === 10) continue;
    if (hideRoad && cls === 1 && !isPhantom && !isMissed) continue;

    const x0 = spec.xMin + ix * spec.vx + padX;
    const x1 = spec.xMin + (ix + 1) * spec.vx - padX;
    const y0 = spec.yMin + iy * spec.vy + padY;
    const y1 = spec.yMin + (iy + 1) * spec.vy - padY;
    let z0 = spec.zMin + iz * spec.vz + padZ;
    let z1 = spec.zMin + (iz + 1) * spec.vz - padZ;

    if ((cls === 1 || cls === 2) && !isPhantom && !isMissed) {
      z0 = Math.max(-0.04, z0);
      z1 = Math.min(z0 + 0.08, z1);
    }

    let rgb: [number, number, number] = SEM_RGB[cls] || SEM_RGB[9];
    let alpha = baseOpacity;

    if (diffMode) {
      if (isPhantom) {
        rgb = COLOR_PHANTOM;
        alpha = Math.min(0.95, baseOpacity + 0.25);
      } else if (isMissed) {
        rgb = COLOR_MISSED;
        alpha = Math.min(0.96, baseOpacity + 0.28);
      } else if (isAgree) {
        rgb = COLOR_AGREE;
        alpha = Math.max(0.14, baseOpacity * 0.34);
      } else {
        rgb = COLOR_DIM;
        alpha = Math.max(0.08, baseOpacity * 0.14);
      }
    } else if (cls === 1) {
      alpha = Math.max(0.15, baseOpacity * 0.36);
    } else if (cls === 2) {
      alpha = Math.min(0.92, baseOpacity + 0.18);
    }

    const [r, g, b] = rgb;
    pushFace(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, r, g, b, alpha, 1.00);
    pushFace(x0, y1, z0, x1, y1, z0, x1, y0, z0, x0, y0, z0, r, g, b, alpha, 0.58);
    pushFace(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, r, g, b, alpha, 0.86);
    pushFace(x1, y1, z0, x0, y1, z0, x0, y1, z1, x1, y1, z1, r, g, b, alpha, 0.72);
    pushFace(x1, y0, z0, x1, y1, z0, x1, y1, z1, x1, y0, z1, r, g, b, alpha, 0.80);
    pushFace(x0, y1, z0, x0, y0, z0, x0, y0, z1, x0, y1, z1, r, g, b, alpha, 0.68);
  }

  return { pos, col, vertCount: visCount * 36 };
}

function buildMetricGridGeometry(): { pos: Float32Array; col: Float32Array; vertCount: number } {
  const linePos: number[] = [];
  const lineCol: number[] = [];
  const addLine = (
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    r: number, g: number, b: number
  ) => {
    linePos.push(x0, y0, z0, x1, y1, z1);
    lineCol.push(r, g, b, r, g, b);
  };

  for (let x = -12; x <= 12; x += 2) {
    const maj = x % 6 === 0;
    addLine(x, -8, 0.01, x, 32, 0.01, maj ? 0.22 : 0.12, maj ? 0.36 : 0.19, maj ? 0.48 : 0.26);
  }
  for (let y = -8; y <= 32; y += 2) {
    const maj = y % 10 === 0;
    addLine(-12, y, 0.01, 12, y, 0.01, maj ? 0.22 : 0.12, maj ? 0.36 : 0.19, maj ? 0.48 : 0.26);
  }

  const hx = 0.95;
  const hy = 2.275;
  const hz = 1.45;
  const corners: [number, number, number][] = [
    [-hx, -hy, 0.02], [hx, -hy, 0.02], [hx, hy, 0.02], [-hx, hy, 0.02],
    [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
  ];
  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  for (const [a, b] of edges) {
    addLine(corners[a][0], corners[a][1], corners[a][2], corners[b][0], corners[b][1], corners[b][2], 0.32, 0.96, 0.56);
  }

  addLine(0, 0, 0.05, 2, 0, 0.05, 1.0, 0.32, 0.32);
  addLine(0, 0, 0.05, 0, 3, 0.05, 0.32, 1.0, 0.45);
  addLine(0, 0, 0.05, 0, 0, 2.05, 0.32, 0.64, 1.0);

  return {
    pos: new Float32Array(linePos),
    col: new Float32Array(lineCol),
    vertCount: linePos.length / 3,
  };
}

function mat4Persp(fovY: number, asp: number, n: number, f: number): Float32Array {
  const t = 1 / Math.tan(fovY / 2);
  const nf = 1 / (n - f);
  return new Float32Array([
    t / asp, 0, 0, 0,
    0, t, 0, 0,
    0, 0, (f + n) * nf, -1,
    0, 0, 2 * f * n * nf, 0,
  ]);
}

function mat4LookAt(e: [number, number, number], c: [number, number, number], u: [number, number, number]): Float32Array {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
  const zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl; zy /= zl; zz /= zl;
  let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx;
  const xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl; xy /= xl; xz /= xl;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]),
    -(yx * e[0] + yy * e[1] + yz * e[2]),
    -(zx * e[0] + zy * e[1] + zz * e[2]),
    1,
  ]);
}

function mat4Mul(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      o[j * 4 + i] =
        a[i] * b[j * 4] +
        a[4 + i] * b[j * 4 + 1] +
        a[8 + i] * b[j * 4 + 2] +
        a[12 + i] * b[j * 4 + 3];
    }
  }
  return o;
}

interface Props {
  slideLang?: SlideLang;
  onInspectImage?: (req: { src: string; title: string; badge?: string }) => void;
}

export const Sharp3DSceneExplorer: React.FC<Props> = ({ slideLang, onInspectImage }) => {
  const { lang: appLang } = useApp();
  const lang: SlideLang = slideLang ?? (appLang === 'zh' ? 'zh' : 'en');
  const ui = VIEWER_I18N[lang];

  const [scenes, setScenes] = useState<SharpSceneMeta[]>([]);
  const [bevGridSpec, setBevGridSpec] = useState<BevGridSpec>(DEFAULT_BEV_GRID);
  const [catFilter, setCatFilter] = useState<CategoryFilter>('all');
  const [activeSceneId, setActiveSceneId] = useState<string>('');
  const [galleryOpen, setGalleryOpen] = useState<boolean>(false);
  const [railOpen, setRailOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Persistent Multi-Layer State (preserved across PgUp/PgDn scene switches!)
  // Phase 24: Default BEV = OFF (crystal-clear pure Apple SHARP 3D depth) + Exclusive Single-Engine Selector + Old v3 vs New V2 GeoBEV!
  const [showSharp, setShowSharp] = useState<boolean>(true);
  const [showV2, setShowV2] = useState<boolean>(false);
  const [showV1, setShowV1] = useState<boolean>(false);
  const [showDav2, setShowDav2] = useState<boolean>(false);
  const [bevMode, setBevMode] = useState<BevMode>('off');
  const [diffMode, setDiffMode] = useState<boolean>(false);
  const [hideRoad, setHideRoad] = useState<boolean>(true);
  const [bevOpacity, setBevOpacity] = useState<number>(0.62);

  const [indexLoading, setIndexLoading] = useState<boolean>(true);
  const [sceneLoading, setSceneLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<PresetId>('iso');
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [pointSize, setPointSize] = useState<number>(3.2);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [useSoftwareFallback, setUseSoftwareFallback] = useState<boolean>(false);
  const [localZoomOpen, setLocalZoomOpen] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const railCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const cloudCacheRef = useRef<Map<string, DecodedCloud>>(new Map());
  const bevCacheRef = useRef<Map<string, DecodedBevVoxels>>(new Map());

  // Independent Quad Point-Cloud Buffers (enables true simultaneous 4-Engine 3D hologram comparison!)
  const sharpCloudRef = useRef<DecodedCloud | null>(null);
  const sharpVersionRef = useRef<number>(0);
  const sharpLoadedPathRef = useRef<string>('');

  const v2CloudRef = useRef<DecodedCloud | null>(null);
  const v2VersionRef = useRef<number>(0);
  const v2LoadedPathRef = useRef<string>('');

  const v1CloudRef = useRef<DecodedCloud | null>(null);
  const v1VersionRef = useRef<number>(0);
  const v1LoadedPathRef = useRef<string>('');

  const dav2CloudRef = useRef<DecodedCloud | null>(null);
  const dav2VersionRef = useRef<number>(0);
  const dav2LoadedPathRef = useRef<string>('');

  const activeBevRef = useRef<DecodedBevVoxels | null>(null);
  const bevLoadedPathRef = useRef<string>('');
  const bevMeshRef = useRef<{ pos: Float32Array; col: Uint8Array; vertCount: number }>({
    pos: new Float32Array(0),
    col: new Uint8Array(0),
    vertCount: 0,
  });
  const bevVersionRef = useRef<number>(0);

  // Camera refs (preserving ALL Phase 19.1 OrbitControls fixes!)
  const camRef = useRef<CamState>({ ...PRESETS.iso });
  const targetCamRef = useRef<CamState>({ ...PRESETS.iso });
  const swayCenterYawRef = useRef<number>(PRESETS.iso.yaw);
  const swayPhaseRef = useRef<number>(0);
  const autoOrbitRef = useRef<boolean>(true);
  const pointSizeRef = useRef<number>(3.2);
  const showGridRef = useRef<boolean>(true);
  const showSharpRef = useRef<boolean>(true);
  const showV2Ref = useRef<boolean>(false);
  const showV1Ref = useRef<boolean>(false);
  const showDav2Ref = useRef<boolean>(false);
  const showBevRef = useRef<boolean>(false);
  const diffModeRef = useRef<boolean>(false);
  const hideRoadRef = useRef<boolean>(true);
  const bevOpacityRef = useRef<number>(0.62);
  diffModeRef.current = diffMode;
  hideRoadRef.current = hideRoad;
  bevOpacityRef.current = bevOpacity;
  const dragRef = useRef<{ x: number; y: number; pan: boolean } | null>(null);
  const pinchDistRef = useRef<number | null>(null);

  useEffect(() => { autoOrbitRef.current = autoOrbit; }, [autoOrbit]);
  useEffect(() => { pointSizeRef.current = pointSize; }, [pointSize]);
  useEffect(() => { showGridRef.current = showGrid; }, [showGrid]);

  // 1. Fetch public/sharp_scenes/scenes_index.json
  useEffect(() => {
    let cancelled = false;
    setIndexLoading(true);
    setLoadError(null);
    fetch(resolvePublicAsset('sharp_scenes/scenes_index.json'))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const list: SharpSceneMeta[] = Array.isArray(data) ? data : data?.scenes ?? [];
        if (data?.bevGridSpec) {
          setBevGridSpec({ ...DEFAULT_BEV_GRID, ...data.bevGridSpec });
        }
        setScenes(list);
        if (list[0]) {
          setActiveSceneId(list[0].id);
          if (list[0].defaultCam) {
            const nextCam = { ...PRESETS.iso, ...list[0].defaultCam };
            camRef.current = { ...nextCam };
            targetCamRef.current = { ...nextCam };
            swayCenterYawRef.current = nextCam.yaw;
            swayPhaseRef.current = 0;
          }
          if (!list[0].sharpBinPath && (list[0].dav2BinPath || list[0].binPath)) {
            setShowSharp(false);
            setShowDav2(true);
          }
        }
        setIndexLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(ui.noData);
        setIndexLoading(false);
      });
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Filtered & sorted scene list for the 50-scene left rail & keyboard nav
  const filteredScenes = useMemo(() => {
    if (catFilter === 'all') return scenes;
    if (catFilter === 'top_diff') {
      return [...scenes].sort(
        (a, b) => (b.forensics?.severityScore ?? 0) - (a.forensics?.severityScore ?? 0)
      );
    }
    return scenes.filter((s) => s.category === catFilter);
  }, [scenes, catFilter]);

  const activeFilteredIdx = useMemo(() => {
    const idx = filteredScenes.findIndex((s) => s.id === activeSceneId);
    return idx >= 0 ? idx : 0;
  }, [filteredScenes, activeSceneId]);

  const activeScene = filteredScenes[activeFilteredIdx] || scenes[0] || null;
  const hasSharpLayer = Boolean(activeScene?.sharpBinPath);
  const hasV2Layer = Boolean(activeScene?.v2BinPath);
  const hasV1Layer = Boolean(activeScene?.v1BinPath);
  const hasDav2Layer = Boolean(activeScene?.dav2BinPath || activeScene?.binPath);
  const hasOldBevLayer = Boolean(activeScene?.bevBinPath);
  const hasV4BevLayer = Boolean(activeScene?.v4BevBinPath);
  const hasV2BevLayer = Boolean(activeScene?.v2BevBinPath);
  const hasBevLayer = hasOldBevLayer || hasV4BevLayer || hasV2BevLayer;

  const effectiveBevMode: BevMode =
    bevMode === 'v4'
      ? hasV4BevLayer
        ? 'v4'
        : hasV2BevLayer
        ? 'v2'
        : hasOldBevLayer
        ? 'old'
        : 'off'
      : bevMode === 'v2'
      ? hasV2BevLayer
        ? 'v2'
        : hasOldBevLayer
        ? 'old'
        : 'off'
      : bevMode === 'old'
      ? hasOldBevLayer
        ? 'old'
        : 'off'
      : 'off';
  const showBev = effectiveBevMode !== 'off';
  showBevRef.current = showBev;

  const effectiveShowSharp = hasSharpLayer && showSharp;
  const effectiveShowV2 = hasV2Layer && showV2;
  const effectiveShowV1 = hasV1Layer && showV1;
  const effectiveShowDav2 = hasDav2Layer && showDav2;

  const anyStudentAvailable = hasV2Layer || hasV1Layer || hasDav2Layer;
  const anyStudentActive = effectiveShowV2 || effectiveShowV1 || effectiveShowDav2;
  const activeCloudCount =
    (effectiveShowSharp ? 1 : 0) +
    (effectiveShowV2 ? 1 : 0) +
    (effectiveShowV1 ? 1 : 0) +
    (effectiveShowDav2 ? 1 : 0);
  const isCompareActive = effectiveShowSharp && anyStudentActive;
  const isMultiCloudOverlay = activeCloudCount >= 2;
  const activeSingleEngine: DepthEngineId | null = isMultiCloudOverlay
    ? null
    : effectiveShowSharp
    ? 'sharp'
    : effectiveShowV2
    ? 'v2'
    : effectiveShowV1
    ? 'v1'
    : effectiveShowDav2
    ? 'dav2'
    : null;

  showSharpRef.current = effectiveShowSharp;
  showV2Ref.current = effectiveShowV2;
  showV1Ref.current = effectiveShowV1;
  showDav2Ref.current = effectiveShowDav2;

  // Smoothly keep the active thumbnail scrolled into view inside the persistent left rail
  useEffect(() => {
    if (!activeScene || !railOpen) return;
    const btn = railCardRefs.current[activeScene.id];
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeScene, railOpen, catFilter]);

  // 2. Lazily stream & decode SHARP, V2, V1, DAV2, and BEV 3D binaries in parallel (LRU capped at 16 clouds)
  useEffect(() => {
    if (!activeScene) return;
    let cancelled = false;

    const getCloudCache = (key: string): DecodedCloud | undefined => {
      if (!key) return undefined;
      const cache = cloudCacheRef.current;
      const hit = cache.get(key);
      if (hit) {
        // Touch for LRU recency
        cache.delete(key);
        cache.set(key, hit);
      }
      return hit;
    };

    const putCloudCache = (key: string, val: DecodedCloud) => {
      const cache = cloudCacheRef.current;
      cache.delete(key);
      cache.set(key, val);
      while (cache.size > 16) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
        else break;
      }
    };

    const sharpPath = effectiveShowSharp ? activeScene.sharpBinPath || '' : '';
    const v2Path = effectiveShowV2 ? activeScene.v2BinPath || '' : '';
    const v1Path = effectiveShowV1 ? activeScene.v1BinPath || '' : '';
    const dav2Path = effectiveShowDav2 ? activeScene.dav2BinPath || activeScene.binPath || '' : '';
    const bevPath =
      effectiveBevMode === 'v4'
        ? activeScene.v4BevBinPath || ''
        : effectiveBevMode === 'v2'
        ? activeScene.v2BevBinPath || ''
        : effectiveBevMode === 'old'
        ? activeScene.bevBinPath || ''
        : '';

    const sharpCached = getCloudCache(sharpPath);
    const v2Cached = getCloudCache(v2Path);
    const v1Cached = getCloudCache(v1Path);
    const dav2Cached = getCloudCache(dav2Path);
    const bevCached = bevPath ? bevCacheRef.current.get(bevPath) : undefined;

    const syncSlot = (
      path: string,
      cached: DecodedCloud | undefined,
      cloudRef: React.MutableRefObject<DecodedCloud | null>,
      verRef: React.MutableRefObject<number>,
      loadedPathRef: React.MutableRefObject<string>
    ) => {
      if (cached) {
        if (loadedPathRef.current !== path || cloudRef.current !== cached) {
          cloudRef.current = cached;
          loadedPathRef.current = path;
          verRef.current += 1;
        }
      } else if (!path || loadedPathRef.current !== path) {
        if (cloudRef.current !== null) {
          cloudRef.current = null;
          loadedPathRef.current = '';
          verRef.current += 1;
        }
      }
    };

    syncSlot(sharpPath, sharpCached, sharpCloudRef, sharpVersionRef, sharpLoadedPathRef);
    syncSlot(v2Path, v2Cached, v2CloudRef, v2VersionRef, v2LoadedPathRef);
    syncSlot(v1Path, v1Cached, v1CloudRef, v1VersionRef, v1LoadedPathRef);
    syncSlot(dav2Path, dav2Cached, dav2CloudRef, dav2VersionRef, dav2LoadedPathRef);

    if (bevCached) {
      activeBevRef.current = bevCached;
      bevLoadedPathRef.current = bevPath;
    } else if (!bevPath || bevLoadedPathRef.current !== bevPath) {
      activeBevRef.current = null;
      bevLoadedPathRef.current = '';
      bevMeshRef.current = { pos: new Float32Array(0), col: new Uint8Array(0), vertCount: 0 };
      bevVersionRef.current += 1;
    }

    const needSharp = Boolean(sharpPath && !sharpCached);
    const needV2 = Boolean(v2Path && !v2Cached);
    const needV1 = Boolean(v1Path && !v1Cached);
    const needDav2 = Boolean(dav2Path && !dav2Cached);
    const needBev = Boolean(bevPath && !bevCached);

    if (!needSharp && !needV2 && !needV1 && !needDav2 && !needBev) {
      setSceneLoading(false);
      if (activeBevRef.current) {
        bevMeshRef.current = buildBevVoxelMesh(
          activeBevRef.current,
          bevGridSpec,
          hideRoadRef.current,
          diffModeRef.current,
          bevOpacityRef.current
        );
      } else {
        bevMeshRef.current = { pos: new Float32Array(0), col: new Uint8Array(0), vertCount: 0 };
      }
      bevVersionRef.current += 1;
      return;
    }

    setSceneLoading(true);
    setLoadError(null);

    const tasks: Promise<void>[] = [];

    const queueCloudFetch = (
      path: string,
      countOverride: number | undefined,
      cloudRef: React.MutableRefObject<DecodedCloud | null>,
      verRef: React.MutableRefObject<number>,
      loadedPathRef: React.MutableRefObject<string>
    ) => {
      tasks.push(
        fetch(resolvePublicAsset(path))
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.arrayBuffer();
          })
          .then((buf) => {
            if (cancelled) return;
            const decoded = decodePointCloudBin(buf, activeScene, countOverride);
            putCloudCache(path, decoded);
            cloudRef.current = decoded;
            loadedPathRef.current = path;
            verRef.current += 1;
          })
      );
    };

    if (needSharp) queueCloudFetch(sharpPath, activeScene.sharpCount, sharpCloudRef, sharpVersionRef, sharpLoadedPathRef);
    if (needV2) queueCloudFetch(v2Path, activeScene.v2Count, v2CloudRef, v2VersionRef, v2LoadedPathRef);
    if (needV1) queueCloudFetch(v1Path, activeScene.v1Count, v1CloudRef, v1VersionRef, v1LoadedPathRef);
    if (needDav2) queueCloudFetch(dav2Path, activeScene.dav2Count ?? activeScene.count, dav2CloudRef, dav2VersionRef, dav2LoadedPathRef);

    if (needBev) {
      tasks.push(
        fetch(resolvePublicAsset(bevPath))
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.arrayBuffer();
          })
          .then((buf) => {
            if (cancelled) return;
            const raw = new Uint8Array(buf);
            const decoded: DecodedBevVoxels = { raw, count: Math.floor(raw.byteLength / 4) };
            const bc = bevCacheRef.current;
            bc.delete(bevPath);
            bc.set(bevPath, decoded);
            while (bc.size > 32) {
              const oldest = bc.keys().next().value;
              if (oldest !== undefined) bc.delete(oldest);
              else break;
            }
            activeBevRef.current = decoded;
            bevLoadedPathRef.current = bevPath;
          })
      );
    }

    Promise.all(tasks)
      .then(() => {
        if (cancelled) return;
        if (activeBevRef.current) {
          bevMeshRef.current = buildBevVoxelMesh(
            activeBevRef.current,
            bevGridSpec,
            hideRoadRef.current,
            diffModeRef.current,
            bevOpacityRef.current
          );
        } else {
          bevMeshRef.current = { pos: new Float32Array(0), col: new Uint8Array(0), vertCount: 0 };
        }
        bevVersionRef.current += 1;
        setSceneLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(String(err?.message || 'Load failed'));
        setSceneLoading(false);
      });

    return () => { cancelled = true; };
  }, [activeScene, effectiveShowSharp, effectiveShowV2, effectiveShowV1, effectiveShowDav2, effectiveBevMode, bevGridSpec]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rebuild BEV 3D cube mesh instantaneously (<2ms) when hideRoad / diffMode / bevOpacity changes
  useEffect(() => {
    if (!activeBevRef.current) {
      bevMeshRef.current = { pos: new Float32Array(0), col: new Uint8Array(0), vertCount: 0 };
      bevVersionRef.current += 1;
      return;
    }
    bevMeshRef.current = buildBevVoxelMesh(activeBevRef.current, bevGridSpec, hideRoad, diffMode, bevOpacity);
    bevVersionRef.current += 1;
  }, [hideRoad, diffMode, bevOpacity, bevGridSpec]);

  // Preserve ALL active layer toggles across scene switches so Vic can PgDn through all 50 scenes!
  const jumpToScene = useCallback((sc: SharpSceneMeta, stopOrbit = false) => {
    setActiveSceneId(sc.id);
    const base = sc.defaultCam ? { ...PRESETS.iso, ...sc.defaultCam } : { ...PRESETS.iso };
    targetCamRef.current = { ...base };
    swayCenterYawRef.current = base.yaw;
    swayPhaseRef.current = 0;
    if (stopOrbit) setAutoOrbit(false);
  }, []);

  const stepScene = useCallback(
    (delta: number) => {
      if (filteredScenes.length === 0) return;
      const nextIdx = (activeFilteredIdx + delta + filteredScenes.length) % filteredScenes.length;
      jumpToScene(filteredScenes[nextIdx], true);
    },
    [filteredScenes, activeFilteredIdx, jumpToScene]
  );

  // PageUp / PageDown & ArrowUp / ArrowDown switch 3D scenes inside the active filtered list!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'PageDown' || e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        stepScene(1);
      } else if (e.key === 'PageUp' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        stepScene(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stepScene]);

  const selectCategory = useCallback(
    (cat: CategoryFilter) => {
      setCatFilter(cat);
      const nextList =
        cat === 'all'
          ? scenes
          : cat === 'top_diff'
          ? [...scenes].sort((a, b) => (b.forensics?.severityScore ?? 0) - (a.forensics?.severityScore ?? 0))
          : scenes.filter((s) => s.category === cat);
      if (nextList.length > 0 && !nextList.some((s) => s.id === activeSceneId)) {
        jumpToScene(nextList[0], true);
      }
      if (cat === 'top_diff') {
        setDiffMode(true);
        setBevMode((cur) => (cur === 'off' ? 'old' : cur));
      }
    },
    [scenes, activeSceneId, jumpToScene]
  );

  // Exclusive Single-Engine Selector: ALWAYS shows ONLY that single engine in 100% pure photoreal RGB!
  const selectSingleEngine = useCallback((eng: DepthEngineId) => {
    setShowSharp(eng === 'sharp');
    setShowV2(eng === 'v2');
    setShowV1(eng === 'v1');
    setShowDav2(eng === 'dav2');
  }, []);

  // Dedicated Multi-Engine Hologram Compare: SHARP True RGB + V2 Emerald + Old DAV2 Amber (with optional V1 Cyan chip!)
  const toggleCompare = useCallback(() => {
    if (isCompareActive) {
      selectSingleEngine('sharp');
    } else {
      setShowSharp(true);
      setShowV2(hasV2Layer);
      setShowDav2(hasDav2Layer);
      setShowV1(!hasV2Layer ? hasV1Layer : activeSingleEngine === 'v1');
    }
  }, [isCompareActive, hasV2Layer, hasV1Layer, hasDav2Layer, activeSingleEngine, selectSingleEngine]);

  const toggleBevMode = useCallback((target: 'old' | 'v4' | 'v2') => {
    setBevMode((cur) => (cur === target ? 'off' : target));
  }, []);

  const applyPreset = useCallback((preset: PresetId) => {
    setActivePreset(preset);
    const base = PRESETS[preset];
    targetCamRef.current = { ...base };
    swayCenterYawRef.current = base.yaw;
    swayPhaseRef.current = 0;
    if (preset === 'bev') setAutoOrbit(false);
  }, []);

  const resetCamera = useCallback(() => {
    const base = activeScene?.defaultCam ? { ...PRESETS.iso, ...activeScene.defaultCam } : { ...PRESETS.iso };
    setActivePreset('iso');
    targetCamRef.current = { ...base };
    swayCenterYawRef.current = base.yaw;
    swayPhaseRef.current = 0;
    setAutoOrbit(true);
  }, [activeScene]);

  const toggleAutoOrbit = useCallback(() => {
    setAutoOrbit((prev) => {
      const next = !prev;
      if (next) {
        swayCenterYawRef.current = targetCamRef.current.yaw;
        swayPhaseRef.current = 0;
      }
      return next;
    });
  }, []);

  const gridGeom = useMemo(() => buildMetricGridGeometry(), []);

  // ResizeObserver so toggling the left rail immediately updates canvas dimensions cleanly
  const sizeVersionRef = useRef<number>(0);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      sizeVersionRef.current += 1;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 3. Multi-Layer WebGL Renderer (Independent SHARP + DAV2 Buffers + Shaded 3D BEV Cubes + Grid + Pivot Crosshair)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;
    let disposed = false;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setUseSoftwareFallback(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    let gl: WebGLRenderingContext | null = null;
    if (!useSoftwareFallback) {
      try {
        gl = (canvas.getContext('webgl2', { antialias: true, alpha: false }) ||
          canvas.getContext('webgl', { antialias: true, alpha: false })) as WebGLRenderingContext | null;
      } catch {
        gl = null;
      }
      if (!gl) {
        setUseSoftwareFallback(true);
      }
    }

    if (gl) {
      const ctx = gl;
      const compile = (type: number, src: string) => {
        const s = ctx.createShader(type)!;
        ctx.shaderSource(s, src);
        ctx.compileShader(s);
        if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) {
          throw new Error(ctx.getShaderInfoLog(s) || 'Shader error');
        }
        return s;
      };

      // Shader 1: RGB Point Cloud with optional cyan overlay tint for simultaneous SHARP × DAV2 comparison
      const progPt = ctx.createProgram()!;
      ctx.attachShader(
        progPt,
        compile(
          ctx.VERTEX_SHADER,
          `
          attribute vec3 aPos;
          attribute vec3 aCol;
          uniform mat4 uMVP;
          uniform float uPtSize;
          varying vec3 vCol;
          void main() {
            vec4 p = uMVP * vec4(aPos, 1.0);
            gl_Position = p;
            gl_PointSize = clamp(uPtSize * (10.5 / max(p.w, 1.0)), 1.4, 15.0);
            vCol = aCol;
          }`
        )
      );
      ctx.attachShader(
        progPt,
        compile(
          ctx.FRAGMENT_SHADER,
          `
          precision mediump float;
          varying vec3 vCol;
          uniform vec3 uTint;
          uniform float uTintMix;
          void main() {
            vec2 d = gl_PointCoord - vec2(0.5);
            if (dot(d, d) > 0.25) discard;
            vec3 finalCol = mix(vCol, uTint, uTintMix);
            gl_FragColor = vec4(finalCol, 1.0);
          }`
        )
      );
      ctx.linkProgram(progPt);

      const progLine = ctx.createProgram()!;
      ctx.attachShader(
        progLine,
        compile(
          ctx.VERTEX_SHADER,
          `
          attribute vec3 aPos;
          attribute vec3 aCol;
          uniform mat4 uMVP;
          varying vec3 vCol;
          void main() {
            gl_Position = uMVP * vec4(aPos, 1.0);
            vCol = aCol;
          }`
        )
      );
      ctx.attachShader(
        progLine,
        compile(
          ctx.FRAGMENT_SHADER,
          `
          precision mediump float;
          varying vec3 vCol;
          void main() {
            gl_FragColor = vec4(vCol, 1.0);
          }`
        )
      );
      ctx.linkProgram(progLine);

      const progVox = ctx.createProgram()!;
      ctx.attachShader(
        progVox,
        compile(
          ctx.VERTEX_SHADER,
          `
          attribute vec3 aPos;
          attribute vec4 aCol;
          uniform mat4 uMVP;
          varying vec4 vCol;
          void main() {
            gl_Position = uMVP * vec4(aPos, 1.0);
            vCol = aCol;
          }`
        )
      );
      ctx.attachShader(
        progVox,
        compile(
          ctx.FRAGMENT_SHADER,
          `
          precision mediump float;
          varying vec4 vCol;
          void main() {
            gl_FragColor = vCol;
          }`
        )
      );
      ctx.linkProgram(progVox);

      const gridPosBuf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, gridPosBuf);
      ctx.bufferData(ctx.ARRAY_BUFFER, gridGeom.pos, ctx.STATIC_DRAW);

      const gridColBuf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, gridColBuf);
      ctx.bufferData(ctx.ARRAY_BUFFER, gridGeom.col, ctx.STATIC_DRAW);

      const pivotPosBuf = ctx.createBuffer();
      const pivotColBuf = ctx.createBuffer();
      const pivotPosArr = new Float32Array(18);
      const pivotColArr = new Float32Array([
        0.22, 0.92, 0.98, 0.22, 0.92, 0.98,
        0.22, 0.96, 0.65, 0.22, 0.96, 0.65,
        0.38, 0.78, 1.00, 0.38, 0.78, 1.00,
      ]);
      ctx.bindBuffer(ctx.ARRAY_BUFFER, pivotColBuf);
      ctx.bufferData(ctx.ARRAY_BUFFER, pivotColArr, ctx.STATIC_DRAW);

      const sharpPosBuf = ctx.createBuffer();
      const sharpColBuf = ctx.createBuffer();
      let uploadedSharpVer = -1;
      let uploadedSharpCnt = 0;

      const v2PosBuf = ctx.createBuffer();
      const v2ColBuf = ctx.createBuffer();
      let uploadedV2Ver = -1;
      let uploadedV2Cnt = 0;

      const v1PosBuf = ctx.createBuffer();
      const v1ColBuf = ctx.createBuffer();
      let uploadedV1Ver = -1;
      let uploadedV1Cnt = 0;

      const dav2PosBuf = ctx.createBuffer();
      const dav2ColBuf = ctx.createBuffer();
      let uploadedDav2Ver = -1;
      let uploadedDav2Cnt = 0;

      const voxPosBuf = ctx.createBuffer();
      const voxColBuf = ctx.createBuffer();
      let uploadedVoxVer = -1;
      let uploadedVoxVerts = 0;

      const uMvpPt = ctx.getUniformLocation(progPt, 'uMVP');
      const uPtSize = ctx.getUniformLocation(progPt, 'uPtSize');
      const uTint = ctx.getUniformLocation(progPt, 'uTint');
      const uTintMix = ctx.getUniformLocation(progPt, 'uTintMix');
      const aPosPt = ctx.getAttribLocation(progPt, 'aPos');
      const aColPt = ctx.getAttribLocation(progPt, 'aCol');

      const uMvpLn = ctx.getUniformLocation(progLine, 'uMVP');
      const aPosLn = ctx.getAttribLocation(progLine, 'aPos');
      const aColLn = ctx.getAttribLocation(progLine, 'aCol');

      const uMvpVx = ctx.getUniformLocation(progVox, 'uMVP');
      const aPosVx = ctx.getAttribLocation(progVox, 'aPos');
      const aColVx = ctx.getAttribLocation(progVox, 'aCol');

      let lastTs = performance.now();

      const renderGl = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        if (autoOrbitRef.current && !dragRef.current) {
          swayPhaseRef.current += dt * 0.55;
          targetCamRef.current.yaw = swayCenterYawRef.current + 0.52 * Math.sin(swayPhaseRef.current);
        }

        const c = camRef.current;
        const t = targetCamRef.current;
        const dampRate = dragRef.current ? 20.0 : 10.0;
        const lerp = 1 - Math.exp(-dt * dampRate);
        const deltaYaw = Math.atan2(Math.sin(t.yaw - c.yaw), Math.cos(t.yaw - c.yaw));
        c.yaw += deltaYaw * lerp;
        c.pitch += (t.pitch - c.pitch) * lerp;
        c.dist += (t.dist - c.dist) * lerp;
        c.tx += (t.tx - c.tx) * lerp;
        c.ty += (t.ty - c.ty) * lerp;
        c.tz += (t.tz - c.tz) * lerp;

        canvas.dataset.camYaw = c.yaw.toFixed(4);
        canvas.dataset.camPitch = c.pitch.toFixed(4);
        canvas.dataset.camDist = c.dist.toFixed(2);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const ch = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        ctx.viewport(0, 0, cw, ch);
        ctx.clearColor(0.032, 0.048, 0.078, 1.0);
        ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT);
        ctx.enable(ctx.DEPTH_TEST);
        ctx.depthMask(true);
        ctx.disable(ctx.BLEND);
        ctx.disable(ctx.CULL_FACE);

        const ex = c.tx + c.dist * Math.cos(c.pitch) * Math.sin(c.yaw);
        const ey = c.ty - c.dist * Math.cos(c.pitch) * Math.cos(c.yaw);
        const ez = c.tz + c.dist * Math.sin(c.pitch);
        const mvp = mat4Mul(
          mat4Persp(Math.PI / 3.2, cw / Math.max(ch, 1), 0.2, 160.0),
          mat4LookAt([ex, ey, ez], [c.tx, c.ty, c.tz], [0, 0, 1])
        );

        // 1. Metric 2m Grid + 4.55m Ego Sedan Wireframe
        if (showGridRef.current) {
          ctx.useProgram(progLine);
          ctx.uniformMatrix4fv(uMvpLn, false, mvp);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, gridPosBuf);
          ctx.enableVertexAttribArray(aPosLn);
          ctx.vertexAttribPointer(aPosLn, 3, ctx.FLOAT, false, 0, 0);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, gridColBuf);
          ctx.enableVertexAttribArray(aColLn);
          ctx.vertexAttribPointer(aColLn, 3, ctx.FLOAT, false, 0, 0);
          ctx.drawArrays(ctx.LINES, 0, gridGeom.vertCount);
        }

        // Upload dirty point buffers cleanly across all 4 engines
        const uploadIfDirty = (
          cloud: DecodedCloud | null,
          ver: number,
          uploadedVer: number,
          posBuf: WebGLBuffer | null,
          colBuf: WebGLBuffer | null,
          prevCnt: number
        ): [number, number] => {
          if (ver === uploadedVer) return [uploadedVer, prevCnt];
          if (cloud && cloud.count > 0) {
            ctx.bindBuffer(ctx.ARRAY_BUFFER, posBuf);
            ctx.bufferData(ctx.ARRAY_BUFFER, cloud.positions, ctx.STATIC_DRAW);
            ctx.bindBuffer(ctx.ARRAY_BUFFER, colBuf);
            ctx.bufferData(ctx.ARRAY_BUFFER, cloud.colors, ctx.STATIC_DRAW);
            return [ver, cloud.count];
          }
          return [ver, 0];
        };

        [uploadedSharpVer, uploadedSharpCnt] = uploadIfDirty(
          sharpCloudRef.current, sharpVersionRef.current, uploadedSharpVer, sharpPosBuf, sharpColBuf, uploadedSharpCnt
        );
        [uploadedV2Ver, uploadedV2Cnt] = uploadIfDirty(
          v2CloudRef.current, v2VersionRef.current, uploadedV2Ver, v2PosBuf, v2ColBuf, uploadedV2Cnt
        );
        [uploadedV1Ver, uploadedV1Cnt] = uploadIfDirty(
          v1CloudRef.current, v1VersionRef.current, uploadedV1Ver, v1PosBuf, v1ColBuf, uploadedV1Cnt
        );
        [uploadedDav2Ver, uploadedDav2Cnt] = uploadIfDirty(
          dav2CloudRef.current, dav2VersionRef.current, uploadedDav2Ver, dav2PosBuf, dav2ColBuf, uploadedDav2Cnt
        );

        const drawSharp = showSharpRef.current && uploadedSharpCnt > 0;
        const drawV2 = showV2Ref.current && uploadedV2Cnt > 0;
        const drawV1 = showV1Ref.current && uploadedV1Cnt > 0;
        const drawDav2 = showDav2Ref.current && uploadedDav2Cnt > 0;
        const activeClouds = (drawSharp ? 1 : 0) + (drawV2 ? 1 : 0) + (drawV1 ? 1 : 0) + (drawDav2 ? 1 : 0);
        const tintStudents = activeClouds >= 2;

        const drawPointCloud = (
          posBuf: WebGLBuffer | null,
          colBuf: WebGLBuffer | null,
          cnt: number,
          sizeMult: number,
          tintR: number,
          tintG: number,
          tintB: number,
          tintMix: number
        ) => {
          ctx.useProgram(progPt);
          ctx.uniformMatrix4fv(uMvpPt, false, mvp);
          ctx.uniform1f(uPtSize, Math.max(1.6, pointSizeRef.current * sizeMult) * dpr);
          ctx.uniform3f(uTint, tintR, tintG, tintB);
          ctx.uniform1f(uTintMix, tintMix);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, posBuf);
          ctx.enableVertexAttribArray(aPosPt);
          ctx.vertexAttribPointer(aPosPt, 3, ctx.FLOAT, false, 0, 0);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, colBuf);
          ctx.enableVertexAttribArray(aColPt);
          ctx.vertexAttribPointer(aColPt, 3, ctx.UNSIGNED_BYTE, true, 0, 0);
          ctx.drawArrays(ctx.POINTS, 0, cnt);
        };

        // 2A. Apple SHARP 3DGS Teacher (ALWAYS pure photoreal RGB!)
        if (drawSharp) {
          drawPointCloud(sharpPosBuf, sharpColBuf, uploadedSharpCnt, 1.0, 1.0, 1.0, 1.0, 0.0);
        }
        // 2B. V2 Full-Blood 3D (Pure RGB alone; bright emerald #34d399 hologram when overlaid!)
        if (drawV2) {
          drawPointCloud(v2PosBuf, v2ColBuf, uploadedV2Cnt, tintStudents ? 0.88 : 1.0, 0.20, 0.88, 0.58, tintStudents ? 0.56 : 0.0);
        }
        // 2C. V1 SHARP 3D (Pure RGB alone; electric sky cyan #38bdf8 hologram when overlaid!)
        if (drawV1) {
          drawPointCloud(v1PosBuf, v1ColBuf, uploadedV1Cnt, tintStudents ? 0.88 : 1.0, 0.22, 0.74, 0.97, tintStudents ? 0.56 : 0.0);
        }
        // 2D. Old DAV2-v2 Baseline (Pure RGB alone; warm amber #fbbf24 hologram when overlaid!)
        if (drawDav2) {
          drawPointCloud(dav2PosBuf, dav2ColBuf, uploadedDav2Cnt, tintStudents ? 0.86 : 1.0, 0.98, 0.72, 0.14, tintStudents ? 0.56 : 0.0);
        }

        // 3. FlashOccM4 BEV 3D Voxel Cubes
        if (bevVersionRef.current !== uploadedVoxVer) {
          const vm = bevMeshRef.current;
          ctx.bindBuffer(ctx.ARRAY_BUFFER, voxPosBuf);
          ctx.bufferData(ctx.ARRAY_BUFFER, vm.pos, ctx.STATIC_DRAW);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, voxColBuf);
          ctx.bufferData(ctx.ARRAY_BUFFER, vm.col, ctx.STATIC_DRAW);
          uploadedVoxVer = bevVersionRef.current;
          uploadedVoxVerts = vm.vertCount;
        }

        if (showBevRef.current && uploadedVoxVerts > 0) {
          ctx.useProgram(progVox);
          ctx.uniformMatrix4fv(uMvpVx, false, mvp);
          ctx.enable(ctx.CULL_FACE);
          ctx.cullFace(ctx.BACK);
          ctx.enable(ctx.BLEND);
          ctx.blendFunc(ctx.SRC_ALPHA, ctx.ONE_MINUS_SRC_ALPHA);
          ctx.depthMask(bevOpacityRef.current >= 0.9);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, voxPosBuf);
          ctx.enableVertexAttribArray(aPosVx);
          ctx.vertexAttribPointer(aPosVx, 3, ctx.FLOAT, false, 0, 0);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, voxColBuf);
          ctx.enableVertexAttribArray(aColVx);
          ctx.vertexAttribPointer(aColVx, 4, ctx.UNSIGNED_BYTE, true, 0, 0);
          ctx.drawArrays(ctx.TRIANGLES, 0, uploadedVoxVerts);
          ctx.depthMask(true);
          ctx.disable(ctx.BLEND);
          ctx.disable(ctx.CULL_FACE);
        }

        // 4. Subtle Orbit Pivot Crosshair (only while dragging/panning)
        if (dragRef.current) {
          const r = Math.max(0.28, Math.min(0.9, c.dist * 0.028));
          pivotPosArr[0] = c.tx - r; pivotPosArr[1] = c.ty; pivotPosArr[2] = c.tz;
          pivotPosArr[3] = c.tx + r; pivotPosArr[4] = c.ty; pivotPosArr[5] = c.tz;
          pivotPosArr[6] = c.tx; pivotPosArr[7] = c.ty - r; pivotPosArr[8] = c.tz;
          pivotPosArr[9] = c.tx; pivotPosArr[10] = c.ty + r; pivotPosArr[11] = c.tz;
          pivotPosArr[12] = c.tx; pivotPosArr[13] = c.ty; pivotPosArr[14] = c.tz - r * 0.7;
          pivotPosArr[15] = c.tx; pivotPosArr[16] = c.ty; pivotPosArr[17] = c.tz + r * 0.7;

          ctx.disable(ctx.DEPTH_TEST);
          ctx.useProgram(progLine);
          ctx.uniformMatrix4fv(uMvpLn, false, mvp);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, pivotPosBuf);
          ctx.bufferData(ctx.ARRAY_BUFFER, pivotPosArr, ctx.DYNAMIC_DRAW);
          ctx.enableVertexAttribArray(aPosLn);
          ctx.vertexAttribPointer(aPosLn, 3, ctx.FLOAT, false, 0, 0);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, pivotColBuf);
          ctx.enableVertexAttribArray(aColLn);
          ctx.vertexAttribPointer(aColLn, 3, ctx.FLOAT, false, 0, 0);
          ctx.drawArrays(ctx.LINES, 0, 6);
          ctx.enable(ctx.DEPTH_TEST);
        }

        rafId = window.requestAnimationFrame(renderGl);
      };

      rafId = window.requestAnimationFrame(renderGl);

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        ctx.deleteBuffer(gridPosBuf);
        ctx.deleteBuffer(gridColBuf);
        ctx.deleteBuffer(pivotPosBuf);
        ctx.deleteBuffer(pivotColBuf);
        ctx.deleteBuffer(sharpPosBuf);
        ctx.deleteBuffer(sharpColBuf);
        ctx.deleteBuffer(v2PosBuf);
        ctx.deleteBuffer(v2ColBuf);
        ctx.deleteBuffer(v1PosBuf);
        ctx.deleteBuffer(v1ColBuf);
        ctx.deleteBuffer(dav2PosBuf);
        ctx.deleteBuffer(dav2ColBuf);
        ctx.deleteBuffer(voxPosBuf);
        ctx.deleteBuffer(voxColBuf);
        ctx.deleteProgram(progPt);
        ctx.deleteProgram(progLine);
        ctx.deleteProgram(progVox);
      };
    }

    // ---- Path B: Graceful Canvas2D Software Fallback ----
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) {
      return () => canvas.removeEventListener('webglcontextlost', onContextLost);
    }
    let lastTs = performance.now();
    const render2d = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (autoOrbitRef.current && !dragRef.current) {
        swayPhaseRef.current += dt * 0.55;
        targetCamRef.current.yaw = swayCenterYawRef.current + 0.52 * Math.sin(swayPhaseRef.current);
      }
      const c = camRef.current;
      const t = targetCamRef.current;
      const dampRate = dragRef.current ? 20.0 : 10.0;
      const lerp = 1 - Math.exp(-dt * dampRate);
      const deltaYaw = Math.atan2(Math.sin(t.yaw - c.yaw), Math.cos(t.yaw - c.yaw));
      c.yaw += deltaYaw * lerp;
      c.pitch += (t.pitch - c.pitch) * lerp;
      c.dist += (t.dist - c.dist) * lerp;
      c.tx += (t.tx - c.tx) * lerp;
      c.ty += (t.ty - c.ty) * lerp;
      c.tz += (t.tz - c.tz) * lerp;

      canvas.dataset.camYaw = c.yaw.toFixed(4);
      canvas.dataset.camPitch = c.pitch.toFixed(4);
      canvas.dataset.camDist = c.dist.toFixed(2);

      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx2d.fillStyle = '#080c14';
      ctx2d.fillRect(0, 0, w, h);

      const ex = c.tx + c.dist * Math.cos(c.pitch) * Math.sin(c.yaw);
      const ey = c.ty - c.dist * Math.cos(c.pitch) * Math.cos(c.yaw);
      const ez = c.tz + c.dist * Math.sin(c.pitch);
      const mvp = mat4Mul(
        mat4Persp(Math.PI / 3.2, w / Math.max(h, 1), 0.2, 160.0),
        mat4LookAt([ex, ey, ez], [c.tx, c.ty, c.tz], [0, 0, 1])
      );

      const project = (x: number, y: number, z: number): [number, number, number] | null => {
        const pw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
        if (pw <= 0.2) return null;
        const px = (mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12]) / pw;
        const py = (mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13]) / pw;
        return [(px * 0.5 + 0.5) * w, (0.5 - py * 0.5) * h, pw];
      };

      if (showGridRef.current) {
        ctx2d.strokeStyle = 'rgba(56, 189, 248, 0.24)';
        ctx2d.lineWidth = 1;
        for (let i = 0; i < gridGeom.vertCount; i += 2) {
          const p0 = project(gridGeom.pos[i * 3], gridGeom.pos[i * 3 + 1], gridGeom.pos[i * 3 + 2]);
          const p1 = project(gridGeom.pos[(i + 1) * 3], gridGeom.pos[(i + 1) * 3 + 1], gridGeom.pos[(i + 1) * 3 + 2]);
          if (p0 && p1) {
            ctx2d.beginPath();
            ctx2d.moveTo(p0[0], p0[1]);
            ctx2d.lineTo(p1[0], p1[1]);
            ctx2d.stroke();
          }
        }
      }

      const drawCloud2d = (cloud: DecodedCloud | null, tintStyle: string | null) => {
        if (!cloud || cloud.count === 0) return;
        const stride = Math.max(1, Math.floor(cloud.count / 18000));
        const sz = Math.max(1.5, pointSizeRef.current * 0.75);
        for (let i = 0; i < cloud.count; i += stride) {
          const proj = project(cloud.positions[i * 3], cloud.positions[i * 3 + 1], cloud.positions[i * 3 + 2]);
          if (!proj || proj[0] < -4 || proj[0] > w + 4 || proj[1] < -4 || proj[1] > h + 4) continue;
          if (tintStyle) {
            ctx2d.fillStyle = tintStyle;
          } else {
            ctx2d.fillStyle = `rgb(${cloud.colors[i * 3]},${cloud.colors[i * 3 + 1]},${cloud.colors[i * 3 + 2]})`;
          }
          ctx2d.fillRect(proj[0], proj[1], sz, sz);
        }
      };

      const hasS = showSharpRef.current && Boolean(sharpCloudRef.current);
      const hasV2 = showV2Ref.current && Boolean(v2CloudRef.current);
      const hasV1 = showV1Ref.current && Boolean(v1CloudRef.current);
      const hasD = showDav2Ref.current && Boolean(dav2CloudRef.current);
      const tint2d = (hasS ? 1 : 0) + (hasV2 ? 1 : 0) + (hasV1 ? 1 : 0) + (hasD ? 1 : 0) >= 2;
      if (hasS) drawCloud2d(sharpCloudRef.current, null);
      if (hasV2) drawCloud2d(v2CloudRef.current, tint2d ? 'rgba(52,211,153,0.88)' : null);
      if (hasV1) drawCloud2d(v1CloudRef.current, tint2d ? 'rgba(56,189,248,0.88)' : null);
      if (hasD) drawCloud2d(dav2CloudRef.current, tint2d ? 'rgba(251,191,36,0.88)' : null);

      if (showBevRef.current && bevMeshRef.current.vertCount > 0) {
        const vm = bevMeshRef.current;
        const voxCount = Math.floor(vm.vertCount / 36);
        const step = Math.max(1, Math.floor(voxCount / 3000));
        for (let i = 0; i < voxCount; i += step) {
          const baseP = i * 36 * 3;
          const baseC = i * 36 * 4;
          const cx = (vm.pos[baseP] + vm.pos[baseP + 6]) * 0.5;
          const cy = (vm.pos[baseP + 1] + vm.pos[baseP + 7]) * 0.5;
          const cz = vm.pos[baseP + 2];
          const proj = project(cx, cy, cz);
          if (!proj) continue;
          const s = Math.max(3, Math.min(18, 120 / Math.max(proj[2], 1)));
          ctx2d.fillStyle = `rgba(${vm.col[baseC]},${vm.col[baseC + 1]},${vm.col[baseC + 2]},${(vm.col[baseC + 3] / 255).toFixed(2)})`;
          ctx2d.fillRect(proj[0] - s * 0.5, proj[1] - s * 0.5, s, s);
        }
      }

      if (dragRef.current) {
        const piv = project(c.tx, c.ty, c.tz);
        if (piv) {
          ctx2d.strokeStyle = '#34d399';
          ctx2d.lineWidth = 1.6;
          ctx2d.beginPath();
          ctx2d.moveTo(piv[0] - 8, piv[1]); ctx2d.lineTo(piv[0] + 8, piv[1]);
          ctx2d.moveTo(piv[0], piv[1] - 8); ctx2d.lineTo(piv[0], piv[1] + 8);
          ctx2d.stroke();
        }
      }

      rafId = window.requestAnimationFrame(render2d);
    };
    rafId = window.requestAnimationFrame(render2d);
    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', onContextLost);
    };
  }, [gridGeom, useSoftwareFallback]);

  // 4. Native Non-Passive Wheel / MacBook Pinch Zoom + OrbitControls Mouse & Touch
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const clampedDeltaY = Math.max(-120, Math.min(120, e.deltaY));
      const mult = e.ctrlKey ? 0.008 : 0.0022;
      const t = targetCamRef.current;
      t.dist = Math.max(2.5, Math.min(55.0, t.dist * Math.exp(clampedDeltaY * mult)));
    };
    canvas.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onNativeWheel);
  }, []);

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 2) e.preventDefault();
    setAutoOrbit(false);
    dragRef.current = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey };
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      const t = targetCamRef.current;
      if (d.pan) {
        const ch = Math.max(1, canvasRef.current?.clientHeight || 600);
        const panScale = (2 * t.dist * Math.tan(Math.PI / 6.4)) / ch;
        const cy = Math.cos(t.yaw);
        const sy = Math.sin(t.yaw);
        const cp = Math.cos(t.pitch);
        const sp = Math.sin(t.pitch);
        t.tx += (-cy * dx + -sp * sy * dy) * panScale;
        t.ty += (-sy * dx + sp * cy * dy) * panScale;
        t.tz = Math.max(-2.0, Math.min(12.0, t.tz + cp * dy * panScale));
      } else {
        t.yaw -= dx * 0.0055;
        t.pitch = Math.max(-0.05, Math.min(1.54, t.pitch + dy * 0.0055));
      }
    };
    const onUp = () => { dragRef.current = null; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const onTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    setAutoOrbit(false);
    if (e.touches.length === 1) {
      dragRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, pan: false };
      pinchDistRef.current = null;
    } else if (e.touches.length === 2) {
      dragRef.current = null;
      pinchDistRef.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  };

  const onTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1 && dragRef.current) {
      const dx = e.touches[0].clientX - dragRef.current.x;
      const dy = e.touches[0].clientY - dragRef.current.y;
      dragRef.current.x = e.touches[0].clientX;
      dragRef.current.y = e.touches[0].clientY;
      targetCamRef.current.yaw -= dx * 0.0055;
      targetCamRef.current.pitch = Math.max(-0.05, Math.min(1.54, targetCamRef.current.pitch + dy * 0.0055));
    } else if (e.touches.length === 2 && pinchDistRef.current) {
      const nextDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = pinchDistRef.current / Math.max(10, nextDist);
      pinchDistRef.current = nextDist;
      targetCamRef.current.dist = Math.max(2.5, Math.min(55.0, targetCamRef.current.dist * ratio));
    }
  };

  const onTouchEnd = () => {
    dragRef.current = null;
    pinchDistRef.current = null;
  };

  const stopSlideKey = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.stopPropagation();
      }
    } else if (e.key === ' ' && tag === 'BUTTON') {
      e.stopPropagation();
    }
  };

  const openRefZoom = () => {
    if (!activeScene?.refImage) return;
    const req = {
      src: resolvePublicAsset(activeScene.refImage),
      title: `${ui.inputPhotoTag} · ${pickText(activeScene.label || activeScene.title, lang)}`,
      badge: effectiveShowSharp
        ? ui.badgeSharp
        : effectiveShowV2
        ? ui.badgeV2
        : effectiveShowV1
        ? ui.badgeV1
        : ui.badgeDav2,
    };
    if (onInspectImage) onInspectImage(req);
    else setLocalZoomOpen(true);
  };

  const forensics = activeScene?.forensics;
  const catOrder: CategoryFilter[] = [
    'all',
    'top_diff',
    'parking_sharp',
    'night_glare',
    'obstacles_alley',
    'garage_bridge',
    'turns_curb',
    'highway_traffic',
  ];

  const iouColor = (iou?: number) => {
    const v = iou ?? 0;
    if (v >= 0.58) return '#34d399';
    if (v >= 0.35) return '#fbbf24';
    return '#fb7185';
  };

  return (
    <div
      className="widget-frame sharp3d-frame"
      id="widget-sharp-3d-explorer"
      data-testid="sharp-3d-explorer"
      onKeyDown={stopSlideKey}
    >
      {/* Top Sleek Multi-Layer & Stepper Toolbar (Single clean row, ZERO HUD overlap!) */}
      <div className="sharp3d-layer-bar" data-testid="sharp-layer-bar">
        <button
          type="button"
          data-testid="sharp-rail-toggle"
          aria-pressed={railOpen}
          className={`sharp3d-layer-pill ${railOpen ? 'on-slate' : ''}`}
          onClick={() => setRailOpen((v) => !v)}
          title={railOpen ? ui.railToggleHide : ui.railToggleShow}
        >
          {railOpen ? <PanelLeftClose size={12} /> : <PanelLeftOpen size={12} />}
          <span>{railOpen ? ui.railToggleHide : ui.railToggleShow}</span>
        </button>

        {hasSharpLayer && (
          <button
            type="button"
            data-testid="sharp-layer-sharp"
            aria-pressed={activeSingleEngine === 'sharp'}
            className={`sharp3d-layer-pill ${activeSingleEngine === 'sharp' ? 'on-sharp' : ''}`}
            onClick={() => selectSingleEngine('sharp')}
          >
            <Sparkles size={11} />
            <span>{ui.layerSharp}</span>
          </button>
        )}

        {hasV2Layer ? (
          <button
            type="button"
            data-testid="sharp-layer-v2"
            data-status="ready"
            aria-pressed={activeSingleEngine === 'v2'}
            className={`sharp3d-layer-pill ${activeSingleEngine === 'v2' ? 'on-v2' : ''}`}
            onClick={() => selectSingleEngine('v2')}
          >
            <span className="sharp3d-swatch-dot" style={{ background: '#34d399' }} />
            <span>{ui.layerV2}</span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="sharp-layer-v2"
            data-status="training"
            disabled
            aria-disabled="true"
            className="sharp3d-layer-pill is-pending"
            title={ui.layerV2PendingTip}
          >
            <span className="sharp3d-swatch-dot" style={{ background: '#34d399', opacity: 0.7 }} />
            <span>{ui.layerV2Pending}</span>
          </button>
        )}

        {hasV1Layer && (
          <button
            type="button"
            data-testid="sharp-layer-v1"
            aria-pressed={activeSingleEngine === 'v1'}
            className={`sharp3d-layer-pill ${activeSingleEngine === 'v1' ? 'on-v1' : ''}`}
            onClick={() => selectSingleEngine('v1')}
          >
            <span className="sharp3d-swatch-dot" style={{ background: '#38bdf8' }} />
            <span>{ui.layerV1}</span>
          </button>
        )}

        <button
          type="button"
          data-testid="sharp-layer-dav2"
          aria-pressed={activeSingleEngine === 'dav2'}
          className={`sharp3d-layer-pill ${activeSingleEngine === 'dav2' ? 'on-dav2' : ''}`}
          onClick={() => selectSingleEngine('dav2')}
        >
          <span className="sharp3d-swatch-dot" style={{ background: '#fbbf24' }} />
          <span>{ui.layerDav2}</span>
        </button>

        {hasSharpLayer && anyStudentAvailable && (
          <button
            type="button"
            data-testid="sharp-layer-compare"
            aria-pressed={isCompareActive}
            className={`sharp3d-layer-pill ${isCompareActive ? 'on-3way' : ''}`}
            onClick={toggleCompare}
            title={ui.compareHint}
          >
            <Zap size={11} />
            <span>{ui.layerCompare}</span>
          </button>
        )}

        {hasBevLayer && <span className="sharp3d-layer-divider" aria-hidden="true" />}

        {hasOldBevLayer && (
          <button
            type="button"
            data-testid="sharp-bev-old"
            aria-pressed={effectiveBevMode === 'old'}
            className={`sharp3d-layer-pill ${effectiveBevMode === 'old' ? 'on-bev-old' : ''}`}
            onClick={() => toggleBevMode('old')}
          >
            <Layers size={11} />
            <span>{ui.layerBevOld}</span>
          </button>
        )}

        {hasV4BevLayer && (
          <button
            type="button"
            data-testid="sharp-bev-v4"
            aria-pressed={effectiveBevMode === 'v4'}
            className={`sharp3d-layer-pill ${effectiveBevMode === 'v4' ? 'on-bev-v4' : ''}`}
            onClick={() => toggleBevMode('v4')}
          >
            <Layers size={11} />
            <span>{ui.layerBevV4}</span>
          </button>
        )}

        {hasV2BevLayer && (
          <button
            type="button"
            data-testid="sharp-bev-v2"
            aria-pressed={effectiveBevMode === 'v2'}
            className={`sharp3d-layer-pill ${effectiveBevMode === 'v2' ? 'on-emerald' : ''}`}
            onClick={() => toggleBevMode('v2')}
          >
            <Layers size={11} />
            <span>{ui.layerBevV2}</span>
          </button>
        )}

        {hasBevLayer && (
          <>
            <button
              type="button"
              data-testid="sharp-layer-diff"
              aria-pressed={diffMode}
              className={`sharp3d-layer-pill ${diffMode ? 'on-diff' : ''}`}
              onClick={() => {
                const next = !diffMode;
                setDiffMode(next);
                if (next && effectiveBevMode === 'off') {
                  setBevMode(hasOldBevLayer ? 'old' : hasV4BevLayer ? 'v4' : 'v2');
                }
              }}
            >
              <ScanSearch size={11} />
              <span>{ui.layerDiff}</span>
            </button>

            <button
              type="button"
              data-testid="sharp-layer-hideroad"
              aria-pressed={hideRoad}
              className={`sharp3d-layer-pill ${hideRoad ? 'on-slate' : ''}`}
              onClick={() => setHideRoad((v) => !v)}
            >
              <EyeOff size={11} />
              <span>{ui.layerHideRoad}</span>
            </button>
          </>
        )}

        {/* Right Side: Compact Stepper + Optional Fullscreen Gallery */}
        {scenes.length > 0 && (
          <div className="sharp3d-stepper-wrap">
            <button
              type="button"
              className="sharp3d-step-btn"
              data-testid="sharp-prev-scene"
              onClick={() => stepScene(-1)}
              aria-label="Previous scene"
            >
              <ChevronLeft size={14} />
            </button>
            <div className="sharp3d-scene-readout" data-testid="sharp-scene-counter">
              <span className="sharp3d-scene-idx">
                {catFilter === 'all'
                  ? `#${String(activeScene?.index ?? activeFilteredIdx + 1).padStart(2, '0')} / ${scenes.length}`
                  : `#${String(activeScene?.index ?? activeFilteredIdx + 1).padStart(2, '0')} (${activeFilteredIdx + 1}/${filteredScenes.length})`}
              </span>
              <span className="sharp3d-scene-name">
                {pickText(activeScene?.label || activeScene?.title, lang) || activeScene?.id}
              </span>
            </div>
            <button
              type="button"
              className="sharp3d-step-btn"
              data-testid="sharp-next-scene"
              onClick={() => stepScene(1)}
              aria-label="Next scene"
            >
              <ChevronRight size={14} />
            </button>
            {scenes.length > 4 && (
              <button
                type="button"
                data-testid="sharp-gallery-btn"
                aria-pressed={galleryOpen}
                className={`sharp3d-layer-pill ${galleryOpen ? 'on-cyan' : ''}`}
                onClick={() => setGalleryOpen((v) => !v)}
              >
                <LayoutGrid size={12} />
                <span>{ui.galleryBtn(filteredScenes.length)}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main 2-Column Workspace: Persistent Left 50-Scene Thumbnail Rail + Right WebGL 3D Stage */}
      <div className="sharp3d-workspace">
        {railOpen && (
          <aside className="sharp3d-rail" data-testid="sharp-scene-rail" aria-label="50-Scene Selector Rail">
            <div className="sharp3d-rail-head">
              <div className="sharp3d-rail-kbd-row">
                <span className="sharp3d-rail-kbd" data-testid="sharp-rail-kbd-hint">{ui.railKbdHint}</span>
                <span className="sharp3d-rail-count" data-testid="sharp-rail-count">
                  {filteredScenes.length} / {scenes.length}
                </span>
              </div>
              <div className="sharp3d-rail-cats" role="tablist" aria-label="Scene categories">
                {catOrder.map((cid) => {
                  const cnt =
                    cid === 'all' || cid === 'top_diff'
                      ? scenes.length
                      : scenes.filter((s) => s.category === cid).length;
                  if (cnt === 0 && cid !== 'all') return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      role="tab"
                      aria-selected={catFilter === cid}
                      data-testid={`sharp-cat-${cid}`}
                      className={`sharp3d-rcat ${catFilter === cid ? 'active' : ''} ${cid === 'top_diff' ? 'diff' : ''}`}
                      onClick={() => selectCategory(cid)}
                    >
                      <span>{ui.cats[cid]}</span>
                      <span className="sharp3d-rcat-n">{cnt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sharp3d-rail-list" data-testid="sharp-rail-list">
              {filteredScenes.map((sc) => {
                const isCur = sc.id === activeScene?.id;
                const f = sc.forensics;
                return (
                  <button
                    key={sc.id}
                    ref={(el) => { railCardRefs.current[sc.id] = el; }}
                    type="button"
                    data-testid={`sharp-rail-card-${sc.id}`}
                    className={`sharp3d-rcard ${isCur ? 'active' : ''}`}
                    onClick={() => jumpToScene(sc, true)}
                  >
                    <div className="sharp3d-rcard-thumb-wrap">
                      {sc.refImage && (
                        <img
                          src={resolvePublicAsset(sc.refImage)}
                          alt={pickText(sc.label || sc.title, lang)}
                          className="sharp3d-rcard-thumb"
                          loading="lazy"
                        />
                      )}
                      <span className="sharp3d-gcard-num">#{String(sc.index ?? 0).padStart(2, '0')}</span>
                      {sc.sharpBinPath && (
                        <span className={`sharp3d-rcard-sharp ${sc.v2BinPath ? 'has-v2' : ''}`}>
                          {sc.v2BinPath ? 'SHARP·V2' : sc.v1BinPath ? 'SHARP·V1' : 'SHARP'}
                        </span>
                      )}
                    </div>
                    <div className="sharp3d-rcard-body">
                      <div className="sharp3d-rcard-title">{pickText(sc.label || sc.title, lang) || sc.id}</div>
                      {f && (
                        <div className="sharp3d-rcard-meta">
                          <span className="sharp3d-iou-pill" style={{ color: iouColor(f.obstacleIoU) }}>
                            IoU {((f.obstacleIoU ?? 0) * 100).toFixed(0)}%
                          </span>
                          <span style={{ color: '#f472b6' }}>P:{f.bevOnlyPhantomVoxels ?? 0}</span>
                          <span style={{ color: '#fde047' }}>M:{f.dav2OnlyMissedVoxels ?? 0}</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Right Interactive Multi-Layer WebGL 3D Stage */}
        <div className="sharp3d-stage" ref={stageRef}>
          <canvas
            ref={canvasRef}
            className="sharp3d-canvas"
            data-testid="sharp-3d-canvas"
            onContextMenu={(e) => e.preventDefault()}
            onMouseDown={onMouseDown}
            onDoubleClick={resetCamera}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          />

          {(indexLoading || sceneLoading || loadError) && (
            <div className="sharp3d-status-overlay" data-testid="sharp-3d-status">
              <Sparkles size={16} />
              <span>{loadError || (indexLoading ? ui.loadingIndex : ui.loadingScene)}</span>
            </div>
          )}

          {/* Top-Left Live Forensics & Multi-Engine 3D Accuracy Scoreboard HUD */}
          {activeScene && (() => {
            const hasDav2Stats = typeof forensics?.dav2VsSharpMedianErrM === 'number';
            const hasV1Stats = typeof forensics?.v1VsSharpMedianErrM === 'number';
            const hasV2Stats = typeof forensics?.v2VsSharpMedianErrM === 'number';
            const hasBevCmpStats =
              typeof forensics?.oldBevPhantomVsSharp === 'number' &&
              (typeof forensics?.v4BevPhantomVsSharp === 'number' || typeof forensics?.v2BevPhantomVsSharp === 'number');
            const hasV4BevStats = typeof forensics?.v4BevPhantomVsSharp === 'number';
            const hasV2BevStats = typeof forensics?.v2BevPhantomVsSharp === 'number';
            const bestErr = Math.min(
              hasDav2Stats ? forensics!.dav2VsSharpMedianErrM! : Infinity,
              hasV1Stats ? forensics!.v1VsSharpMedianErrM! : Infinity,
              hasV2Stats ? forensics!.v2VsSharpMedianErrM! : Infinity
            );
            const activeIou =
              effectiveBevMode === 'v4' && typeof forensics?.v4BevIoUVsSharp === 'number'
                ? forensics.v4BevIoUVsSharp
                : effectiveBevMode === 'v2' && typeof forensics?.v2BevIoUVsSharp === 'number'
                ? forensics.v2BevIoUVsSharp
                : effectiveBevMode === 'old' && typeof forensics?.oldBevIoUVsSharp === 'number'
                ? forensics.oldBevIoUVsSharp
                : forensics?.obstacleIoU ?? 0;
            const activePhantom =
              effectiveBevMode === 'v4' && typeof forensics?.v4BevPhantomVsSharp === 'number'
                ? forensics.v4BevPhantomVsSharp
                : effectiveBevMode === 'v2' && typeof forensics?.v2BevPhantomVsSharp === 'number'
                ? forensics.v2BevPhantomVsSharp
                : effectiveBevMode === 'old' && typeof forensics?.oldBevPhantomVsSharp === 'number'
                ? forensics.oldBevPhantomVsSharp
                : forensics?.bevOnlyPhantomVoxels ?? 0;
            const activeMissed =
              effectiveBevMode === 'v4' && typeof forensics?.v4BevMissedVsSharp === 'number'
                ? forensics.v4BevMissedVsSharp
                : effectiveBevMode === 'v2' && typeof forensics?.v2BevMissedVsSharp === 'number'
                ? forensics.v2BevMissedVsSharp
                : effectiveBevMode === 'old' && typeof forensics?.oldBevMissedVsSharp === 'number'
                ? forensics.oldBevMissedVsSharp
                : forensics?.dav2OnlyMissedVoxels ?? 0;
            return (
            <div className="sharp3d-hud-topleft" data-testid="sharp-3d-metrics">
              <div className="sharp3d-prov-row">
                {effectiveShowSharp && <span className="sharp3d-prov-pill sharp">{ui.badgeSharp}</span>}
                {effectiveShowV2 && <span className="sharp3d-prov-pill v2">{ui.badgeV2}</span>}
                {effectiveShowV1 && <span className="sharp3d-prov-pill v1">{ui.badgeV1}</span>}
                {effectiveShowDav2 && <span className="sharp3d-prov-pill dav2">{ui.badgeDav2}</span>}
                {effectiveBevMode === 'old' && <span className="sharp3d-prov-pill bev-old">{ui.badgeBevOld}</span>}
                {effectiveBevMode === 'v4' && <span className="sharp3d-prov-pill bev-v4">{ui.badgeBevV4}</span>}
                {effectiveBevMode === 'v2' && <span className="sharp3d-prov-pill bev">{ui.badgeBevV2}</span>}
                {forensics?.diagnosisTag && (
                  <span className="sharp3d-diag-tag">{formatDiagTag(forensics.diagnosisTag, lang)}</span>
                )}
                {useSoftwareFallback && <span className="sharp3d-fallback-pill">{ui.fallbackMode}</span>}
              </div>

              {isCompareActive && (
                <div className="sharp3d-cmp-bar" data-testid="sharp-overlay-legend">
                  <span className="sharp3d-cmp-chip static">{ui.sharpRgbLbl}</span>
                  {hasV2Layer && (
                    <button
                      type="button"
                      data-testid="sharp-cmp-v2"
                      aria-pressed={effectiveShowV2}
                      className={`sharp3d-cmp-chip ${effectiveShowV2 ? 'on-v2' : ''}`}
                      onClick={() => setShowV2((v) => !v)}
                    >
                      <span className="sharp3d-swatch-dot" style={{ background: '#34d399' }} />
                      {ui.v2ColorLbl}
                    </button>
                  )}
                  {hasV1Layer && (
                    <button
                      type="button"
                      data-testid="sharp-cmp-v1"
                      aria-pressed={effectiveShowV1}
                      className={`sharp3d-cmp-chip ${effectiveShowV1 ? 'on-v1' : ''}`}
                      onClick={() => setShowV1((v) => !v)}
                    >
                      <span className="sharp3d-swatch-dot" style={{ background: '#38bdf8' }} />
                      {ui.v1ColorLbl}
                    </button>
                  )}
                  {hasDav2Layer && (
                    <button
                      type="button"
                      data-testid="sharp-cmp-dav2"
                      aria-pressed={effectiveShowDav2}
                      className={`sharp3d-cmp-chip ${effectiveShowDav2 ? 'on-dav2' : ''}`}
                      onClick={() => setShowDav2((v) => !v)}
                    >
                      <span className="sharp3d-swatch-dot" style={{ background: '#fbbf24' }} />
                      {ui.dav2ColorLbl}
                    </button>
                  )}
                </div>
              )}

              {showBev && forensics && (
                <div className="sharp3d-forensics-grid" data-testid="sharp-forensics-stats">
                  <span className="sharp3d-fstat">
                    {ui.iouLbl}: <strong style={{ color: '#38bdf8' }}>{(activeIou * 100).toFixed(1)}%</strong>
                  </span>
                  <span className="sharp3d-fstat">
                    {ui.phantomLbl}: <strong style={{ color: '#f472b6' }}>{activePhantom}</strong>
                  </span>
                  <span className="sharp3d-fstat">
                    {ui.missedLbl}: <strong style={{ color: '#fde047' }}>{activeMissed}</strong>
                  </span>
                </div>
              )}

              {!forensics && (
                <div className="sharp3d-stat-line">
                  <span>{ui.pointsLbl}: <strong>{((effectiveShowSharp ? activeScene.sharpCount : activeScene.dav2Count ?? activeScene.count) || 0).toLocaleString()}</strong></span>
                  {typeof activeScene.groundRmsCm === 'number' && (
                    <span>· {ui.rmsLbl}: <strong>{activeScene.groundRmsCm.toFixed(2)} cm</strong></span>
                  )}
                </div>
              )}

              {/* Phase 22 Multi-Engine 3D Accuracy Scoreboard (Old DAV2-v2 vs New V1 SHARP vs V2 Full) */}
              {(hasDav2Stats || hasV1Stats || hasV2Stats || typeof activeScene.sharpGroundRmsCm === 'number') && (
                <div className="sharp3d-scoreboard" data-testid="sharp-engine-scoreboard">
                  <div className="sharp3d-sb-head">
                    <span>{ui.scoreTitle}</span>
                    {typeof activeScene.sharpGroundRmsCm === 'number' && (
                      <span>SHARP RMS <strong>{activeScene.sharpGroundRmsCm.toFixed(1)}cm</strong></span>
                    )}
                  </div>

                  {hasDav2Stats && (
                    <div
                      className={`sharp3d-sb-row dav2 ${effectiveShowDav2 ? 'is-active' : ''} ${forensics!.dav2VsSharpMedianErrM === bestErr ? 'is-best' : ''}`}
                      data-testid="sharp-vs-dav2-gap"
                    >
                      <span className="sharp3d-sb-name">
                        <span className="sharp3d-swatch-dot" style={{ background: '#fbbf24' }} />
                        {ui.rowDav2}
                      </span>
                      <strong className="sb-best">Δ {forensics!.dav2VsSharpMedianErrM!.toFixed(2)}m</strong>
                      <span>{typeof forensics?.dav2VsSharpFarErrM === 'number' ? `Far ${forensics.dav2VsSharpFarErrM.toFixed(2)}m` : '--'}</span>
                      <span>{typeof forensics?.dav2ScaleRatio === 'number' ? `${forensics.dav2ScaleRatio.toFixed(2)}×` : '--'}</span>
                      <span>{typeof activeScene.groundRmsCm === 'number' ? `${activeScene.groundRmsCm.toFixed(1)}cm` : '--'}</span>
                    </div>
                  )}

                  {hasV1Stats && (
                    <div
                      className={`sharp3d-sb-row v1 ${effectiveShowV1 ? 'is-active' : ''} ${forensics!.v1VsSharpMedianErrM === bestErr ? 'is-best' : ''}`}
                      data-testid="sharp-vs-v1-gap"
                    >
                      <span className="sharp3d-sb-name">
                        <span className="sharp3d-swatch-dot" style={{ background: '#38bdf8' }} />
                        {ui.rowV1}
                      </span>
                      <strong className="sb-best">Δ {forensics!.v1VsSharpMedianErrM!.toFixed(2)}m</strong>
                      <span>{typeof forensics?.v1VsSharpFarErrM === 'number' ? `Far ${forensics.v1VsSharpFarErrM.toFixed(2)}m` : '--'}</span>
                      <span>{typeof forensics?.v1ScaleRatio === 'number' ? `${forensics.v1ScaleRatio.toFixed(2)}×` : '--'}</span>
                      <span>{typeof activeScene.v1GroundRmsCm === 'number' ? `${activeScene.v1GroundRmsCm.toFixed(1)}cm` : '--'}</span>
                    </div>
                  )}

                  {hasV2Stats && (
                    <div
                      className={`sharp3d-sb-row v2 ${effectiveShowV2 ? 'is-active' : ''} ${forensics!.v2VsSharpMedianErrM === bestErr ? 'is-best' : ''}`}
                      data-testid="sharp-vs-v2-gap"
                    >
                      <span className="sharp3d-sb-name">
                        <span className="sharp3d-swatch-dot" style={{ background: '#34d399' }} />
                        {ui.rowV2}
                      </span>
                      <strong className="sb-best">Δ {forensics!.v2VsSharpMedianErrM!.toFixed(2)}m</strong>
                      <span>{typeof forensics?.v2VsSharpFarErrM === 'number' ? `Far ${forensics.v2VsSharpFarErrM.toFixed(2)}m` : '--'}</span>
                      <span>{typeof forensics?.v2ScaleRatio === 'number' ? `${forensics.v2ScaleRatio.toFixed(2)}×` : '--'}</span>
                      <span>{typeof activeScene.v2GroundRmsCm === 'number' ? `${activeScene.v2GroundRmsCm.toFixed(1)}cm` : '--'}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Phase 25 Crisp 1-Line 3-BEV Comparison (Old v3 vs New FlashOcc V4 vs New V2-GeoBEV vs Apple SHARP GT) */}
              {hasBevCmpStats && (
                <div className="sharp3d-bev-cmp" data-testid="sharp-bev-compare">
                  <span>{ui.bevCmpLabel}:</span>
                  <span className={effectiveBevMode === 'old' ? 'is-hi' : ''} style={{ color: '#fda4af' }}>
                    {ui.bevCmpOld} <strong>{forensics!.oldBevPhantomVsSharp}</strong>
                  </span>
                  {hasV4BevStats && (
                    <>
                      <span>→</span>
                      <span className={effectiveBevMode === 'v4' ? 'is-hi' : ''} style={{ color: '#38bdf8' }}>
                        {ui.bevCmpV4} <strong>{forensics!.v4BevPhantomVsSharp}</strong>
                      </span>
                    </>
                  )}
                  {hasV2BevStats && (
                    <>
                      <span>·</span>
                      <span className={effectiveBevMode === 'v2' ? 'is-hi' : ''} style={{ color: '#6ee7b7' }}>
                        {ui.bevCmpNew} <strong>{forensics!.v2BevPhantomVsSharp}</strong>
                      </span>
                    </>
                  )}
                  {typeof forensics?.oldBevIoUVsSharp === 'number' && (
                    <span style={{ color: '#cbd5e1' }}>
                      | {ui.bevCmpIou}{' '}
                      <strong className={effectiveBevMode === 'old' ? 'is-hi' : ''} style={{ color: '#fda4af' }}>
                        {(forensics.oldBevIoUVsSharp * 100).toFixed(0)}%
                      </strong>
                      {typeof forensics?.v4BevIoUVsSharp === 'number' && (
                        <>
                          →
                          <strong className={effectiveBevMode === 'v4' ? 'is-hi' : ''} style={{ color: '#38bdf8' }}>
                            {(forensics.v4BevIoUVsSharp * 100).toFixed(0)}%
                          </strong>
                        </>
                      )}
                      {typeof forensics?.v2BevIoUVsSharp === 'number' && (
                        <>
                          /
                          <strong className={effectiveBevMode === 'v2' ? 'is-hi' : ''} style={{ color: '#6ee7b7' }}>
                            {(forensics.v2BevIoUVsSharp * 100).toFixed(0)}%
                          </strong>
                        </>
                      )}
                    </span>
                  )}
                </div>
              )}

              {/* Compact Semantic / Diff Swatches (only shown when a BEV voxel layer is active) */}
              {showBev && (
                <div className="sharp3d-legend-row" data-testid="sharp-bev-legend">
                  {diffMode ? (
                    <>
                      <span className="sharp3d-swatch"><i style={{ background: '#ec4899' }} />{ui.legend.phantom}</span>
                      <span className="sharp3d-swatch"><i style={{ background: '#fde047' }} />{ui.legend.missed}</span>
                      <span className="sharp3d-swatch"><i style={{ background: '#10b981' }} />{ui.agreeLbl}</span>
                    </>
                  ) : (
                    <>
                      <span className="sharp3d-swatch"><i style={{ background: '#f59e0b' }} />{ui.legend.car}</span>
                      <span className="sharp3d-swatch"><i style={{ background: '#ef4444' }} />{ui.legend.wall}</span>
                      <span className="sharp3d-swatch"><i style={{ background: '#c084fc' }} />{ui.legend.pole}</span>
                      <span className="sharp3d-swatch"><i style={{ background: '#f1f5f9' }} />{ui.legend.stripe}</span>
                      <span className="sharp3d-swatch"><i style={{ background: '#22c55e' }} />{ui.legend.foliage}</span>
                    </>
                  )}
                </div>
              )}

              {(forensics?.diagnosisNote || activeScene.subtitle || activeScene.note) && (
                <div className="sharp3d-note" data-testid="sharp-diagnosis-note">
                  {pickText(forensics?.diagnosisNote || activeScene.subtitle || activeScene.note, lang)}
                </div>
              )}
            </div>
            );
          })()}

          {/* Top-Right Picture-in-Picture Original 2D Photo Inset */}
          {activeScene?.refImage && (
            <button
              type="button"
              className="sharp3d-pip"
              data-testid="sharp-3d-ref-pip"
              onClick={openRefZoom}
              title={ui.inputPhotoHint}
            >
              <div className="sharp3d-pip-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ImageIcon size={11} /> {ui.inputPhotoTag}
                </span>
                <Maximize2 size={11} />
              </div>
              <img
                src={resolvePublicAsset(activeScene.refImage)}
                alt={pickText(activeScene.label || activeScene.title, lang)}
                className="sharp3d-pip-img"
              />
            </button>
          )}

          {/* Bottom Floating Control Dock */}
          <div className="sharp3d-hud-bottom" onKeyDown={stopSlideKey}>
            <div className="sharp3d-ctrl-group">
              {(['chase', 'iso', 'bev', 'curb'] as PresetId[]).map((pid) => (
                <button
                  key={pid}
                  type="button"
                  data-testid={`sharp-preset-${pid}`}
                  className={`sharp3d-btn ${activePreset === pid ? 'active' : ''}`}
                  onClick={() => applyPreset(pid)}
                >
                  <Compass size={12} />
                  <span>{ui.presets[pid]}</span>
                </button>
              ))}
            </div>

            <div className="sharp3d-ctrl-group">
              <button
                type="button"
                data-testid="sharp-orbit-toggle"
                className={`sharp3d-btn ${autoOrbit ? 'active' : ''}`}
                onClick={toggleAutoOrbit}
              >
                {autoOrbit ? <Pause size={12} /> : <Play size={12} />}
                <span>{autoOrbit ? ui.orbiting : ui.autoOrbit}</span>
              </button>

              <button
                type="button"
                data-testid="sharp-grid-toggle"
                className={`sharp3d-btn ${showGrid ? 'active' : ''}`}
                onClick={() => setShowGrid((v) => !v)}
              >
                <GridIcon size={12} />
                <span>{ui.gridToggle}</span>
              </button>

              <label className="sharp3d-slider-wrap">
                <span>{ui.pointSize} <strong>{pointSize.toFixed(1)}</strong></span>
                <input
                  type="range"
                  min={1.5}
                  max={7.0}
                  step={0.2}
                  value={pointSize}
                  aria-label={ui.pointSize}
                  data-testid="sharp-ptsize-slider"
                  onChange={(e) => setPointSize(Number(e.target.value))}
                  onKeyDown={stopSlideKey}
                />
              </label>

              {hasBevLayer && (
                <label className="sharp3d-slider-wrap" style={{ opacity: showBev ? 1 : 0.45 }}>
                  <span>{ui.bevOpacity} <strong>{Math.round(bevOpacity * 100)}%</strong></span>
                  <input
                    type="range"
                    min={0.25}
                    max={0.95}
                    step={0.05}
                    value={bevOpacity}
                    aria-label={ui.bevOpacity}
                    data-testid="sharp-bev-opacity-slider"
                    onChange={(e) => setBevOpacity(Number(e.target.value))}
                    onKeyDown={stopSlideKey}
                  />
                </label>
              )}

              <button
                type="button"
                data-testid="sharp-reset-btn"
                className="sharp3d-btn"
                onClick={resetCamera}
                title={ui.reset}
              >
                <RotateCcw size={12} />
                <span>{ui.reset}</span>
              </button>
            </div>

            <div className="sharp3d-help">{ui.controlsHint}</div>
          </div>

          {/* Optional Full-Stage Visual Gallery Overlay */}
          {galleryOpen && (
            <div className="sharp3d-gallery-overlay" data-testid="sharp-gallery-modal">
              <div className="sharp3d-gallery-head">
                <strong>{ui.galleryTitle(filteredScenes.length)}</strong>
                <button
                  type="button"
                  className="sharp3d-btn"
                  data-testid="sharp-gallery-close"
                  onClick={() => setGalleryOpen(false)}
                >
                  <X size={13} />
                  <span>{ui.close}</span>
                </button>
              </div>
              <div className="sharp3d-gallery-grid">
                {filteredScenes.map((sc) => {
                  const isCur = sc.id === activeScene?.id;
                  const f = sc.forensics;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      data-testid={`sharp-gallery-card-${sc.id}`}
                      className={`sharp3d-gcard ${isCur ? 'active' : ''}`}
                      onClick={() => {
                        jumpToScene(sc, true);
                        setGalleryOpen(false);
                      }}
                    >
                      <div className="sharp3d-gcard-thumb-wrap">
                        {sc.refImage && (
                          <img
                            src={resolvePublicAsset(sc.refImage)}
                            alt={pickText(sc.label || sc.title, lang)}
                            className="sharp3d-gcard-thumb"
                            loading="lazy"
                          />
                        )}
                        <span className="sharp3d-gcard-num">#{String(sc.index ?? 0).padStart(2, '0')}</span>
                        {sc.sharpBinPath && (
                          <span className={`sharp3d-rcard-sharp ${sc.v2BinPath ? 'has-v2' : ''}`}>
                            {sc.v2BinPath ? 'SHARP·V2' : sc.v1BinPath ? 'SHARP·V1' : 'SHARP'}
                          </span>
                        )}
                      </div>
                      <div className="sharp3d-gcard-title">{pickText(sc.label || sc.title, lang) || sc.id}</div>
                      {f && (
                        <div className="sharp3d-gcard-meta">
                          <span style={{ color: iouColor(f.obstacleIoU) }}>IoU {((f.obstacleIoU ?? 0) * 100).toFixed(0)}%</span>
                          <span style={{ color: '#f472b6' }}>P:{f.bevOnlyPhantomVoxels ?? 0}</span>
                          <span style={{ color: '#fde047' }}>M:{f.dav2OnlyMissedVoxels ?? 0}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Built-in fallback zoom modal when mounted outside SlidesApp */}
      {localZoomOpen && activeScene?.refImage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 140,
            background: 'rgba(2, 6, 23, 0.88)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={() => setLocalZoomOpen(false)}
        >
          <img
            src={resolvePublicAsset(activeScene.refImage)}
            alt={pickText(activeScene.label || activeScene.title, lang)}
            style={{ maxWidth: '92vw', maxHeight: '85vh', borderRadius: 12, border: '1px solid rgba(148,163,184,0.35)' }}
          />
        </div>
      )}
    </div>
  );
};
