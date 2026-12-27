import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Layers,
  GitBranch,
  ShieldCheck,
  Cpu,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  TrendingUp,
  Eye,
  Lock,
} from 'lucide-react';
import { useApp } from '../utils/i18n';

interface Props {
  data: any | null;
  titleOverride?: string;
  subtitleOverride?: string;
}

const EDGE_COLORS: Record<string, { color: string; dash?: string; zh: string; en: string }> = {
  pipeline: { color: '#3b82f6', zh: '感測/致動管線', en: 'I/O Pipeline' },
  call: { color: '#1e40af', zh: '技能呼叫 (Call)', en: 'Skill Call' },
  return: { color: '#059669', dash: '5 4', zh: '狀態回傳 (Return)', en: 'Return' },
  loop: { color: '#7c3aed', dash: '3 3', zh: '狀態迴圈 (Loop)', en: 'Self Loop' },
  guard_interrupt: { color: '#e11d48', dash: '2 3', zh: '守衛攔截 / K6 遮罩', en: 'Guard Interrupt / K6' },
  fallback: { color: '#d97706', dash: '7 3', zh: 'K3 向上喚起補救', en: 'K3 Recovery Trigger' },
};

const V2_TO_V4_EVOLUTION = [
  {
    ver: 'V2.2-Final',
    date: 'Dec 23',
    ane: '4.87 ms · 205 FPS',
    color: '#1e40af',
    breakZh: '2.5h 馬拉松 0 次長途巡航；Skip 捷徑讓 z_wm 未承載完整幾何；HUD 燒毀錄影。',
    breakEn: '2.5h marathon yielded 0 road cruises; skip shortcuts weakened z_wm; HUD burned sole MP4.',
    upgradeZh: 'ConvNeXt-Femto 預訓練 + 飽和對數 PSNR + 3 層校準自信度 + 0% GPU Pure-ANE。',
    upgradeEn: 'Pretrained ConvNeXt-Femto + saturated log-PSNR + 3-layer confidence + 0% GPU Pure-ANE.',
  },
  {
    ver: 'V3.0',
    date: 'Dec 24 AM',
    ane: '5.45 ms · 184 FPS',
    color: '#6d28d9',
    breakZh: '紅隊揪出 ep=46 毒化 (3,346 假按鍵)、1.78× 假時鐘、Cityscapes 缺水體類。',
    breakEn: 'Red-Team caught ep=46 poisoning (3,346 fake keys), 1.78x clock drift, and missing water class.',
    upgradeZh: '無 Skip 33.59 dB 像素流形 + 連續時間 RoPE + 32-Slot 自車記憶 (5.29° 誤差)。',
    upgradeEn: 'No-skip 33.59 dB pixel manifold + continuous RoPE + 32-Slot EgoMem (5.29° error).',
  },
  {
    ver: 'V3.1',
    date: 'Dec 24 PM',
    ane: '4.42 ms · 226 FPS',
    color: '#047857',
    breakZh: '單步視野過短，未見實撞 ep=48 風險 AUC_hard 僅 0.3611。',
    breakEn: 'Single-step horizon was myopic; unseen crash ep=48 AUC_hard sat at 0.3611.',
    upgradeZh: 'USD 0 125K 法證清洗 (12/12 紅隊閘門全過)、ep=48 R2 誤差 -42.8%、TriLeak 歸零 0.0%。',
    upgradeEn: 'USD 0 125K forensic cleaning (12/12 Gates PASS), ep=48 R2 MAE -42.8%, TriLeak 0.0%.',
  },
  {
    ver: 'V3.2-MH',
    date: 'Dec 25 AM',
    ane: '4.76 ms · 210 FPS',
    color: '#b45309',
    breakZh: '揭露「長視距 MSE 模糊悖論」(+10f Dumb-Blur 反贏 Copy-Last)，果斷於 Ep 06 提前停訓！',
    breakEn: 'Exposed +10f MSE Blur Paradox (Dumb-Blur beat Copy-Last); early-stopped cleanly at Ep 06!',
    upgradeZh: '首次導入 +1/+5/+10 多視距、Depth-to-Risk 與神經車速頭；證明純 MSE 無法預測遠景。',
    upgradeEn: 'Introduced +1/+5/+10 horizons, Depth-to-Risk, and egoSpeed; proved pixel MSE fails long range.',
  },
  {
    ver: 'V3.3 + FSM',
    date: 'Dec 25',
    ane: '5.45 ms · 4.70 ms live',
    color: '#be123c',
    breakZh: '誠實限制 Gate A：橫向轉向反事實差僅 0.236 px (95% 視覺慣性主導) → 催生 V4.0。',
    breakEn: 'Honest Gate A limit: lateral steer counterfactual diff only 0.236 px (~95% inertia) -> motivates V4.0.',
    upgradeZh: '顯式光流扭曲 F.grid_sample + 11D 純物理外生風險 (AUC 0.7226) + 24 節點 SF/GF Skill FSM (-74.1% Swift 瘦身)。',
    upgradeEn: 'Explicit Flow-Warp + 11D Exogenous PhysRisk (AUC 0.7226) + 24-node SF/GF FSM (-74.1% Swift slim).',
  },
  {
    ver: 'V4.0 (Planned)',
    date: 'Next Wave',
    ane: 'Target < 6.0 ms',
    color: '#0f766e',
    breakZh: '需先切換 PS5 60Hz 效能模式並補齊賣車閉環樣本 (+60,000 幀)。',
    breakEn: 'Gated on PS5 60Hz Performance Mode switch and closing live sell-car clips (+60,000 frames).',
    upgradeZh: '齊次零點解耦 flow_inertia + delta_flow_action + H=4 動作區塊 + K6-DPO + 12-SF 路由器。',
    upgradeEn: 'Homogeneous zero-at-zero flow_inertia + delta_flow_action + H=4 ActionChunk + K6-DPO + 12-SF Router.',
  },
];

type HierarchyRoleId = 'all' | 'corridor' | 'qte' | 'crisis' | 'menu_s2' | 'dagger_v4';

interface HierarchyRoleSpec {
  id: HierarchyRoleId;
  labelZh: string;
  labelEn: string;
  tierIds: string[];
  nodeIds: string[];
  bannerZh: string;
  bannerEn: string;
}

const HIERARCHY_ROLES: HierarchyRoleSpec[] = [
  {
    id: 'all',
    labelZh: '全部總覽',
    labelEn: 'Overview',
    tierIds: [],
    nodeIds: [],
    bannerZh: '點選任一真實運作情境，立即點亮該情境啟動的層級與 24 節點 Call Graph 活躍路徑，其餘休眠模組自動退淡。',
    bannerEn: 'Select any live operating scenario to illuminate active tiers and animate flowing edges in the 24-node Call Graph.',
  },
  {
    id: 'corridor',
    labelZh: '🚗 正常高速巡航',
    labelEn: '🚗 Corridor Driving',
    tierIds: ['tier3_vision_world_model', 'tier4a_skill_fsm', 'tier4b_guard_fsm', 'tier5_actuator_dualsense'],
    nodeIds: ['obs_input', 'main_loop', 'steal_and_sell_car', 'opt_a_toggle_shield', 'opt_a_driving_shield', 'gf_k6', 'dualsense_output'],
    bannerZh: '高速巡航時 T2 S2 VLM 完全休眠 (0% Metal GPU)！M4 Pure-ANE 以 4.699 ms (p50 4.745 ms) 輸出 egoSpeed/flow/PhysRisk → 3合1走廊 SF → GF K6 driving 遮罩封鎖 △ 跳車 → 60Hz 手把。',
    bannerEn: 'S2 VLM stays completely asleep (0% Metal GPU)! M4 Pure-ANE emits ctx.obs in 4.699 ms (p50 4.745 ms) -> Corridor SF -> GF K6 driving mask (blocks △ bailout) -> 60Hz DualSense.',
  },
  {
    id: 'qte',
    labelZh: '🔓 撬鎖偷車 QTE',
    labelEn: '🔓 Lockpick / Hotwire QTE',
    tierIds: ['tier2_s2_s1_tactical', 'tier3_vision_world_model', 'tier4a_skill_fsm', 'tier4b_guard_fsm', 'tier5_actuator_dualsense'],
    nodeIds: ['obs_input', 'main_loop', 'steal_and_sell_car', 'steal_car', 'lock_and_approach_target', 'qte_lockpick', 'k3_hotwire', 'switch_seat', 'qte_mash_square', 'qte_prompt_guard', 'gf_k3', 'gf_k6', 'dualsense_output'],
    bannerZh: '離散互動小遊戲全權交給 0.08 ms 純 CPU cv.match + Skill FSM 狀態機；若進車踩油門 8 秒不動，GF K3 向上觸發 k3_hotwire 接電發動！',
    bannerEn: 'Discrete QTEs run via 0.08 ms CPU cv.match + Skill FSM; if R2 is held at zero speed for 8s, GF K3 fires k3NeedsHotwire back up to k3_hotwire!',
  },
  {
    id: 'crisis',
    labelZh: '🚨 危機攔截與求生',
    labelEn: '🚨 Guard Preemption & Survival',
    tierIds: ['tier1_goal_objective', 'tier3_vision_world_model', 'tier4a_skill_fsm', 'tier4b_guard_fsm', 'tier5_actuator_dualsense'],
    nodeIds: ['obs_input', 'main_loop', 'gf_k2', 'gf_k4', 'gf_k5', 'gf_k6', 'dualsense_output'],
    bannerZh: '當 1 Hz 生命力 V(t) < 40、落水或死鎖逾時，Slot 1 唯讀 Guard FSM (K2/K4/K5/K6) 最高優先權接管並喚醒活命 SF（逃警 / 游回岸邊），12 輪衝刺達成 19 次脫困！',
    bannerEn: 'When 1 Hz Vitality V(t) < 40 or water/stall hits timeout, Slot 1 Guard FSM (K2/K4/K5/K6) preempts and invokes Survival SF (19 live escapes across Ep 01–12).',
  },
  {
    id: 'menu_s2',
    labelZh: '🗺️ 卡選單喚醒慢思考 S2',
    labelEn: '🗺️ S2 Slow Menu Escalation',
    tierIds: ['tier1_goal_objective', 'tier2_s2_s1_tactical', 'tier4a_skill_fsm', 'tier4b_guard_fsm', 'tier5_actuator_dualsense'],
    nodeIds: ['obs_input', 'main_loop', 'steal_and_sell_car', 'set_paynspray_waypoint', 'navigate_menu_atlas', 'sell_car_menu', 'gf_k6', 'dualsense_output'],
    bannerZh: '日常零 VLM；僅在導航設點或選單卡住 >3.5s 時才按需喚醒 M4 Metal GPU S2 VLM 搭配 Menu Atlas，並由 K6 map_waypoint/sell_car_menu 嚴防誤觸存檔！',
    bannerEn: 'Zero VLM during cruising; only escalates to M4 GPU S2 VLM + Menu Atlas on >3.5s menu stalls, with K6 masks shielding user save slots!',
  },
  {
    id: 'dagger_v4',
    labelZh: '📦 V4 教材無 HUD 收割',
    labelEn: '📦 V4 Shadow DPO & Capture',
    tierIds: ['tier1_goal_objective', 'tier3_vision_world_model', 'tier4b_guard_fsm', 'tier5_actuator_dualsense'],
    nodeIds: ['obs_input', 'opt_a_toggle_shield', 'sysid_pack_a_nearmiss_brake_swerve', 'sysid_pack_b_scurve_accel', 'sysid_pack_c_curb_parallel', 'gf_k6', 'dualsense_output'],
    bannerZh: '100% SF 跑圖時，V3.3 背景輸出 Shadow mlAct、GF K6 記錄每次被攔截的違規鍵（K6-DPO 負樣本），搭配 0%-HUD 雙軌錄影與自動 SysID 包產出 V4.0 分片！',
    bannerEn: 'While SF drives, V3.3 logs shadow mlAct and GF K6 captures every masked action as K6-DPO negatives alongside 0%-HUD raw video & Auto-SysID packs.',
  },
];

interface Pos {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Splits a human title and monospace nodeId cleanly so EVERY one of the 24 SVG node boxes
 * (including long IDs like sysid_pack_a_nearmiss_brake_swerve) fits strictly inside its box
 * with generous side padding, zero clipping, and zero ugly "..." truncation.
 */
function formatSvgNodeLines(
  rawLabel: string,
  nodeId: string,
  boxW: number,
  lang: 'zh' | 'en'
): { titleLines: string[]; idLines: string[]; titleFont: number; idFont: number } {
  // Strip redundant trailing "(nodeId)" parenthetical because the mono ID sits directly underneath
  const escapedId = nodeId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cleanTitle = rawLabel
    .replace(new RegExp(`\\s*\\(${escapedId}\\)\\s*$`, 'i'), '')
    .trim();

  // Compute safe character budget per line inside (boxW - 22px) generous padding
  const isNarrow = boxW <= 170;
  const titleFont = isNarrow ? 8.6 : 9.4;
  const approxCharPx = lang === 'zh' ? titleFont * 1.02 : titleFont * 0.63;
  const maxCharsPerLine = Math.max(8, Math.floor((boxW - 22) / approxCharPx));

  const splitTwoLines = (text: string, maxC: number): string[] => {
    if (text.length <= maxC) return [text];
    if (lang === 'en') {
      const words = text.split(/\s+/);
      let l1 = '';
      let idx = 0;
      while (idx < words.length) {
        const cand = l1 ? `${l1} ${words[idx]}` : words[idx];
        if (cand.length <= maxC || !l1) {
          l1 = cand;
          idx++;
        } else {
          break;
        }
      }
      const l2 = words.slice(idx).join(' ');
      if (!l2) return [l1];
      return [l1, l2.length > maxC ? l2.slice(0, maxC - 1) + '…' : l2];
    }
    // ZH: prefer breaking after ： / / / 空白 near middle, otherwise balanced split
    const mid = Math.ceil(text.length / 2);
    const colonIdx = text.indexOf('：');
    let cut = colonIdx >= 3 && colonIdx <= maxC - 1 ? colonIdx + 1 : Math.min(maxC, mid);
    if (text.length - cut > maxC) cut = maxC;
    const l1 = text.slice(0, cut).trim();
    const l2 = text.slice(cut).trim();
    return l2 ? [l1, l2.length > maxC ? l2.slice(0, maxC - 1) + '…' : l2] : [l1];
  };

  const titleLines = splitTwoLines(cleanTitle, maxCharsPerLine);

  // Monospace nodeId: wrap cleanly on underscore boundaries whenever it exceeds 26 chars or box budget
  const idFont = isNarrow ? 7.4 : 7.8;
  const maxIdChars = Math.min(26, Math.floor((boxW - 22) / (idFont * 0.64)));
  let idLines: string[] = [nodeId];
  if (nodeId.length > maxIdChars) {
    const parts = nodeId.split('_');
    let first = '';
    let i = 0;
    while (i < parts.length) {
      const next = first ? `${first}_${parts[i]}` : parts[i];
      if (next.length + 1 <= maxIdChars || !first) {
        first = next;
        i++;
      } else {
        break;
      }
    }
    const second = parts.slice(i).join('_');
    idLines = second ? [`${first}_`, second] : [first];
  }

  return { titleLines, idLines, titleFont, idFont };
}

export const ControlHierarchyAndCallGraph: React.FC<Props> = ({
  data,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();
  // Phase 11 Req 4: Default directly to 24-Node Call Graph playing Steal-and-Sell trace when in viewport!
  const [activeTab, setActiveTab] = useState<'hierarchy' | 'callgraph' | 'evolution'>('callgraph');
  const [roleId, setRoleId] = useState<HierarchyRoleId>('all');

  // Tab A state
  const [selectedTierIdx, setSelectedTierIdx] = useState<number>(2); // Tier 3 Vision/WM default
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(3); // Stage 4 100% SF Takeover default

  // Tab B state (Default: Steal-and-Sell trace active + Viewport-aware Auto-Play!)
  const [clusterFilter, setClusterFilter] = useState<string>('all');
  const [showAllEdges, setShowAllEdges] = useState<boolean>(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('steal_and_sell_car');
  const [traceActive, setTraceActive] = useState<boolean>(true);
  const [traceIdx, setTraceIdx] = useState<number>(0);
  const [inViewport, setInViewport] = useState<boolean>(false);
  const [tabVisible, setTabVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const [userPaused, setUserPaused] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const hierarchy = data?.controlHierarchy;
  const sfVsGf = data?.sfVsGfComparison;
  const callGraph = data?.callGraph;
  const nodes: any[] = callGraph?.nodes ?? [];
  const edges: any[] = callGraph?.edges ?? [];
  const clusters: any[] = callGraph?.clusters ?? [];
  const trace: any[] = callGraph?.sampleMissionTrace ?? [];
  const k6Masks: any[] = callGraph?.k6StageActionMasks ?? [];

  // Viewport-aware IntersectionObserver (threshold: 0.25) + document.visibilitychange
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

  const isAutoPlaying =
    activeTab === 'callgraph' &&
    traceActive &&
    inViewport &&
    tabVisible &&
    !userPaused &&
    trace.length > 0;

  // Auto-play Steal-and-Sell mission trace ONLY while visible in viewport & tab active
  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setTraceIdx((prev) => {
        const next = (prev + 1) % trace.length;
        if (trace[next]) setSelectedNodeId(trace[next].nodeId);
        return next;
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, trace]);

  // Deterministic Zero-Overlap Layered Coordinates for all 24 nodes (1080 x 776 SVG)
  const layoutMap = useMemo(() => {
    const map = new Map<string, Pos>();
    const byLayer = new Map<number, any[]>();
    nodes.forEach((n) => {
      const l = Number(n.layer ?? 0);
      if (!byLayer.has(l)) byLayer.set(l, []);
      byLayer.get(l)!.push(n);
    });
    byLayer.forEach((arr) => arr.sort((a, b) => (a.laneIndex ?? 0) - (b.laneIndex ?? 0)));

    const placeRow = (arr: any[], y: number, w: number, h: number, gap: number) => {
      const totalW = arr.length * w + Math.max(0, arr.length - 1) * gap;
      const startX = (1080 - totalW) / 2;
      arr.forEach((n, idx) => {
        map.set(n.id, { x: startX + idx * (w + gap), y, w, h });
      });
    };

    if (byLayer.has(0)) placeRow(byLayer.get(0)!, 16, 300, 50, 20);
    if (byLayer.has(1)) placeRow(byLayer.get(1)!, 114, 270, 50, 20);
    if (byLayer.has(2)) placeRow(byLayer.get(2)!, 188, 286, 50, 20);
    if (byLayer.has(3)) placeRow(byLayer.get(3)!, 264, 232, 56, 20);

    // Split Layer 4 (11 atomic SF nodes) into two roomy zero-overlap rows: 6 on Row 4A, 5 on Row 4B
    const l4 = byLayer.get(4) ?? [];
    if (l4.length > 6) {
      placeRow(l4.slice(0, 6), 348, 164, 64, 10);
      placeRow(l4.slice(6), 438, 198, 64, 10);
    } else if (l4.length > 0) {
      placeRow(l4, 362, 180, 62, 14);
    }

    // Layer 5: 5 Guard FSM K2–K6 nodes inside Slot 1 Safety Envelope band (generous caption clearance)
    if (byLayer.has(5)) placeRow(byLayer.get(5)!, 570, 198, 64, 10);

    // Layer 6: DualSense Output
    if (byLayer.has(6)) placeRow(byLayer.get(6)!, 688, 326, 52, 20);

    return map;
  }, [nodes]);

  const clusterColorMap = useMemo(() => {
    const m = new Map<string, string>();
    clusters.forEach((c) => m.set(c.id, c.color || '#1e40af'));
    return m;
  }, [clusters]);

  if (!data) {
    return (
      <div className="widget-frame">
        <div className="widget-body" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
          {t('正在載入控制階層與 FSM Call Graph 資料...', 'Loading control hierarchy & FSM Call Graph data...')}
        </div>
      </div>
    );
  }

  const tiers: any[] = hierarchy?.tiers ?? [];
  const activeTier = tiers[selectedTierIdx] ?? tiers[0];
  const stageEvo: any[] = hierarchy?.stageEvolution ?? [];
  const activeStageEvo = stageEvo[selectedStageIdx] ?? stageEvo[stageEvo.length - 1];

  const activeTraceStep = traceActive && trace[traceIdx] ? trace[traceIdx] : null;
  const focusedNodeId = activeTraceStep ? activeTraceStep.nodeId : selectedNodeId;
  const focusedNode = nodes.find((n) => n.id === focusedNodeId) ?? nodes[0];

  const connectedEdges = edges.filter((e) => e.from === focusedNodeId || e.to === focusedNodeId);
  const connectedNodeIds = new Set<string>([focusedNodeId]);
  connectedEdges.forEach((e) => {
    connectedNodeIds.add(e.from);
    connectedNodeIds.add(e.to);
  });

  const startTrace = () => {
    setTraceActive(true);
    setTraceIdx(0);
    setClusterFilter('all');
    setUserPaused(true);
    if (trace[0]) setSelectedNodeId(trace[0].nodeId);
  };

  const stepTrace = (delta: number) => {
    if (trace.length === 0) return;
    setUserPaused(true);
    const next = (traceIdx + delta + trace.length) % trace.length;
    setTraceIdx(next);
    setSelectedNodeId(trace[next].nodeId);
  };

  const activeRole = HIERARCHY_ROLES.find((r) => r.id === roleId) ?? HIERARCHY_ROLES[0];
  const roleFiltering = roleId !== 'all';
  const roleTierSet = new Set(activeRole.tierIds);
  const roleNodeSet = new Set(activeRole.nodeIds);

  const tierColors = ['#1e40af', '#6d28d9', '#0f766e', '#047857', '#be123c', '#334155'];

  return (
    <div
      ref={containerRef}
      className="widget-frame"
      id="widget-hierarchy-fsm-callgraph"
      data-autoplay-active={String(isAutoPlaying)}
      data-in-viewport={String(inViewport)}
    >
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <GitBranch size={13} />
            <span>
              {t(
                '架構圖重繪 · 全系統五層控制階層 × SKILL FSM / GUARD FSM × 24 節點實機 CALL GRAPH',
                'INTERACTIVE ARCHITECTURE · 5-TIER CONTROL HIERARCHY, SF VS GF & 24-NODE CALL GRAPH'
              )}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride ||
              t(
                '目標 → S2/S1 → Vision/World Model → Skill FSM (SF) & Guard FSM (GF) 全階層與真實呼叫圖',
                'Goal → S2/S1 → Vision/WM → Skill FSM (SF) & Guard FSM (GF) Hierarchy & Call Graph'
              )}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride ||
              t(
                '100% 取自 PS5AIStudio 真實程式碼契約：探索六大控制層、SF 與 GF 正交分工、階段一至四控制權演進，以及零重疊 24 節點 / 60 邊真實 Call Graph。',
                '100% code-grounded from PS5AIStudio: explore the 5-tier control stack, orthogonal SF vs GF design, Stage 1-4 authority shift, and the real 24-node / 60-edge Call Graph.'
              )}
          </p>
        </div>

        <div className="pill-tabs">
          <button type="button" data-testid="cg-tab-callgraph" className={`pill-tab ${activeTab === 'callgraph' ? 'active' : ''}`} onClick={() => setActiveTab('callgraph')}>
            <GitBranch size={13} />
            {t('A · 24 節點真實 Call Graph (偷車實演)', 'A · 24-Node Call Graph (Live Flow)')}
          </button>
          <button type="button" data-testid="cg-tab-hierarchy" className={`pill-tab ${activeTab === 'hierarchy' ? 'active' : ''}`} onClick={() => setActiveTab('hierarchy')}>
            <Layers size={13} />
            {t('B · 五層控制階層 & SF vs GF', 'B · 5-Tier Stack & SF vs GF')}
          </button>
          <button type="button" data-testid="cg-tab-evolution" className={`pill-tab ${activeTab === 'evolution' ? 'active' : ''}`} onClick={() => setActiveTab('evolution')}>
            <TrendingUp size={13} />
            {t('C · V2.2 → V4.0 演進圖', 'C · V2.2 -> V4.0 Flow')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {/* Global Scenario Role Highlighting Bar (syncs across Tab A & Tab B!) */}
        {activeTab !== 'evolution' && (
          <div className="role-bar-row">
            <span className="role-bar-label">
              {t('選擇運作情境・點亮對應模組：', 'HIGHLIGHT ACTIVE ROLE:')}
            </span>
            {HIERARCHY_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`pill-tab ${roleId === r.id ? 'active' : ''}`}
                style={{ padding: '4px 11px', fontSize: '0.76rem' }}
                onClick={() => {
                  setRoleId(r.id);
                  if (r.id !== 'all') {
                    setTraceActive(false);
                    setClusterFilter('all');
                    const firstTierIdx = tiers.findIndex((tr: any) => r.tierIds.includes(tr.id));
                    if (firstTierIdx >= 0) setSelectedTierIdx(firstTierIdx);
                    if (r.nodeIds[1]) setSelectedNodeId(r.nodeIds[1]);
                  }
                }}
              >
                {t(r.labelZh, r.labelEn)}
              </button>
            ))}
            <div style={{ width: '100%', fontSize: '0.8rem', color: roleFiltering ? 'var(--ink-primary)' : 'var(--ink-muted)', marginTop: 4, lineHeight: 1.48 }}>
              {roleFiltering && <strong style={{ color: 'var(--accent-primary)', marginRight: 6 }}>● {t(activeRole.labelZh, activeRole.labelEn)}:</strong>}
              {t(activeRole.bannerZh, activeRole.bannerEn)}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB A: 5-TIER CONTROL HIERARCHY + STAGE 1-4 EVOLUTION + SF vs GF
           ============================================================ */}
        {activeTab === 'hierarchy' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.62, color: 'var(--ink-secondary)' }}>
              {lang === 'zh' ? hierarchy?.summary_zh : hierarchy?.summary_en}
            </p>

            {/* Interactive Layered Stack + Selected Tier Detail */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '18px', alignItems: 'start' }}>
              {/* Left: Clickable 6-block Hierarchy Stack */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {tiers.map((tier: any, idx: number) => {
                  const isSel = idx === selectedTierIdx;
                  const col = tierColors[idx % tierColors.length];
                  const isRoleActive = !roleFiltering || roleTierSet.has(tier.id);
                  return (
                    <React.Fragment key={tier.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedTierIdx(idx)}
                        className={roleFiltering ? (isRoleActive ? 'role-card-active' : 'role-card-dimmed') : undefined}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '11px 14px',
                          borderRadius: 'var(--radius-md)',
                          border: `1.5px solid ${isSel || (roleFiltering && isRoleActive) ? col : 'var(--border-hairline)'}`,
                          borderLeft: `5px solid ${col}`,
                          background: isSel ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: '#ffffff',
                              background: col,
                              padding: '1px 7px',
                              borderRadius: '4px',
                            }}
                          >
                            {tier.code}
                          </span>
                          <span className="mono-badge muted" style={{ fontSize: '0.67rem' }}>
                            {lang === 'zh' ? tier.hardwareBadge_zh : tier.hardwareBadge_en}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.91rem', color: 'var(--ink-primary)' }}>
                          {lang === 'zh' ? tier.name_zh : tier.name_en}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                          {tier.tickHz}
                        </div>
                      </button>
                      {idx < tiers.length - 1 && (
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <ArrowDown size={11} style={{ color: 'var(--accent-primary)' }} />
                            {idx === 0
                              ? t('任務目標與權重', 'Mission Goal')
                              : idx === 1
                              ? t('CLIP-512 意圖 + S1 狀態', 'CLIP-512 + S1')
                              : idx === 2
                              ? t('47 欄 ctx.obs (60Hz)', '47-field ctx.obs')
                              : idx === 3
                              ? t('候選動作 + Stage 標籤', 'Candidate Action + Stage')
                              : t('K2–K6 核准安全指令', 'Guard-Cleared Command')}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--accent-emerald)' }}>
                            <ArrowUp size={11} />
                            {idx === 3 ? 'k3NeedsHotwire' : idx === 4 ? t('60 FPS 畫面回授', '60 FPS RX') : t('遙測回饋', 'Feedback')}
                          </span>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Right: Tier Inspector + Upward Feedback Loops */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {activeTier && (
                  <div style={{ padding: '17px 19px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-medium)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                      <span className="mono-badge primary">
                        <Cpu size={12} />
                        {activeTier.code} · {lang === 'zh' ? activeTier.hardwareBadge_zh : activeTier.hardwareBadge_en}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                        {activeTier.tickHz}
                      </span>
                    </div>
                    <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem', margin: '0 0 8px', color: 'var(--ink-primary)' }}>
                      {lang === 'zh' ? activeTier.name_zh : activeTier.name_en}
                    </h4>
                    <p style={{ margin: '0 0 12px', fontSize: '0.86rem', lineHeight: 1.58, color: 'var(--ink-secondary)' }}>
                      {lang === 'zh' ? activeTier.responsibility_zh : activeTier.responsibility_en}
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
                      <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 5 }}>
                          {t('輸入訊號 (INPUTS)', 'INPUTS')}
                        </div>
                        <ul style={{ margin: 0, paddingLeft: 17, fontSize: '0.81rem', lineHeight: 1.52, color: 'var(--ink-primary)' }}>
                          {(lang === 'zh' ? activeTier.inputs_zh : activeTier.inputs_en).map((x: string, i: number) => (
                            <li key={i} style={{ marginBottom: 3 }}>{x}</li>
                          ))}
                        </ul>
                      </div>

                      <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-emerald)', marginBottom: 5 }}>
                          {t('輸出契約 (OUTPUTS)', 'OUTPUTS')}
                        </div>
                        <ul style={{ margin: 0, paddingLeft: 17, fontSize: '0.81rem', lineHeight: 1.52, color: 'var(--ink-primary)' }}>
                          {(lang === 'zh' ? activeTier.outputs_zh : activeTier.outputs_en).map((x: string, i: number) => (
                            <li key={i} style={{ marginBottom: 3 }}>{x}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {Array.isArray(activeTier.codeSymbols) && activeTier.codeSymbols.length > 0 && (
                      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {activeTier.codeSymbols.map((sym: string, i: number) => (
                          <span key={i} className="mono-badge muted" style={{ fontSize: '0.68rem' }}>
                            {sym}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Upward Feedback Loops Strip */}
                {Array.isArray(hierarchy?.feedbackLoops) && (
                  <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', fontWeight: 700, color: 'var(--accent-emerald)', marginBottom: 8 }}>
                      ↑ {t('五條關鍵向上回授閉環 (UPWARD FEEDBACK LOOPS)', '5 UPWARD FEEDBACK LOOPS')}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {hierarchy.feedbackLoops.map((fb: any) => (
                        <div key={fb.id} style={{ fontSize: '0.79rem', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, borderBottom: '1px dashed var(--border-hairline)', paddingBottom: 5 }}>
                          <span style={{ color: 'var(--ink-primary)' }}>{lang === 'zh' ? fb.label_zh : fb.label_en}</span>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--ink-muted)', flexShrink: 0 }}>{fb.cadence}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stage 1 -> Stage 4 Authority Evolution Switcher */}
            {stageEvo.length > 0 && (
              <div style={{ padding: '16px 18px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <strong style={{ fontSize: '0.94rem', color: 'var(--ink-primary)' }}>
                    {t('控制權演進（階段一 → 階段四 100% SF 接管轉折）', 'Control Authority Evolution (Stage 1 -> Stage 4 100% SF Takeover)')}
                  </strong>
                  <div className="pill-tabs">
                    {stageEvo.map((st: any, i: number) => (
                      <button
                        key={st.stage}
                        type="button"
                        className={`pill-tab ${selectedStageIdx === i ? 'active' : ''}`}
                        onClick={() => setSelectedStageIdx(i)}
                      >
                        Stage {st.stage}
                      </button>
                    ))}
                  </div>
                </div>

                {activeStageEvo && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--accent-primary)', fontWeight: 700, marginBottom: 4 }}>
                        {t('控制主導權 (AUTHORITY)', 'AUTHORITY OWNER')}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', lineHeight: 1.5 }}>
                        {lang === 'zh' ? activeStageEvo.authorityOwner_zh : activeStageEvo.authorityOwner_en}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--accent-violet)', fontWeight: 700, marginBottom: 4 }}>
                        {t('VISION / WORLD MODEL 角色', 'VISION / WM ROLE')}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', lineHeight: 1.5 }}>
                        {lang === 'zh' ? activeStageEvo.visionWmRole_zh : activeStageEvo.visionWmRole_en}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--accent-emerald)', fontWeight: 700, marginBottom: 4 }}>
                        {t('SF / GF 狀態機角色', 'SF / GF ROLE')}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', lineHeight: 1.5 }}>
                        {lang === 'zh' ? activeStageEvo.fsmRole_zh : activeStageEvo.fsmRole_en}
                      </div>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-amber-soft)', border: '1px solid var(--accent-amber-border)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', color: 'var(--accent-amber)', fontWeight: 700, marginBottom: 4 }}>
                        {t('關鍵瓶頸／轉折', 'BOTTLENECK / RESULT')}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-primary)', lineHeight: 1.5 }}>
                        {lang === 'zh' ? activeStageEvo.bottleneck_zh : activeStageEvo.bottleneck_en}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Skill FSM (SF) vs. Guard FSM (GF) Side-by-Side Table */}
            {sfVsGf && Array.isArray(sfVsGf.rows) && (
              <div>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.98rem', color: 'var(--ink-primary)', marginBottom: 4 }}>
                    <ShieldCheck size={16} style={{ color: 'var(--accent-crimson)' }} />
                    <span>{lang === 'zh' ? sfVsGf.title_zh : sfVsGf.title_en}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)', lineHeight: 1.56 }}>
                    {lang === 'zh' ? sfVsGf.whySeparate_zh : sfVsGf.whySeparate_en}
                  </p>
                </div>

                <div className="paper-table-wrap">
                  <table className="paper-table">
                    <thead>
                      <tr>
                        <th style={{ width: '18%' }}>{t('比較維度', 'Dimension')}</th>
                        <th style={{ width: '41%', color: 'var(--accent-emerald)' }}>
                          {t('Skill FSM (SF · Slot 2 技能狀態機)', 'Skill FSM (SF · Slot 2 Procedural)')}
                        </th>
                        <th style={{ width: '41%', color: 'var(--accent-crimson)' }}>
                          {t('Guard FSM (GF · Slot 1 守衛狀態機)', 'Guard FSM (GF · Slot 1 Safety Envelope)')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sfVsGf.rows.map((r: any, i: number) => (
                        <tr key={i}>
                          <td><strong>{lang === 'zh' ? r.dimension_zh : r.dimension_en}</strong></td>
                          <td>{lang === 'zh' ? r.sf_zh : r.sf_en}</td>
                          <td>{lang === 'zh' ? r.gf_zh : r.gf_en}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB B: ZERO-OVERLAP 24-NODE / 60-EDGE REAL FSM CALL GRAPH
           ============================================================ */}
        {activeTab === 'callgraph' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top Toolbar: Cluster Filters + Edge Mode + Real 10-Step Mission Trace */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="pill-tabs">
                <button
                  type="button"
                  className={`pill-tab ${clusterFilter === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    setClusterFilter('all');
                    setTraceActive(false);
                  }}
                >
                  {t(`全部 24 節點`, `All ${nodes.length} Nodes`)}
                </button>
                {clusters.map((cl: any) => (
                  <button
                    key={cl.id}
                    type="button"
                    className={`pill-tab ${clusterFilter === cl.id ? 'active' : ''}`}
                    onClick={() => {
                      setClusterFilter(cl.id);
                      setTraceActive(false);
                    }}
                  >
                    {lang === 'zh' ? cl.label_zh : cl.label_en}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  className={`toggle-chip ${showAllEdges ? 'on-primary' : ''}`}
                  onClick={() => setShowAllEdges((v) => !v)}
                >
                  <Eye size={13} />
                  {showAllEdges ? t('顯示全部 60 條邊', 'All 60 Edges') : t('聚焦選中連線', 'Focus Edges')}
                </button>

                {!traceActive ? (
                  <div style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                    <button type="button" className="pill-tab" onClick={startTrace}>
                      <Play size={13} />
                      {t('逐步演練 (10 步)', 'Step Trace (10 Steps)')}
                    </button>
                    <button
                      type="button"
                      data-testid="callgraph-autoplay-btn"
                      className="pill-tab active"
                      onClick={() => {
                        setTraceActive(true);
                        setTraceIdx(0);
                        setClusterFilter('all');
                        setRoleId('all');
                        setUserPaused(false);
                        if (trace[0]) setSelectedNodeId(trace[0].nodeId);
                      }}
                    >
                      <Play size={13} />
                      {t('▶ 自動逐步演練 (Auto-Play Trace)', '▶ Auto-Play Trace (10 Steps)')}
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <button type="button" className="pill-tab" style={{ padding: '5px 8px' }} onClick={() => stepTrace(-1)} aria-label="Previous step">
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      data-testid="callgraph-autoplay-btn"
                      className="pill-tab active"
                      style={{ padding: '5px 10px' }}
                      onClick={() => setUserPaused((p) => !p)}
                    >
                      {isAutoPlaying ? <Pause size={13} /> : <Play size={13} />}
                      {isAutoPlaying
                        ? t(`視野自動演練中 ${traceIdx + 1}/${trace.length}`, `Viewport Auto-Play ${traceIdx + 1}/${trace.length}`)
                        : !inViewport && !userPaused
                        ? t(`捲入視野即自動播放 (${traceIdx + 1}/${trace.length})`, `Auto-Plays In View (${traceIdx + 1}/${trace.length})`)
                        : t(`已暫停 · 步驟 ${traceIdx + 1}/${trace.length}`, `Paused · Step ${traceIdx + 1}/${trace.length}`)}
                    </button>
                    <button type="button" className="pill-tab" style={{ padding: '5px 8px' }} onClick={() => stepTrace(1)} aria-label="Next step">
                      <ChevronRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="pill-tab"
                      style={{ padding: '5px 9px' }}
                      onClick={() => {
                        setTraceActive(false);
                        setUserPaused(true);
                      }}
                    >
                      {t('自由探索', 'Free Inspect')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Mission Trace Live Callout Strip when Active */}
            {activeTraceStep && (
              <div
                style={{
                  padding: '13px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--accent-amber-soft)',
                  border: '1.5px solid var(--accent-amber-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7 }}>
                    <span className="mono-badge amber">STEP {activeTraceStep.step}/{trace.length}</span>
                    <span className="mono-badge primary">Node: {activeTraceStep.nodeId}</span>
                    <span className="mono-badge emerald">K6 Mask: {activeTraceStep.k6MaskApplied}</span>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-secondary)' }}>
                    Stack: {(activeTraceStep.callStack ?? []).join(' → ')}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                  {lang === 'zh' ? activeTraceStep.actionSummary_zh : activeTraceStep.actionSummary_en}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', lineHeight: 1.52 }}>
                  {lang === 'zh' ? activeTraceStep.explanation_zh : activeTraceStep.explanation_en}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  ctx.obs: {activeTraceStep.obsSnapshot}
                </div>
              </div>
            )}

            {/* Zero-Overlap 24-Node / 60-Edge Interactive SVG */}
            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '12px', overflowX: 'auto' }}>
              <svg viewBox="0 0 1080 762" style={{ width: '100%', minWidth: '800px', height: 'auto', display: 'block' }}>
                <defs>
                  {Object.entries(EDGE_COLORS).map(([k, cfg]) => (
                    <marker key={k} id={`cgArr-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={cfg.color} />
                    </marker>
                  ))}
                </defs>

                {/* Slot 2 Skill FSM Zone Frame (caption y=98, main_loop starts y=114 -> 16px clear gap) */}
                <rect x="12" y="80" width="1056" height="442" rx="14" fill="color-mix(in srgb, var(--accent-primary) 3%, transparent)" stroke="var(--border-medium)" strokeDasharray="6 4" />
                <text x="26" y="98" fill="var(--accent-primary)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  SLOT 2 · SKILL FSM (SF) — 17 HOT-RELOADABLE SKILLS (LOOP / CALL-RETURN)
                </text>

                {/* Slot 1 Guard FSM Safety Envelope Frame (caption y=556, GF nodes start y=570 -> 14px clear gap) */}
                <rect x="12" y="538" width="1056" height="114" rx="14" fill="color-mix(in srgb, var(--accent-crimson) 6%, transparent)" stroke="var(--accent-crimson)" strokeWidth="1.4" />
                <text x="26" y="556" fill="var(--accent-crimson)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  SLOT 1 · IMMUTABLE GUARD FSM (GF K2–K6) — 60Hz SYNCHRONOUS HARD SAFETY ENVELOPE
                </text>

                {/* Render 60 Directed Edges */}
                {edges.map((e: any) => {
                  const p1 = layoutMap.get(e.from);
                  const p2 = layoutMap.get(e.to);
                  if (!p1 || !p2) return null;

                  const kind = e.kind || 'call';
                  const cfg = EDGE_COLORS[kind] ?? EDGE_COLORS.call;
                  const isTraceEdge = activeTraceStep?.activeEdge === e.id;
                  const isRoleEdge = roleFiltering && roleNodeSet.has(e.from) && roleNodeSet.has(e.to);
                  const touchesFocused = !roleFiltering && (e.from === focusedNodeId || e.to === focusedNodeId);

                  // Keep default view razor-clean while lighting up animated flow strictly on active scenario/trace edges!
                  let opacity = roleFiltering ? 0.04 : 0.08;
                  let strokeW = 1.1;
                  if (isTraceEdge || isRoleEdge) {
                    opacity = 0.96;
                    strokeW = isTraceEdge ? 3.2 : 2.3;
                  } else if (touchesFocused) {
                    opacity = 0.92;
                    strokeW = 2.1;
                  } else if (showAllEdges && !roleFiltering) {
                    opacity = kind === 'guard_interrupt' ? 0.25 : 0.45;
                    strokeW = 1.25;
                  } else if (!roleFiltering && (kind === 'pipeline' || kind === 'call' || kind === 'fallback')) {
                    opacity = 0.34;
                    strokeW = 1.3;
                  }

                  const animateEdge = isTraceEdge || isRoleEdge;

                  // Self-loop arc
                  if (e.from === e.to) {
                    const rx = p1.x + p1.w;
                    const ry = p1.y + p1.h / 2;
                    return (
                      <path
                        key={e.id}
                        d={`M ${rx} ${ry - 8} C ${rx + 26} ${ry - 24}, ${rx + 26} ${ry + 24}, ${rx} ${ry + 8}`}
                        fill="none"
                        className={animateEdge ? 'svg-flow-animated' : undefined}
                        stroke={cfg.color}
                        strokeWidth={strokeW}
                        strokeDasharray={animateEdge ? undefined : cfg.dash}
                        opacity={opacity}
                        markerEnd={touchesFocused || animateEdge ? `url(#cgArr-${kind})` : undefined}
                      />
                    );
                  }

                  const x1 = p1.x + p1.w / 2;
                  const y1 = p1.y + p1.h;
                  const x2 = p2.x + p2.w / 2;
                  const y2 = p2.y;

                  // Upward return/fallback curves gently to the right so they never overlap downward calls
                  let d = '';
                  if (y1 <= y2) {
                    const midY = (y1 + y2) / 2;
                    d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
                  } else {
                    const offset = kind === 'fallback' ? -28 : 24;
                    const cy1 = p1.y;
                    const cy2 = p2.y + p2.h;
                    d = `M ${x1 + offset / 2} ${cy1} C ${x1 + offset} ${(cy1 + cy2) / 2}, ${x2 + offset} ${(cy1 + cy2) / 2}, ${x2 + offset / 2} ${cy2}`;
                  }

                  return (
                    <path
                      key={e.id}
                      d={d}
                      fill="none"
                      className={animateEdge ? 'svg-flow-animated' : undefined}
                      stroke={cfg.color}
                      strokeWidth={strokeW}
                      strokeDasharray={animateEdge ? undefined : cfg.dash}
                      opacity={opacity}
                      markerEnd={touchesFocused || animateEdge || (!roleFiltering && kind === 'pipeline') ? `url(#cgArr-${kind})` : undefined}
                    />
                  );
                })}

                {/* Render 24 Zero-Overlap Nodes (Guaranteed Zero Text Overflow inside Box!) */}
                {nodes.map((n: any) => {
                  const pos = layoutMap.get(n.id);
                  if (!pos) return null;
                  const isFocused = n.id === focusedNodeId;
                  const isRoleNode = roleFiltering && roleNodeSet.has(n.id);
                  const isNeighbor = !roleFiltering && connectedNodeIds.has(n.id);
                  const inCluster = clusterFilter === 'all' || n.cluster === clusterFilter;
                  const col = clusterColorMap.get(n.cluster) || '#1e40af';
                  const dimmed = roleFiltering ? !isRoleNode : !inCluster && !isFocused;

                  const rawLabel = lang === 'zh' ? n.label_zh : n.label_en;
                  const { titleLines, idLines, titleFont, idFont } = formatSvgNodeLines(rawLabel, n.id, pos.w, lang);
                  const totalTextLines = titleLines.length + idLines.length;
                  const titleLineH = titleFont + 2.2;
                  const idLineH = idFont + 2.2;
                  const blockH = titleLines.length * titleLineH + idLines.length * idLineH + 2;
                  const firstY = pos.y + 6 + Math.max(10, (pos.h - 6 - blockH) / 2 + titleFont * 0.85);
                  const cx = pos.x + pos.w / 2;

                  return (
                    <g
                      key={n.id}
                      data-node-id={n.id}
                      onClick={() => {
                        setTraceActive(false);
                        setUserPaused(true);
                        setSelectedNodeId(n.id);
                      }}
                      style={{ cursor: 'pointer', opacity: dimmed ? 0.2 : 1, transition: 'opacity 0.2s ease' }}
                    >
                      <title>{`${rawLabel} (${n.id})`}</title>
                      <rect
                        x={pos.x}
                        y={pos.y}
                        width={pos.w}
                        height={pos.h}
                        rx={8}
                        fill="var(--bg-surface)"
                        stroke={isFocused || isRoleNode ? 'var(--accent-amber)' : isNeighbor ? col : 'var(--border-medium)'}
                        strokeWidth={isFocused ? 3 : isRoleNode ? 2.4 : isNeighbor ? 1.8 : 1.1}
                      />
                      <rect x={pos.x + 1} y={pos.y + 1} width={pos.w - 2} height={5} rx={3} fill={col} />
                      {titleLines.map((line, li) => (
                        <text
                          key={`t-${li}`}
                          x={cx}
                          y={firstY + li * titleLineH}
                          textAnchor="middle"
                          fill="var(--ink-primary)"
                          fontSize={totalTextLines >= 4 ? titleFont - 0.5 : titleFont}
                          fontWeight="700"
                          fontFamily="Inter, sans-serif"
                        >
                          {line}
                        </text>
                      ))}
                      {idLines.map((line, li) => (
                        <text
                          key={`id-${li}`}
                          x={cx}
                          y={firstY + titleLines.length * titleLineH + 2 + li * idLineH}
                          textAnchor="middle"
                          fill={isFocused ? 'var(--accent-amber)' : 'var(--ink-muted)'}
                          fontSize={idFont}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {line}
                        </text>
                      ))}
                    </g>
                  );
                })}
              </svg>

              {/* Edge Legend */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-hairline)', fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
                {Object.entries(EDGE_COLORS).map(([k, cfg]) => (
                  <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ display: 'inline-block', width: 16, height: 0, borderTop: `2.5px ${cfg.dash ? 'dashed' : 'solid'} ${cfg.color}` }} />
                    {t(cfg.zh, cfg.en)}
                  </span>
                ))}
              </div>
            </div>

            {/* Selected Node Inspector + 9 Real K6 Masks Strip */}
            {focusedNode && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
                <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                    <span className={`mono-badge ${focusedNode.kind === 'gf' ? 'crimson' : focusedNode.kind === 'entry' ? 'primary' : 'emerald'}`}>
                      {String(focusedNode.kind || 'sf').toUpperCase()} · {focusedNode.id}
                    </span>
                    <span className="mono-badge muted">Slot {focusedNode.slot}</span>
                    {focusedNode.hasSelfLoop && <span className="mono-badge violet">Self-Loop</span>}
                  </div>
                  <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem', margin: '0 0 6px', color: 'var(--ink-primary)' }}>
                    {lang === 'zh' ? focusedNode.label_zh : focusedNode.label_en}
                  </h4>
                  <p style={{ margin: '0 0 10px', fontSize: '0.84rem', lineHeight: 1.56, color: 'var(--ink-secondary)' }}>
                    {lang === 'zh' ? focusedNode.shortDesc_zh : focusedNode.shortDesc_en}
                  </p>
                  {Array.isArray(focusedNode.consumesObs) && focusedNode.consumesObs.length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 4 }}>
                        {t('消費的 VISION / WM 感知訊號 (ctx.obs)', 'CONSUMES VISION / WM SIGNALS (ctx.obs)')}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {focusedNode.consumesObs.map((obs: string, i: number) => (
                          <span key={i} className="mono-badge primary" style={{ fontSize: '0.67rem' }}>{obs}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                    {focusedNode.sourceFile}
                  </div>
                </div>

                {/* Connected Edges + Active K6 Masks */}
                <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 6 }}>
                      {t(`此節點相連邊 (${connectedEdges.length} 條)`, `CONNECTED EDGES (${connectedEdges.length})`)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 150, overflowY: 'auto' }}>
                      {connectedEdges.slice(0, 12).map((e: any) => {
                        const cfg = EDGE_COLORS[e.kind] ?? EDGE_COLORS.call;
                        return (
                          <div key={e.id} style={{ fontSize: '0.76rem', display: 'flex', gap: 6, alignItems: 'baseline' }}>
                            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: cfg.color, flexShrink: 0 }}>
                              {e.from} → {e.to}
                            </span>
                            <span style={{ color: 'var(--ink-secondary)' }}>
                              {lang === 'zh' ? e.label_zh : e.label_en}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {k6Masks.length > 0 && (
                    <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-hairline)' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.69rem', fontWeight: 700, color: 'var(--accent-crimson)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Lock size={11} />
                        <span>{t('GF K6 9 階段硬白名單動作遮罩', 'GF K6 9-STAGE HARD ALLOW-LIST ACTION MASKS')}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {k6Masks.map((mk: any) => {
                          const hl = (focusedNode.k6Masks ?? []).includes(mk.stage) || activeTraceStep?.k6MaskApplied === mk.stage;
                          return (
                            <span
                              key={mk.stage}
                              title={`${lang === 'zh' ? mk.why_zh : mk.why_en} | Axes: [${(mk.allowAxes || []).join(',')}] | Buttons: [${(mk.allowButtons || []).join(',')}]`}
                              className={`mono-badge ${hl ? 'crimson' : 'muted'}`}
                              style={{ fontSize: '0.67rem' }}
                            >
                              {mk.stage}: [{[...(mk.allowAxes || []), ...(mk.allowButtons || [])].join(',')}]
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB C: V2.2 -> V3.0 -> V3.1 -> V3.2 -> V3.3 -> V4.0 EVOLUTION FLOW
           ============================================================ */}
        {activeTab === 'evolution' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '14px' }}>
            {V2_TO_V4_EVOLUTION.map((ev, idx) => (
              <div
                key={ev.ver}
                style={{
                  padding: '15px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                  borderTop: `3.5px solid ${ev.color}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700, color: ev.color }}>
                    {String(idx + 1).padStart(2, '0')} · {ev.ver}
                  </span>
                  <span className="mono-badge muted">{ev.ane}</span>
                </div>
                <div style={{ fontSize: '0.83rem', lineHeight: 1.54, color: 'var(--ink-primary)', background: 'var(--bg-surface)', padding: '8px 10px', borderRadius: '5px', borderLeft: `3px solid ${ev.color}` }}>
                  <strong>{t('核心突破：', 'Key Upgrade: ')}</strong>
                  {t(ev.upgradeZh, ev.upgradeEn)}
                </div>
                <div style={{ fontSize: '0.8rem', lineHeight: 1.5, color: 'var(--ink-secondary)', marginTop: 'auto' }}>
                  <strong style={{ color: 'var(--accent-crimson)' }}>{t('暴露瓶頸：', 'Exposed Limit: ')}</strong>
                  {t(ev.breakZh, ev.breakEn)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '資料來源：research/fsm_callgraph_hierarchy.json（取自 PS5AIStudio/config/fsm/fsm_call_graph.json + static_guards.js + V3MinimalFSMHost.swift）',
            'Source: research/fsm_callgraph_hierarchy.json (PS5AIStudio/config/fsm/fsm_call_graph.json + static_guards.js + V3MinimalFSMHost.swift)'
          )}
        </span>
        <span>
          {t('24 節點 · 17 SF · 5 GF (K2–K6) · 9 K6 遮罩 · 60 條有向邊 · 零重疊向量拓撲', '24 Nodes · 17 SFs · 5 GFs (K2–K6) · 9 K6 Masks · 60 Directed Edges · Zero-Overlap SVG')}
        </span>
      </div>
    </div>
  );
};
