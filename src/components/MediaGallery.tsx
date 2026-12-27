import React, { useEffect, useRef, useState } from 'react';
import { Play, ExternalLink, Maximize2, X, Film, Image as ImageIcon, AlertCircle, Sparkles } from 'lucide-react';
import { useApp } from '../utils/i18n';
import type { MediaItem } from '../types/paper';

function resolveLocalAsset(path?: string): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const clean = path.replace(/^\/+/, '').replace(/^public\//, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}

function makePlaceholderSvg(title: string, stage: number): string {
  const safe = title.replace(/[<>&"']/g, '').slice(0, 42);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#131926"/><rect x="20" y="20" width="600" height="320" rx="12" fill="#1b2335" stroke="#334155"/><text x="320" y="165" text-anchor="middle" fill="#60a5fa" font-family="monospace" font-size="16" font-weight="700">STAGE ${stage} · MEDIA ARCHIVE</text><text x="320" y="198" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-size="14">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function isVideoItem(item: MediaItem): boolean {
  if (item.kind === 'video') return true;
  if (item.kind === 'image') return false;
  if (item.embedUrl && /\/preview/.test(item.embedUrl)) {
    const t = `${item.id} ${item.title_en} ${item.duration_or_dims || ''}`.toLowerCase();
    if (
      item.category === 'architecture' ||
      item.category === 'benchmark' ||
      /\.(png|jpg|jpeg|webp|svg)/.test(t) ||
      /\d+x\d+/.test(item.duration_or_dims || '')
    ) {
      return false;
    }
    return true;
  }
  return false;
}

const CategoryBadge: React.FC<{ category: string }> = ({ category }) => {
  const { t } = useApp();
  const c = category.toLowerCase();
  if (c === 'failure') {
    return (
      <span className="mono-badge crimson">
        <AlertCircle size={11} />
        {t('失敗實證', 'Failure')}
      </span>
    );
  }
  if (c === 'breakthrough') {
    return (
      <span className="mono-badge emerald">
        <Sparkles size={11} />
        {t('突破驗證', 'Breakthrough')}
      </span>
    );
  }
  if (c === 'sprint') {
    return <span className="mono-badge amber">{t('12Hr 衝刺', '12Hr Sprint')}</span>;
  }
  if (c === 'architecture') {
    return <span className="mono-badge violet">{t('架構圖', 'Architecture')}</span>;
  }
  return <span className="mono-badge primary">{t('實驗圖表', 'Benchmark')}</span>;
};

interface ResilientImageProps {
  item: MediaItem;
  alt: string;
  className?: string;
  preferLocalFirst?: boolean;
}

const ResilientMediaImage: React.FC<ResilientImageProps> = ({
  item,
  alt,
  className,
  preferLocalFirst = true,
}) => {
  const localSrc = resolveLocalAsset(item.fallbackLocalPath);
  const remoteSrc = item.imageUrl;
  const placeholder = makePlaceholderSvg(alt, item.stage);

  const candidates = (preferLocalFirst ? [localSrc, remoteSrc, placeholder] : [remoteSrc, localSrc, placeholder]).filter(
    Boolean
  ) as string[];

  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [item.id, localSrc, remoteSrc]);

  const currentSrc = candidates[Math.min(idx, candidates.length - 1)];

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => {
        setIdx((prev) => (prev + 1 < candidates.length ? prev + 1 : prev));
      }}
    />
  );
};

interface MediaCardProps {
  item: MediaItem;
  onExpandImage: (item: MediaItem) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({ item, onExpandImage }) => {
  const { lang, t } = useApp();
  const [playing, setPlaying] = useState(false);
  const [streamFailed, setStreamFailed] = useState(false);
  const [rate, setRate] = useState<number>(1);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const video = isVideoItem(item);
  const title = lang === 'zh' ? item.title_zh : item.title_en;
  const caption = lang === 'zh' ? item.caption_zh : item.caption_en;
  const decisionNote = lang === 'zh' ? item.decision_note_zh : item.decision_note_en;
  const keyProblem = lang === 'zh' ? item.keyProblem_zh : item.keyProblem_en;
  const highlightMoment = lang === 'zh' ? item.highlightMoment_zh : item.highlightMoment_en;
  const takeaway = lang === 'zh' ? item.takeaway_zh : item.takeaway_en;
  const hasStoryBeats = Boolean(keyProblem || highlightMoment || takeaway);
  const localPoster = resolveLocalAsset(item.fallbackLocalPath) || item.imageUrl;
  const resolvedStreamUrl = resolveLocalAsset(item.streamUrl);
  const useNativeStream = Boolean(video && resolvedStreamUrl && !streamFailed);
  const canPlayInline = Boolean(video && (resolvedStreamUrl || item.embedUrl));

  const setSpeed = (nextRate: number) => {
    setRate(nextRate);
    if (videoRef.current) videoRef.current.playbackRate = nextRate;
  };

  return (
    <article className="media-card">
      <div className="media-poster-wrap">
        {canPlayInline && playing ? (
          useNativeStream && resolvedStreamUrl ? (
            <video
              key={resolvedStreamUrl}
              ref={videoRef}
              className="media-iframe"
              controls
              playsInline
              autoPlay
              preload="metadata"
              poster={localPoster}
              src={resolvedStreamUrl}
              onLoadedMetadata={() => {
                if (videoRef.current) {
                  videoRef.current.playbackRate = rate;
                  videoRef.current.play().catch(() => {});
                }
              }}
              onError={() => setStreamFailed(true)}
              style={{ background: '#05070c', objectFit: 'contain' }}
            />
          ) : item.embedUrl ? (
            <iframe
              className="media-iframe"
              src={item.embedUrl}
              title={title}
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          ) : null
        ) : (
          <>
            <ResilientMediaImage item={item} alt={title} className="media-poster-img" preferLocalFirst={true} />
            {canPlayInline ? (
              <button
                type="button"
                className="media-play-overlay"
                onClick={() => setPlaying(true)}
                aria-label={`${t('播放影片', 'Play video')}: ${title}`}
              >
                <div className="media-play-circle">
                  <Play size={22} fill="#ffffff" style={{ marginLeft: 2 }} />
                </div>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, fontFamily: 'var(--font-mono)', letterSpacing: '0.04em' }}>
                  {t('點擊立即播放實機影片', 'PLAY VIDEO INLINE')}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="media-play-overlay"
                onClick={() => onExpandImage(item)}
                style={{ background: 'linear-gradient(180deg, transparent 55%, rgba(10,13,20,0.68) 100%)', justifyContent: 'flex-end', paddingBottom: 12 }}
                aria-label={`${t('放大檢視圖表', 'Expand figure')}: ${title}`}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  <Maximize2 size={13} />
                  {t('點擊全螢幕放大', 'Click to Zoom')}
                </span>
              </button>
            )}
          </>
        )}
      </div>

      <div className="media-card-body">
        <div className="media-badges-row">
          <span className="mono-badge muted">
            {video ? <Film size={11} /> : <ImageIcon size={11} />}
            Stage {item.stage}
          </span>
          <CategoryBadge category={item.category} />
          {item.duration_or_dims && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)', marginLeft: 'auto' }}>
              {item.duration_or_dims}
            </span>
          )}
        </div>

        <h4 className="media-card-title">{title}</h4>

        {hasStoryBeats ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', flex: 1 }}>
            {keyProblem && (
              <div
                style={{
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-crimson-soft)',
                  borderLeft: '3px solid var(--accent-crimson)',
                  fontSize: '0.8rem',
                  lineHeight: 1.48,
                  color: 'var(--ink-primary)',
                }}
              >
                <strong style={{ color: 'var(--accent-crimson)', marginRight: 5 }}>
                  {t('關鍵問題點：', 'Key Problem:')}
                </strong>
                {keyProblem}
              </div>
            )}
            {highlightMoment && (
              <div
                style={{
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-primary-soft)',
                  borderLeft: '3px solid var(--accent-primary)',
                  fontSize: '0.8rem',
                  lineHeight: 1.48,
                  color: 'var(--ink-primary)',
                }}
              >
                <strong style={{ color: 'var(--accent-primary)', marginRight: 5 }}>
                  {t('必看亮點：', 'Watch For:')}
                </strong>
                {highlightMoment}
              </div>
            )}
            {takeaway && (
              <div
                style={{
                  marginTop: 'auto',
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-amber-soft)',
                  borderLeft: '3px solid var(--accent-amber)',
                  fontSize: '0.8rem',
                  lineHeight: 1.48,
                  color: 'var(--ink-primary)',
                }}
              >
                <strong style={{ color: 'var(--accent-amber)', marginRight: 5 }}>
                  {t('促成決策／結果：', 'Takeaway:')}
                </strong>
                {takeaway}
              </div>
            )}
          </div>
        ) : (
          <>
            <p className="media-card-caption">{caption}</p>

            {decisionNote && (
              <div className="media-decision-note">
                <strong style={{ color: 'var(--accent-amber)', marginRight: 5 }}>
                  {t('決策筆記：', 'Insight:')}
                </strong>
                {decisionNote}
              </div>
            )}
          </>
        )}

        <div className="media-card-actions">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            {canPlayInline ? (
              <button
                type="button"
                className="pill-tab"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? t('收起播放器', 'Close Player') : t('站內播放', 'Play Inline')}
              </button>
            ) : (
              <button
                type="button"
                className="pill-tab"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                onClick={() => onExpandImage(item)}
              >
                <Maximize2 size={12} />
                {t('放大檢視', 'Inspect')}
              </button>
            )}

            {playing && useNativeStream && (
              <div style={{ display: 'inline-flex', gap: 3 }}>
                {[1, 1.5, 2].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`pill-tab ${rate === r ? 'active' : ''}`}
                    style={{ padding: '2px 6px', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}
                    onClick={() => setSpeed(r)}
                  >
                    {r}×
                  </button>
                ))}
              </div>
            )}
          </div>

          {item.viewUrl && (
            <a
              href={item.viewUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-mono)', fontSize: '0.73rem' }}
            >
              {t('Google Drive 備份', 'Drive Mirror')}
              <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
};

export const FigureLightbox: React.FC<{ item: MediaItem | null; onClose: () => void }> = ({
  item,
  onClose,
}) => {
  const { lang, t } = useApp();

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const title = lang === 'zh' ? item.title_zh : item.title_en;
  const caption = lang === 'zh' ? item.caption_zh : item.caption_en;

  return (
    <div className="lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="lightbox-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="mono-badge muted">Stage {item.stage}</span>
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.08rem' }}>{title}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {item.viewUrl && (
              <a
                href={item.viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-tab"
                style={{ textDecoration: 'none' }}
              >
                {t('原檔檢視', 'Source')} <ExternalLink size={12} />
              </a>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t('關閉', 'Close')}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="lightbox-img-stage">
          <ResilientMediaImage item={item} alt={title} preferLocalFirst={true} />
        </div>

        <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-hairline)', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
          {caption}
        </div>
      </div>
    </div>
  );
};

interface InlineMediaGalleryProps {
  title: string;
  subtitle?: string;
  layout?: 'grid_2' | 'grid_3' | 'spotlight' | 'comparison';
  items: MediaItem[];
  onExpandImage: (item: MediaItem) => void;
}

export const InlineMediaGallery: React.FC<InlineMediaGalleryProps> = ({
  title,
  subtitle,
  layout = 'grid_2',
  items,
  onExpandImage,
}) => {
  const { t } = useApp();
  if (!items || items.length === 0) return null;

  // Smart balanced column count so 2 or 4 items ALWAYS span 100% of the unified 1060px rail with ZERO right-side gap
  const count = items.length;
  let colClass = 'cols-2';
  if (count === 1 || layout === 'spotlight') {
    colClass = 'cols-1';
  } else if (count === 2 || count === 4 || layout === 'grid_2' || layout === 'comparison') {
    colClass = 'cols-2';
  } else if (layout === 'grid_3' && count >= 3) {
    colClass = 'cols-3';
  }

  return (
    <div className="rail-wide" style={{ marginTop: 24, marginBottom: 34 }}>
      <div style={{ marginBottom: 14 }}>
        <div className="widget-eyebrow" style={{ marginBottom: 4 }}>
          <Film size={13} />
          <span>{t('實機精華媒體與證據圖庫', 'EMPIRICAL MEDIA & HIGHLIGHT GALLERY')}</span>
        </div>
        <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.22rem', margin: '0 0 4px', color: 'var(--ink-primary)' }}>
          {title}
        </h4>
        {subtitle && (
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>{subtitle}</p>
        )}
      </div>

      <div className={`media-grid ${colClass}`}>
        {items.map((item) => (
          <MediaCard key={item.id} item={item} onExpandImage={onExpandImage} />
        ))}
      </div>
    </div>
  );
};
