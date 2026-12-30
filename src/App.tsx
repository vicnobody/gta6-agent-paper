import React, { useEffect, useMemo, useState } from 'react';
import {
  Menu,
  Sun,
  Moon,
  BookOpen,
  Copy,
  Check,
  ExternalLink,
  Clock,
  Calendar,
  Sparkles,
  Film,
  Layers,
  FileText,
  User,
  Tv,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import paperZhRaw from '@data/paper_zh.json';
import paperEnRaw from '@data/paper_en.json';
import roadmapRaw from '@data/roadmap_v4.json';
import type { MediaItem, PaperDocument, RoadmapV4Data } from './types/paper';
import { useApp } from './utils/i18n';
import {
  loadAnnotationExamplesManifest,
  loadAppendixDatasetSpec,
  loadEpochEvolutionManifest,
  loadExplorableChartsData,
  loadFsmHierarchyData,
  loadJepaLitAddendum,
  loadJournalMethodologySpec,
  loadLiteratureData,
  loadMediaManifest,
  loadMetricsData,
  loadMetricsRaw,
  loadPhase9ExamplesManifest,
  loadPosNegMatrixManifest,
  loadStage3FrameClipsManifest,
  loadTrainingAtlasColdCacheSpec,
  loadTrainingPipelineSpec,
  loadTrainingSamplesManifest,
  loadV41V50ChapterSpec,
  loadV41V50MediaManifest,
  loadVisualCompareManifest,
  loadVisualStoryboardsManifest,
} from './utils/researchData';
import { LatexEquation, RichText } from './components/MathText';
import { PaperBlockRenderer } from './components/PaperBlockRenderer';
import { FigureLightbox } from './components/MediaGallery';
import { HighlightCinemaArchive } from './components/HighlightCinemaArchive';
import { HumanVsAiSpotlight } from './components/HumanVsAiSpotlight';
import { FeaturedVideoExplainer } from './components/FeaturedVideoExplainer';

const paperZh = paperZhRaw as unknown as PaperDocument;
const paperEn = paperEnRaw as unknown as PaperDocument;
const roadmapV4 = roadmapRaw as unknown as RoadmapV4Data;

export const App: React.FC = () => {
  const { lang, setLang, theme, toggleTheme, t } = useApp();
  const doc: PaperDocument = lang === 'zh' ? paperZh : paperEn;

  const metricsData = useMemo(() => loadMetricsData(), []);
  const metricsRaw = useMemo(() => loadMetricsRaw(), []);
  const fsmHierarchyData = useMemo(() => loadFsmHierarchyData(), []);
  const explorableChartsData = useMemo(() => loadExplorableChartsData(), []);
  const visualCompareManifest = useMemo(() => loadVisualCompareManifest(), []);
  const visualStoryboardsData = useMemo(() => loadVisualStoryboardsManifest(), []);
  const trainingPipelineSpec = useMemo(() => loadTrainingPipelineSpec(), []);
  const trainingSamplesManifest = useMemo(() => loadTrainingSamplesManifest(), []);
  const epochEvolutionManifest = useMemo(() => loadEpochEvolutionManifest(), []);
  const phase9ExamplesManifest = useMemo(() => loadPhase9ExamplesManifest(), []);
  const posNegMatrixManifest = useMemo(() => loadPosNegMatrixManifest(), []);
  const trainingAtlasColdCacheSpec = useMemo(() => loadTrainingAtlasColdCacheSpec(), []);
  const stage3FrameClipsManifest = useMemo(() => loadStage3FrameClipsManifest(), []);
  const v41V50ChapterSpec = useMemo(() => loadV41V50ChapterSpec(), []);
  const v41V50MediaManifest = useMemo(() => loadV41V50MediaManifest(), []);
  const jepaLitAddendum = useMemo(() => loadJepaLitAddendum(), []);
  const journalMethodologySpec = useMemo(() => loadJournalMethodologySpec(), []);
  const annotationExamplesManifest = useMemo(() => loadAnnotationExamplesManifest(), []);
  const appendixDatasetSpec = useMemo(() => loadAppendixDatasetSpec(), []);
  const literatureData = useMemo(() => loadLiteratureData(), []);
  const mediaData = useMemo(() => loadMediaManifest(), []);

  const [tocOpen, setTocOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > 1180 : true
  );
  const [activeSectionId, setActiveSectionId] = useState<string>(doc.sections[0]?.id || '');
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);
  const [copiedBib, setCopiedBib] = useState<boolean>(false);
  const [copiedAnchorId, setCopiedAnchorId] = useState<string | null>(null);
  const [bookmarkToast, setBookmarkToast] = useState<string | null>(null);

  const handleCopyBookmark = async (anchorId: string) => {
    if (!anchorId) return;
    try {
      const url = new URL(window.location.href);
      url.hash = anchorId;
      window.history.replaceState({}, '', url.toString());
      await navigator.clipboard.writeText(url.toString());
    } catch {
      window.location.hash = anchorId;
    }
    setCopiedAnchorId(anchorId);
    setBookmarkToast(
      lang === 'zh' ? `已複製書籤連結 #${anchorId}` : `Bookmark copied #${anchorId}`
    );
    window.setTimeout(() => {
      setCopiedAnchorId((cur) => (cur === anchorId ? null : cur));
      setBookmarkToast(null);
    }, 2200);
  };

  // Deterministic instant scroll to #hash deep link on initial load & hashchange
  // (re-aligns once fonts & lazy media settle unless user interacts manually)
  useEffect(() => {
    let userScrolled = false;
    const markUserScroll = () => {
      userScrolled = true;
    };

    const alignHashNow = () => {
      const rawHash = window.location.hash?.replace(/^#/, '');
      if (!rawHash) return;
      const el = document.getElementById(decodeURIComponent(rawHash));
      if (!el) return;
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 86);
      window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
    };

    const onHashChange = () => {
      userScrolled = false;
      alignHashNow();
      window.setTimeout(() => {
        if (!userScrolled) alignHashNow();
      }, 220);
    };

    window.addEventListener('wheel', markUserScroll, { passive: true });
    window.addEventListener('touchstart', markUserScroll, { passive: true });
    window.addEventListener('hashchange', onHashChange);

    const timers: number[] = [];
    if (window.location.hash) {
      requestAnimationFrame(() => alignHashNow());
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (!userScrolled) alignHashNow();
        });
      }
      timers.push(
        window.setTimeout(() => {
          if (!userScrolled) alignHashNow();
        }, 250),
        window.setTimeout(() => {
          if (!userScrolled) alignHashNow();
        }, 650)
      );
    }

    return () => {
      window.removeEventListener('wheel', markUserScroll);
      window.removeEventListener('touchstart', markUserScroll);
      window.removeEventListener('hashchange', onHashChange);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Highlight Vic's Human Decisions mode + quick-jump stepper
  const [highlightVic, setHighlightVic] = useState<boolean>(false);
  const [vicJumpIdx, setVicJumpIdx] = useState<number>(0);

  const vicCalloutCount = useMemo(() => {
    let n = 0;
    doc.sections.forEach((sec) => {
      sec.blocks.forEach((b) => {
        if (b.type === 'callout' && b.variant === 'vic_decision') n += 1;
      });
    });
    return n;
  }, [doc.sections]);

  const jumpToVicDecision = (delta: number) => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-vic-decision="true"]'));
    if (els.length === 0) return;
    const nextIdx = (vicJumpIdx + delta + els.length) % els.length;
    setVicJumpIdx(nextIdx);
    els[nextIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Reading progress bar & active section scrollspy
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0);

      const subIds: string[] = [];
      doc.sections.forEach((s) => {
        subIds.push(s.id);
        s.blocks.forEach((b) => {
          if (b.type === 'heading' && b.id) subIds.push(b.id);
        });
      });

      const ids = [
        ...(doc.videoExplainer ? [doc.videoExplainer.id || 'sec-video-explainer'] : []),
        ...(doc.humanVsAiLedger ? [doc.humanVsAiLedger.id || 'sec-human-vs-ai'] : []),
        ...subIds,
        ...(mediaData.items.length > 0 ? ['sec-media-cinema'] : []),
        'sec-glossary',
        'sec-references',
      ];
      let current = ids[0] || '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) current = id;
        }
      }
      setActiveSectionId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [doc.sections, doc.videoExplainer, doc.humanVsAiLedger, mediaData.items.length]);

  const handleCopyBibtex = async () => {
    try {
      await navigator.clipboard.writeText(doc.acknowledgments.citationBibtex);
      setCopiedBib(true);
      window.setTimeout(() => setCopiedBib(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div id="top" data-highlight-vic={highlightVic ? 'true' : 'false'}>
      {/* Top Sticky Editorial Header */}
      <header className="paper-header">
        <div className="paper-header-inner">
          <div className="header-brand">
            <button
              type="button"
              className="header-toc-toggle"
              onClick={() => setTocOpen((o) => !o)}
              aria-label={t('切換目錄', 'Toggle Table of Contents')}
              title={t('切換目錄', 'Toggle Table of Contents')}
            >
              <Menu size={17} />
            </button>
            <a href="#top" className="brand-mark">
              <span className="brand-pill">GTA VI · PS5</span>
              <span>{doc.meta.shortTitle}</span>
            </a>
          </div>

          <nav className="header-nav-links" aria-label="Quick navigation">
            {doc.videoExplainer && (
              <a href={`#${doc.videoExplainer.id || 'sec-video-explainer'}`}>
                {t('影片導讀', 'Video')}
              </a>
            )}
            {doc.humanVsAiLedger && (
              <a href={`#${doc.humanVsAiLedger.id || 'sec-human-vs-ai'}`}>
                {t('Vic 思路', "Vic's Pivots")}
              </a>
            )}
            <a href="#sec-2-stage1">S1</a>
            <a href="#sec-3-stage2">S2</a>
            <a href="#sec-4-stage3">S3</a>
            <a href="#sec-5-stage4">S4</a>
            <a href="#sec-6-stage5-v41-v50" style={{ whiteSpace: 'nowrap' }}>V4.1/V5.0</a>
            <a href="#sec-6-stage5">{t('路線', 'Plan')}</a>
            <a href="#sec-7-related-work">{t('文獻', 'Audit')}</a>
            {doc.sections.some((s) => s.id === 'appendix-dataset-player') && (
              <a href="#appendix-dataset-player">{t('附錄 A', 'App. A')}</a>
            )}
            {mediaData.items.length > 0 && (
              <a href="#sec-media-cinema">{t('影片庫', 'Cinema')}</a>
            )}
            <a
              href={`./slides/${lang === 'en' ? '?lang=en' : ''}`}
              data-testid="nav-slides-deck-link"
              style={{
                whiteSpace: 'nowrap',
                color: 'var(--accent-primary)',
                fontWeight: 700,
                background: 'var(--accent-primary-soft)',
                borderRadius: '999px',
                padding: '3px 9px',
              }}
            >
              🎤 {t('60m 簡報', '60m Deck')}
            </a>
          </nav>

          <div className="header-controls">
            <button
              type="button"
              className={`vic-toggle-btn ${highlightVic ? 'active' : ''}`}
              onClick={() => setHighlightVic((v) => !v)}
              title={t('突顯全文中人類作者 Vic 的關鍵思考與決策卡', "Highlight all of Vic Hsu's human decisions across the paper")}
              aria-pressed={highlightVic}
            >
              <User size={13} />
              <span className="vic-btn-text">
                {t('突顯 Vic 決策', "Vic's Decisions")}
              </span>
            </button>

            <div className="lang-switch" role="group" aria-label="Language switch">
              <button
                type="button"
                className={`lang-btn ${lang === 'zh' ? 'active' : ''}`}
                onClick={() => setLang('zh')}
              >
                繁中
              </button>
              <button
                type="button"
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={t('切換主題', 'Toggle Theme')}
              title={theme === 'light' ? doc.ui.themeDarkLabel : doc.ui.themeLightLabel}
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              <span>{theme === 'light' ? doc.ui.themeDarkLabel : doc.ui.themeLightLabel}</span>
            </button>
          </div>
        </div>

        <div className="reading-progress-track" aria-hidden="true">
          <div className="reading-progress-fill" style={{ width: `${scrollProgress}%` }} />
        </div>
      </header>

      {/* Distill.pub Frontmatter Hero */}
      <section className="paper-hero">
        <div className="paper-hero-inner">
          <div className="hero-kicker-row">
            <span className="hero-kicker">{doc.meta.venueBadge}</span>
            <span className="hero-tag">
              <Calendar size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              {doc.meta.projectSpan}
            </span>
            <span className="hero-tag">
              <Clock size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              {doc.meta.readingTimeMinutes} {t('分鐘閱讀', 'min read')}
            </span>
          </div>

          <h1 className="paper-title">{doc.meta.title}</h1>
          <p className="paper-subtitle">{doc.meta.subtitle}</p>

          {/* Authors / Published / Keywords Metadata Strip */}
          <div className="byline-grid">
            <div>
              <div className="byline-col-label">{doc.ui.authorsLabel}</div>
              {doc.meta.authors.map((au, idx) => (
                <div key={idx} style={{ marginBottom: idx < doc.meta.authors.length - 1 ? 6 : 0 }}>
                  <div className="byline-col-value">
                    {au.name}
                    {au.handle?.trim() ? (
                      <>
                        {' '}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-primary)' }}>
                          {au.handle.trim()}
                        </span>
                      </>
                    ) : null}
                  </div>
                  <div className="byline-col-sub">{au.role}</div>
                </div>
              ))}
            </div>

            <div>
              <div className="byline-col-label">{doc.ui.publishedLabel}</div>
              <div className="byline-col-value">{doc.meta.publishedDate}</div>
              <div className="byline-col-sub">{doc.meta.version}</div>
            </div>

            <div>
              <div className="byline-col-label">{doc.ui.keywordsLabel}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
                {doc.meta.keywords.map((kw, idx) => (
                  <span key={idx} className="mono-badge muted" style={{ fontSize: '0.68rem' }}>
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Empirical Hero KPI Strip */}
          {doc.meta.heroStats && doc.meta.heroStats.length > 0 && (
            <div className="hero-metrics-strip">
              {doc.meta.heroStats.map((st, idx) => (
                <div key={idx} className="hero-metric-card">
                  <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                    {st.label}
                  </div>
                  <div className="hero-metric-val">{st.value}</div>
                  {st.delta && (
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--accent-emerald)', fontWeight: 600, marginTop: 2 }}>
                      {st.delta}
                    </div>
                  )}
                  {st.detail && <div className="hero-metric-label">{st.detail}</div>}
                </div>
              ))}
            </div>
          )}

          {/* Phase 8 & 9: Playable Highlights Quick-Jump Bar across EVERY Stage! */}
          <div className="hero-playable-bar" data-testid="hero-playable-bar" aria-label={t('互動體驗快速入口', 'Playable Highlights')}>
            <span className="hero-playable-label">
              🎮 {t('全章節互動沙盒快速入口：', 'PLAYABLE LABS (ALL STAGES):')}
            </span>
            <a
              href={`./slides/${lang === 'en' ? '?lang=en' : ''}`}
              data-testid="hero-slides-deck-link"
              className="hero-playable-pill"
              style={{
                background: 'var(--accent-primary)',
                color: '#ffffff',
                borderColor: 'var(--accent-primary)',
                fontWeight: 700,
              }}
            >
              🎤 {t('60 分鐘大師課 (34 頁 · 8 互動 · 4 語)', '60-Min Masterclass (34 Slides · 8 Live Labs · 4 Langs)')}
            </a>
            {[
              { href: '#widget-six-walls-lab', zh: '🧱 6 大物理高牆實驗室', en: '🧱 6-Walls Stress Lab' },
              { href: '#widget-model-paradigm-race', zh: '⚡ 667× 全流程賽車 (2951÷4.42ms)', en: '⚡ 667x E2E Race (2951÷4.42ms)' },
              { href: '#widget-visual-ab-loupe', zh: '🔬 原圖+深度透視放大鏡', en: '🔬 RGB + Depth Loupe' },
              { href: '#widget-epoch-evolution-cinema', zh: '📈 5 場景 Epoch 學習動畫', en: '📈 5-Scene Epoch Cinema' },
              { href: '#widget-labeler-challenge', zh: '🎯 8 題標注大師測驗', en: '🎯 8-Case Labeler Quiz' },
              { href: '#widget-minimap-3d-lag-sim', zh: '🗺️ 小地圖延遲模擬器', en: '🗺️ Minimap Lag Sim' },
              { href: '#widget-reward-hacking-sim', zh: '😈 防作弊 S15 計分沙盒', en: '😈 Anti-Cheat S15 Sim' },
              { href: '#widget-modular-assembly-anim', zh: '🎬 訓練拼裝動畫', en: '🎬 Assembly Animator' },
              { href: '#widget-v41-breakthrough', zh: '🚀 V4.1 突破 & 3D 體素', en: '🚀 V4.1 & 3D Voxel' },
              { href: '#widget-v50-jepa-ablation', zh: '🛑 V5.0 JEPA 停損實證', en: '🛑 V5.0 JEPA Halt' },
              { href: '#appendix-dataset-player', zh: '🎮 逐幀 PS5 手把播放器', en: '🎮 Frame DualSense' },
            ].map((item) => (
              <a key={item.href} href={item.href} className="hero-playable-pill">
                {t(item.zh, item.en)}
              </a>
            ))}
          </div>

          {/* Abstract & 5-Stage Executive Summary */}
          <div className="abstract-card">
            <div className="abstract-label">
              {doc.abstract.heading} · {doc.ui.tldrLabel}
            </div>
            <p className="abstract-body" style={{ fontWeight: 500, marginBottom: 14 }}>
              <RichText text={doc.meta.tldr} references={doc.references} />
            </p>
            {doc.abstract.paragraphs.map((p, idx) => (
              <p
                key={idx}
                className="abstract-body"
                style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)', marginBottom: idx < doc.abstract.paragraphs.length - 1 ? 10 : 0 }}
              >
                <RichText text={p} references={doc.references} />
              </p>
            ))}

            {doc.executiveSummary?.takeaways?.length > 0 && (
              <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px dashed var(--border-medium)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem' }}>
                    {doc.executiveSummary.heading}
                  </strong>
                  <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    {doc.executiveSummary.subtitle}
                  </span>
                </div>

                <div className="exec-summary-grid">
                  {doc.executiveSummary.takeaways.map((tk, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-hairline)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '12px 13px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span className="mono-badge primary">{tk.stage}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>
                          {tk.badge}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink-primary)', lineHeight: 1.38 }}>
                        {tk.headline}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                        {tk.summary}
                      </div>
                      <div style={{ marginTop: 'auto', paddingTop: 4, fontFamily: 'var(--font-mono)', fontSize: '0.73rem', fontWeight: 600, color: 'var(--accent-amber)' }}>
                        {tk.metricHighlight}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Reading Shell: Sticky Left TOC + Unified 1060px Distill Grid Canvas */}
      <div className="paper-shell">
        <aside className={`toc-sidebar ${tocOpen ? '' : 'collapsed'}`} aria-label="Table of Contents">
          <div className="toc-title">
            {doc.ui.tocTitle} · {Math.round(scrollProgress)}%
          </div>

          <ul className="toc-list">
            {doc.videoExplainer && (
              <li>
                <a
                  href={`#${doc.videoExplainer.id || 'sec-video-explainer'}`}
                  className={`toc-link ${activeSectionId === (doc.videoExplainer.id || 'sec-video-explainer') ? 'active' : ''}`}
                  onClick={() => {
                    if (window.innerWidth <= 1180) setTocOpen(false);
                  }}
                >
                  <Tv size={13} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-primary)' }} />
                  <span>{t('精選導讀影片 (5分/15分)', 'Featured Video Explainer')}</span>
                </a>
              </li>
            )}
            {doc.humanVsAiLedger && (
              <li>
                <a
                  href={`#${doc.humanVsAiLedger.id || 'sec-human-vs-ai'}`}
                  className={`toc-link ${activeSectionId === (doc.humanVsAiLedger.id || 'sec-human-vs-ai') ? 'active' : ''}`}
                  onClick={() => {
                    if (window.innerWidth <= 1180) setTocOpen(false);
                  }}
                >
                  <User size={13} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-amber)' }} />
                  <span>{t('作者 Vic 的核心思考帳本', "Vic's Human Pivots Ledger")}</span>
                </a>
              </li>
            )}
          </ul>

          {(doc.videoExplainer || doc.humanVsAiLedger) && <div className="toc-divider" />}

          <ul className="toc-list">
            {doc.sections.map((sec) => {
              const subHeadings = sec.blocks.filter(
                (b): b is Extract<typeof b, { type: 'heading' }> => b.type === 'heading' && Boolean(b.id)
              );
              const isSecActive =
                activeSectionId === sec.id || subHeadings.some((h) => h.id === activeSectionId);
              return (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className={`toc-link ${isSecActive ? 'active' : ''}`}
                    onClick={() => {
                      if (window.innerWidth <= 1180) setTocOpen(false);
                    }}
                  >
                    <span className="toc-num">{sec.number}</span>
                    <span>{sec.title}</span>
                  </a>
                  {subHeadings.length > 0 && (
                    <ul className="toc-sublist">
                      {subHeadings.map((sub) => (
                        <li key={sub.id}>
                          <a
                            href={`#${sub.id}`}
                            className={`toc-sublink ${activeSectionId === sub.id ? 'active' : ''}`}
                            onClick={() => {
                              if (window.innerWidth <= 1180) setTocOpen(false);
                            }}
                          >
                            {sub.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="toc-divider" />

          <ul className="toc-list">
            {mediaData.items.length > 0 && (
              <li>
                <a
                  href="#sec-media-cinema"
                  className={`toc-link ${activeSectionId === 'sec-media-cinema' ? 'active' : ''}`}
                  onClick={() => {
                    if (window.innerWidth <= 1180) setTocOpen(false);
                  }}
                >
                  <Film size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{t('實機精華影片與圖庫', 'Highlight Cinema')}</span>
                </a>
              </li>
            )}
            <li>
              <a
                href="#sec-glossary"
                className={`toc-link ${activeSectionId === 'sec-glossary' ? 'active' : ''}`}
                onClick={() => {
                  if (window.innerWidth <= 1180) setTocOpen(false);
                }}
              >
                <Layers size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{doc.ui.glossaryHeading}</span>
              </a>
            </li>
            <li>
              <a
                href="#sec-references"
                className={`toc-link ${activeSectionId === 'sec-references' ? 'active' : ''}`}
                onClick={() => {
                  if (window.innerWidth <= 1180) setTocOpen(false);
                }}
              >
                <BookOpen size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{doc.ui.referencesHeading}</span>
              </a>
            </li>
          </ul>
        </aside>

        <main className="paper-main">
          {/* Featured Video Explainer (5-Min Plain-Language Story Default + 15-Min Deep Dive Tab) */}
          {doc.videoExplainer && (
            <FeaturedVideoExplainer config={doc.videoExplainer} mediaMap={mediaData.map} />
          )}

          {/* Human Author Thinking vs. AI Execution Spotlight (Unified 1060px Rail) */}
          {doc.humanVsAiLedger && (
            <HumanVsAiSpotlight
              ledger={doc.humanVsAiLedger}
              references={doc.references}
              highlightVic={highlightVic}
              onToggleHighlightVic={() => setHighlightVic((v) => !v)}
            />
          )}

          {/* 8 Canonical Research Paper Sections (Each uses Unified Two-Track Distill Grid Rail) */}
          {doc.sections.map((section, sIdx) => (
            <section
              className={`paper-section ${sIdx === 0 && !doc.videoExplainer && !doc.humanVsAiLedger ? 'first-block' : ''}`}
              key={section.id}
              id={section.id}
            >
              <div className="section-header">
                <div className="section-kicker">
                  <span>{section.id.startsWith('appendix') ? `APPENDIX ${section.number}` : `SECTION ${section.number}`}</span>
                  {section.stageTag && <span className="section-stage-pill">{section.stageTag}</span>}
                  {section.dateRange && (
                    <span style={{ color: 'var(--ink-muted)', fontWeight: 500 }}>{section.dateRange}</span>
                  )}
                </div>
                <h2 className="section-title heading-anchor-row">
                  <span>{section.title}</span>
                  <button
                    type="button"
                    className={`bookmark-btn ${copiedAnchorId === section.id ? 'copied' : ''}`}
                    onClick={() => handleCopyBookmark(section.id)}
                    title={t(`複製本章節書籤連結 (#${section.id})`, `Copy section permalink (#${section.id})`)}
                    aria-label={t(`複製書籤 #${section.id}`, `Copy bookmark #${section.id}`)}
                  >
                    {copiedAnchorId === section.id ? '✓' : '#'}
                  </button>
                </h2>
                {section.subtitle && (
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem', color: 'var(--accent-primary)', margin: '0 0 10px', fontWeight: 500 }}>
                    {section.subtitle}
                  </p>
                )}
                <p className="section-lead">
                  <RichText text={section.leadSummary} references={doc.references} />
                </p>
              </div>

              {section.blocks.map((block, bIdx) => (
                <PaperBlockRenderer
                  key={`${section.id}-b-${bIdx}`}
                  block={block}
                  ui={doc.ui}
                  references={doc.references}
                  mediaMap={mediaData.map}
                  metricsData={metricsData}
                  metricsRaw={metricsRaw}
                  fsmHierarchyData={fsmHierarchyData}
                  explorableChartsData={explorableChartsData}
                  visualCompareManifest={visualCompareManifest}
                  visualStoryboardsMap={visualStoryboardsData.map}
                  trainingPipelineSpec={trainingPipelineSpec}
                  trainingSamplesManifest={trainingSamplesManifest}
                  epochEvolutionManifest={epochEvolutionManifest}
                  phase9ExamplesManifest={phase9ExamplesManifest}
                  posNegMatrixManifest={posNegMatrixManifest}
                  trainingAtlasColdCacheSpec={trainingAtlasColdCacheSpec}
                  stage3FrameClipsManifest={stage3FrameClipsManifest}
                  v41V50ChapterSpec={v41V50ChapterSpec}
                  v41V50MediaManifest={v41V50MediaManifest}
                  jepaLitAddendum={jepaLitAddendum}
                  journalMethodologySpec={journalMethodologySpec}
                  annotationExamplesManifest={annotationExamplesManifest}
                  appendixDatasetSpec={appendixDatasetSpec}
                  literatureEntries={literatureData.entries}
                  literatureDecisionTree={literatureData.decisionTree}
                  literatureHydrated={literatureData.hydrated}
                  roadmapData={roadmapV4}
                  onExpandImage={setLightboxItem}
                  onCopyBookmark={handleCopyBookmark}
                  copiedAnchorId={copiedAnchorId}
                />
              ))}

              {/* Insert Literature Honest Verdict Banner right inside Section 7 if hydrated */}
              {section.id === 'sec-7-related-work' && literatureData.hydrated && (literatureData.verdictZh || literatureData.verdictEn) && (
                <aside className="callout-card rail-prose key_takeaway" style={{ marginTop: 18 }}>
                  <div className="callout-header">
                    <span className="callout-badge">
                      <Sparkles size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                      {t('紅隊文獻審計總結判決', 'RED-TEAM AUDIT BOTTOM LINE')}
                    </span>
                  </div>
                  <div className="callout-body">
                    <p>{lang === 'zh' ? literatureData.verdictZh : literatureData.verdictEn}</p>
                  </div>
                </aside>
              )}
            </section>
          ))}

          {/* Full Filterable Google Drive Highlight Cinema & Figure Archive */}
          <HighlightCinemaArchive
            items={mediaData.items}
            showcaseFolderUrl={mediaData.showcaseFolderUrl}
            onExpandImage={setLightboxItem}
          />

          {/* Glossary */}
          {doc.glossary && doc.glossary.length > 0 && (
            <section className="paper-section" id="sec-glossary">
              <div className="section-header">
                <div className="section-kicker">
                  <FileText size={14} />
                  <span>APPENDIX B · GLOSSARY</span>
                </div>
                <h2 className="section-title heading-anchor-row">
                  <span>{doc.ui.glossaryHeading}</span>
                  <button
                    type="button"
                    className={`bookmark-btn ${copiedAnchorId === 'sec-glossary' ? 'copied' : ''}`}
                    onClick={() => handleCopyBookmark('sec-glossary')}
                    title={t('複製術語表書籤連結 (#sec-glossary)', 'Copy glossary permalink (#sec-glossary)')}
                    aria-label={t('複製書籤 #sec-glossary', 'Copy bookmark #sec-glossary')}
                  >
                    {copiedAnchorId === 'sec-glossary' ? '✓' : '#'}
                  </button>
                </h2>
              </div>

              <div className="rail-wide media-grid cols-2" style={{ marginTop: 8 }}>
                {doc.glossary.map((g, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                      <strong style={{ fontSize: '0.94rem', color: 'var(--ink-primary)' }}>{g.term}</strong>
                      {g.symbol && (
                        <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                          <LatexEquation latex={g.symbol} displayMode={false} />
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', lineHeight: 1.56 }}>
                      <RichText text={g.definition} references={doc.references} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* References & Acknowledgments */}
          <section className="paper-section" id="sec-references">
            <div className="section-header">
              <div className="section-kicker">
                <BookOpen size={14} />
                <span>BIBLIOGRAPHY &amp; CITATION</span>
              </div>
              <h2 className="section-title heading-anchor-row">
                <span>{doc.ui.referencesHeading}</span>
                <button
                  type="button"
                  className={`bookmark-btn ${copiedAnchorId === 'sec-references' ? 'copied' : ''}`}
                  onClick={() => handleCopyBookmark('sec-references')}
                  title={t('複製參考文獻書籤連結 (#sec-references)', 'Copy references permalink (#sec-references)')}
                  aria-label={t('複製書籤 #sec-references', 'Copy bookmark #sec-references')}
                >
                  {copiedAnchorId === 'sec-references' ? '✓' : '#'}
                </button>
              </h2>
            </div>

            <ol className="references-list">
              {doc.references.map((ref) => (
                <li key={ref.id} id={`ref-${ref.id}`}>
                  <strong style={{ color: 'var(--ink-primary)' }}>{ref.authors}</strong> ({ref.year}).{' '}
                  <em>{ref.title}</em>. {ref.venue}.{' '}
                  {ref.url && (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                    >
                      {ref.arxivId ? `arXiv:${ref.arxivId}` : 'Link'}
                      <ExternalLink size={11} />
                    </a>
                  )}
                  {ref.relevanceNote && (
                    <div style={{ fontSize: '0.81rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                      {ref.relevanceNote}
                    </div>
                  )}
                </li>
              ))}
            </ol>

            {/* Acknowledgments & BibTeX */}
            <div
              className="rail-prose"
              style={{
                marginTop: 32,
                padding: '20px 22px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', margin: '0 0 8px' }}>
                {doc.acknowledgments.heading}
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', margin: '0 0 16px', lineHeight: 1.65 }}>
                {doc.acknowledgments.text}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                  {doc.acknowledgments.citationHeading}
                </span>
                <button type="button" className="pill-tab" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={handleCopyBibtex}>
                  {copiedBib ? <Check size={13} /> : <Copy size={13} />}
                  {copiedBib ? doc.ui.copiedLabel : doc.ui.copyBibtexLabel}
                </button>
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-code)',
                  border: '1px solid var(--border-hairline)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.76rem',
                  overflowX: 'auto',
                  lineHeight: 1.55,
                  color: 'var(--ink-primary)',
                }}
              >
                {doc.acknowledgments.citationBibtex}
              </pre>
            </div>
          </section>
        </main>
      </div>

      {/* Floating Vic Decision Quick-Jump Stepper when Highlight Mode is Active */}
      {highlightVic && vicCalloutCount > 0 && (
        <div className="vic-spotlight-bar" role="region" aria-label="Vic decision navigator">
          <span className="mono-badge amber">
            <User size={12} />
            {t(`Vic 決策導覽 (${vicJumpIdx + 1}/${vicCalloutCount})`, `Vic's Pivots (${vicJumpIdx + 1}/${vicCalloutCount})`)}
          </span>
          <div style={{ display: 'inline-flex', gap: 4 }}>
            <button type="button" className="pill-tab" style={{ padding: '4px 9px', fontSize: '0.74rem' }} onClick={() => jumpToVicDecision(-1)}>
              <ChevronUp size={13} />
              {t('上一則', 'Prev')}
            </button>
            <button type="button" className="pill-tab active" style={{ padding: '4px 9px', fontSize: '0.74rem' }} onClick={() => jumpToVicDecision(1)}>
              <ChevronDown size={13} />
              {t('下一則', 'Next')}
            </button>
            <button type="button" className="icon-btn" style={{ width: 28, height: 28, padding: 0 }} onClick={() => setHighlightVic(false)} aria-label={t('關閉突顯', 'Close highlight')}>
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="paper-footer">
        <div className="paper-footer-inner">
          <div>
            <strong>{doc.meta.shortTitle}</strong> · Vic Hsu &amp; AI Research Swarm ({doc.meta.publishedDate})
          </div>
          <div>
            {t('以 Distill.pub 科學敘事風格打造 · 靜態部署於 GitHub Pages', 'Built in Distill.pub interactive editorial style · Deployed statically on GitHub Pages')}
          </div>
        </div>
      </footer>

      {/* Bookmark Copy Toast */}
      {bookmarkToast && (
        <div className="bookmark-toast" role="status" aria-live="polite">
          <Check size={14} />
          <span>{bookmarkToast}</span>
        </div>
      )}

      {/* Global Figure Lightbox */}
      <FigureLightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />
    </div>
  );
};

export default App;
