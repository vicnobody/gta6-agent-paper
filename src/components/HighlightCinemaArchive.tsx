import React, { useMemo, useState } from 'react';
import { Film, Image as ImageIcon, Layers, ExternalLink, Sparkles, Archive } from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { MediaItem } from '../types/paper';
import { MediaCard } from './MediaGallery';

interface HighlightCinemaArchiveProps {
  items: MediaItem[];
  showcaseFolderUrl?: string;
  onExpandImage: (item: MediaItem) => void;
}

export const HighlightCinemaArchive: React.FC<HighlightCinemaArchiveProps> = ({
  items,
  showcaseFolderUrl,
  onExpandImage,
}) => {
  const { t } = useApp();
  const hasEssentialMetadata = useMemo(
    () => items.some((i) => i.featuredEssential === true),
    [items]
  );

  // Default to high-signal Essential Signature Clips when manifest marks featuredEssential
  const [showFullArchive, setShowFullArchive] = useState<boolean>(!hasEssentialMetadata);
  const [stageFilter, setStageFilter] = useState<'all' | number>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'video' | 'image'>('all');
  const [catFilter, setCatFilter] = useState<string>('all');

  const isVideo = (item: MediaItem) => {
    if (item.kind === 'video') return true;
    if (item.kind === 'image') return false;
    return Boolean(item.embedUrl && item.category !== 'architecture' && item.category !== 'benchmark');
  };

  const CATEGORY_LABELS: Record<string, { zh: string; en: string }> = {
    failure: { zh: '失敗實證 (Failure)', en: 'Failure' },
    breakthrough: { zh: '突破驗證 (Breakthrough)', en: 'Breakthrough' },
    sprint: { zh: '12Hr 衝刺 (Sprint)', en: '12Hr Sprint' },
    architecture: { zh: '架構圖 (Architecture)', en: 'Architecture' },
    benchmark: { zh: '實驗圖表 (Benchmark)', en: 'Benchmark' },
  };

  const formatCategory = (c: string) => {
    const entry = CATEGORY_LABELS[c.toLowerCase()];
    return entry ? t(entry.zh, entry.en) : c;
  };

  const baseItems = useMemo(() => {
    if (showFullArchive || !hasEssentialMetadata) return items;
    return items.filter((i) => i.featuredEssential === true);
  }, [items, showFullArchive, hasEssentialMetadata]);

  const categories = useMemo(
    () => Array.from(new Set(baseItems.map((i) => i.category).filter(Boolean))),
    [baseItems]
  );

  const filtered = useMemo(() => {
    return baseItems.filter((item) => {
      if (stageFilter !== 'all' && item.stage !== stageFilter) return false;
      if (kindFilter === 'video' && !isVideo(item)) return false;
      if (kindFilter === 'image' && isVideo(item)) return false;
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      return true;
    });
  }, [baseItems, stageFilter, kindFilter, catFilter]);

  if (!items || items.length === 0) return null;

  const essentialCount = items.filter((i) => i.featuredEssential === true).length;
  const videoCount = baseItems.filter(isVideo).length;
  const imageCount = baseItems.length - videoCount;

  return (
    <section className="paper-section" id="sec-media-cinema">
      <div className="section-header full-span">
        <div className="section-kicker">
          <Film size={14} />
          <span>{t('EMPIRICAL CINEMA · 精選代表實機影片庫', 'EMPIRICAL CINEMA · CURATED SIGNATURE FOOTAGE')}</span>
        </div>
        <h2 className="section-title">
          {showFullArchive || !hasEssentialMetadata
            ? t('全階段研究素材庫（實機影片與原始圖表）', 'Full Research Media Archive (All Footage & Figures)')
            : t(
                `精選代表影片庫（${essentialCount} 支核心實機與導讀，每支聚焦關鍵問題與突破）`,
                `Curated Signature Cinema (${essentialCount} Essential Clips & Explainers)`
              )}
        </h2>
        <p className="section-lead">
          {t(
            '所有實機影片皆支援原生 HTML5 播放器（即時拖曳進度、倍速切換、全螢幕），並保留 Google Drive 公開備份。預設僅呈現最具代表性的關鍵轉折片段，可隨時展開全部研究素材。',
            'Every clip streams via native HTML5 video (instant scrubbing, speed toggle, fullscreen) with Google Drive mirrors. Defaults to essential high-signal clips; expand anytime for the full archive.'
          )}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: 14 }}>
          {hasEssentialMetadata && (
            <button
              type="button"
              className={`pill-tab ${!showFullArchive ? 'active' : ''}`}
              onClick={() => {
                setShowFullArchive(false);
                setStageFilter('all');
                setKindFilter('all');
                setCatFilter('all');
              }}
            >
              <Sparkles size={13} />
              {t(`精選代表片段 (${essentialCount})`, `Signature Essential Clips (${essentialCount})`)}
            </button>
          )}
          {hasEssentialMetadata && (
            <button
              type="button"
              className={`pill-tab ${showFullArchive ? 'active' : ''}`}
              onClick={() => {
                setShowFullArchive(true);
                setStageFilter('all');
                setKindFilter('all');
                setCatFilter('all');
              }}
            >
              <Archive size={13} />
              {t(`展開完整研究素材庫 (${items.length} 項)`, `Show Full Archive (${items.length} Items)`)}
            </button>
          )}
          {showcaseFolderUrl && (
            <a
              href={showcaseFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-tab"
              style={{ textDecoration: 'none' }}
            >
              {t(
                `開啟公開 Google Drive 精華資料夾 (${items.length} 項素材)`,
                `Open Public Google Drive Showcase Folder (${items.length} Curated Assets)`
              )}
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>

      <div className="rail-wide">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            padding: '14px 16px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '20px',
          }}
        >
          <div className="pill-tabs">
            <button type="button" className={`pill-tab ${stageFilter === 'all' ? 'active' : ''}`} onClick={() => setStageFilter('all')}>
              <Layers size={13} />
              {t(`全部階段 (${baseItems.length})`, `All Stages (${baseItems.length})`)}
            </button>
            {[1, 2, 3, 4].map((st) => {
              const cnt = baseItems.filter((i) => i.stage === st).length;
              if (cnt === 0) return null;
              return (
                <button
                  key={st}
                  type="button"
                  className={`pill-tab ${stageFilter === st ? 'active' : ''}`}
                  onClick={() => setStageFilter(st)}
                >
                  Stage {st} ({cnt})
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            {imageCount > 0 && (
              <div className="pill-tabs">
                <button type="button" className={`pill-tab ${kindFilter === 'all' ? 'active' : ''}`} onClick={() => setKindFilter('all')}>
                  {t('全部', 'All')}
                </button>
                <button type="button" className={`pill-tab ${kindFilter === 'video' ? 'active' : ''}`} onClick={() => setKindFilter('video')}>
                  <Film size={13} />
                  {t(`影片 (${videoCount})`, `Videos (${videoCount})`)}
                </button>
                <button type="button" className={`pill-tab ${kindFilter === 'image' ? 'active' : ''}`} onClick={() => setKindFilter('image')}>
                  <ImageIcon size={13} />
                  {t(`圖表 (${imageCount})`, `Figures (${imageCount})`)}
                </button>
              </div>
            )}

            {categories.length > 1 && (
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                aria-label="Filter media category"
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-medium)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink-primary)',
                  fontSize: '0.8rem',
                }}
              >
                <option value="all">{t('全部類型', 'All Categories')}</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {formatCategory(c)}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className={`media-grid ${filtered.length === 1 ? 'cols-1' : filtered.length === 2 || filtered.length === 4 ? 'cols-2' : 'cols-3'}`}>
          {filtered.map((item) => (
            <MediaCard key={item.id} item={item} onExpandImage={onExpandImage} />
          ))}
        </div>
      </div>
    </section>
  );
};
