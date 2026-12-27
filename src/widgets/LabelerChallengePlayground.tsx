import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, XCircle, Trophy, ShieldAlert, Target, ChevronRight } from 'lucide-react';
import { useApp } from '../utils/i18n';

function resolveAsset(path: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

type QuizChoice = 'positive' | 'hard_negative' | 'rejected';

interface QuizQuestion {
  id: string;
  imagePath: string;
  badgeZh: string;
  badgeEn: string;
  promptZh: string;
  promptEn: string;
  correct: QuizChoice;
  revealZh: string;
  revealEn: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1_coasting',
    imagePath: 'media_fallback/annotation_examples/ann_02_risk_pos_coasting_trap.jpg',
    badgeZh: 'Q1 · 實機滑行撞車 (R2 = 0.00)',
    badgeEn: 'Q1 · Hands-Off Coasting (R2 = 0.00)',
    promptZh: '玩家已經鬆開油門（R2=0），但車子仍因慣性快速衝向前方障礙！這張畫面該怎麼標注？',
    promptEn: 'The player released throttle (R2=0), yet the car is still hurtling toward a bumper! How should you label it?',
    correct: 'positive',
    revealZh:
      '✅ 正樣本 (y_risk = 0.88)！早期模型偷懶看 R2=0 就以為安全，害 53/53 次滑行撞牆全漏報！必須標成高風險正樣本，並強制 ∂risk/∂action ≡ 0 才真正學會看物理距離！',
    revealEn:
      '✅ Positive (y_risk = 0.88)! Early V3.0 cheated by assuming R2=0 meant safe, missing 53/53 coasting crashes! Labeling it Positive with ∂risk/∂action ≡ 0 forces genuine physics learning.',
  },
  {
    id: 'q2_sunlit_roof',
    imagePath: 'media_fallback/annotation_examples/ann_09_policy_hard_neg_sunlit_roof.jpg',
    badgeZh: 'Q2 · 烈日白車車頂反光',
    badgeEn: 'Q2 · Sunlit White Roof Glare',
    promptZh: '強日照下白色車頂的反光亮點長得跟開鎖 QTE 圓環極像，但其實根本不在撬鎖！該怎麼標注？',
    promptEn: 'Bright sunlight on a white car roof mimics the lockpick QTE ring, though no lockpick is active! How should you label it?',
    correct: 'hard_negative',
    revealZh:
      '✅ 困難負樣本 (Hard Negative · QTE=0)！如果沒把這種反光陷阱收進困難負樣本，AI 會在路邊對著太陽反光狂轉右搖桿開鎖卡死（Epoch 10 實戰慘案）！',
    revealEn:
      '✅ Hard Negative (QTE=0)! Without mining sunlit roof glare as hard negatives, the agent freezes roadside spinning the right stick at sunlight reflections (real Epoch 10 stall)!',
  },
  {
    id: 'q3_hud_burned',
    imagePath: 'media_fallback/annotation_examples/ann_11_vision_rejected_hud_burned.jpg',
    badgeZh: 'Q3 · 燒死紅字 COLLISION ALERT 的除錯錄影',
    badgeEn: 'Q3 · Debug Frame Burned with COLLISION ALERT',
    promptZh: '早期錄影幀不小心把紅色「COLLISION ALERT」除錯橫幅與偵測框直接燒進影片畫面了，該怎麼處理？',
    promptEn: 'An early capture accidentally baked red "COLLISION ALERT" debug banners & boxes into the video pixels. What should you do?',
    correct: 'rejected',
    revealZh:
      '✅ 直接剔除 (Rejected)！不剔除的話，神經網路會偷看畫面頂端的紅字「COLLISION ALERT」作弊，而不是學會看前方逼近的車！',
    revealEn:
      '✅ Rejected (Purged)! Keeping HUD-burned frames lets the network cheat by reading the red "COLLISION ALERT" text instead of watching the road ahead!',
  },
];

function steepSigmoidRisk(deltaT: number): number {
  return 1 / (1 + Math.exp(-5.5 * (0.9 - deltaT)));
}

export const LabelerChallengePlayground: React.FC = () => {
  const { lang, t } = useApp();

  // Left Tool A: Live Steep Sigmoid TTC Slider (0 = 2.00s before impact -> 200 = 0.00s impact!)
  const [sliderStep, setSliderStep] = useState<number>(50); // default Δt = 1.50s
  const [ttcPlaying, setTtcPlaying] = useState<boolean>(false);

  // Right Tool B: 3-Question Interactive Labeler Mini-Quiz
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

  // Car approach distance on mini top-down road (progress 0 -> 1)
  const approachFrac = sliderStep / 200;
  const egoCarX = 48 + approachFrac * 244; // 48 -> 292 (target car front sits at 332)
  const gapMeters = Math.max(0.2, deltaT * 18.0);

  // Quiz state
  const activeQ = QUIZ_QUESTIONS[qIdx];
  const selectedChoice = answers[activeQ.id];
  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter((q) => answers[q.id] === q.correct).length;
  const allDone = answeredCount === QUIZ_QUESTIONS.length;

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
          {/* Distance bracket */}
          <line x1={egoCarX + 26} y1="62" x2="322" y2="62" stroke={riskZone.color} strokeWidth="1.5" />
          <text x={(egoCarX + 26 + 322) / 2} y="72" textAnchor="middle" fill={riskZone.color} fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            Δt = {deltaT.toFixed(2)}s ({gapMeters.toFixed(1)}m)
          </text>

          {/* Ego car approaching from left */}
          <g transform={`translate(${egoCarX}, 38)`}>
            <polygon points="24,-5 64,-18 64,18 24,5" fill={riskZone.color} opacity={0.18 + yRisk * 0.32} />
            <rect x="-24" y="-11" width="48" height="22" rx="6" fill="#2563eb" stroke="#bfdbfe" strokeWidth="1.5" />
            <rect x="-4" y="-8" width="14" height="16" rx="3" fill="#0f172a" />
            <text x="-11" y="3" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">AI</text>
          </g>

          {/* Crossing Red Obstacle Car */}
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
          {/* Shaded Positive Risk Zone (<0.90s) */}
          <rect x={midX} y={padT} width={W - padR - midX} height={plotH} fill="rgba(225,29,72,0.07)" />
          <line x1={midX} y1={padT} x2={midX} y2={padT + plotH} stroke="#f59e0b" strokeWidth="1.4" strokeDasharray="4 3" />
          <circle cx={midX} cy={midY} r="3.5" fill="#f59e0b" />
          <text x={midX + 8} y={midY + 14} textAnchor="start" fill="#d97706" fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            0.90s → y=0.50
          </text>

          {/* Horizontal guidelines */}
          {[0, 0.5, 1].map((v) => (
            <g key={v}>
              <line x1={padL} y1={yForRisk(v)} x2={W - padR} y2={yForRisk(v)} stroke="var(--border-hairline)" strokeDasharray="3 4" />
              <text x={padL - 5} y={yForRisk(v) + 3} textAnchor="end" fill="var(--ink-muted)" fontSize="8.8" fontFamily="JetBrains Mono, monospace">
                {v.toFixed(1)}
              </text>
            </g>
          ))}

          {/* Formula Label */}
          <text x={padL + 6} y={padT + 11} fill="var(--accent-primary)" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            y(Δt) = σ(5.5 · (0.90 − Δt))
          </text>

          {/* Sigmoid Curve */}
          <path d={curveD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.6" strokeLinecap="round" />

          {/* Active Position Needle & Glowing Dot */}
          <line x1={curX} y1={padT} x2={curX} y2={padT + plotH} stroke={riskZone.color} strokeWidth="1.6" />
          <circle cx={curX} cy={curY} r="6" fill={riskZone.color} stroke="#ffffff" strokeWidth="2" />

          {/* X-Axis Labels */}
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

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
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
          RIGHT TOOL B: 🎯 "YOU BE THE LABELER" 3-FRAME MINI-CHALLENGE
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
              <Target size={11} /> {t('互動測驗 B · 30 秒換你當資料標注員', 'INTERACTIVE B · YOU BE THE LABELER (3 REAL FRAMES)')}
            </span>
            <h5 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.02rem', margin: '3px 0 0', color: 'var(--ink-primary)' }}>
              {t('🎯 面對真實 GTA VI 陷阱幀，你會標成哪一類？', '🎯 Spot the Real GTA VI Data Trap — How Would You Label It?')}
            </h5>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              data-testid="labeler-quiz-score"
              className={`mono-badge ${allDone && correctCount === 3 ? 'emerald' : 'primary'}`}
              style={{ fontSize: '0.72rem' }}
            >
              {allDone && correctCount === 3 ? (
                <>
                  <Trophy size={11} /> {t('3/3 標注大師！', '3/3 Master Labeler!')}
                </>
              ) : (
                t(`得分 ${correctCount}/${QUIZ_QUESTIONS.length}`, `Score ${correctCount}/${QUIZ_QUESTIONS.length}`)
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

        {/* Question Tabs Q1 / Q2 / Q3 */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {QUIZ_QUESTIONS.map((q, idx) => {
            const ans = answers[q.id];
            const ok = ans === q.correct;
            return (
              <button
                key={q.id}
                type="button"
                data-testid={`quiz-tab-${idx}`}
                className={`pill-tab ${idx === qIdx ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}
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
              fontSize: '0.68rem',
              fontWeight: 700,
            }}
          >
            {lang === 'zh' ? activeQ.badgeZh : activeQ.badgeEn}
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
              { id: 'positive', zh: '✅ 正樣本', en: '✅ Positive', cls: 'emerald' },
              { id: 'hard_negative', zh: '🛡️ 困難負樣本', en: '🛡️ Hard Neg', cls: 'amber' },
              { id: 'rejected', zh: '🗑️ 直接剔除', en: '🗑️ Reject', cls: 'crimson' },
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
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: selectedChoice === activeQ.correct ? 'var(--accent-emerald)' : 'var(--accent-crimson)' }}>
                {selectedChoice === activeQ.correct ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                {selectedChoice === activeQ.correct
                  ? t('答對了！直覺超準！', 'Spot on!')
                  : t('差一點！來看看真實踩坑原因：', 'Close! Here is the real engineering lesson:')}
              </strong>
              {qIdx < QUIZ_QUESTIONS.length - 1 && (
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
