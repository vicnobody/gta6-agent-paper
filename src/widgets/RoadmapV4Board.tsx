import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Download,
  RotateCcw,
  GitCommit,
  Search,
  Layers,
} from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { RoadmapPriority, RoadmapStatus, RoadmapTask, RoadmapV4Data } from '../types/paper';

const STORAGE_KEY = 'gta6-paper-roadmap-overrides-v1';

const STATUS_CYCLE: RoadmapStatus[] = ['planned', 'in_progress', 'done', 'blocked'];

const STATUS_META: Record<
  RoadmapStatus,
  { zh: string; en: string; badge: 'muted' | 'primary' | 'emerald' | 'crimson' }
> = {
  planned: { zh: '規劃中', en: 'Planned', badge: 'muted' },
  in_progress: { zh: '進行中', en: 'In Progress', badge: 'primary' },
  done: { zh: '已完成', en: 'Done', badge: 'emerald' },
  blocked: { zh: '受阻', en: 'Blocked', badge: 'crimson' },
};

interface RoadmapV4BoardProps {
  data: RoadmapV4Data;
  titleOverride?: string;
  subtitleOverride?: string;
}

export const RoadmapV4Board: React.FC<RoadmapV4BoardProps> = ({
  data,
  titleOverride,
  subtitleOverride,
}) => {
  const { lang, t } = useApp();

  const [overrides, setOverrides] = useState<Record<string, RoadmapStatus>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [statusFilter, setStatusFilter] = useState<'all' | RoadmapStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | RoadmapPriority>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [exportFlash, setExportFlash] = useState<boolean>(false);

  // Phase 9: Interactive V3.3 Inertia (0.236px) vs V4.0 Causal Flow Decomposition Virtual Steering Wheel!
  const [steerVal, setSteerVal] = useState<number>(0.72); // -1.00 (Left) .. +1.00 (Right)
  const [pedalVal, setPedalVal] = useState<number>(0.45); // -1.00 (Full L2 Brake) .. +1.00 (Full R2 Gas)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    } catch {
      // ignore storage errors
    }
  }, [overrides]);

  const effectiveTasks: RoadmapTask[] = useMemo(() => {
    return (data.tasks ?? []).map((task) => ({
      ...task,
      status: overrides[task.id] ?? task.status,
    }));
  }, [data.tasks, overrides]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return effectiveTasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (ownerFilter !== 'all' && task.owner !== ownerFilter) return false;
      if (q) {
        const hay = `${task.id} ${task.title_zh} ${task.title_en} ${task.desc_zh} ${task.desc_en} ${task.phase} ${task.metric_target}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [effectiveTasks, statusFilter, priorityFilter, ownerFilter, query]);

  const counts = useMemo(() => {
    const c = { total: effectiveTasks.length, done: 0, in_progress: 0, planned: 0, blocked: 0 };
    effectiveTasks.forEach((tk) => {
      c[tk.status] += 1;
    });
    return c;
  }, [effectiveTasks]);

  const hasLocalEdits = Object.keys(overrides).length > 0;

  const cycleTaskStatus = (task: RoadmapTask) => {
    const idx = STATUS_CYCLE.indexOf(task.status);
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    setOverrides((prev) => ({ ...prev, [task.id]: next }));
  };

  const handleResetOverrides = () => {
    setOverrides({});
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleExportJson = () => {
    const today = new Date().toISOString().slice(0, 10);
    const updatedTasks = effectiveTasks.map((tk) => ({
      ...tk,
      updated_at: overrides[tk.id] ? today : tk.updated_at,
    }));

    // Auto-derive milestone status if all child tasks are done
    const updatedMilestones = (data.milestones ?? []).map((ms) => {
      const children = updatedTasks.filter((tk) => tk.milestoneId === ms.id);
      if (children.length === 0) return ms;
      let status: RoadmapStatus = ms.status;
      if (children.every((c) => c.status === 'done')) status = 'done';
      else if (children.some((c) => c.status === 'blocked')) status = 'blocked';
      else if (children.some((c) => c.status === 'in_progress' || c.status === 'done')) status = 'in_progress';
      else status = 'planned';
      return { ...ms, status };
    });

    const payload: RoadmapV4Data = {
      ...data,
      lastUpdated: today,
      milestones: updatedMilestones,
      tasks: updatedTasks,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = data.exportFilename || 'roadmap_v4.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setExportFlash(true);
    window.setTimeout(() => setExportFlash(false), 2400);
  };

  const renderStatusIcon = (status: RoadmapStatus) => {
    switch (status) {
      case 'done':
        return <CheckCircle2 size={14} />;
      case 'in_progress':
        return <Clock size={14} />;
      case 'blocked':
        return <AlertTriangle size={14} />;
      default:
        return <Circle size={14} />;
    }
  };

  const owners = Array.from(new Set(effectiveTasks.map((tk) => tk.owner)));

  return (
    <div className="widget-frame" id="widget-roadmap-v4">
      <div className="widget-header">
        <div className="widget-header-left">
          <div className="widget-eyebrow">
            <Layers size={13} />
            <span>
              {t('互動看板 · STAGE 5 (V4.0) 活路線圖', 'LIVING TRACKER · STAGE 5 (V4.0) ROADMAP BOARD')} · {data.version}
            </span>
          </div>
          <h3 className="widget-title">
            {titleOverride || (lang === 'zh' ? data.title_zh : data.title_en)}
          </h3>
          <p className="widget-subtitle">
            {subtitleOverride || (lang === 'zh' ? data.subtitle_zh : data.subtitle_en)}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          {hasLocalEdits && (
            <button type="button" className="pill-tab" onClick={handleResetOverrides}>
              <RotateCcw size={13} />
              {t('還原版本庫狀態', 'Reset Local Edits')}
            </button>
          )}
          <button type="button" className="pill-tab active" onClick={handleExportJson}>
            <Download size={14} />
            {exportFlash
              ? t('已匯出 roadmap_v4.json ✓', 'Exported roadmap_v4.json ✓')
              : t('匯出更新後 roadmap_v4.json', 'Export Updated roadmap_v4.json')}
          </button>
        </div>
      </div>

      <div className="widget-body">
        {/* Phase 9 Interactive Sandbox: V3.3 Inertia Shortcut (0.236 px) vs V4.0 Causal Flow Decomposition Wheel */}
        <div
          id="widget-v4-causal-wheel"
          data-testid="v4-causal-wheel"
          style={{
            marginBottom: 22,
            padding: '16px 18px',
            borderRadius: 'var(--radius-md)',
            background: '#0f1523',
            border: '1.5px solid rgba(56,189,248,0.42)',
            color: '#f1f5f9',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            scrollMarginTop: 86,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <span className="mono-badge primary" style={{ background: 'rgba(56,189,248,0.2)', color: '#7dd3fc', marginBottom: 4 }}>
                🧪 {t('V4.0 核心升級預覽 · 齊次零點因果光流分解沙盒', 'V4.0 CORE UPGRADE PREVIEW · HOMOGENEOUS CAUSAL FLOW SANDBOX')}
              </span>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem', margin: '3px 0 0', color: '#f8fafc' }}>
                {t(
                  '轉動虛擬方向盤與煞車／油門：親眼看 V3.3 慣性鎖死 (0.236 px) vs. V4.0 因果預測 (> 1.85 px)！',
                  'Turn the Virtual Wheel & Pedals: V3.3 Visual Inertia Trap (0.236 px) vs. V4.0 Causal Flow Decomposition!'
                )}
              </h4>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="pill-tab"
                style={{ fontSize: '0.7rem', padding: '3px 9px' }}
                onClick={() => {
                  setSteerVal(-0.9);
                  setPedalVal(-0.85);
                }}
              >
                {t('急煞左閃 (L2+左滿)', 'Hard Left Brake')}
              </button>
              <button
                type="button"
                className="pill-tab"
                style={{ fontSize: '0.7rem', padding: '3px 9px' }}
                onClick={() => {
                  setSteerVal(0.85);
                  setPedalVal(0.9);
                }}
              >
                {t('加速右切 (R2+右滿)', 'Full Right Gas')}
              </button>
              <button
                type="button"
                className="pill-tab"
                style={{ fontSize: '0.7rem', padding: '3px 9px' }}
                onClick={() => {
                  setSteerVal(0);
                  setPedalVal(0);
                }}
              >
                {t('歸零 (a=0 → Δ≡0)', 'Zero Action (a=0)')}
              </button>
            </div>
          </div>

          {(() => {
            const v33DeltaPx = Number((Math.abs(steerVal) * 0.236 + Math.abs(pedalVal) * 0.12).toFixed(2));
            const v40DeltaPx = Number((Math.abs(steerVal) * 2.15 + Math.abs(pedalVal) * 1.18).toFixed(2));
            const wheelDeg = steerVal * 115;
            const rows = [40, 86, 132];
            const cols = [52, 114, 176, 238, 300];
            return (
              <div className="v4-causal-grid">
                {/* LEFT: V3.3 Visual Inertia Trap */}
                <div style={{ padding: '10px 12px', borderRadius: 8, background: '#161f33', border: '1px solid rgba(251,113,133,0.45)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                    <span style={{ color: '#fda4af', fontWeight: 700 }}>
                      ❌ V3.3 Gate A ({t('~95% 視覺慣性主導', '~95% Inertia Lock')})
                    </span>
                    <span data-testid="v33-delta-readout" style={{ color: '#fb7185', fontWeight: 800 }}>
                      Δflow = {v33DeltaPx.toFixed(2)} px
                    </span>
                  </div>
                  <svg viewBox="0 0 352 164" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 6, background: '#0b101b' }}>
                    <defs>
                      <marker id="arrV33" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
                      </marker>
                    </defs>
                    {rows.map((y) =>
                      cols.map((x) => {
                        // Radial outward inertia + tiny 0.236px steer wiggle
                        const baseDx = (x - 176) * 0.14;
                        const baseDy = (y - 30) * 0.16;
                        const dx = baseDx - steerVal * 2.8;
                        const dy = baseDy + pedalVal * 1.8;
                        return (
                          <line
                            key={`v33-${x}-${y}`}
                            x1={x}
                            y1={y}
                            x2={x + dx}
                            y2={y + dy}
                            stroke="#fb7185"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            markerEnd="url(#arrV33)"
                          />
                        );
                      })
                    )}
                    <text x="176" y="156" textAnchor="middle" fill="#fda4af" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                      {t('不管怎麼狂打方向盤，光流箭頭幾乎紋絲不動！', 'Crank the wheel hard — V3.3 arrows barely budge!')}
                    </text>
                  </svg>
                </div>

                {/* CENTER: Interactive Virtual Steering Wheel & Pedals */}
                <div style={{ padding: '10px 12px', borderRadius: 8, background: '#131b2c', border: '1px solid rgba(148,163,184,0.24)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <svg viewBox="0 0 110 110" style={{ width: 88, height: 88, display: 'block' }}>
                    <g transform={`translate(55, 55) rotate(${wheelDeg.toFixed(1)})`}>
                      <circle r="44" fill="none" stroke="#cbd5e1" strokeWidth="8" />
                      <circle r="11" fill="#38bdf8" />
                      <line x1="-38" y1="0" x2="38" y2="0" stroke="#94a3b8" strokeWidth="6" />
                      <line x1="0" y1="0" x2="0" y2="39" stroke="#94a3b8" strokeWidth="6" />
                      <rect x="-4" y="-48" width="8" height="10" rx="2" fill="#f59e0b" />
                    </g>
                  </svg>

                  <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.67rem', marginBottom: 2 }}>
                      <span style={{ color: '#94a3b8' }}>{t('方向盤 LX', 'Steer LX')}</span>
                      <strong style={{ color: '#38bdf8' }}>{steerVal > 0 ? `+${steerVal.toFixed(2)}` : steerVal.toFixed(2)}</strong>
                    </div>
                    <input
                      type="range"
                      data-testid="v4-steer-slider"
                      className="distill-slider"
                      min={-100}
                      max={100}
                      step={5}
                      value={Math.round(steerVal * 100)}
                      aria-label={t('虛擬方向盤轉向角度', 'Virtual steering angle')}
                      onChange={(e) => setSteerVal(Number(e.target.value) / 100)}
                    />
                  </div>

                  <div style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.67rem', marginBottom: 2 }}>
                      <span style={{ color: '#94a3b8' }}>{t('煞車 L2 ↔ 油門 R2', 'Brake L2 <-> Gas R2')}</span>
                      <strong style={{ color: pedalVal < 0 ? '#fb7185' : '#34d399' }}>
                        {pedalVal < 0 ? `L2 ${Math.abs(pedalVal).toFixed(2)}` : `R2 ${pedalVal.toFixed(2)}`}
                      </strong>
                    </div>
                    <input
                      type="range"
                      data-testid="v4-pedal-slider"
                      className="distill-slider"
                      min={-100}
                      max={100}
                      step={5}
                      value={Math.round(pedalVal * 100)}
                      aria-label={t('煞車與油門滑桿', 'Brake and throttle slider')}
                      onChange={(e) => setPedalVal(Number(e.target.value) / 100)}
                    />
                  </div>
                </div>

                {/* RIGHT: V4.0 Causal Decomposition (flow_inertia + Δflow_action) */}
                <div style={{ padding: '10px 12px', borderRadius: 8, background: '#161f33', border: '1px solid rgba(52,211,153,0.52)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                    <span style={{ color: '#6ee7b7', fontWeight: 700 }}>
                      ✅ V4.0: flow_inertia + Δflow(a)
                    </span>
                    <span data-testid="v40-delta-readout" style={{ color: '#34d399', fontWeight: 800 }}>
                      Δflow = {v40DeltaPx.toFixed(2)} px
                    </span>
                  </div>
                  <svg viewBox="0 0 352 164" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 6, background: '#0b101b' }}>
                    <defs>
                      <marker id="arrV40" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
                      </marker>
                    </defs>
                    {rows.map((y) =>
                      cols.map((x) => {
                        const baseDx = (x - 176) * 0.14;
                        const baseDy = (y - 30) * 0.16;
                        // True causal action response: zero when a=0, dramatic swing when steering/braking!
                        const actDx = -steerVal * 26;
                        const actDy = pedalVal * 15;
                        return (
                          <g key={`v40-${x}-${y}`}>
                            {/* Grey inertia baseline */}
                            <line x1={x} y1={y} x2={x + baseDx} y2={y + baseDy} stroke="#475569" strokeWidth="1.4" strokeDasharray="2 2" />
                            {/* Vivid causal resultant vector */}
                            <line
                              x1={x}
                              y1={y}
                              x2={x + baseDx + actDx}
                              y2={y + baseDy + actDy}
                              stroke="#34d399"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              markerEnd="url(#arrV40)"
                            />
                          </g>
                        );
                      })
                    )}
                    <text x="176" y="156" textAnchor="middle" fill="#a7f3d0" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                      {t('灰虛線=慣性基線 · 綠實箭頭=方向盤/煞車真實因果響應！', 'Grey=Inertia base · Emerald=True Causal Steer/Brake Δflow!')}
                    </text>
                  </svg>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Progress Overview Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '10px',
            marginBottom: '18px',
          }}
        >
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>{t('總任務數', 'TOTAL TASKS')}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{counts.total}</div>
          </div>
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-emerald-soft)', border: '1px solid var(--accent-emerald-border)' }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-emerald)' }}>{t('已完成', 'DONE')}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-emerald)' }}>{counts.done}</div>
          </div>
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-primary-soft)', border: '1px solid var(--accent-primary-border)' }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{t('進行中', 'IN PROGRESS')}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{counts.in_progress}</div>
          </div>
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-hairline)' }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>{t('規劃中', 'PLANNED')}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{counts.planned}</div>
          </div>
          {counts.blocked > 0 && (
            <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-crimson-soft)', border: '1px solid var(--accent-crimson-border)' }}>
              <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-crimson)' }}>{t('受阻', 'BLOCKED')}</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-crimson)' }}>{counts.blocked}</div>
            </div>
          )}
        </div>

        {/* Milestones Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          {(data.milestones ?? []).map((ms) => {
            const msTasks = effectiveTasks.filter((tk) => tk.milestoneId === ms.id);
            const msDone = msTasks.filter((tk) => tk.status === 'done').length;
            const pct = msTasks.length > 0 ? Math.round((msDone / msTasks.length) * 100) : 0;
            const criteria = lang === 'zh' ? ms.exitCriteria_zh : ms.exitCriteria_en;
            return (
              <div
                key={ms.id}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span className="mono-badge primary">{ms.code} · {ms.targetWindow}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                    {msDone}/{msTasks.length} ({pct}%)
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 600, fontSize: '1rem', color: 'var(--ink-primary)' }}>
                  {lang === 'zh' ? ms.title_zh : ms.title_en}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                  {lang === 'zh' ? ms.goal_zh : ms.goal_en}
                </div>
                <div style={{ height: 6, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent-emerald)', transition: 'width 0.25s ease' }} />
                </div>
                {criteria && criteria.length > 0 && (
                  <ul style={{ margin: '4px 0 0', paddingLeft: 16, fontSize: '0.77rem', color: 'var(--ink-muted)', lineHeight: 1.48 }}>
                    {criteria.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Filter Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 14px',
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-hairline)',
            marginBottom: '16px',
          }}
        >
          <div className="pill-tabs">
            {(['all', 'in_progress', 'planned', 'done', 'blocked'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`pill-tab ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'all'
                  ? t('全部狀態', 'All Status')
                  : t(STATUS_META[st].zh, STATUS_META[st].en)}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | RoadmapPriority)}
              aria-label="Filter priority"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-medium)',
                background: 'var(--bg-surface)',
                color: 'var(--ink-primary)',
                fontSize: '0.8rem',
              }}
            >
              <option value="all">{t('全部優先級', 'All Priorities')}</option>
              <option value="P0">P0</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
            </select>

            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              aria-label="Filter owner"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-medium)',
                background: 'var(--bg-surface)',
                color: 'var(--ink-primary)',
                fontSize: '0.8rem',
              }}
            >
              <option value="all">{t('全部負責人', 'All Owners')}</option>
              {owners.map((ow) => (
                <option key={ow} value={ow}>
                  {ow}
                </option>
              ))}
            </select>

            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <Search size={13} style={{ position: 'absolute', left: 9, color: 'var(--ink-muted)' }} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('搜尋任務...', 'Filter tasks...')}
                style={{
                  padding: '6px 10px 6px 28px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-medium)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink-primary)',
                  fontSize: '0.8rem',
                  width: '150px',
                }}
              />
            </div>
          </div>
        </div>

        {/* Task List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredTasks.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
              {t('沒有符合篩選條件的任務。', 'No tasks match the active filters.')}
            </div>
          ) : (
            filteredTasks.map((task) => {
              const sm = STATUS_META[task.status];
              const isEdited = overrides[task.id] !== undefined;
              return (
                <div
                  key={task.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${isEdited ? 'var(--accent-amber-border)' : 'var(--border-hairline)'}`,
                    background: 'var(--bg-surface)',
                    display: 'grid',
                    gridTemplateColumns: '1fr auto',
                    gap: '12px',
                    alignItems: 'start',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '7px', marginBottom: 6 }}>
                      <span className="mono-badge muted">{task.id}</span>
                      <span
                        className={`mono-badge ${
                          task.priority === 'P0' ? 'crimson' : task.priority === 'P1' ? 'amber' : 'muted'
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span className="mono-badge violet">{task.owner}</span>
                      <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
                        {task.phase}
                      </span>
                      {isEdited && (
                        <span className="mono-badge amber">
                          {t('已本地預覽切換', 'Local preview')}
                        </span>
                      )}
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-primary)', marginBottom: 4 }}>
                      {lang === 'zh' ? task.title_zh : task.title_en}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', lineHeight: 1.56, marginBottom: 8 }}>
                      {lang === 'zh' ? task.desc_zh : task.desc_en}
                    </div>

                    {(task.notes_zh || task.notes_en) && (
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--ink-secondary)',
                          background: 'var(--bg-elevated)',
                          borderLeft: '2.5px solid var(--accent-primary)',
                          padding: '6px 10px',
                          borderRadius: '4px',
                          marginBottom: 8,
                          lineHeight: 1.48,
                        }}
                      >
                        <strong style={{ color: 'var(--accent-primary)', marginRight: 5 }}>
                          {t('備註：', 'Note:')}
                        </strong>
                        {lang === 'zh' ? task.notes_zh : task.notes_en}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.77rem', color: 'var(--ink-muted)' }}>
                      <span>
                        <strong style={{ color: 'var(--ink-secondary)' }}>{t('驗收指標：', 'Target: ')}</strong>
                        <code>{task.metric_target}</code>
                      </span>
                      {task.dependencies.length > 0 && (
                        <span>
                          <strong style={{ color: 'var(--ink-secondary)' }}>{t('前置依賴：', 'Depends on: ')}</strong>
                          {task.dependencies.join(', ')}
                        </span>
                      )}
                      <span>
                        <GitCommit size={12} style={{ verticalAlign: '-2px', marginRight: 3 }} />
                        {task.updated_at}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => cycleTaskStatus(task)}
                    title={t('點擊切換任務狀態以預覽並匯出 JSON', 'Click to cycle task status for local preview & JSON export')}
                    className={`mono-badge ${sm.badge}`}
                    style={{ cursor: 'pointer', padding: '6px 11px', fontSize: '0.76rem' }}
                  >
                    {renderStatusIcon(task.status)}
                    <span>{t(sm.zh, sm.en)}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="widget-footer">
        <span>
          {t(
            '點擊右側狀態標籤可即時在瀏覽器切換進度，並點「匯出更新後 roadmap_v4.json」直接替換 src/data/roadmap_v4.json 提交 Git。',
            'Click any status badge to preview progress changes locally, then export roadmap_v4.json to commit directly back to src/data/roadmap_v4.json.'
          )}
        </span>
        <span>
          {t('基準更新日期：', 'Baseline Updated: ')} {data.lastUpdated}
        </span>
      </div>
    </div>
  );
};
