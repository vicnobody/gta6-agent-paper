import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, XCircle, Trophy, ShieldAlert, Target, ChevronRight } from 'lucide-react';
import { useApp } from '../utils/i18n';

function resolveAsset(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

type QuizChoice = 'positive' | 'negative' | 'reject';

interface QuizQuestion {
  id: string;
  category: string;
  imagePath: string;
  badgeZh: string;
  badgeEn: string;
  labelValue?: string;
  promptZh: string;
  promptEn: string;
  correct: QuizChoice;
  revealZh: string;
  revealEn: string;
  impactZh?: string;
  impactEn?: string;
}

const DEFAULT_QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'q1_coasting',
    category: 'Risk',
    imagePath: 'media_fallback/annotation_examples/ann_02_risk_pos_coasting_trap.jpg',
    badgeZh: 'Q1 · 放油門滑行撞車 (R2 = 0.00)',
    badgeEn: 'Q1 · Throttle-Off Coasting (R2 = 0.00)',
    labelValue: 'y_risk = 0.88 (Positive)',
    promptZh: '玩家已經鬆開油門（R2=0），但車子仍因慣性快速衝向前方障礙！這張畫面該怎麼標注？',
    promptEn: 'The player released throttle (R2=0), yet the car still hurtles toward a bumper! How should you label it?',
    correct: 'positive',
    revealZh:
      '✅ 正樣本 (y_risk = 0.88)！V3.1 (AUC 0.3611) 與仍含 a_last[6] 之 V3.3 Run 1 (0.292) 偷懶看油門動作，害 53/53 次滑行撞牆全漏報（對照 V3.0 ep=48 為 0.6274）！必須標成高風險正樣本並強制 ∂risk/∂action ≡ 0！',
    revealEn:
      '✅ Positive (y_risk = 0.88)! V3.1 (0.3611) and V3.3 Run 1 (0.292, still holding a_last[6]) cheated on throttle/action, missing 53/53 coasting crashes (V3.0 on ep=48 was 0.6274)! Marking Positive with ∂risk/∂action ≡ 0 lifted AUC_hard to 0.7226.',
  },
  {
    id: 'q2_sunlit_roof',
    category: 'Policy K6',
    imagePath: 'media_fallback/annotation_examples/ann_09_policy_hard_neg_sunlit_roof.jpg',
    badgeZh: 'Q2 · 烈日白車車頂反光',
    badgeEn: 'Q2 · Sunlit White Roof Glare',
    labelValue: 'QTE = 0 (Hard Negative)',
    promptZh: '強日照下白色車頂的反光亮點長得跟開鎖 QTE 圓環極像，但根本不在撬鎖！該怎麼標注？',
    promptEn: 'Bright sunlight on a white car roof mimics the lockpick QTE ring, though no lockpick is active! How should you label it?',
    correct: 'negative',
    revealZh:
      '✅ 困難負樣本 (QTE=0)！沒把這種反光收進負樣本的話，AI 會在路邊對著太陽反光狂轉右搖桿開鎖卡死（Epoch 10 實戰慘案）！',
    revealEn:
      '✅ Hard Negative (QTE=0)! Without mining sunlit roof glare as hard negatives, the agent freezes roadside spinning the right stick at sunlight reflections (real Epoch 10 stall)!',
  },
  {
    id: 'q3_hud_burned',
    category: 'Vision',
    imagePath: 'media_fallback/annotation_examples/ann_11_vision_rejected_hud_burned.jpg',
    badgeZh: 'Q3 · 燒死紅字 COLLISION ALERT',
    badgeEn: 'Q3 · HUD-Burned COLLISION ALERT',
    labelValue: 'PURGED (Rejected)',
    promptZh: '早期錄影幀把紅色「COLLISION ALERT」除錯橫幅與偵測框直接燒進畫面了，該怎麼處理？',
    promptEn: 'An early capture baked red "COLLISION ALERT" debug banners & boxes directly into the pixels. What should you do?',
    correct: 'reject',
    revealZh:
      '✅ 直接剔除 (Rejected)！不剔除的話，神經網路會偷看畫面頂端紅字作弊，而不是學會看前方逼近的車！',
    revealEn:
      '✅ Rejected (Purged)! Keeping HUD-burned frames lets the network cheat by reading the red "COLLISION ALERT" text instead of watching the road ahead!',
  },
  {
    id: 'q4_tbone_cutin',
    category: 'Risk',
    imagePath: 'media_fallback/annotation_examples/ann_01_risk_pos_tbone.jpg',
    badgeZh: 'Q4 · 撞擊前 0.3 秒攔腰切入',
    badgeEn: 'Q4 · 0.3s Pre-Impact T-Bone Cut-In',
    labelValue: 'y_risk = 0.95 (TTC Positive)',
    promptZh: '橫向紅車正切入車道、距離實撞只剩 0.3 秒（光流膨脹 Loom C=+0.11），這幀該怎麼標？',
    promptEn: 'A crossing red car enters your lane 0.3s before impact (optical looming +0.11). How should you label this frame?',
    correct: 'positive',
    revealZh:
      '✅ 正樣本 (y_risk = 0.95)！靠 Steep Sigmoid TTC 往回回推 2 秒標正樣本，讓 V3.3 提前 0.3 秒亮起 38.5% 預警並在撞擊飆至 67.3%–74.0%！',
    revealEn:
      '✅ Positive (y_risk = 0.95)! Steep Sigmoid TTC backward labeling teaches V3.3 to warn 0.3s early (38.5%) and lock 67.3%–74.0% on impact!',
  },
  {
    id: 'q5_night_traffic',
    category: 'Risk',
    imagePath: 'media_fallback/annotation_examples/ann_04_risk_hard_neg_night_glare.jpg',
    badgeZh: 'Q5 · 夜間強頭燈與安全交叉車流',
    badgeEn: 'Q5 · Night Glare & Safe Cross-Traffic',
    labelValue: 'y_risk <= 0.05 (Hard Neg)',
    promptZh: '夜間畫面充滿刺眼車燈與黑影，但實際保持安全煞停餘裕且零撞擊，應該怎麼標注？',
    promptEn: 'Intense night headlights and dark shadows fill the view, yet clearance stays completely safe with zero crash. How to label?',
    correct: 'negative',
    revealZh:
      '✅ 困難負樣本 (y_risk ≤ 0.05)！保留這類安全夜駕負樣本，能教會模型別把「天黑或頭燈反光」誤判成撞車而引發幽靈急煞！',
    revealEn:
      '✅ Hard Negative (y_risk <= 0.05)! Including safe night traffic prevents phantom braking whenever headlights or dark shadows appear!',
  },
  {
    id: 'q6_menu_slideshow',
    category: 'Vision',
    imagePath: 'media_fallback/annotation_examples/ann_06_vision_rejected_menu.jpg',
    badgeZh: 'Q6 · 暫停選單 / 假 30FPS 靜止幻燈片',
    badgeEn: 'Q6 · Pause Menu / Fake-30FPS Slideshow',
    labelValue: 'mask_3d = 0 (Rejected)',
    promptZh: '錄到暫停選單介面或 34 支重複影格假 30FPS 幻燈片，能直接丟進 3D 深度與光流訓練嗎？',
    promptEn: 'Pause menu screens or duplicate-frame fake-30FPS slideshows appear in raw capture. Should they train 3D depth/flow?',
    correct: 'reject',
    revealZh:
      '✅ 直接剔除 (mask_3d = 0 / Rejected)！否則錯誤的平面深度與零光流會毒害編碼器；V3.1 法證清洗直接讓操控誤差降 30%–43%！',
    revealEn:
      '✅ Rejected (mask_3d = 0)! Flat menu gradients and duplicate frames poison depth and optical flow; V3.1 forensic purging cut unseen control MAE by 30%–43%!',
  },
  {
    id: 'q7_k6_triangle_trap',
    category: 'Policy K6',
    imagePath: 'media_fallback/annotation_examples/ann_08_policy_k6_neg_trap.jpg',
    badgeZh: 'Q7 · 行車誤按 △ 跳車 / K6 攔截違規鍵',
    badgeEn: 'Q7 · In-Vehicle Accidental △ / K6 Masked',
    labelValue: '441 K6-DPO Negatives',
    promptZh: '實車行駛時模型誤觸 △ 跳車被 GF K6 動作盾牌硬攔下（441 次紀錄），這筆事件如何利用？',
    promptEn: 'While driving, the policy tried pressing △ (bail out) and was blocked by GF K6 (441 events). How should V4.0 use it?',
    correct: 'negative',
    revealZh:
      '✅ 困難／對比負樣本 (K6-DPO Negative)！絕不當成正示範模仿，而是直接送進 V4.0 Contrastive DPO 作為「禁止重犯的錯題負樣本」！',
    revealEn:
      '✅ Contrastive Negative (K6-DPO)! Never imitated as positive BC—fed directly into V4.0 Contrastive DPO as explicit "do-not-repeat" negative examples!',
  },
  {
    id: 'q8_human_trailbrake',
    category: 'Policy K6',
    imagePath: 'media_fallback/annotation_examples/ann_12_policy_pos_human_trailbrake.jpg',
    badgeZh: 'Q8 · 人類實駕帶煞右切閃避 (L2=1.0)',
    badgeEn: 'Q8 · Human Trail-Brake Evasion (L2=1.0)',
    labelValue: 'Expert Positive (Upweighted)',
    promptZh: '橫向白車切入前，人類駕駛滿踩 L2 煞車並右滿舵精準閃過（零飄移 1:1 對齊），這幀怎麼標？',
    promptEn: 'Facing a crossing white car, a human driver slams L2 brake + full right steer cleanly (1:1 synced). How should you label it?',
    correct: 'positive',
    revealZh:
      '✅ 黃金正樣本 (Upweighted Positive)！人類實機帶煞閃避極為稀缺，加權納入訓練能直接糾正 AI 偏愛全油門滑行的習慣，成為 V4.0 H=4 動作塊標竿！',
    revealEn:
      '✅ Gold Positive (Upweighted Expert)! Human trail-brake evasions are rare gold—upweighting them counteracts throttle-heavy AI bias for V4.0 H=4 action chunks!',
  },
];

function normalizeChoice(raw?: string): QuizChoice {
  const s = String(raw || '').toLowerCase();
  if (s.includes('pos')) return 'positive';
  if (s.includes('rej') || s.includes('purge') || s.includes('drop')) return 'reject';
  return 'negative';
}

function steepSigmoidRisk(deltaT: number): number {
  return 1 / (1 + Math.exp(-5.5 * (0.9 - deltaT)));
}

interface Props {
  quizBank?: any[] | null;
}

export const LabelerChallengePlayground: React.FC<Props> = ({ quizBank }) => {
  const { lang, t } = useApp();

  const questions: QuizQuestion[] = useMemo(() => {
    if (Array.isArray(quizBank) && quizBank.length >= 4) {
      return quizBank.map((q, idx) => ({
        id: q.id || `q-${idx + 1}`,
        category: lang === 'zh' ? q.categoryLabel_zh || q.category || '資料標注' : q.categoryLabel_en || q.category || 'Dataset',
        imagePath: q.imagePath || DEFAULT_QUIZ_BANK[idx % DEFAULT_QUIZ_BANK.length].imagePath,
        badgeZh: q.badge_zh || q.title_zh || `Q${idx + 1}`,
        badgeEn: q.badge_en || q.title_en || `Q${idx + 1}`,
        labelValue: q.labelValue,
        promptZh: q.question_zh || q.prompt_zh || '',
        promptEn: q.question_en || q.prompt_en || '',
        correct: normalizeChoice(q.correctChoice || q.correct),
        revealZh: q.explain_zh || q.reveal_zh || '',
        revealEn: q.explain_en || q.reveal_en || '',
        impactZh: q.realImpact_zh,
        impactEn: q.realImpact_en,
      }));
    }
    return DEFAULT_QUIZ_BANK;
  }, [quizBank, lang]);

  // Left Tool A: Live Steep Sigmoid TTC Slider (0 = 2.00s before impact -> 200 = 0.00s impact!)
  const [sliderStep, setSliderStep] = useState<number>(50); // default Δt = 1.50s
  const [ttcPlaying, setTtcPlaying] = useState<boolean>(false);

  // Right Tool B: 8-Question Interactive Labeler Mini-Quiz
  const [qIdx, setQIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, QuizChoice>>({});

  useEffect(() => {
    if (!ttcPlaying) return;
    const timer = window.setInterval(() => {
      setSliderStep((prev) => {
        if (prev >= 200) {
          setTtcPlaying(false);
          return 200;
        }
        return Math.min(200, prev + 3);
      });
    }, 45);
    return () => window.clearInterval(timer);
  }, [ttcPlaying]);

  const deltaT = Math.max(0, (200 - sliderStep) / 100); // 2.00s -> 0.00s
  const yRisk = steepSigmoidRisk(deltaT);
  const riskZone =
    yRisk < 0.25
      ? { cls: 'emerald' as const, color: '#10b981', zh: '🟢 綠燈安全巡航 (負樣本區)', en: '🟢 Safe Cruise (Negative Zone)' }
      : yRisk < 0.72
      ? { cls: 'amber' as const, color: '#f59e0b', zh: '🟠 0.90s 警戒轉折 (斜坡爬升)', en: '🟠 0.90s Inflection (Warning Ramp)' }
      : { cls: 'crimson' as const, color: '#e11d48', zh: '🔴 高危撞擊正樣本 (Positive!)', en: '🔴 High-Risk Impact Positive!' };

  // Build Steep Sigmoid SVG coordinates (left = 2.00s, right = 0.00s)
  const W = 400;
  const H = 142;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xForDt = (dt: number) => padL + ((2.0 - dt) / 2.0) * plotW;
  const yForRisk = (r: number) => padT + (1 - r) * plotH;

  const curvePoints: string[] = [];
  for (let i = 0; i <= 40; i += 1) {
    const dt = 2.0 - (i / 40) * 2.0;
    const r = steepSigmoidRisk(dt);
    curvePoints.push(`${i === 0 ? 'M' : 'L'} ${xForDt(dt).toFixed(1)} ${yForRisk(r).toFixed(1)}`);
  }
  const curveD = curvePoints.join(' ');
  const curX = xForDt(deltaT);
  const curY = yForRisk(yRisk);
  const midX = xForDt(0.9);
  const midY = yForRisk(0.5);

  const approachFrac = sliderStep / 200;
  const egoCarX = 48 + approachFrac * 244;
  const gapMeters = Math.max(0.2, deltaT * 18.0);

  // Quiz state
  const safeQIdx = Math.min(qIdx, Math.max(0, questions.length - 1));
  const activeQ = questions[safeQIdx];
  const selectedChoice = answers[activeQ.id];
  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correct).length;
  const allDone = answeredCount === questions.length;

  const chooseAnswer = (choice: QuizChoice) => {
    setAnswers((prev) => ({ ...prev, [activeQ.id]: choice }));
  };

  return (
    <div
      id="widget-labeler-challenge"
      data-testid="labeler-challenge-playground"
      className="labeler-playground-grid"
      style={{ scrollMarginTop: 86 }}
    >
      {/* ============================================================
          LEFT TOOL A: LIVE STEEP SIGMOID TTC RISK LABELER
         ============================================================ */}
      <div
        data-testid="ttc-sigmoid-lab"
        style={{
          padding: '14px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-elevated)',
          border: '1.5px solid var(--accent-amber-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <span className="mono-badge amber" style={{ fontSize: '0.64rem', marginBottom: 4 }}>
              <ShieldAlert size={11} /> {t('互動實驗 A · STEEP SIGMOID TTC 自動標注器', 'INTERACTIVE A · STEEP SIGMOID TTC LABELER')}
            </span>
            <h5 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.02rem', margin: '3px 0 0', color: 'var(--ink-primary)' }}>
              {t('拉動時間軸，親眼看撞前 2 秒的風險標籤怎麼長出來！', 'Drag Time-to-Collision (2.0s -> 0.0s) to Watch Risk Labels Grow!')}
            </h5>
          </div>
          <button
            type="button"
            data-testid="ttc-play-btn"
            className={`pill-tab ${ttcPlaying ? 'active' : ''}`}
            style={{ padding: '5px 11px', fontSize: '0.73rem', fontWeight: 700 }}
            onClick={() => {
              if (!ttcPlaying && sliderStep >= 200) setSliderStep(0);
              setTtcPlaying((p) => !p);
            }}
          >
            {ttcPlaying ? <Pause size={12} /> : <Play size={12} />}
            {ttcPlaying ? t('暫停', 'Pause') : t('▶ 演示撞前 2 秒', '▶ Play 2s Approach')}
          </button>
        </div>

        {/* Animated Top-Down Approaching Car Diagram */}
        <svg viewBox="0 0 400 76" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 7, background: '#0e1523', border: '1px solid rgba(148,163,184,0.22)' }}>
          <line x1="0" y1="38" x2="400" y2="38" stroke="#334155" strokeWidth="1.5" strokeDasharray="10 8" />
          <line x1={egoCarX + 26} y1="62" x2="322" y2="62" stroke={riskZone.color} strokeWidth="1.5" />
          <text x={(egoCarX + 26 + 322) / 2} y="72" textAnchor="middle" fill={riskZone.color} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            Δt = {deltaT.toFixed(2)}s ({gapMeters.toFixed(1)}m)
          </text>

          <g transform={`translate(${egoCarX}, 38)`}>
            <polygon points="24,-5 64,-18 64,18 24,5" fill={riskZone.color} opacity={0.18 + yRisk * 0.32} />
            <rect x="-24" y="-11" width="48" height="22" rx="6" fill="#2563eb" stroke="#bfdbfe" strokeWidth="1.5" />
            <rect x="-4" y="-8" width="14" height="16" rx="3" fill="#0f172a" />
            <text x="-11" y="3" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">AI</text>
          </g>

          <g transform="translate(342, 38)">
            <rect x="-14" y="-22" width="28" height="44" rx="6" fill="#e11d48" stroke="#fecdd3" strokeWidth="1.5" />
            <rect x="-10" y="-8" width="20" height="16" rx="3" fill="#4c0519" />
          </g>

          {deltaT <= 0.12 && (
            <g transform="translate(320, 38)">
              <circle r="15" fill="rgba(225,29,72,0.52)" />
              <text x="0" y="5" textAnchor="middle" fontSize="14">💥</text>
            </g>
          )}
        </svg>

        {/* Live Steep Sigmoid Curve SVG */}
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', background: 'var(--bg-surface)', borderRadius: 7, border: '1px solid var(--border-hairline)' }}>
          <rect x={midX} y={padT} width={W - padR - midX} height={plotH} fill="rgba(225,29,72,0.07)" />
          <line x1={midX} y1={padT} x2={midX} y2={padT + plotH} stroke="#f59e0b" strokeWidth="1.4" strokeDasharray="4 3" />
          <circle cx={midX} cy={midY} r="3.5" fill="#f59e0b" />
          <text x={midX + 8} y={midY + 14} textAnchor="start" fill="#d97706" fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            0.90s → y=0.50
          </text>

          {[0, 0.5, 1].map((v) => (
            <g key={v}>
              <line x1={padL} y1={yForRisk(v)} x2={W - padR} y2={yForRisk(v)} stroke="var(--border-hairline)" strokeDasharray="3 4" />
              <text x={padL - 5} y={yForRisk(v) + 3} textAnchor="end" fill="var(--ink-muted)" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                {v.toFixed(1)}
              </text>
            </g>
          ))}

          <text x={padL + 6} y={padT + 11} fill="var(--accent-primary)" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            y(Δt) = σ(5.5 · (0.90 − Δt))
          </text>

          <path d={curveD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.6" strokeLinecap="round" />
          <line x1={curX} y1={padT} x2={curX} y2={padT + plotH} stroke={riskZone.color} strokeWidth="1.6" />
          <circle cx={curX} cy={curY} r="6" fill={riskZone.color} stroke="#ffffff" strokeWidth="2" />

          {[2.0, 1.5, 0.9, 0.3, 0.0].map((dt) => (
            <text
              key={dt}
              x={xForDt(dt)}
              y={H - 8}
              textAnchor="middle"
              fill={Math.abs(deltaT - dt) < 0.08 ? riskZone.color : 'var(--ink-muted)'}
              fontSize="8.6"
              fontWeight={Math.abs(deltaT - dt) < 0.08 ? '800' : '500'}
              fontFamily="JetBrains Mono, monospace"
            >
              {dt === 0 ? '0.0s 💥' : `-${dt.toFixed(1)}s`}
            </text>
          ))}
        </svg>

        {/* Interactive Slider + Big Live y_risk Readout */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
              {t('距離撞擊 Δt', 'Time to Impact Δt')}: <strong style={{ color: 'var(--ink-primary)' }}>{deltaT.toFixed(2)} s</strong>
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span
                data-testid="ttc-yrisk-value"
                className={`mono-badge ${riskZone.cls}`}
                style={{ fontSize: '0.78rem', fontWeight: 800 }}
              >
                y_risk = {yRisk.toFixed(2)}
              </span>
              <span style={{ fontSize: '0.73rem', fontWeight: 700, color: riskZone.color }}>
                {t(riskZone.zh, riskZone.en)}
              </span>
            </div>
          </div>

          <input
            type="range"
            data-testid="ttc-slider"
            className="distill-slider"
            min={0}
            max={200}
            step={1}
            value={sliderStep}
            aria-label={t('拖曳距離撞擊時間 Δt', 'Drag time-to-collision slider')}
            onChange={(e) => {
              setTtcPlaying(false);
              setSliderStep(Number(e.target.value));
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
            {[
              { step: 0, label: '2.00s (0.00)' },
              { step: 110, label: '0.90s (0.50)' },
              { step: 170, label: '0.30s (0.96)' },
              { step: 200, label: '0.00s (0.99)' },
            ].map((p) => (
              <button
                key={p.step}
                type="button"
                className={`pill-tab ${Math.abs(sliderStep - p.step) <= 4 ? 'active' : ''}`}
                style={{ padding: '2px 7px', fontSize: '0.66rem', fontFamily: 'var(--font-mono)' }}
                onClick={() => {
                  setTtcPlaying(false);
                  setSliderStep(p.step);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ============================================================
          RIGHT TOOL B: 🎯 "YOU BE THE LABELER" 8-FRAME REAL CHALLENGE!
         ============================================================ */}
      <div
        data-testid="labeler-quiz-card"
        style={{
          padding: '14px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-elevated)',
          border: '1.5px solid var(--accent-primary-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <span className="mono-badge primary" style={{ fontSize: '0.64rem', marginBottom: 4 }}>
              <Target size={11} /> {t(`互動測驗 B · 換你當資料標注員 (${questions.length} 道真實案例)`, `INTERACTIVE B · YOU BE THE LABELER (${questions.length} REAL FRAMES)`)}
            </span>
            <h5 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.02rem', margin: '3px 0 0', color: 'var(--ink-primary)' }}>
              {t('🎯 面對真實 GTA VI 陷阱幀，你會標成哪一類？', '🎯 Spot All Real GTA VI Data Traps — How Would You Label Each?')}
            </h5>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              data-testid="labeler-quiz-score"
              className={`mono-badge ${allDone && correctCount === questions.length ? 'emerald' : 'primary'}`}
              style={{ fontSize: '0.72rem' }}
            >
              {allDone && correctCount === questions.length ? (
                <>
                  <Trophy size={11} /> {t(`${questions.length}/${questions.length} 頂級標注大師！`, `${questions.length}/${questions.length} Master Labeler!`)}
                </>
              ) : (
                t(`得分 ${correctCount}/${questions.length}`, `Score ${correctCount}/${questions.length}`)
              )}
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                className="pill-tab"
                style={{ padding: '4px 7px' }}
                title={t('重玩小測驗', 'Reset quiz')}
                onClick={() => {
                  setAnswers({});
                  setQIdx(0);
                }}
              >
                <RotateCcw size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Question Progress Tabs Q1 .. Q8 */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {questions.map((q, idx) => {
            const ans = answers[q.id];
            const ok = ans === q.correct;
            return (
              <button
                key={q.id}
                type="button"
                data-testid={`quiz-tab-${idx}`}
                className={`pill-tab ${idx === safeQIdx ? 'active' : ''}`}
                style={{ padding: '3px 8px', fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}
                onClick={() => setQIdx(idx)}
              >
                Q{idx + 1} {ans ? (ok ? '✅' : '❌') : ''}
              </button>
            );
          })}
        </div>

        {/* Active Real GTA VI Frame */}
        <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 7, overflow: 'hidden', background: '#090d14', border: '1px solid var(--border-medium)' }}>
          <img
            src={resolveAsset(activeQ.imagePath)}
            alt={lang === 'zh' ? activeQ.badgeZh : activeQ.badgeEn}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <span
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              padding: '3px 9px',
              borderRadius: 5,
              background: 'rgba(10,14,22,0.88)',
              border: '1px solid rgba(255,255,255,0.22)',
              color: '#f8fafc',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.67rem',
              fontWeight: 700,
            }}
          >
            {lang === 'zh' ? activeQ.badgeZh : activeQ.badgeEn}
          </span>
          <span
            className="mono-badge primary"
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              background: 'rgba(15,23,42,0.88)',
              color: '#93c5fd',
              fontSize: '0.64rem',
            }}
          >
            {activeQ.category}
          </span>
        </div>

        {/* Prompt */}
        <div style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--ink-primary)', lineHeight: 1.48 }}>
          {lang === 'zh' ? activeQ.promptZh : activeQ.promptEn}
        </div>

        {/* 3 Choice Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {(
            [
              { id: 'positive', zh: '✅ 正樣本', en: '✅ Positive' },
              { id: 'negative', zh: '🛡️ 困難負樣本', en: '🛡️ Hard Neg' },
              { id: 'reject', zh: '🗑️ 直接剔除', en: '🗑️ Reject' },
            ] as const
          ).map((opt) => {
            const isPicked = selectedChoice === opt.id;
            const isRight = selectedChoice !== undefined && opt.id === activeQ.correct;
            const isWrongPick = isPicked && opt.id !== activeQ.correct;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`quiz-choice-${opt.id}`}
                onClick={() => chooseAnswer(opt.id)}
                style={{
                  padding: '8px 6px',
                  borderRadius: 7,
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: isRight
                    ? '2px solid var(--accent-emerald)'
                    : isWrongPick
                    ? '2px solid var(--accent-crimson)'
                    : '1.5px solid var(--border-medium)',
                  background: isRight
                    ? 'var(--accent-emerald-soft)'
                    : isWrongPick
                    ? 'var(--accent-crimson-soft)'
                    : 'var(--bg-surface)',
                  color: 'var(--ink-primary)',
                  transition: 'all 140ms ease',
                }}
              >
                {t(opt.zh, opt.en)}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation Reveal */}
        {selectedChoice ? (
          <div
            data-testid="labeler-quiz-reveal"
            style={{
              padding: '10px 12px',
              borderRadius: 7,
              background: selectedChoice === activeQ.correct ? 'var(--accent-emerald-soft)' : 'var(--accent-amber-soft)',
              borderLeft: `3.5px solid ${selectedChoice === activeQ.correct ? 'var(--accent-emerald)' : 'var(--accent-amber)'}`,
              fontSize: '0.78rem',
              lineHeight: 1.5,
              color: 'var(--ink-primary)',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: selectedChoice === activeQ.correct ? 'var(--accent-emerald)' : 'var(--accent-crimson)' }}>
                {selectedChoice === activeQ.correct ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                {selectedChoice === activeQ.correct
                  ? t('答對了！直覺超準！', 'Spot on!')
                  : t('差一點！來看看真實踩坑原因：', 'Close! Here is the real engineering lesson:')}
              </strong>
              {safeQIdx < questions.length - 1 && (
                <button
                  type="button"
                  className="pill-tab active"
                  style={{ padding: '3px 9px', fontSize: '0.7rem' }}
                  onClick={() => setQIdx((i) => i + 1)}
                >
                  {t('下一題', 'Next')} <ChevronRight size={12} />
                </button>
              )}
            </div>
            <div>{lang === 'zh' ? activeQ.revealZh : activeQ.revealEn}</div>
            {(activeQ.impactZh || activeQ.impactEn) && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.71rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                → {lang === 'zh' ? activeQ.impactZh : activeQ.impactEn}
              </div>
            )}
          </div>
        ) : (
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
            {t('👆 點選上方三個按鈕之一，立即揭曉這張真實畫面對模型的致命影響！', '👆 Click one of the 3 labels above to reveal how this frame impacted model training!')}
          </div>
        )}
      </div>
    </div>
  );
};
