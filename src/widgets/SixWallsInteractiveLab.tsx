import React, { useMemo, useState } from 'react';
import {
  Clock,
  Eye,
  EyeOff,
  Camera,
  Gamepad2,
  Skull,
  Cpu,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../utils/i18n';

function resolveImg(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

type WallId = 'wall1' | 'wall2' | 'wall3' | 'wall4' | 'wall5' | 'wall6';

interface Props {
  examples?: any[] | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

const DEFAULT_WALL_IMAGES: Record<WallId, string> = {
  wall1: 'media_fallback/interactive_cases/wall1_realtime_clock.jpg',
  wall2: 'media_fallback/compare/s2_blvd_origin.jpg',
  wall3: 'media_fallback/interactive_cases/wall3_camera_pan.jpg',
  wall4: 'media_fallback/storyboards/sb5_f4.jpg',
  wall5: 'media_fallback/storyboards/sb7_b_before.jpg',
  wall6: 'media_fallback/storyboards/sb2_f2.jpg',
};

export const SixWallsInteractiveLab: React.FC<Props> = ({
  examples,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  const [activeWall, setActiveWall] = useState<WallId>('wall2');

  // Wall 1: Real-time clock sample budget slider (100K .. 10M)
  const [sampleK, setSampleK] = useState<number>(1000); // 1,000K = 1M frames
  // Wall 2: RAM API cheat view vs Real Black-Box Pixels
  const [ramCheatOn, setRamCheatOn] = useState<boolean>(true);
  // Wall 3: Camera Yaw panning angle (-30 .. +30 deg) at egoSpeed = 0
  const [camYawDeg, setCamYawDeg] = useState<number>(18);
  // Wall 4: Hybrid 3-mode selector
  const [hybridMode, setHybridMode] = useState<'drive' | 'qte' | 'menu'>('drive');
  // Wall 5: Safe K6 vs Irreversible wrong press
  const [penaltyTriggered, setPenaltyTriggered] = useState<boolean>(true);
  // Wall 6: M4 16GB Contention (Old Stitched vs Pure-ANE)
  const [m4Unified, setM4Unified] = useState<boolean>(false);

  const manifestMap = useMemo(() => {
    const m = new Map<string, any>();
    if (Array.isArray(examples)) {
      examples.forEach((ex, i) => {
        const key = ex.wallId || ex.id || `wall${i + 1}`;
        m.set(String(key), ex);
        m.set(`wall${i + 1}`, ex);
      });
    }
    return m;
  }, [examples]);

  const getWallImg = (id: WallId): string => {
    const item = manifestMap.get(id);
    return resolveImg(item?.imagePath || DEFAULT_WALL_IMAGES[id]);
  };

  const getWallItem = (id: WallId) => manifestMap.get(id);

  // Wall 1 calculations
  const totalFrames = sampleK * 1000;
  const simSeconds = totalFrames / 60000; // 1000x headless sim @ 60,000 FPS
  const ps5Hours = totalFrames / (30 * 3600); // 1x PS5 real-time @ 30 FPS
  const ps5Days = ps5Hours / 24;

  const formatSimTime = (sec: number) =>
    sec < 60
      ? `${sec.toFixed(1)} ${t('秒', 'sec')}`
      : `${(sec / 60).toFixed(1)} ${t('分鐘', 'min')}`;
  const formatPs5Time = (hrs: number) =>
    hrs < 24
      ? `${hrs.toFixed(1)} ${t('小時 (連續不眠不休)', 'hours nonstop')}`
      : `${(hrs / 24).toFixed(2)} ${t('天 (24h 連續實機)', 'days nonstop')}`;

  // Wall 4 real mode assets (hydrated directly from manifest modeFrames!)
  const w4Frames: any[] = getWallItem('wall4')?.modeFrames ?? [];
  const findW4 = (id: string) => w4Frames.find((f) => f.modeId === id);
  const wall4Data = {
    drive: {
      img: resolveImg(findW4('driving')?.imagePath || 'media_fallback/storyboards/sb5_f4.jpg'),
      badgeZh: findW4('driving')?.badge_zh || '連續 6 軸操控 · 20–60 Hz',
      badgeEn: findW4('driving')?.badge_en || 'Continuous 6-Axis · 20–60 Hz',
      controlZh: findW4('driving')?.caption_zh || 'LX [-1.0..+1.0] 平滑轉向 + R2/L2 類比油門煞車',
      controlEn: findW4('driving')?.caption_en || 'LX [-1.0..+1.0] smooth steer + analog R2/L2 pedals',
      solverZh: findW4('driving')?.blockedNote_zh || '神經世界模型 + 3 合 1 走廊 FSM (4.75 ms Pure-ANE)',
      solverEn: findW4('driving')?.blockedNote_en || 'Neural World Model + 3-in-1 Corridor FSM (4.75 ms Pure-ANE)',
      color: 'var(--accent-primary)',
    },
    qte: {
      img: resolveImg(findW4('qte_lockpick')?.imagePath || 'media_fallback/storyboards/sb5_f2.jpg'),
      badgeZh: findW4('qte_lockpick')?.badge_zh || '毫秒級離散小遊戲 · < 50 ms 窗口',
      badgeEn: findW4('qte_lockpick')?.badge_en || 'Sub-50ms Discrete QTE Reflex',
      controlZh: findW4('qte_lockpick')?.caption_zh || '對準粉色開鎖環瞬間觸發 R-Stick / 連打 □',
      controlEn: findW4('qte_lockpick')?.caption_en || 'Snap R-Stick on pink lockpick ring / rapid □ mash',
      solverZh: findW4('qte_lockpick')?.blockedNote_zh || '純 CPU 0.08 ms cv.match + Skill FSM（非神經預測！）',
      solverEn: findW4('qte_lockpick')?.blockedNote_en || '0.08 ms Pure-CPU cv.match + Skill FSM (deterministic!)',
      color: 'var(--accent-amber)',
    },
    menu: {
      img: resolveImg(findW4('pause_menu')?.imagePath || 'media_fallback/annotation_examples/ann_06_vision_rejected_menu.jpg'),
      badgeZh: findW4('pause_menu')?.badge_zh || '階層選單與地圖設點 · 容錯率 0%',
      badgeEn: findW4('pause_menu')?.badge_en || 'Symbolic Menu & Map · Zero-Error Guard',
      controlZh: findW4('pause_menu')?.caption_zh || 'D-Pad 精確格步 + ✕ 確認，嚴禁誤刪存檔或跳出任務',
      controlEn: findW4('pause_menu')?.caption_en || 'Exact D-Pad grid + ✕ confirm; save-slot deletion blocked',
      solverZh: findW4('pause_menu')?.blockedNote_zh || 'Menu Atlas + 按需慢思考 S2 + GF K6 選單白名單鎖',
      solverEn: findW4('pause_menu')?.blockedNote_en || 'Menu Atlas + On-Demand S2 + GF K6 Menu Allow-List Mask',
      color: 'var(--accent-violet)',
    },
  };

  const tabs: { id: WallId; num: string; icon: React.ReactNode; zh: string; en: string }[] = [
    { id: 'wall1', num: 'W1', icon: <Clock size={13} />, zh: '1× 真實時間鐘', en: '1x Real Clock' },
    { id: 'wall2', num: 'W2', icon: <Eye size={13} />, zh: '零 RAM 黑盒像素', en: 'Pixels-Only Box' },
    { id: 'wall3', num: 'W3', icon: <Camera size={13} />, zh: '3D 鏡頭光流假象', en: '3D Camera Pan' },
    { id: 'wall4', num: 'W4', icon: <Gamepad2 size={13} />, zh: '三重異質控制', en: 'Hybrid 3-Mode' },
    { id: 'wall5', num: 'W5', icon: <Skull size={13} />, zh: '90 秒不可逆懲罰', en: 'Irreversible Cost' },
    { id: 'wall6', num: 'W6', icon: <Cpu size={13} />, zh: 'M4 16GB 記憶體牆', en: 'M4 16GB Budget' },
  ];

  const activeManifestNote = getWallItem(activeWall);

  return (
    <div className="widget-frame" id="widget-six-walls-lab" data-testid="six-walls-lab">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Sparkles size={13} />
            <span>
              {t('互動實驗 · SECTION 1 六大結構性物理高牆實境體驗台', 'INTERACTIVE LAB · SECTION 1 THE SIX STRUCTURAL WALLS PLAYGROUND')}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '為什麼把論文套在真實 PS5 GTA VI 會直接撞牆？親手體驗這 6 道高牆！',
                'Why Academic RL & VLM Pipelines Shatter on Real PS5 GTA VI — Test All 6 Structural Walls!'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '切換下方 6 個互動情境，親手切換 RAM 作弊視角、轉動鏡頭製造假光流、模擬 M4 16GB 記憶體爆表，1 分鐘徹底懂整個系統為何必須這樣設計！',
                'Switch across all 6 interactive walls below—toggle RAM cheat vs. raw pixels, pan a parked 3D camera, and stress-test Apple M4 16GB memory!'
              )}
          </p>
        </div>
      </div>

      <div className="widget-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 6-Wall Selector Strip */}
        <div className="pill-tabs" role="tablist" aria-label={t('六大高牆切換', 'Six Structural Walls selector')}>
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              role="tab"
              aria-selected={activeWall === tb.id}
              data-testid={`wall-tab-${tb.id}`}
              className={`pill-tab ${activeWall === tb.id ? 'active' : ''}`}
              onClick={() => setActiveWall(tb.id)}
            >
              {tb.icon}
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, opacity: 0.78 }}>{tb.num}</span>
              <span>{t(tb.zh, tb.en)}</span>
            </button>
          ))}
        </div>

        {/* ============================================================
            WALL 1: 1x REAL-TIME CLOCK vs 1000x SIMULATOR
           ============================================================ */}
        {activeWall === 'wall1' && (
          <div className="six-wall-grid" data-testid="wall-panel-wall1">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="mono-badge crimson">WALL 1 · 1× REAL-TIME CLOCK</span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem', margin: 0, color: 'var(--ink-primary)' }}>
                {t('沒有加速模擬器：100 萬幀在 Atari 只要 17 秒，在真實 PS5 要跑一整夜！', 'No Headless Fast-Forward: 1M Frames Takes 17s in Atari vs. 9.3 Hours on Real PS5!')}
              </h4>

              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                  <span>{t('拖曳所需訓練樣本量：', 'Training Frames Required:')}</span>
                  <strong style={{ color: 'var(--accent-primary)', fontSize: '0.96rem' }}>
                    {totalFrames >= 1_000_000 ? `${(totalFrames / 1_000_000).toFixed(1)}M` : `${sampleK}K`} {t('幀', 'frames')}
                  </strong>
                </div>
                <input
                  type="range"
                  data-testid="wall1-frames-slider"
                  className="distill-slider"
                  min={100}
                  max={10000}
                  step={100}
                  value={sampleK}
                  aria-label={t('所需訓練樣本數', 'Training frames required')}
                  onChange={(e) => setSampleK(Number(e.target.value))}
                />

                {/* Comparison Bars */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: 4 }}>
                      <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>{t('Atari / MuJoCo 1000× 模擬器 (60,000 FPS)', 'Atari / MuJoCo 1000x Sim (60,000 FPS)')}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-emerald)' }}>{formatSimTime(simSeconds)}</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                      <div style={{ width: '4%', height: '100%', background: 'var(--accent-emerald)' }} />
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: 4 }}>
                      <span style={{ color: 'var(--accent-crimson)', fontWeight: 700 }}>{t('真實黑盒 PS5 實機 (1× · 30 FPS)', 'Real Black-Box PS5 Console (1x · 30 FPS)')}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-crimson)' }}>{formatPs5Time(ps5Hours)}</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, Math.max(12, (sampleK / 10000) * 100))}%`, height: '100%', background: 'var(--accent-crimson)', transition: 'width 200ms ease' }} />
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-emerald-soft)', borderLeft: '3px solid var(--accent-emerald)', fontSize: '0.8rem', lineHeight: 1.5, color: 'var(--ink-primary)' }}>
                <strong>{t('工程解方：', 'Our Solution: ')}</strong>
                {t(
                  `傳統 Online PPO 動輒 1,000 萬幀（需連續燒機 ${ps5Days >= 1 ? `${(10000000 / (30 * 86400)).toFixed(1)} 天` : '3.9 天'}）直接出局！因此我們用 97K–125K 真實幀搭配 4 大離線巨型教師蒸餾，讓每一幀都榨出最高資訊密度。`,
                  'Online PPO needing 10M+ frames (~3.9 nonstop console days) is dead on arrival. We distill 4 giant offline teachers onto 97K–125K clean real frames instead.'
                )}
              </div>
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-medium)', background: '#0b0f17', display: 'flex', flexDirection: 'column' }}>
              <img src={getWallImg('wall1')} alt="PS5 1x Real-Time Frame" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} />
              <div style={{ padding: '9px 12px', fontSize: '0.75rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                {activeManifestNote
                  ? lang === 'zh'
                    ? activeManifestNote.caption_zh
                    : activeManifestNote.caption_en
                  : t('每一幀 PS5 實機畫面都必須真實流逝 33.3 ms，無法暫停記憶體快照或平行開 64 個實例。', 'Every PS5 frame costs 33.3 ms of real wall-clock time—no state snapshots, no 64 parallel headless workers.')}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            WALL 2: ZERO RAM API (CHEAT RAM OVERLAY vs RAW PIXELS!)
           ============================================================ */}
        {activeWall === 'wall2' && (
          <div className="six-wall-grid" data-testid="wall-panel-wall2">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="mono-badge primary">WALL 2 · ZERO RAM / ENGINE API</span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem', margin: 0, color: 'var(--ink-primary)' }}>
                {t('學術界常偷讀遊戲記憶體 (RAM)；真實 PS5 卻只有一塊純 RGB 像素！', 'Academic Agents Read Game RAM; Real PS5 Gives You Zero Telemetry — Only Raw Pixels!')}
              </h4>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="wall2-ram-toggle"
                  className={`pill-tab ${ramCheatOn ? 'active' : ''}`}
                  style={{ fontWeight: 700 }}
                  onClick={() => setRamCheatOn(true)}
                >
                  <Eye size={13} /> {t('🧪 作弊 RAM API 視角 (模擬器特權)', '🧪 Cheat RAM API View (Sim Privilege)')}
                </button>
                <button
                  type="button"
                  data-testid="wall2-pixels-toggle"
                  className={`pill-tab ${!ramCheatOn ? 'active' : ''}`}
                  style={{ fontWeight: 700 }}
                  onClick={() => setRamCheatOn(false)}
                >
                  <EyeOff size={13} /> {t('📷 真實 PS5 黑盒像素 (我們面對的現實)', '📷 Real PS5 Pixels-Only (Our Reality)')}
                </button>
              </div>

              <div style={{ padding: '11px 13px', borderRadius: 'var(--radius-sm)', background: ramCheatOn ? 'var(--accent-amber-soft)' : 'var(--accent-crimson-soft)', borderLeft: `3.5px solid ${ramCheatOn ? 'var(--accent-amber)' : 'var(--accent-crimson)'}`, fontSize: '0.82rem', lineHeight: 1.54, color: 'var(--ink-primary)' }}>
                {ramCheatOn
                  ? t(
                      '在 PC Mod / CARLA 模擬器裡，一行 API 就直接告訴你「車速 54.2 km/h、右側白車距離 11.4m、是否開門、幾顆星通緝」——完全不用自己看圖猜距離！',
                      'In CARLA or PC mods, a single API returns exact speed (54.2 km/h), obstacle distance (11.4m), lane offset, and police level—zero visual perception needed.'
                    )
                  : t(
                      '在真實 PS5 Remote Play 裡，以上所有數字全部消失！AI 唯一看到的是一張 288×512 RGB 圖片。所以我們必須靠 5.3M ConvNeXt-Femto 蒸餾 335M 深度教師 + 神經車速計 (r=0.967) 自己從像素還原物理世界！',
                      'On real PS5 Remote Play, EVERY cheat box vanishes! The agent receives strictly raw 288×512 RGB pixels—requiring our 5.3M encoder distilled from 335M Depth-Large + neural egoSpeed (r=0.967)!'
                    )}
              </div>
            </div>

            {/* Interactive Real GTA VI Image with Toggleable RAM Cheat Overlay! */}
            <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: `2px solid ${ramCheatOn ? 'var(--accent-emerald)' : 'var(--accent-crimson)'}`, background: '#090d14' }}>
              <img src={getWallImg('wall2')} alt="GTA VI Boulevard Frame" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} />

              {ramCheatOn ? (
                <svg viewBox="0 0 640 360" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                  {/* Ego Vehicle BBox */}
                  <rect x="230" y="190" width="180" height="125" rx="6" fill="rgba(16,185,129,0.16)" stroke="#34d399" strokeWidth="2.5" strokeDasharray="6 4" />
                  <rect x="230" y="168" width="172" height="20" rx="4" fill="rgba(6,78,59,0.92)" />
                  <text x="238" y="182" fill="#a7f3d0" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    EGO: 54.2 km/h · HP 100
                  </text>
                  {/* Crossing Car BBox */}
                  <rect x="435" y="195" width="145" height="92" rx="6" fill="rgba(245,158,11,0.2)" stroke="#fbbf24" strokeWidth="2.5" />
                  <rect x="412" y="172" width="176" height="20" rx="4" fill="rgba(120,53,15,0.94)" />
                  <text x="420" y="186" fill="#fef3c7" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    NPC CAR: 11.4m · TTC 0.7s
                  </text>
                  {/* Road Center Spline */}
                  <path d="M 320 355 Q 340 245 360 155" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="8 6" />
                  <rect x="14" y="14" width="256" height="44" rx="6" fill="rgba(15,23,42,0.9)" stroke="#34d399" strokeWidth="1.2" />
                  <text x="24" y="32" fill="#34d399" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    RAM API: FREE GROUND TRUTH
                  </text>
                  <text x="24" y="49" fill="#cbd5e1" fontSize="10" fontFamily="JetBrains Mono, monospace">
                    wanted=0 · door=CLOSED · lane=-0.18m
                  </text>
                </svg>
              ) : (
                <div style={{ position: 'absolute', top: 10, left: 10, padding: '5px 10px', borderRadius: 6, background: 'rgba(159,18,57,0.9)', border: '1px solid #fda4af', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700 }}>
                  📷 {t('真實黑盒 PS5：0 個 API，僅 288×512×3 原始像素！', 'REAL PS5 BLACK-BOX: 0 APIs · Strictly 288×512×3 Raw Pixels!')}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            WALL 3: 3D CAMERA PANNING ILLUSION (STATIONARY CAR + RX PAN)
           ============================================================ */}
        {activeWall === 'wall3' && (
          <div className="six-wall-grid" data-testid="wall-panel-wall3">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="mono-badge amber">WALL 3 · 3D CAMERA PANNING ILLUSION</span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem', margin: 0, color: 'var(--ink-primary)' }}>
                {t('車子明明停著不動 (0 km/h)，右搖桿轉鏡頭卻會讓整張畫面「假高速移動」！', 'Car Parked at 0 km/h — Yet Panning the 3D Camera Creates Massive Fake Optical Flow!')}
              </h4>

              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                  <span>{t('右搖桿鏡頭水平偏航 (RX Pan)：', 'Right-Stick Camera Yaw (RX):')}</span>
                  <strong style={{ color: 'var(--accent-amber)' }}>
                    {camYawDeg > 0 ? `+${camYawDeg}°` : `${camYawDeg}°`} · egoSpeed = 0.0 km/h
                  </strong>
                </div>
                <input
                  type="range"
                  data-testid="wall3-yaw-slider"
                  className="distill-slider"
                  min={-30}
                  max={30}
                  step={2}
                  value={camYawDeg}
                  aria-label={t('鏡頭水平旋轉角度', 'Camera yaw rotation angle')}
                  onChange={(e) => setCamYawDeg(Number(e.target.value))}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.71rem' }}>
                  <span style={{ color: 'var(--accent-crimson)' }}>
                    {t(`未補償原始光流：${(Math.abs(camYawDeg) * 0.28).toFixed(1)} px/f (誤判飆車！)`, `Naive Flow: ${(Math.abs(camYawDeg) * 0.28).toFixed(1)} px/f (False Motion!)`)}
                  </span>
                  <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>
                    {t('V3.3 RX 扣除車速計：0.0 km/h ✅', 'V3.3 RX-Cancelled Speed: 0.0 km/h ✅')}
                  </span>
                </div>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', lineHeight: 1.54 }}>
                {t(
                  '拖動上方鏡頭滑桿：整排黃色光流箭頭全往反方向狂飆！這就是為什麼單純用「前後幀像素差」會被鏡頭轉動騙爆，必須做 RX 轉頭補償（r=0.967）並搭配 32-Slot EgoMem 記住轉出鏡頭外的目標車方向！',
                  'Drag the camera yaw slider: every pixel flow arrow surges sideways even while parked! That is why we cancel RX rotation in egoSpeed (r=0.967) and add 32-Slot EgoMem to track out-of-frame targets.'
                )}
              </div>
            </div>

            <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-medium)', background: '#090d14' }}>
              <img
                src={getWallImg('wall3')}
                alt="3D Camera Pan Scene"
                style={{
                  width: '100%',
                  aspectRatio: '16 / 9',
                  objectFit: 'cover',
                  display: 'block',
                  transform: `scale(1.16) translateX(${(-camYawDeg * 0.45).toFixed(1)}px)`,
                  transition: 'transform 120ms ease-out',
                }}
              />
              {/* Animated horizontal fake optical-flow vectors induced purely by camera yaw! */}
              <svg viewBox="0 0 600 338" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                <defs>
                  <marker id="w3FlowArr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#facc15" />
                  </marker>
                </defs>
                {[80, 170, 260].map((ry) =>
                  [100, 220, 340, 460].map((rx) => {
                    const dx = -camYawDeg * 2.1;
                    return Math.abs(dx) > 4 ? (
                      <line
                        key={`${rx}-${ry}`}
                        x1={rx}
                        y1={ry}
                        x2={rx + dx}
                        y2={ry}
                        stroke="#facc15"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        markerEnd="url(#w3FlowArr)"
                        opacity="0.92"
                      />
                    ) : (
                      <circle key={`${rx}-${ry}`} cx={rx} cy={ry} r="3.5" fill="#34d399" />
                    );
                  })
                )}
                <rect x="12" y="12" width="235" height="26" rx="5" fill="rgba(10,14,22,0.86)" />
                <text x="20" y="29" fill="#fef08a" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  egoSpeed = 0.0 · RX Yaw = {camYawDeg > 0 ? `+${camYawDeg}°` : `${camYawDeg}°`}
                </text>
              </svg>
            </div>
          </div>
        )}

        {/* ============================================================
            WALL 4: HYBRID 3-MODE CONTROL TOPOLOGY
           ============================================================ */}
        {activeWall === 'wall4' && (
          <div className="six-wall-grid" data-testid="wall-panel-wall4">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="mono-badge violet">WALL 4 · HYBRID 3-MODE TOPOLOGY</span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem', margin: 0, color: 'var(--ink-primary)' }}>
                {t('同一款遊戲橫跨「連續開車 / 毫秒 QTE / 離散選單」三種完全互斥的控制空間！', 'One Game Spans 3 Mutually Exclusive Action Spaces: Continuous Driving, Sub-50ms QTEs & Menus!')}
              </h4>

              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${hybridMode === 'drive' ? 'active' : ''}`} onClick={() => setHybridMode('drive')}>
                  🚗 {t('連續開車', 'Continuous Drive')}
                </button>
                <button type="button" className={`pill-tab ${hybridMode === 'qte' ? 'active' : ''}`} onClick={() => setHybridMode('qte')}>
                  🔓 {t('毫秒 QTE 開鎖', 'Lockpick QTE')}
                </button>
                <button type="button" className={`pill-tab ${hybridMode === 'menu' ? 'active' : ''}`} onClick={() => setHybridMode('menu')}>
                  🗺️ {t('離散選單', 'Discrete Menu')}
                </button>
              </div>

              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: `1.5px solid ${wall4Data[hybridMode].color}`, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.81rem' }}>
                <span className="mono-badge primary" style={{ alignSelf: 'flex-start' }}>
                  {t(wall4Data[hybridMode].badgeZh, wall4Data[hybridMode].badgeEn)}
                </span>
                <div>
                  <strong>{t('動作空間需求：', 'Control Demand: ')}</strong>
                  {t(wall4Data[hybridMode].controlZh, wall4Data[hybridMode].controlEn)}
                </div>
                <div style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
                  <strong>{t('最終分工解方：', 'Optimal Solver: ')}</strong>
                  {t(wall4Data[hybridMode].solverZh, wall4Data[hybridMode].solverEn)}
                </div>
              </div>
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-medium)', background: '#090d14' }}>
              <img src={wall4Data[hybridMode].img} alt={hybridMode} style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} />
            </div>
          </div>
        )}

        {/* ============================================================
            WALL 5: IRREVERSIBLE 90s PENALTY COST
           ============================================================ */}
        {activeWall === 'wall5' && (
          <div className="six-wall-grid" data-testid="wall-panel-wall5">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="mono-badge crimson">WALL 5 · IRREVERSIBLE PENALTIES</span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem', margin: 0, color: 'var(--ink-primary)' }}>
                {t('只要手滑誤按 0.05 秒的 △ 跳車或掉海，就立刻白燒 91 秒真實復活時間！', 'One 0.05s Mispress (△ Bailout or Harbor Drop) Burns 91+ Real Seconds of Respawn!')}
              </h4>

              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${penaltyTriggered ? 'active' : ''}`} onClick={() => setPenaltyTriggered(true)}>
                  <AlertTriangle size={13} /> {t('💥 無安全盾：誤按 △ / 遭逮捕 (91s 損失)', '💥 No Guard: Accidental △ / Bust (91s Lost)')}
                </button>
                <button type="button" className={`pill-tab ${!penaltyTriggered ? 'active' : ''}`} onClick={() => setPenaltyTriggered(false)}>
                  <ShieldCheck size={13} /> {t('🛡️ 開啟 GF K6 動作遮罩 (0.0s 誤觸)', '🛡️ GF K6 Action Mask ON (0.0s Leaks)')}
                </button>
              </div>

              {/* 100s Timeline Visual */}
              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-secondary)' }}>
                  {t('100 秒真實實機時間軸消耗對照：', '100-SECOND REAL-TIME TIMELINE BREAKDOWN:')}
                </div>
                <div style={{ height: 28, borderRadius: 6, overflow: 'hidden', display: 'flex', fontFamily: 'var(--font-mono)', fontSize: '0.67rem', fontWeight: 700, color: '#fff' }}>
                  {penaltyTriggered ? (
                    <>
                      <div style={{ width: '9%', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>9s</div>
                      <div style={{ width: '91%', background: '#e11d48', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {t('91 秒遭捕／讀條／重跑路程（0% 有效資料！）', '91s Arrest / Respawn / Walkback (0% Useful Data!)')}
                      </div>
                    </>
                  ) : (
                    <div style={{ width: '100%', background: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {t('100s 連續 0%-HUD 黃金駕駛（K6 硬攔截 441 次違規鍵 → TriLeak 0.0s！）', '100s Continuous Clean Driving (K6 Blocked 441 Illegal Keys -> 0.0s TriLeak!)')}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: `1.5px solid ${penaltyTriggered ? 'var(--accent-crimson-border)' : 'var(--accent-emerald-border)'}`, background: '#090d14' }}>
              <img src={getWallImg('wall5')} alt="Irreversible Penalty Frame" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} />
            </div>
          </div>
        )}

        {/* ============================================================
            WALL 6: APPLE M4 16GB UNIFIED MEMORY CONTENTION
           ============================================================ */}
        {activeWall === 'wall6' && (
          <div className="six-wall-grid" data-testid="wall-panel-wall6">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span className="mono-badge emerald">WALL 6 · APPLE M4 16GB UNIFIED MEMORY</span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem', margin: 0, color: 'var(--ink-primary)' }}>
                {t('單機 M4 只有 16 GB 統一記憶體：一跑本地 7B VLM 就把 Metal GPU 跟串流整個卡爆！', 'Single M4 16GB Shared RAM: Running Local VLM Starves Metal GPU & Crashes Chiaki Stream!')}
              </h4>

              <div className="pill-tabs">
                <button
                  type="button"
                  data-testid="wall6-stitched-btn"
                  className={`pill-tab ${!m4Unified ? 'active' : ''}`}
                  onClick={() => setM4Unified(false)}
                >
                  ❌ {t('舊版拼裝：Chiaki + Local VLM + YOLO/Depth', 'Old Stitched: Chiaki + Local VLM + YOLO')}
                </button>
                <button
                  type="button"
                  data-testid="wall6-unified-btn"
                  className={`pill-tab ${m4Unified ? 'active' : ''}`}
                  onClick={() => setM4Unified(true)}
                >
                  ✅ {t('統一 CoreML Pure-ANE (16.8 MB · 0% GPU)', 'Unified CoreML Pure-ANE (16.8 MB · 0% GPU)')}
                </button>
              </div>

              <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {/* 16GB Unified RAM Stacked Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.73rem', marginBottom: 4 }}>
                    <span>{t('16 GB 統一記憶體佔用', '16 GB Unified RAM Usage')}</span>
                    <strong style={{ color: m4Unified ? 'var(--accent-emerald)' : 'var(--accent-crimson)' }}>
                      {m4Unified ? '6.2 / 16.0 GB (Safe ✅)' : '15.8 / 16.0 GB (SWAP / OOM 💥)'}
                    </strong>
                  </div>
                  <div style={{ height: 22, borderRadius: 6, overflow: 'hidden', background: 'var(--bg-subtle)', display: 'flex', fontFamily: 'var(--font-mono)', fontSize: '0.62rem', fontWeight: 700, color: '#fff' }}>
                    <div style={{ width: '32%', background: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>macOS 5.1G</div>
                    <div style={{ width: '7%', background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>VT</div>
                    {!m4Unified ? (
                      <div style={{ width: '60%', background: '#e11d48', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        MLX VLM + Depth + ACT (9.6 GB GPU Clash!)
                      </div>
                    ) : (
                      <div style={{ width: '4%', minWidth: 52, background: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        16.8MB
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Telemetry Readout Row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                  <div style={{ padding: '7px 9px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.63rem' }}>METAL GPU</div>
                    <strong style={{ color: m4Unified ? 'var(--accent-emerald)' : 'var(--accent-crimson)' }}>
                      {m4Unified ? '0% (Pure ANE)' : '99% Throttled'}
                    </strong>
                  </div>
                  <div style={{ padding: '7px 9px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.63rem' }}>INFERENCE</div>
                    <strong style={{ color: m4Unified ? 'var(--accent-emerald)' : 'var(--accent-crimson)' }}>
                      {m4Unified ? '4.42–5.45 ms' : '2,774 ms'}
                    </strong>
                  </div>
                  <div style={{ padding: '7px 9px', borderRadius: 6, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.63rem' }}>CHIAKI STREAM</div>
                    <strong style={{ color: m4Unified ? 'var(--accent-emerald)' : 'var(--accent-crimson)' }}>
                      {m4Unified ? '60 FPS Smooth' : '18 FPS Stutter'}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-medium)', background: '#090d14' }}>
              <img src={getWallImg('wall6')} alt="M4 Resource Contention" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} />
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>{t('點擊 W1–W6 標籤，親手互動驗證為什麼真實家用主機 AI 必須徹底跳脫傳統模擬器假設', 'Click W1–W6 above to experience firsthand why black-box PS5 control breaks textbook simulator assumptions')}</span>
        <span>{t('6 大實機物理高牆 × 100% 真實 GTA VI 截圖', '6 Real Structural Walls × Verified GTA VI Frames')}</span>
      </div>
    </div>
  );
};
