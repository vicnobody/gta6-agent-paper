import React, { useEffect, useState } from 'react';
import { Compass, GitBranch, ShieldCheck, AlertOctagon, Eye, Play, Pause, Activity } from 'lucide-react';
import { useApp } from '../utils/i18n';

type ScenarioId = 'highway' | 'night' | 'harbor' | 'roof';
type HorizonStep = 1 | 5 | 10;

interface ScenarioSpec {
  id: ScenarioId;
  nameZh: string;
  nameEn: string;
  speedKmh: number;
  summaryZh: string;
  summaryEn: string;
  // Risk values at +1, +5, +10 with and without flow-warp
  riskNoFlow: Record<HorizonStep, number>;
  riskWithFlow: Record<HorizonStep, number>;
  confidence: Record<HorizonStep, number>;
  // Visual parameters
  bgTop: string;
  bgBottom: string;
  hazardLabelZh: string;
  hazardLabelEn: string;
  flowVectorAngle: number; // degrees
  flowStrength: number; // 0..1
  outcomeExplainZh: (h: HorizonStep, flow: boolean, gate: boolean) => { safe: boolean; action: string; detail: string };
  outcomeExplainEn: (h: HorizonStep, flow: boolean, gate: boolean) => { safe: boolean; action: string; detail: string };
}

const SCENARIOS: ScenarioSpec[] = [
  {
    id: 'highway',
    nameZh: '高速迫近超車 (Near-Miss)',
    nameEn: 'Highway Near-Miss',
    speedKmh: 128,
    summaryZh: '前方慢車快速逼近：單幀 +1 預測尚未察覺碰撞風險，必須靠 +5/+10 多步前瞻與光流膨脹 (Looming) 提早變道。',
    summaryEn: 'Slow lead vehicle closing fast: +1 lookahead looks deceptively clear; +5/+10 horizon + optical-flow looming triggers timely lane change.',
    riskNoFlow: { 1: 0.19, 5: 0.56, 10: 0.78 },
    riskWithFlow: { 1: 0.34, 5: 0.81, 10: 0.94 },
    confidence: { 1: 0.88, 5: 0.84, 10: 0.79 },
    bgTop: '#162033',
    bgBottom: '#1f2937',
    hazardLabelZh: '慢速貨車 (Δv = -58 km/h)',
    hazardLabelEn: 'Slow Truck (Δv = -58 km/h)',
    flowVectorAngle: 0,
    flowStrength: 0.95,
    outcomeExplainZh: (h, flow, gate) => {
      if (!gate) {
        return {
          safe: false,
          action: '未啟用風險閘門 → 追撞風險極高',
          detail: '缺乏 PhysRisk / Confidence Gate 煞車與變道介入，策略頭延遲反應導致高速擦撞。',
        };
      }
      if (h === 1) {
        return {
          safe: false,
          action: '+1 步視野過短 (50ms) → 反應過晚',
          detail: '僅看下一幀時距離仍看似足夠，等到 PhysRisk 越過閾值已超過物理轉向極限。',
        };
      }
      if (h === 5 && !flow) {
        return {
          safe: false,
          action: '無光流速度線索 → 嚴重低估逼近速率',
          detail: '純靜態特徵較難區分「同速跟車」與「靜止障礙」，Flow-Warp 關閉導致煞車過輕。',
        };
      }
      return {
        safe: true,
        action: '安全閃避 · 預判變道 + 收油門',
        detail: '多步潛在預測 (+5/+10) 結合光流膨脹向量提前 400ms 觸發平滑左切，乾淨避開慢車。',
      };
    },
    outcomeExplainEn: (h, flow, gate) => {
      if (!gate) {
        return {
          safe: false,
          action: 'No Risk Gate -> High-Speed Rear Collision',
          detail: 'Without PhysRisk/Confidence Gate override, raw policy reacts too late to the closing gap.',
        };
      }
      if (h === 1) {
        return {
          safe: false,
          action: '+1 Horizon Too Short (50ms) -> Too Late',
          detail: 'Single-step prediction sees clearance right now and misses the looming impact window.',
        };
      }
      if (h === 5 && !flow) {
        return {
          safe: false,
          action: 'No Optical Flow -> Underestimates Closing Speed',
          detail: 'Static appearance struggles to separate matching-speed traffic from a stopped vehicle.',
        };
      }
      return {
        safe: true,
        action: 'SAFE EVASION · Preemptive Lane Change',
        detail: 'Multi-horizon latent rollout (+5/+10) + optical flow looming triggers smooth overtake 400ms early.',
      };
    },
  },
  {
    id: 'night',
    nameZh: '夜間十字路口橫穿',
    nameEn: 'Night Intersection',
    speedKmh: 76,
    summaryZh: '暗光與車燈眩光讓單幀視覺信心驟降；Confidence Gate 偵測高不確定度並結合橫向光流向量觸發預防性減速。',
    summaryEn: 'Low contrast and headlight glare depress visual confidence; Confidence Gate + lateral optical flow triggers preemptive braking.',
    riskNoFlow: { 1: 0.22, 5: 0.44, 10: 0.61 },
    riskWithFlow: { 1: 0.38, 5: 0.74, 10: 0.89 },
    confidence: { 1: 0.48, 5: 0.43, 10: 0.39 },
    bgTop: '#0a0f1c',
    bgBottom: '#131926',
    hazardLabelZh: '側向來車 (暗光低對比)',
    hazardLabelEn: 'Cross Traffic (Low Contrast)',
    flowVectorAngle: -32,
    flowStrength: 0.78,
    outcomeExplainZh: (h, flow, gate) => {
      if (!gate) {
        return {
          safe: false,
          action: '無視低信心度 → 盲衝路口攔腰撞擊',
          detail: '模型在夜間不確定度高 (Conf < 0.50) 時仍盲目輸出滿油門。',
        };
      }
      if (!flow) {
        return {
          safe: h === 10,
          action: h === 10 ? '低信心保守降速（勉強煞停）' : '漏看側向移動物體 → 擦撞',
          detail: '關閉光流時夜間側向車體幾乎融入背景；開啟 Flow-Warp 可直接捕捉橫向位移向量。',
        };
      }
      return {
        safe: true,
        action: 'Confidence Gate 降速讓行 · 安全通過',
        detail: '低信心度自動收緊速度上限，加上橫向 Flow-Warp 偵測到路口來車，平順煞停讓行。',
      };
    },
    outcomeExplainEn: (h, flow, gate) => {
      if (!gate) {
        return {
          safe: false,
          action: 'Unchecked Low Confidence -> T-Bone Crash',
          detail: 'Policy holds full throttle despite calibrated confidence dropping below 0.50 in night glare.',
        };
      }
      if (!flow) {
        return {
          safe: h === 10,
          action: h === 10 ? 'Conservative Slowdown (Barely Stops)' : 'Misses Lateral Car -> Impact',
          detail: 'Without optical flow, dark side profiles blend into night asphalt until impact.',
        };
      }
      return {
        safe: true,
        action: 'CONFIDENCE GATE YIELD · Clean Stop',
        detail: 'Low calibrated confidence caps speed while lateral Flow-Warp reveals crossing traffic early.',
      };
    },
  },
  {
    id: 'harbor',
    nameZh: '港口水域邊緣陷阱',
    nameEn: 'Harbor / Water Edge',
    speedKmh: 62,
    summaryZh: 'Stage 3/4 真實痛點：碼頭盡頭沒有顯眼護欄，深色水面容易被誤認成柏油路；需靠 +10 前瞻與 11D PhysRisk 擋下衝海失敗！',
    summaryEn: 'Real Stage 3/4 failure mode: unguarded pier edge resembles dark asphalt; requires +10 horizon + 11D PhysRisk to prevent water plunge.',
    riskNoFlow: { 1: 0.14, 5: 0.42, 10: 0.84 },
    riskWithFlow: { 1: 0.21, 5: 0.62, 10: 0.93 },
    confidence: { 1: 0.72, 5: 0.61, 10: 0.52 },
    bgTop: '#0d2238',
    bgBottom: '#172a3a',
    hazardLabelZh: '無護欄碼頭水域邊界 (不可逆失敗)',
    hazardLabelEn: 'Unguarded Pier Water Drop (Irreversible)',
    flowVectorAngle: 12,
    flowStrength: 0.52,
    outcomeExplainZh: (h, _flow, gate) => {
      if (!gate || h < 10) {
        return {
          safe: false,
          action: '衝入港口水域 → 車輛報廢 / 回合強制終止',
          detail: '僅看 +1/+5 仍以為前方是平坦深色路面，直到車頭懸空才無法挽回（12Hr Sprint 關鍵修復項目）。',
        };
      }
      return {
        safe: true,
        action: '11D PhysRisk 緊急煞停 + 觸發 UNSTUCK 倒車掉頭',
        detail: '+10 遠距預測辨識出地面幾何斷裂與水體風險，立即截斷油門並交給 FSM 執行脫困迴轉。',
      };
    },
    outcomeExplainEn: (h, _flow, gate) => {
      if (!gate || h < 10) {
        return {
          safe: false,
          action: 'WATER PLUNGE -> Vehicle Lost / Episode Over',
          detail: '+1/+5 rollouts mistake dark water for asphalt until front wheels leave the dock (key 12Hr Sprint bugfix).',
        };
      }
      return {
        safe: true,
        action: '11D PHYSRISK EMERGENCY BRAKE + FSM BAILOUT',
        detail: '+10 rollout flags terminal dropoff risk, cuts throttle, and hands off to UNSTUCK_BAILOUT reverse turn.',
      };
    },
  },
  {
    id: 'roof',
    nameZh: '日照車頂接近與開鎖 (Lockpick)',
    nameEn: 'Sunlit Roof Lockpick',
    speedKmh: 8,
    summaryZh: '低速接近目標車輛：光流確認自車靜止、風險低於安全閥，系統安全把控制權由連續駕駛交接給 Skill FSM 執行開鎖/點火 QTE！',
    summaryEn: 'Slow target approach: near-zero optical flow & green PhysRisk confirm safe halt, handing authority cleanly to Skill FSM lockpick QTE.',
    riskNoFlow: { 1: 0.08, 5: 0.11, 10: 0.14 },
    riskWithFlow: { 1: 0.06, 5: 0.09, 10: 0.12 },
    confidence: { 1: 0.94, 5: 0.93, 10: 0.91 },
    bgTop: '#1e3a5f',
    bgBottom: '#334155',
    hazardLabelZh: '目標可互動載具 (靜止)',
    hazardLabelEn: 'Target Interactable Vehicle (Static)',
    flowVectorAngle: 0,
    flowStrength: 0.12,
    outcomeExplainZh: (_h, flow, gate) => {
      if (!gate) {
        return {
          safe: false,
          action: '未啟用交接閘門 → 持續微調油門無法觸發開鎖',
          detail: '純端對端策略很難精準切換到離散互動時機。',
        };
      }
      return {
        safe: true,
        action: flow
          ? '確認靜止 (Flow≈0) → 交接 Skill FSM 執行開鎖/搶車 QTE'
          : '安全低風險 → 交接 Skill FSM (建議開啟光流防滑動誤觸)',
        detail: '神經網路專注判斷「是否安全停妥與對齊」，離散按鍵節奏交給 GF K6 遮罩保護的 FSM！',
      };
    },
    outcomeExplainEn: (_h, flow, gate) => {
      if (!gate) {
        return {
          safe: false,
          action: 'No Handoff Gate -> Creep Throttle Ruins QTE',
          detail: 'Pure continuous policy keeps micro-creeping instead of cleanly committing to discrete interact.',
        };
      }
      return {
        safe: true,
        action: flow
          ? 'STATIC CONFIRMED (Flow≈0) -> Skill FSM Lockpick Handoff'
          : 'LOW RISK -> Skill FSM Handoff (Flow adds zero-drift check)',
        detail: 'Neural model verifies safe alignment; deterministic Skill FSM with GF K6 mask executes exact QTE timing.',
      };
    },
  },
];

// Tab B: Skill FSM States & GF K6 Action Mask
type FsmStateId = 'MAIN_LOOP' | 'SEARCH_APPROACH' | 'CARJACK_QTE' | 'CORRIDOR_DRIVE' | 'UNSTUCK_BAILOUT';

interface FsmStateSpec {
  id: FsmStateId;
  x: number;
  y: number;
  w: number;
  h: number;
  titleZh: string;
  titleEn: string;
  roleZh: string;
  roleEn: string;
  triggerZh: string;
  triggerEn: string;
  nextStates: FsmStateId[];
  // GF K6 Action Mask: [LX Steer, R2 Gas, L2 Brake, Triangle Interact, X/O QTE Tap, R3/Camera]
  k6Mask: [boolean, boolean, boolean, boolean, boolean, boolean];
  color: string;
}

const K6_CHANNELS = [
  { id: 'LX', zh: 'LX 轉向', en: 'LX Steer' },
  { id: 'R2', zh: 'R2 油門', en: 'R2 Gas' },
  { id: 'L2', zh: 'L2 煞車/倒車', en: 'L2 Brake/Rev' },
  { id: 'TRI', zh: '△ 上車/搶車', en: '△ Enter/Steal' },
  { id: 'QTE', zh: '✕/○ 開鎖QTE', en: '✕/○ QTE Tap' },
  { id: 'CAM', zh: 'R3 視角校正', en: 'R3 Camera' },
];

const FSM_STATES: FsmStateSpec[] = [
  {
    id: 'MAIN_LOOP',
    x: 340,
    y: 18,
    w: 196,
    h: 58,
    titleZh: 'MAIN_LOOP 仲裁器',
    titleEn: 'MAIN_LOOP Arbiter',
    roleZh: '30Hz 主控調度迴圈：讀取 World Model 狀態、egoSpeed 護盾與畫面 HUD 線索，決定目前由哪個子技能掌控手把。',
    roleEn: '30Hz master scheduler fusing World Model outputs, egoSpeed shields, and HUD cues to select the active sub-skill.',
    triggerZh: '偵測徒步 → SEARCH_APPROACH；已在車內且通道暢通 → CORRIDOR_DRIVE；卡死逾時 → UNSTUCK。',
    triggerEn: 'On-foot -> SEARCH_APPROACH; inside vehicle & clear -> CORRIDOR_DRIVE; stuck timer -> UNSTUCK.',
    nextStates: ['SEARCH_APPROACH', 'CORRIDOR_DRIVE', 'UNSTUCK_BAILOUT'],
    k6Mask: [false, false, false, false, false, true],
    color: '#1e40af',
  },
  {
    id: 'SEARCH_APPROACH',
    x: 42,
    y: 122,
    w: 204,
    h: 64,
    titleZh: 'SEARCH_APPROACH',
    titleEn: 'SEARCH_APPROACH',
    roleZh: '徒步尋車與接近目標載具：利用 CLIP 意圖與視覺偵測靠近車門，鎖定油門/煞車避免誤觸。',
    roleEn: 'On-foot vehicle search and door approach using visual/CLIP cues while masking out vehicle-only throttle.',
    triggerZh: '距離車門進入互動區且出現互動提示 → 切換至 CARJACK_QTE。',
    triggerEn: 'Door proximity & interact prompt detected -> transition to CARJACK_QTE.',
    nextStates: ['CARJACK_QTE', 'UNSTUCK_BAILOUT'],
    k6Mask: [true, false, false, true, false, true],
    color: '#6d28d9',
  },
  {
    id: 'CARJACK_QTE',
    x: 42,
    y: 234,
    w: 204,
    h: 66,
    titleZh: 'CARJACK / LOCKPICK QTE',
    titleEn: 'CARJACK / LOCKPICK QTE',
    roleZh: '高精準離散微技能：執行搶車拉門、開鎖 (Lockpick) 與接線發動 (Hotwire) 節奏判定，封鎖誤踩煞車或亂轉視角。',
    roleEn: 'Deterministic discrete micro-skill executing carjack, lockpick, and hotwire QTE timing while masking steering/brake noise.',
    triggerZh: '成功發動引擎且進入駕駛座視角 → 交接給 CORRIDOR_DRIVE。',
    triggerEn: 'Engine ignition & driver camera verified -> hand off to CORRIDOR_DRIVE.',
    nextStates: ['CORRIDOR_DRIVE', 'SEARCH_APPROACH'],
    k6Mask: [false, false, false, true, true, false],
    color: '#b45309',
  },
  {
    id: 'CORRIDOR_DRIVE',
    x: 620,
    y: 122,
    w: 218,
    h: 64,
    titleZh: 'CORRIDOR_DRIVING',
    titleEn: 'CORRIDOR_DRIVING',
    roleZh: '神經世界模型主導連續駕駛！結合 +1/+5/+10 預測、Flow-Warp 與 11D PhysRisk 護盾；GF K6 嚴格鎖死 △ 鍵防止高速誤跳車！',
    roleEn: 'Neural World Model drives continuously with +1/+5/+10 & PhysRisk shields; GF K6 strictly masks △ button to prevent high-speed accidental bailout!',
    triggerZh: '若 egoSpeed≈0 持續 >2.5s 或護欄/水邊阻擋 → 轉入 UNSTUCK_BAILOUT。',
    triggerEn: 'If egoSpeed≈0 for >2.5s or railing/water trap flagged -> escalate to UNSTUCK_BAILOUT.',
    nextStates: ['UNSTUCK_BAILOUT', 'MAIN_LOOP'],
    k6Mask: [true, true, true, false, false, true],
    color: '#047857',
  },
  {
    id: 'UNSTUCK_BAILOUT',
    x: 620,
    y: 234,
    w: 218,
    h: 66,
    titleZh: 'UNSTUCK / BAILOUT',
    titleEn: 'UNSTUCK / BAILOUT',
    roleZh: '卡死脫困與危險撤離狀態：執行確定性「反打方向盤＋倒車 1.4s」跳脫護欄陷阱，若車輛翻覆或卡死則觸發棄車重尋。',
    roleEn: 'Deterministic recovery executing counter-steer + 1.4s reverse to escape railing traps, or vehicle bailout if flipped/trapped.',
    triggerZh: '光流與速度恢復正常 → 回到 CORRIDOR_DRIVE；若棄車 → 回到 SEARCH_APPROACH。',
    triggerEn: 'Clearance & flow restored -> CORRIDOR_DRIVE; if bailed out -> SEARCH_APPROACH.',
    nextStates: ['CORRIDOR_DRIVE', 'SEARCH_APPROACH'],
    k6Mask: [true, true, true, true, false, false],
    color: '#be123c',
  },
];

const WALKTHROUGH_SEQ: FsmStateId[] = [
  'MAIN_LOOP',
  'SEARCH_APPROACH',
  'CARJACK_QTE',
  'CORRIDOR_DRIVE',
  'UNSTUCK_BAILOUT',
  'CORRIDOR_DRIVE',
];

export const ControlSandbox: React.FC = () => {
  const { t } = useApp();
  const [activeTab, setActiveTab] = useState<'horizon' | 'fsm'>('horizon');

  // Tab A state
  const [scenarioId, setScenarioId] = useState<ScenarioId>('highway');
  const [horizon, setHorizon] = useState<HorizonStep>(10);
  const [flowOn, setFlowOn] = useState<boolean>(true);
  const [gateOn, setGateOn] = useState<boolean>(true);

  // Tab B state
  const [activeState, setActiveState] = useState<FsmStateId>('CORRIDOR_DRIVE');
  const [autoWalk, setAutoWalk] = useState<boolean>(false);
  const [walkIdx, setWalkIdx] = useState<number>(0);

  useEffect(() => {
    if (!autoWalk) return;
    const timer = window.setInterval(() => {
      setWalkIdx((prev) => {
        const next = (prev + 1) % WALKTHROUGH_SEQ.length;
        setActiveState(WALKTHROUGH_SEQ[next]);
        return next;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [autoWalk]);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const risk = flowOn ? scenario.riskWithFlow[horizon] : scenario.riskNoFlow[horizon];
  const conf = scenario.confidence[horizon];
  const verdictZh = scenario.outcomeExplainZh(horizon, flowOn, gateOn);
  const verdictEn = scenario.outcomeExplainEn(horizon, flowOn, gateOn);
  const verdictSafe = verdictEn.safe;

  const fsmSpec = FSM_STATES.find((s) => s.id === activeState) ?? FSM_STATES[0];

  // Predicted ghost car offsets along road perspective for SVG
  const ghostScale = horizon === 1 ? 0.86 : horizon === 5 ? 0.68 : 0.52;
  const ghostY = horizon === 1 ? 196 : horizon === 5 ? 148 : 108;
  const evadeX = verdictSafe && scenarioId === 'highway' ? 215 : 285;

  return (
    <div className="widget-frame" id="widget-stage3-sandbox">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Compass size={13} />
            <span>{t('互動實驗 3 · STAGE 3 多步前瞻控制沙盒 × SKILL FSM 狀態機', 'INTERACTIVE LAB 3 · STAGE 3 CONTROL SANDBOX & SKILL FSM')}</span>
          </div>
          <h3 className="widget-title">
            {t('多步預測 (+1/+5/+10)、光流 Flow-Warp、風險閘門與 GF K6 狀態機協作', 'Multi-Horizon (+1/+5/+10), Flow-Warp, PhysRisk Gate & Skill FSM Arbitration')}
          </h3>
          <p className="widget-subtitle">
            {t(
              '在兩個分頁間切換：實驗不同路況下的前瞻與安全護盾開關，或互動瀏覽分層 Skill FSM 與動作遮罩 (GF K6)。',
              'Switch tabs to scrub predictive horizons & safety shields across real GTA scenarios, or inspect the Skill FSM call graph and GF K6 action masks.'
            )}
          </p>
        </div>

        <div className="pill-tabs">
          <button
            type="button"
            className={`pill-tab ${activeTab === 'horizon' ? 'active' : ''}`}
            onClick={() => setActiveTab('horizon')}
          >
            <Eye size={14} />
            {t('A · 多步預測與光流護盾', 'A · Horizon & Flow-Warp')}
          </button>
          <button
            type="button"
            className={`pill-tab ${activeTab === 'fsm' ? 'active' : ''}`}
            onClick={() => setActiveTab('fsm')}
          >
            <GitBranch size={14} />
            {t('B · Skill FSM 與 GF K6 遮罩', 'B · Skill FSM & K6 Mask')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {activeTab === 'horizon' ? (
          <div>
            {/* Scenario Pills & Toggles */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
              <div className="pill-tabs">
                {SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    className={`pill-tab ${scenarioId === sc.id ? 'active' : ''}`}
                    onClick={() => setScenarioId(sc.id)}
                  >
                    {t(sc.nameZh, sc.nameEn)}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  className={`toggle-chip ${flowOn ? 'on-primary' : ''}`}
                  onClick={() => setFlowOn((v) => !v)}
                >
                  <Activity size={14} />
                  {t(`光流 Flow-Warp: ${flowOn ? 'ON' : 'OFF'}`, `Flow-Warp: ${flowOn ? 'ON' : 'OFF'}`)}
                </button>
                <button
                  type="button"
                  className={`toggle-chip ${gateOn ? 'on-emerald' : 'on-crimson'}`}
                  onClick={() => setGateOn((v) => !v)}
                >
                  <ShieldCheck size={14} />
                  {t(`風險/信心閘門: ${gateOn ? 'ON' : 'OFF'}`, `PhysRisk Gate: ${gateOn ? 'ON' : 'OFF'}`)}
                </button>
              </div>
            </div>

            {/* Main 2-column viewport + telemetry panel */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
              {/* Perspective Ego + Predictive Rollout SVG */}
              <div
                style={{
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  border: '1px solid var(--border-medium)',
                  background: '#0c111d',
                }}
              >
                <svg viewBox="0 0 560 286" style={{ width: '100%', height: 'auto', display: 'block' }}>
                  <defs>
                    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={scenario.bgTop} />
                      <stop offset="100%" stopColor={scenario.bgBottom} />
                    </linearGradient>
                    <marker id="flowArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                    </marker>
                  </defs>

                  {/* Sky / Horizon */}
                  <rect width="560" height="92" fill="url(#skyGrad)" />
                  {/* Ground / Asphalt or Harbor Water */}
                  <rect y="92" width="560" height="194" fill={scenarioId === 'harbor' ? '#0c2742' : '#181f2c'} />

                  {/* Perspective Road Polygon */}
                  {scenarioId === 'harbor' ? (
                    <>
                      {/* Pier deck ends at y=132, water beyond! */}
                      <polygon points="150,286 410,286 356,132 204,132" fill="#2c3340" stroke="#475569" strokeWidth="1.5" />
                      <line x1="204" y1="132" x2="356" y2="132" stroke="#f59e0b" strokeWidth="3" strokeDasharray="8 6" />
                      <text x="280" y="114" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        ≈≈ {t('開放水域邊界 (HARBOR DROP)', 'OPEN HARBOR WATER DROP')} ≈≈
                      </text>
                    </>
                  ) : (
                    <>
                      <polygon points="75,286 485,286 346,92 214,92" fill="#242b38" />
                      {/* Center lane divider */}
                      <line x1="280" y1="286" x2="280" y2="92" stroke="#eab308" strokeWidth="2" strokeDasharray="12 12" opacity="0.7" />
                      {/* Left & Right road edges */}
                      <line x1="75" y1="286" x2="214" y2="92" stroke="#94a3b8" strokeWidth="2" opacity="0.55" />
                      <line x1="485" y1="286" x2="346" y2="92" stroke="#94a3b8" strokeWidth="2" opacity="0.55" />
                    </>
                  )}

                  {/* Scenario Hazard Visual */}
                  {scenarioId === 'highway' && (
                    <g transform="translate(274, 114)">
                      <rect x="0" y="0" width="54" height="34" rx="5" fill="#dc2626" stroke="#fecaca" strokeWidth="1.4" />
                      <rect x="8" y="6" width="38" height="12" rx="2" fill="#450a0a" />
                      <circle cx="9" cy="28" r="3" fill="#fde047" />
                      <circle cx="45" cy="28" r="3" fill="#fde047" />
                    </g>
                  )}
                  {scenarioId === 'night' && (
                    <g transform="translate(230, 126)">
                      <rect x="0" y="0" width="76" height="26" rx="5" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
                      <polygon points="76,4 148,-10 148,36 76,22" fill="rgba(253,224,71,0.18)" />
                      <circle cx="74" cy="13" r="4" fill="#fef08a" />
                    </g>
                  )}
                  {scenarioId === 'roof' && (
                    <g transform="translate(245, 118)">
                      <rect x="0" y="0" width="70" height="36" rx="7" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.4" />
                      <rect x="12" y="6" width="46" height="14" rx="3" fill="#0369a1" />
                      <text x="35" y="50" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        [△ LOCKPICK TARGET]
                      </text>
                    </g>
                  )}

                  {/* Multi-Horizon Predicted Trajectory Arc (+1 -> +5 -> +10) */}
                  <path
                    d={`M 285 256 Q 285 ${(256 + ghostY) / 2}, ${evadeX} ${ghostY}`}
                    fill="none"
                    stroke={verdictSafe ? '#34d399' : '#fb7185'}
                    strokeWidth="3.5"
                    strokeDasharray="6 5"
                  />

                  {/* Predicted Ghost Footprint at selected Horizon */}
                  <g transform={`translate(${evadeX}, ${ghostY}) scale(${ghostScale})`}>
                    <rect
                      x="-34"
                      y="-18"
                      width="68"
                      height="36"
                      rx="6"
                      fill={verdictSafe ? 'rgba(52,211,153,0.22)' : 'rgba(251,113,133,0.28)'}
                      stroke={verdictSafe ? '#34d399' : '#fb7185'}
                      strokeWidth="2.2"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="12"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      +{horizon} ({horizon * 50}ms)
                    </text>
                  </g>

                  {/* Optical Flow Vector Field Overlay */}
                  {flowOn && (
                    <g opacity="0.88">
                      {[
                        { x: 160, y: 230, dx: -36, dy: 24 },
                        { x: 400, y: 230, dx: 36, dy: 24 },
                        { x: 215, y: 170, dx: -22, dy: 18 },
                        { x: 345, y: 170, dx: 22, dy: 18 },
                        {
                          x: 295,
                          y: 136,
                          dx: scenarioId === 'night' ? 42 : 0,
                          dy: Math.round(36 * scenario.flowStrength),
                        },
                      ].map((v, i) => (
                        <line
                          key={i}
                          x1={v.x}
                          y1={v.y}
                          x2={v.x + v.dx * scenario.flowStrength}
                          y2={v.y + v.dy * scenario.flowStrength}
                          stroke="#38bdf8"
                          strokeWidth="2.2"
                          markerEnd="url(#flowArrow)"
                        />
                      ))}
                    </g>
                  )}

                  {/* Ego Car Hood at Bottom */}
                  <g transform="translate(244, 240)">
                    <rect width="82" height="36" rx="8" fill="#1e40af" stroke="#93c5fd" strokeWidth="1.6" />
                    <text x="41" y="22" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                      EGO {scenario.speedKmh}km/h
                    </text>
                  </g>

                  {/* Top HUD overlay */}
                  <rect x="12" y="10" width="232" height="24" rx="5" fill="rgba(10,14,22,0.78)" stroke="rgba(255,255,255,0.14)" />
                  <text x="20" y="26" fill="#e2e8f0" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                    {t(scenario.hazardLabelZh, scenario.hazardLabelEn)}
                  </text>
                </svg>
              </div>

              {/* Right Telemetry & Horizon Control Panel */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.58, color: 'var(--ink-secondary)' }}>
                  {t(scenario.summaryZh, scenario.summaryEn)}
                </p>

                {/* Horizon Selector */}
                <div
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 'var(--radius-md)',
                    padding: '12px 14px',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 8 }}>
                    {t('切換預測視野 (MULTI-HORIZON ROLLOUT)', 'SELECT PREDICTIVE HORIZON')}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {([1, 5, 10] as HorizonStep[]).map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setHorizon(h)}
                        style={{
                          padding: '9px 6px',
                          borderRadius: 'var(--radius-sm)',
                          border: `1.5px solid ${horizon === h ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                          background: horizon === h ? 'var(--accent-primary-soft)' : 'var(--bg-surface)',
                          color: horizon === h ? 'var(--accent-primary)' : 'var(--ink-primary)',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                        }}
                      >
                        +{h} {t('步', 'step')}
                        <div style={{ fontSize: '0.68rem', fontWeight: 500, opacity: 0.8 }}>
                          +{h * 50} ms
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Telemetry Gauges */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>
                      {t('11D PhysRisk 風險值', '11D PhysRisk Score')}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '1.35rem',
                        fontWeight: 700,
                        color: risk > 0.65 ? 'var(--accent-crimson)' : risk > 0.35 ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                        margin: '4px 0',
                      }}
                    >
                      {(risk * 100).toFixed(0)}%
                    </div>
                    <div style={{ height: 6, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${risk * 100}%`,
                          height: '100%',
                          background: risk > 0.65 ? 'var(--accent-crimson)' : risk > 0.35 ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                          transition: 'width 0.2s ease',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>
                      {t('校準輸出信心度', 'Calibrated Confidence')}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '1.35rem',
                        fontWeight: 700,
                        color: conf < 0.55 ? 'var(--accent-amber)' : 'var(--accent-primary)',
                        margin: '4px 0',
                      }}
                    >
                      {(conf * 100).toFixed(0)}%
                    </div>
                    <div style={{ height: 6, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${conf * 100}%`,
                          height: '100%',
                          background: conf < 0.55 ? 'var(--accent-amber)' : 'var(--accent-primary)',
                          transition: 'width 0.2s ease',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Outcome Verdict Box */}
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    background: verdictSafe ? 'var(--accent-emerald-soft)' : 'var(--accent-crimson-soft)',
                    border: `1px solid ${verdictSafe ? 'var(--accent-emerald-border)' : 'var(--accent-crimson-border)'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.92rem', color: verdictSafe ? 'var(--accent-emerald)' : 'var(--accent-crimson)', marginBottom: 4 }}>
                    {verdictSafe ? <ShieldCheck size={17} /> : <AlertOctagon size={17} />}
                    <span>{t(verdictZh.action, verdictEn.action)}</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', lineHeight: 1.54, color: 'var(--ink-primary)' }}>
                    {t(verdictZh.detail, verdictEn.detail)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB B: Hierarchical Skill FSM + GF K6 Action Mask */
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                {t(
                  '點擊任一狀態節點查看觸發條件與 GF K6 手把通道遮罩；或啟動自動巡禮觀察完整閉環切換。',
                  'Click any state node to inspect transition triggers & GF K6 gamepad masks, or run the live loop walkthrough.'
                )}
              </div>
              <button
                type="button"
                className={`pill-tab ${autoWalk ? 'active' : ''}`}
                onClick={() => setAutoWalk((w) => !w)}
              >
                {autoWalk ? <Pause size={14} /> : <Play size={14} />}
                {autoWalk ? t('停止狀態巡禮', 'Stop Walkthrough') : t('播放狀態機轉換示範', 'Animate FSM Loop')}
              </button>
            </div>

            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)', background: 'var(--bg-elevated)', padding: '12px', overflowX: 'auto' }}>
              <svg viewBox="0 0 880 322" style={{ width: '100%', minWidth: '660px', height: 'auto', display: 'block' }}>
                <defs>
                  <marker id="fsmArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--ink-muted)" />
                  </marker>
                  <marker id="fsmArrActive" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-primary)" />
                  </marker>
                </defs>

                {/* Directed Transition Edges */}
                {/* MAIN_LOOP -> SEARCH_APPROACH */}
                <path d="M 340 52 C 250 52, 160 72, 144 118" fill="none" stroke={activeState === 'MAIN_LOOP' ? 'var(--accent-primary)' : 'var(--border-strong)'} strokeWidth={activeState === 'MAIN_LOOP' ? 2.4 : 1.6} markerEnd={activeState === 'MAIN_LOOP' ? 'url(#fsmArrActive)' : 'url(#fsmArr)'} />
                {/* MAIN_LOOP -> CORRIDOR_DRIVE */}
                <path d="M 536 52 C 625 52, 710 72, 726 118" fill="none" stroke={activeState === 'MAIN_LOOP' ? 'var(--accent-primary)' : 'var(--border-strong)'} strokeWidth={activeState === 'MAIN_LOOP' ? 2.4 : 1.6} markerEnd={activeState === 'MAIN_LOOP' ? 'url(#fsmArrActive)' : 'url(#fsmArr)'} />
                {/* SEARCH_APPROACH -> CARJACK_QTE */}
                <path d="M 144 186 L 144 230" fill="none" stroke={activeState === 'SEARCH_APPROACH' ? 'var(--accent-primary)' : 'var(--border-strong)'} strokeWidth={activeState === 'SEARCH_APPROACH' ? 2.4 : 1.6} markerEnd={activeState === 'SEARCH_APPROACH' ? 'url(#fsmArrActive)' : 'url(#fsmArr)'} />
                {/* CARJACK_QTE -> CORRIDOR_DRIVE */}
                <path d="M 246 260 C 420 260, 460 156, 616 156" fill="none" stroke={activeState === 'CARJACK_QTE' ? 'var(--accent-primary)' : 'var(--border-strong)'} strokeWidth={activeState === 'CARJACK_QTE' ? 2.6 : 1.6} markerEnd={activeState === 'CARJACK_QTE' ? 'url(#fsmArrActive)' : 'url(#fsmArr)'} />
                {/* CORRIDOR_DRIVE <-> UNSTUCK_BAILOUT */}
                <path d="M 700 186 L 700 230" fill="none" stroke={activeState === 'CORRIDOR_DRIVE' ? 'var(--accent-crimson)' : 'var(--border-strong)'} strokeWidth={activeState === 'CORRIDOR_DRIVE' ? 2.4 : 1.6} markerEnd="url(#fsmArr)" />
                <path d="M 758 234 L 758 190" fill="none" stroke={activeState === 'UNSTUCK_BAILOUT' ? 'var(--accent-emerald)' : 'var(--border-strong)'} strokeWidth={activeState === 'UNSTUCK_BAILOUT' ? 2.4 : 1.6} markerEnd="url(#fsmArr)" />
                {/* UNSTUCK_BAILOUT -> SEARCH_APPROACH (Bailout) */}
                <path d="M 620 282 C 470 306, 320 296, 250 182" fill="none" stroke={activeState === 'UNSTUCK_BAILOUT' ? 'var(--accent-amber)' : 'var(--border-medium)'} strokeDasharray="5 4" strokeWidth="1.6" markerEnd="url(#fsmArr)" />

                {/* Edge labels */}
                <text x="434" y="198" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  {t('點火成功 → 移交連續駕駛', 'Ignition OK -> Continuous Drive')}
                </text>
                <text x="802" y="213" fill="var(--ink-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {t('脫困回復', 'Cleared')}
                </text>
                <text x="640" y="213" textAnchor="end" fill="var(--ink-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {t('卡死/水邊', 'Stuck/Risk')}
                </text>

                {/* State Nodes */}
                {FSM_STATES.map((st) => {
                  const isAct = st.id === activeState;
                  return (
                    <g key={st.id} onClick={() => { setAutoWalk(false); setActiveState(st.id); }} style={{ cursor: 'pointer' }}>
                      <rect
                        x={st.x}
                        y={st.y}
                        width={st.w}
                        height={st.h}
                        rx={10}
                        fill={isAct ? 'var(--bg-surface)' : 'var(--bg-surface)'}
                        stroke={isAct ? st.color : 'var(--border-medium)'}
                        strokeWidth={isAct ? 3 : 1.4}
                      />
                      <rect x={st.x + 1} y={st.y + 1} width={st.w - 2} height={7} rx={4} fill={st.color} />
                      <text x={st.x + st.w / 2} y={st.y + 29} textAnchor="middle" fill="var(--ink-primary)" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                        {t(st.titleZh, st.titleEn)}
                      </text>
                      <text x={st.x + st.w / 2} y={st.y + 47} textAnchor="middle" fill={isAct ? st.color : 'var(--ink-muted)'} fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
                        {isAct ? t('● 當前執行中', '● ACTIVE STATE') : t('點擊檢視遮罩', 'Click to inspect')}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected FSM Detail + GF K6 Action Mask Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '16px',
                marginTop: '16px',
              }}
            >
              <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--border-hairline)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span className="mono-badge primary">{fsmSpec.id}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>
                    {t('混合神經符號架構', 'Neuro-Symbolic State')}
                  </span>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--ink-primary)' }}>
                  {t(fsmSpec.roleZh, fsmSpec.roleEn)}
                </p>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', background: 'var(--bg-surface)', padding: '9px 11px', borderRadius: '6px', border: '1px solid var(--border-hairline)' }}>
                  <strong>{t('狀態轉移條件：', 'Transition Rule: ')}</strong>
                  {t(fsmSpec.triggerZh, fsmSpec.triggerEn)}
                </div>
              </div>

              <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--border-hairline)' }}>
                <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 10 }}>
                  {t('GF K6 動作通道遮罩 (ACTION MASKING)', 'GF K6 GAMEPAD ACTION MASK')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {K6_CHANNELS.map((ch, idx) => {
                    const allowed = fsmSpec.k6Mask[idx];
                    return (
                      <div
                        key={ch.id}
                        style={{
                          padding: '9px 10px',
                          borderRadius: 'var(--radius-sm)',
                          background: allowed ? 'var(--accent-emerald-soft)' : 'var(--bg-surface)',
                          border: `1px solid ${allowed ? 'var(--accent-emerald-border)' : 'var(--border-hairline)'}`,
                          opacity: allowed ? 1 : 0.62,
                        }}
                      >
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: allowed ? 'var(--accent-emerald)' : 'var(--ink-muted)' }}>
                          {allowed ? 'MASK = 1' : 'MASK = 0'}
                        </div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-primary)', marginTop: 2 }}>
                          {t(ch.zh, ch.en)}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 10, lineHeight: 1.48 }}>
                  {t(
                    '為何有效？把離散高風險按鍵（如高速時按 △ 跳車、開鎖時亂踩油門）由確定性遮罩硬鎖，神經網路只需專精連續視覺運動控制！',
                    'Why it wins: hard-masking catastrophic discrete keys (like pressing △ to bail at 120 km/h) lets the neural model specialize purely in continuous visuomotor control.'
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="widget-footer">
        <span>
          {t('V3.3 實測：5.445 ms 純 ANE · Unseen ep=48 AUC_hard 0.7226 · Skill FSM 24 節點 / 17 SF / 5 GF (K2–K6) / 9 階段 K6 遮罩 / 60 條邊', 'Verified V3.3: 5.445 ms Pure-ANE · ep=48 AUC_hard 0.7226 · Skill FSM 24 nodes / 17 SFs / 5 GFs (K2–K6) / 9 K6 masks / 60 edges')}
        </span>
        <span>
          {t('實際驗證片段見下方 Google Drive 精華影片庫', 'See live verification clips in the Highlight Cinema below')}
        </span>
      </div>
    </div>
  );
};
