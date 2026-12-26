import React, { useMemo, useState } from 'react';
import { User, Bot, ArrowUpRight, Sparkles, Compass, AlertTriangle, CheckCircle2, Quote } from 'lucide-react';
import type { HumanVsAiLedger, ReferenceEntry } from '../types/paper';
import { useApp } from '../utils/i18n';
import { RichText } from './MathText';

interface Props {
  ledger: HumanVsAiLedger;
  references: ReferenceEntry[];
  highlightVic: boolean;
  onToggleHighlightVic: () => void;
}

export const HumanVsAiSpotlight: React.FC<Props> = ({
  ledger,
  references,
  highlightVic,
  onToggleHighlightVic,
}) => {
  const { t } = useApp();
  const [stageFilter, setStageFilter] = useState<string>('all');

  const stages = useMemo(
    () => Array.from(new Set((ledger.pivots ?? []).map((p) => p.stage).filter(Boolean))),
    [ledger.pivots]
  );

  const visiblePivots = useMemo(() => {
    if (stageFilter === 'all') return ledger.pivots ?? [];
    return (ledger.pivots ?? []).filter((p) => p.stage === stageFilter);
  }, [ledger.pivots, stageFilter]);

  const humanTitle =
    ledger.divisionOfLabor?.humanRoleTitle ||
    t('人類作者 Vic Hsu：方向、物理直覺、除錯與品質紅線', 'Human Author (Vic Hsu): Direction, Physical Intuition & Quality Bar');
  const humanTraits = ledger.divisionOfLabor?.humanRoleTraits ?? [];
  const aiTitle =
    ledger.divisionOfLabor?.aiRoleTitle ||
    t('AI Research Swarm：高速實作、法證腳本、消融掃描與文獻查核', 'AI Research Swarm: Rapid Prototyping, Forensics, Ablations & Audit');
  const aiTraits = ledger.divisionOfLabor?.aiRoleTraits ?? [];

  return (
    <section
      className="human-spotlight-section"
      id={ledger.id || 'sec-human-vs-ai'}
      aria-label={ledger.title}
    >
      {/* Golden Editorial Header */}
      <div
        style={{
          padding: '20px 24px',
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--accent-amber) 13%, var(--bg-elevated)) 0%, var(--bg-elevated) 100%)',
          borderBottom: '1px solid var(--accent-amber-border)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '14px',
        }}
      >
        <div style={{ maxWidth: 740 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontFamily: 'var(--font-mono)',
              fontSize: '0.71rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--accent-amber)',
              marginBottom: 6,
            }}
          >
            <User size={13} />
            <span>
              {ledger.eyebrow ||
                t(
                  'HUMAN-LED RESEARCH · 作者 Vic Hsu 的核心思考與關鍵人類貢獻',
                  'HUMAN-LED CO-DESIGN · VIC HSU’S THINKING VS. AI EXECUTION'
                )}
            </span>
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(1.32rem, 2.2vw, 1.66rem)',
              fontWeight: 600,
              margin: '0 0 6px',
              color: 'var(--ink-primary)',
              lineHeight: 1.24,
            }}
          >
            {ledger.title}
          </h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)', lineHeight: 1.58 }}>
            <RichText text={ledger.subtitle} references={references} />
          </p>
        </div>

        <button
          type="button"
          className={`vic-toggle-btn ${highlightVic ? 'active' : ''}`}
          onClick={onToggleHighlightVic}
        >
          <Sparkles size={13} />
          <span>
            {highlightVic
              ? t('已突顯全文 Vic 決策卡', 'Vic Decisions Highlighted')
              : t('突顯全文 Vic 決策脈絡', "Highlight Vic's Decisions")}
          </span>
        </button>
      </div>

      <div style={{ padding: '20px 24px 24px' }}>
        {/* Division of Labor Framing Strip */}
        <p style={{ margin: '0 0 16px', fontSize: '0.93rem', lineHeight: 1.68, color: 'var(--ink-primary)' }}>
          <RichText text={ledger.summary} references={references} />
        </p>

        <div className="media-grid cols-2" style={{ marginBottom: '22px' }}>
          <div
            style={{
              padding: '15px 17px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-amber-soft)',
              border: '1px solid var(--accent-amber-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-amber)', marginBottom: 8 }}>
              <User size={15} />
              <span>{humanTitle}</span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', lineHeight: 1.58, color: 'var(--ink-primary)' }}>
              {humanTraits.map((pt, i) => (
                <li key={i} style={{ marginBottom: 4 }}>
                  <RichText text={pt} references={references} />
                </li>
              ))}
            </ul>
          </div>

          <div
            style={{
              padding: '15px 17px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-violet-soft)',
              border: '1px solid var(--accent-violet-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-violet)', marginBottom: 8 }}>
              <Bot size={15} />
              <span>{aiTitle}</span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', lineHeight: 1.58, color: 'var(--ink-primary)' }}>
              {aiTraits.map((pt, i) => (
                <li key={i} style={{ marginBottom: 4 }}>
                  <RichText text={pt} references={references} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Filter Pills for Pivots */}
        {stages.length > 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--ink-muted)' }}>
              <Compass size={13} />
              <span>
                {t(`VIC 關鍵轉折帳本 (${visiblePivots.length} 項實證紀錄)`, `VIC’S SIGNATURE PIVOT LEDGER (${visiblePivots.length} VERIFIED TURNS)`)}
              </span>
            </div>
            <div className="pill-tabs">
              <button type="button" className={`pill-tab ${stageFilter === 'all' ? 'active' : ''}`} onClick={() => setStageFilter('all')}>
                {t('全部階段', 'All Stages')}
              </button>
              {stages.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`pill-tab ${stageFilter === st ? 'active' : ''}`}
                  onClick={() => setStageFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Pivots Balanced 2-Column Grid */}
        <div className="pivot-grid">
          {visiblePivots.map((pv) => (
            <article
              key={pv.id}
              style={{
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-hairline)',
                borderTop: '3px solid var(--accent-amber)',
                background: 'var(--bg-elevated)',
                padding: '15px 17px',
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="mono-badge amber">{pv.stage}</span>
                  {pv.date && (
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                      {pv.date}
                    </span>
                  )}
                </div>
                {pv.sectionAnchor && (
                  <a
                    href={`#${pv.sectionAnchor.replace(/^#/, '')}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                    }}
                  >
                    {t('跳至決策卡片', 'Jump to Card')}
                    <ArrowUpRight size={12} />
                  </a>
                )}
              </div>

              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.04rem', fontWeight: 600, margin: 0, color: 'var(--ink-primary)', lineHeight: 1.32 }}>
                {pv.title}
              </h3>

              {pv.vicQuote && (
                <blockquote
                  style={{
                    margin: 0,
                    padding: '7px 10px',
                    borderRadius: '4px',
                    background: 'color-mix(in srgb, var(--accent-amber) 9%, var(--bg-surface))',
                    fontFamily: 'var(--font-serif)',
                    fontStyle: 'italic',
                    fontSize: '0.86rem',
                    lineHeight: 1.48,
                    color: 'var(--ink-primary)',
                    display: 'flex',
                    gap: 6,
                    alignItems: 'flex-start',
                  }}
                >
                  <Quote size={13} style={{ color: 'var(--accent-amber)', flexShrink: 0, marginTop: 3 }} />
                  <span>{pv.vicQuote}</span>
                </blockquote>
              )}

              <div style={{ fontSize: '0.82rem', lineHeight: 1.52, color: 'var(--ink-secondary)', display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                <AlertTriangle size={14} style={{ color: 'var(--accent-crimson)', flexShrink: 0, marginTop: 3 }} />
                <div>
                  <strong style={{ color: 'var(--accent-crimson)' }}>{t('AI 盲點／卡關：', 'AI Blind Spot: ')}</strong>
                  <RichText text={pv.aiBlindSpot} references={references} />
                </div>
              </div>

              <div
                style={{
                  fontSize: '0.83rem',
                  lineHeight: 1.54,
                  color: 'var(--ink-primary)',
                  background: 'var(--bg-surface)',
                  borderLeft: '3px solid var(--accent-amber)',
                  borderRadius: '4px',
                  padding: '8px 10px',
                }}
              >
                <strong style={{ color: 'var(--accent-amber)' }}>{t('Vic 的人類洞察與決策：', "Vic's Human Pivot: ")}</strong>
                <RichText text={pv.vicInsight} references={references} />
              </div>

              <div style={{ marginTop: 'auto', fontSize: '0.81rem', lineHeight: 1.5, color: 'var(--ink-secondary)', display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                <CheckCircle2 size={14} style={{ color: 'var(--accent-emerald)', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong style={{ color: 'var(--accent-emerald)' }}>{t('實證突破：', 'Verified Outcome: ')}</strong>
                  <RichText text={pv.outcome} references={references} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
