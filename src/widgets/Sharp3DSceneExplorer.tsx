import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Grid as GridIcon,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import { resolvePublicAsset } from '../utils/assetUrl';
import { pickText, type SlideLang } from '../slides/slideI18n';

export interface SharpSceneMeta {
  id: string;
  label?: any;
  title?: any;
  subtitle?: any;
  note?: any;
  sourceType?: 'apple_sharp_3dgs' | 'dav2_metric_lift' | string;
  sourceBadge?: any;
  binPath: string;
  refImage?: string;
  count: number;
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
}

interface DecodedCloud {
  positions: Float32Array;
  colors: Uint8Array;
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

const PRESETS: Record<PresetId, CamState> = {
  chase: { yaw: 0.0, pitch: 0.32, dist: 11.5, tx: 0.0, ty: 8.5, tz: 1.0 },
  iso: { yaw: -0.45, pitch: 0.55, dist: 18.0, tx: 0.0, ty: 10.0, tz: 0.6 },
  bev: { yaw: 0.0, pitch: 1.54, dist: 28.0, tx: 0.0, ty: 10.5, tz: 0.0 },
  curb: { yaw: 0.65, pitch: 0.14, dist: 12.0, tx: 0.5, ty: 9.0, tz: 0.9 },
};

const VIEWER_I18N: Record<
  SlideLang,
  {
    eyebrow: string;
    title: string;
    loadingIndex: string;
    loadingScene: string;
    noData: string;
    inputPhotoTag: string;
    inputPhotoHint: string;
    presets: Record<PresetId, string>;
    autoOrbit: string;
    orbiting: string;
    pointSize: string;
    gridToggle: string;
    reset: string;
    controlsHint: string;
    pointsLbl: string;
    rmsLbl: string;
    camHLbl: string;
    badgeSharp: string;
    badgeDav2: string;
    fallbackMode: string;
  }
> = {
  zh: {
    eyebrow: 'LIVE 互動 WEBGL 3D 場景 · 單張 2D 畫面即時反推公制 3D 點雲（滑鼠拖曳旋轉）',
    title: 'Apple SHARP 3D 公制世界探索器：我們只餵進一張 2D 截圖，現在親手拖曳旋轉 3D 場景！',
    loadingIndex: '正在載入 3D 場景清單...',
    loadingScene: '正在串流下載壓縮 3D 點雲...',
    noData: '尚未載入 3D 場景索引（public/sharp_scenes/scenes_index.json）',
    inputPhotoTag: '輸入：單張 2D 截圖',
    inputPhotoHint: '點擊放大原圖 (85vh)',
    presets: { chase: '後視跟拍', iso: '45° 等軸', bev: '正俯視 BEV', curb: '貼地路緣' },
    autoOrbit: '自動旋轉',
    orbiting: '旋轉中',
    pointSize: '點雲尺寸',
    gridToggle: '2m 網格 + 4.55m 參考車',
    reset: '重置視角',
    controlsHint: '左鍵拖曳：360° 旋轉 · Shift/右鍵：平移 · 滾輪：縮放 · 雙擊：重置',
    pointsLbl: '點數',
    rmsLbl: '地面 RMS',
    camHLbl: '相機高',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeDav2: 'DAV2 Metric 3D Lift',
    fallbackMode: '2D 軟體投影備援',
  },
  en: {
    eyebrow: 'LIVE INTERACTIVE WEBGL 3D EXPLORER · SINGLE 2D IMAGE -> METRIC 3D POINT CLOUD',
    title: 'Apple SHARP 3D Metric Explorer: Only One 2D Photo Went In — Drag & Orbit the 3D World Live!',
    loadingIndex: 'Loading 3D scene manifest...',
    loadingScene: 'Streaming compressed 3D point cloud...',
    noData: '3D scene index not found (public/sharp_scenes/scenes_index.json)',
    inputPhotoTag: 'INPUT: SINGLE 2D PHOTO',
    inputPhotoHint: 'Click to inspect (85vh)',
    presets: { chase: 'Chase', iso: 'Isometric', bev: 'Top BEV', curb: 'Low Curb' },
    autoOrbit: 'Auto-Orbit',
    orbiting: 'Orbiting',
    pointSize: 'Point Size',
    gridToggle: '2m Grid + 4.55m Car',
    reset: 'Reset',
    controlsHint: 'Left-drag: 360° Orbit · Shift/Right-drag: Pan · Wheel: Zoom · Double-click: Reset',
    pointsLbl: 'Points',
    rmsLbl: 'Ground RMS',
    camHLbl: 'Cam H',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeDav2: 'DAV2 Metric 3D Lift',
    fallbackMode: 'Canvas2D Software Fallback',
  },
  kr: {
    eyebrow: 'LIVE 인터랙티브 WEBGL 3D 탐색기 · 단일 2D 이미지 → 미터 3D 포인트 클라우드',
    title: 'Apple SHARP 3D 미터 세계 탐색기: 단 1장의 2D 사진 입력 — 지금 3D 공간을 직접 회전해 보세요!',
    loadingIndex: '3D 장면 목록 불러오는 중...',
    loadingScene: '압축 3D 포인트 클라우드 로딩 중...',
    noData: '3D 장면 인덱스를 찾을 수 없습니다 (public/sharp_scenes/scenes_index.json)',
    inputPhotoTag: '입력: 단일 2D 사진',
    inputPhotoHint: '클릭해 원본 확대 (85vh)',
    presets: { chase: '후방 추적', iso: '45° 아이소메트릭', bev: '수직 BEV', curb: '노면 근접' },
    autoOrbit: '자동 회전',
    orbiting: '회전 중',
    pointSize: '포인트 크기',
    gridToggle: '2m 격자 + 4.55m 차량',
    reset: '시점 초기화',
    controlsHint: '좌클릭 드래그: 360° 회전 · Shift/우클릭: 이동 · 휠: 줌 · 더블클릭: 초기화',
    pointsLbl: '포인트',
    rmsLbl: '지면 RMS',
    camHLbl: '카메라 높이',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeDav2: 'DAV2 Metric 3D Lift',
    fallbackMode: 'Canvas2D 소프트웨어 폴백',
  },
  jp: {
    eyebrow: 'LIVE インタラクティブ WEBGL 3D ビューア · 単一 2D 画像 → メートル 3D 点群',
    title: 'Apple SHARP 3D メートル空間ビューア：入力は 2D 画像 1 枚だけ — ドラッグで 3D 世界を回転！',
    loadingIndex: '3D シーン一覧を読み込み中...',
    loadingScene: '圧縮 3D 点群データを読み込み中...',
    noData: '3D シーン定義が見つかりません (public/sharp_scenes/scenes_index.json)',
    inputPhotoTag: '入力：単一 2D 静止画',
    inputPhotoHint: 'クリックで原画拡大 (85vh)',
    presets: { chase: 'チェイス', iso: '45° 等角', bev: '真上 BEV', curb: '縁石ローアングル' },
    autoOrbit: '自動回転',
    orbiting: '回転中',
    pointSize: '点のサイズ',
    gridToggle: '2m 格子 + 4.55m 基準車',
    reset: '視点リセット',
    controlsHint: '左ドラッグ：360°回転 · Shift/右ドラッグ：平行移動 · ホイール：拡大縮小 · ダブルクリック：リセット',
    pointsLbl: '点数',
    rmsLbl: '路面 RMS',
    camHLbl: 'カメラ高',
    badgeSharp: 'Apple SHARP 3DGS',
    badgeDav2: 'DAV2 Metric 3D Lift',
    fallbackMode: 'Canvas2D ソフトウェア描画',
  },
};

function decodePointCloudBin(buf: ArrayBuffer, meta: SharpSceneMeta): DecodedCloud {
  const bytes = new Uint8Array(buf);
  const dv = new DataView(buf);
  const fmt = String(meta.format || meta.encoding || '').toLowerCase();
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

  // Detect format robustly by explicit format tag OR exact byte-per-point ratio
  const expectedCount = Math.max(1, Number(meta.count) || 0);
  const bpp = meta.strideBytes || (expectedCount > 0 ? Math.round(bytes.byteLength / expectedCount) : 9);

  // Format A: Float32 xyz + Uint8 rgba (16 B/pt) or rgb (15 B/pt)
  if (fmt.includes('float32') || bpp === 16 || bpp === 15) {
    if (fmt.includes('split') || fmt.includes('planar')) {
      const n = Math.min(expectedCount || Math.floor(bytes.byteLength / 15), Math.floor(bytes.byteLength / 15));
      const pos = new Float32Array(n * 3);
      const col = new Uint8Array(n * 3);
      const xyzF32 = new Float32Array(buf, 0, n * 3);
      pos.set(xyzF32);
      col.set(bytes.subarray(n * 12, n * 12 + n * 3));
      return { positions: pos, colors: col, count: n };
    }
    const stride = bpp === 15 ? 15 : 16;
    const n = Math.min(expectedCount || Math.floor(bytes.byteLength / stride), Math.floor(bytes.byteLength / stride));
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

  // Format B: Planar/Split Int16 xyz followed by Uint8 rgb (count*6 + count*3)
  if (fmt.includes('split') || fmt.includes('planar')) {
    const n = Math.min(expectedCount || Math.floor(bytes.byteLength / 9), Math.floor(bytes.byteLength / 9));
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

  // Format C (default): Interleaved Int16 x,y,z + Uint8 r,g,b[,a] (9 or 10 B/pt)
  const stride = bpp === 10 ? 10 : 9;
  const n = Math.min(expectedCount || Math.floor(bytes.byteLength / stride), Math.floor(bytes.byteLength / stride));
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

  // Ego 4.55m x 1.90m x 1.45m reference wireframe centered at (0, 0)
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

  // 2m axis triad at ego origin (Red=+X right, Green=+Y fwd, Blue=+Z up)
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
  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [indexLoading, setIndexLoading] = useState<boolean>(true);
  const [sceneLoading, setSceneLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<PresetId>('iso');
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [pointSize, setPointSize] = useState<number>(3.0);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [useSoftwareFallback, setUseSoftwareFallback] = useState<boolean>(false);
  const [localZoomOpen, setLocalZoomOpen] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cloudCacheRef = useRef<Map<string, DecodedCloud>>(new Map());
  const activeCloudRef = useRef<DecodedCloud | null>(null);
  const cloudVersionRef = useRef<number>(0);

  // Smooth camera refs (current + lerp target + sinusoidal sway state)
  const camRef = useRef<CamState>({ ...PRESETS.iso });
  const targetCamRef = useRef<CamState>({ ...PRESETS.iso });
  const swayCenterYawRef = useRef<number>(PRESETS.iso.yaw);
  const swayPhaseRef = useRef<number>(0);
  const autoOrbitRef = useRef<boolean>(true);
  const pointSizeRef = useRef<number>(3.0);
  const showGridRef = useRef<boolean>(true);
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
        setScenes(list);
        setSceneIdx(0);
        if (list[0]?.defaultCam) {
          const nextCam = { ...PRESETS.iso, ...list[0].defaultCam };
          camRef.current = { ...nextCam };
          targetCamRef.current = { ...nextCam };
          swayCenterYawRef.current = nextCam.yaw;
          swayPhaseRef.current = 0;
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

  const activeScene = scenes[sceneIdx] || null;

  // 2. Lazily stream & decode active scene .bin
  useEffect(() => {
    if (!activeScene) return;
    const cached = cloudCacheRef.current.get(activeScene.id);
    if (cached) {
      activeCloudRef.current = cached;
      cloudVersionRef.current += 1;
      setSceneLoading(false);
      return;
    }
    let cancelled = false;
    setSceneLoading(true);
    setLoadError(null);
    fetch(resolvePublicAsset(activeScene.binPath))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (cancelled) return;
        const decoded = decodePointCloudBin(buf, activeScene);
        cloudCacheRef.current.set(activeScene.id, decoded);
        activeCloudRef.current = decoded;
        cloudVersionRef.current += 1;
        setSceneLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(String(err?.message || 'Load failed'));
        setSceneLoading(false);
      });
    return () => { cancelled = true; };
  }, [activeScene]);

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

  const selectScene = useCallback((idx: number) => {
    setSceneIdx(idx);
    const sc = scenes[idx];
    const base = sc?.defaultCam ? { ...PRESETS.iso, ...sc.defaultCam } : { ...PRESETS.iso };
    targetCamRef.current = { ...base };
    swayCenterYawRef.current = base.yaw;
    swayPhaseRef.current = 0;
  }, [scenes]);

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

  // 3. WebGL Renderer with graceful Canvas2D software fallback + context-loss recovery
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

    // ---- Path A: WebGL Hardware-Accelerated 180K Point Renderer ----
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
          void main() {
            vec2 d = gl_PointCoord - vec2(0.5);
            if (dot(d, d) > 0.25) discard;
            gl_FragColor = vec4(vCol, 1.0);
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

      const gridPosBuf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, gridPosBuf);
      ctx.bufferData(ctx.ARRAY_BUFFER, gridGeom.pos, ctx.STATIC_DRAW);

      const gridColBuf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, gridColBuf);
      ctx.bufferData(ctx.ARRAY_BUFFER, gridGeom.col, ctx.STATIC_DRAW);

      // Subtle dynamic 3-axis orbit pivot crosshair (rendered only while dragging/panning)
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

      const ptPosBuf = ctx.createBuffer();
      const ptColBuf = ctx.createBuffer();
      let uploadedVersion = -1;
      let uploadedCount = 0;

      const uMvpPt = ctx.getUniformLocation(progPt, 'uMVP');
      const uPtSize = ctx.getUniformLocation(progPt, 'uPtSize');
      const aPosPt = ctx.getAttribLocation(progPt, 'aPos');
      const aColPt = ctx.getAttribLocation(progPt, 'aCol');

      const uMvpLn = ctx.getUniformLocation(progLine, 'uMVP');
      const aPosLn = ctx.getAttribLocation(progLine, 'aPos');
      const aColLn = ctx.getAttribLocation(progLine, 'aCol');

      let lastTs = performance.now();

      const renderGl = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        // Graceful sinusoidal ±30° parallax sway across front 3D relief (never spins into empty backside!)
        if (autoOrbitRef.current && !dragRef.current) {
          swayPhaseRef.current += dt * 0.55;
          targetCamRef.current.yaw = swayCenterYawRef.current + 0.52 * Math.sin(swayPhaseRef.current);
        }

        const c = camRef.current;
        const t = targetCamRef.current;
        const dampRate = dragRef.current ? 20.0 : 10.0;
        const lerp = 1 - Math.exp(-dt * dampRate);
        // Shortest signed angular delta so preset/reset never unwinds 360° loops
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

        const ex = c.tx + c.dist * Math.cos(c.pitch) * Math.sin(c.yaw);
        const ey = c.ty - c.dist * Math.cos(c.pitch) * Math.cos(c.yaw);
        const ez = c.tz + c.dist * Math.sin(c.pitch);
        const mvp = mat4Mul(
          mat4Persp(Math.PI / 3.2, cw / Math.max(ch, 1), 0.2, 160.0),
          mat4LookAt([ex, ey, ez], [c.tx, c.ty, c.tz], [0, 0, 1])
        );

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

        const cloud = activeCloudRef.current;
        if (cloud && cloudVersionRef.current !== uploadedVersion) {
          ctx.bindBuffer(ctx.ARRAY_BUFFER, ptPosBuf);
          ctx.bufferData(ctx.ARRAY_BUFFER, cloud.positions, ctx.STATIC_DRAW);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, ptColBuf);
          ctx.bufferData(ctx.ARRAY_BUFFER, cloud.colors, ctx.STATIC_DRAW);
          uploadedVersion = cloudVersionRef.current;
          uploadedCount = cloud.count;
        }

        if (uploadedCount > 0) {
          ctx.useProgram(progPt);
          ctx.uniformMatrix4fv(uMvpPt, false, mvp);
          ctx.uniform1f(uPtSize, pointSizeRef.current * dpr);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, ptPosBuf);
          ctx.enableVertexAttribArray(aPosPt);
          ctx.vertexAttribPointer(aPosPt, 3, ctx.FLOAT, false, 0, 0);
          ctx.bindBuffer(ctx.ARRAY_BUFFER, ptColBuf);
          ctx.enableVertexAttribArray(aColPt);
          ctx.vertexAttribPointer(aColPt, 3, ctx.UNSIGNED_BYTE, true, 0, 0);
          ctx.drawArrays(ctx.POINTS, 0, uploadedCount);
        }

        // Draw subtle orbit pivot crosshair strictly while actively dragging/panning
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
        ctx.deleteBuffer(ptPosBuf);
        ctx.deleteBuffer(ptColBuf);
        ctx.deleteProgram(progPt);
        ctx.deleteProgram(progLine);
      };
    }

    // ---- Path B: Graceful Canvas2D Software 3D Projector Fallback ----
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

      const cloud = activeCloudRef.current;
      if (cloud && cloud.count > 0) {
        const stride = Math.max(1, Math.floor(cloud.count / 24000));
        const sz = Math.max(1.5, pointSizeRef.current * 0.75);
        for (let i = 0; i < cloud.count; i += stride) {
          const proj = project(cloud.positions[i * 3], cloud.positions[i * 3 + 1], cloud.positions[i * 3 + 2]);
          if (!proj || proj[0] < -4 || proj[0] > w + 4 || proj[1] < -4 || proj[1] > h + 4) continue;
          ctx2d.fillStyle = `rgb(${cloud.colors[i * 3]},${cloud.colors[i * 3 + 1]},${cloud.colors[i * 3 + 2]})`;
          ctx2d.fillRect(proj[0], proj[1], sz, sz);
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
        // Exact camera-basis screen-space pan (1:1 cursor tracking in Chase / Iso / Top BEV / Low Curb)
        const ch = Math.max(1, canvasRef.current?.clientHeight || 600);
        const panScale = (2 * t.dist * Math.tan(Math.PI / 6.4)) / ch;
        const cy = Math.cos(t.yaw);
        const sy = Math.sin(t.yaw);
        const cp = Math.cos(t.pitch);
        const sp = Math.sin(t.pitch);
        // camRight = (cos y, sin y, 0), camUp = (-sin p * sin y, sin p * cos y, cos p)
        t.tx += (-cy * dx + (-sp * sy) * dy) * panScale;
        t.ty += (-sy * dx + (sp * cy) * dy) * panScale;
        t.tz = Math.max(-2.0, Math.min(12.0, t.tz + cp * dy * panScale));
      } else {
        // Standard Three.js OrbitControls turntable polarity: drag right (dx>0) -> yaw decreases -> scene spins right!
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
    if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.stopPropagation();
    }
  };

  const isSharpSource = (sc: SharpSceneMeta | null) =>
    !sc?.sourceType || String(sc.sourceType).toLowerCase().includes('sharp');

  const sceneProvenanceText = (sc: SharpSceneMeta | null) => {
    if (!sc) return ui.badgeSharp;
    if (sc.sourceBadge) return pickText(sc.sourceBadge, lang);
    return isSharpSource(sc) ? ui.badgeSharp : ui.badgeDav2;
  };

  const openRefZoom = () => {
    if (!activeScene?.refImage) return;
    const req = {
      src: resolvePublicAsset(activeScene.refImage),
      title: `${ui.inputPhotoTag} · ${pickText(activeScene.label || activeScene.title, lang)}`,
      badge: sceneProvenanceText(activeScene),
    };
    if (onInspectImage) onInspectImage(req);
    else setLocalZoomOpen(true);
  };

  return (
    <div
      className="widget-frame sharp3d-frame"
      id="widget-sharp-3d-explorer"
      data-testid="sharp-3d-explorer"
      onKeyDown={stopSlideKey}
    >
      {/* Top Scene Switcher & Provenance Bar */}
      <div className="widget-header sharp3d-header">
        <div className="widget-header-left" style={{ minWidth: 0 }}>
          <div className="widget-eyebrow">
            <Box size={13} />
            <span>{ui.eyebrow}</span>
          </div>
          <h3 className="widget-title">{ui.title}</h3>
        </div>

        <div className="sharp3d-scene-tabs" role="tablist" aria-label="3D Scenes">
          {scenes.map((sc, idx) => {
            const active = idx === sceneIdx;
            const sharp = isSharpSource(sc);
            return (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`sharp-scene-tab-${idx}`}
                className={`sharp3d-tab ${active ? 'active' : ''}`}
                onClick={() => selectScene(idx)}
              >
                <span className={`sharp3d-dot ${sharp ? 'sharp' : 'dav2'}`} />
                <span>{pickText(sc.label || sc.title, lang) || sc.id}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Full-Stage Interactive 3D Viewport */}
      <div className="sharp3d-stage">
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

        {/* Loading / Error State Overlay */}
        {(indexLoading || sceneLoading || loadError) && (
          <div className="sharp3d-status-overlay" data-testid="sharp-3d-status">
            <Sparkles size={16} />
            <span>{loadError || (indexLoading ? ui.loadingIndex : ui.loadingScene)}</span>
          </div>
        )}

        {/* Top-Left Live Provenance & Metric Readout */}
        {activeScene && (
          <div className="sharp3d-hud-topleft" data-testid="sharp-3d-metrics">
            <div className="sharp3d-prov-row">
              <span className={`sharp3d-prov-pill ${isSharpSource(activeScene) ? 'sharp' : 'dav2'}`}>
                {sceneProvenanceText(activeScene)}
              </span>
              {useSoftwareFallback && <span className="sharp3d-fallback-pill">{ui.fallbackMode}</span>}
            </div>
            <div className="sharp3d-stat-line">
              <span>{ui.pointsLbl}: <strong>{(activeScene.count || 0).toLocaleString()}</strong></span>
              {typeof activeScene.groundRmsCm === 'number' && (
                <span>· {ui.rmsLbl}: <strong>{activeScene.groundRmsCm.toFixed(2)} cm</strong></span>
              )}
              {typeof activeScene.camHeightM === 'number' && (
                <span>· {ui.camHLbl}: <strong>{activeScene.camHeightM.toFixed(2)} m</strong></span>
              )}
            </div>
            {(activeScene.subtitle || activeScene.note) && (
              <div className="sharp3d-note">{pickText(activeScene.subtitle || activeScene.note, lang)}</div>
            )}
          </div>
        )}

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

        {/* Bottom Floating Control Dock (Presets + Auto-Orbit + Point Size + Grid) */}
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
              <span>{ui.pointSize} <strong>{pointSize.toFixed(1)}px</strong></span>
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
