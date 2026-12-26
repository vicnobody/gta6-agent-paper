import React, { useMemo, useState } from 'react';
import { Film, Image as ImageIcon, Layers, ExternalLink } from 'lucide-react';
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

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category).filter(Boolean))),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (stageFilter !== 'all' && item.stage !== stageFilter) return false;
      if (kindFilter === 'video' && !isVideo(item)) return false;
      if (kindFilter === 'image' && isVideo(item)) return false;
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      return true;
    });
  }, [items, stageFilter, kindFilter, catFilter]);

  if (!items || items.length === 0) return null;

  const videoCount = items.filter(isVideo).length;
  const imageCount = items.length - videoCount;

  return (
    <section className="paper-section" id="sec-media-cinema">
      <div className="section-header">
        <div className="section-kicker">
          <Film size={14} />
          <span>{t('EMPIRICAL ARCHIVE · 實機精華影片與圖庫', 'EMPIRICAL ARCHIVE · HIGHLIGHT CINEMA & FIGURE GALLERY')}</span>
        </div>
        <h2 className="section-title">
          {t('全階段實機精華影片庫與架構圖表（Google Drive 串流）', 'Full-Stage Highlight Cinema & Architectural Figures')}
        </h2>
        <p className="section-lead">
          {t(
            '依階段、失敗反例或突破驗證篩選全部實機錄影與實驗圖表。為維持網頁秒開體驗，影片僅於點擊「播放」後按需載入 Google Drive 播放器。',
            'Filter all curated PS5 footage and experimental figures by stage or outcome. For instant page loads, Google Drive iframes mount strictly on-demand upon click.'
          )}
        </p>
        {showcaseFolderUrl && (
          <div style={{ marginTop: 12 }}>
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
          </div>
        )}
      </div>

      <div className="distill-wide">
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
              {t(`全部階段 (${items.length})`, `All Stages (${items.length})`)}
            </button>
            {[1, 2, 3, 4].map((st) => {
              const cnt = items.filter((i) => i.stage === st).length;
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
