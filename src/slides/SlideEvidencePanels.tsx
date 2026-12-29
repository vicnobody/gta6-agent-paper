import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Square,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  Maximize2,
  Pause,
  Film,
  Layers,
  ShieldAlert,
  Compass,
  Eye,
} from 'lucide-react';
import { resolvePublicAsset } from '../utils/assetUrl';
import { localizeMetric, pickList, pickText, type SlideLang, type SlideUiStrings } from './slideI18n';

export interface LightboxRequest {
  src: string;
  title: string;
  badge?: string;
}

/* =========================================================================
   1. Slide 18: Interactive 48 kHz Playable Audio Sample Soundboard
   ========================================================================= */
export const AudioSoundboardPanel: React.FC<{
  data: any;
  isSlideActive: boolean;
  lang: SlideLang;
  ui: SlideUiStrings;
}> = ({ data, isSlideActive, lang, ui }) => {
  const samples: any[] = Array.isArray(data) ? data : data?.samples ?? [];
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!isSlideActive) {
      Object.values(audioRefs.current).forEach((el) => {
        if (el && !el.paused) {
          el.pause();
          el.currentTime = 0;
        }
      });
      setPlayingId(null);
    }
  }, [isSlideActive]);

  const toggleAudio = (id: string) => {
    const target = audioRefs.current[id];
    if (!target) return;
    if (playingId === id && !target.paused) {
      target.pause();
      target.currentTime = 0;
      setPlayingId(null);
      return;
    }
    // Pause any other currently playing audio sample
    Object.entries(audioRefs.current).forEach(([otherId, el]) => {
      if (otherId !== id && el && !el.paused) {
        el.pause();
        el.currentTime = 0;
      }
    });
    target.currentTime = 0;
    target.play().catch(() => {});
    setPlayingId(id);
  };

  if (samples.length === 0) return null;

  return (
    <div className="sl-soundboard" data-testid="slide-audio-soundboard">
      <div className="sl-panel-head">
        <span className="sl-panel-kicker">
          <Volume2 size={13} />
          <span>{pickText(data?.title, lang) || ui.soundboardTitle}</span>
        </span>
        <span className="sl-panel-meta">{pickText(data?.subtitle, lang) || '48 kHz · Accelerate/vDSP 2048-pt FFT'}</span>
      </div>

      <div className="sl-soundboard-list">
        {samples.map((smp: any, idx: number) => {
          const id = smp.id || `audio-${idx}`;
          const isPlaying = playingId === id;
          const isFp = Boolean(smp.isFalsePositive || smp.kind === 'false_positive' || smp.verdict === 'fp');
          const bars: number[] = Array.isArray(smp.bars) && smp.bars.length > 0
            ? smp.bars
            : [0.2, 0.35, 0.5, 0.85, 0.6, 0.4, 0.72, 0.95, 0.55, 0.3, 0.65, 0.45, 0.8, 0.38, 0.52, 0.25];
          const prog = progressMap[id] ?? 0;

          return (
            <div
              key={id}
              className={`sl-audio-row ${isPlaying ? 'playing' : ''} ${isFp ? 'is-fp' : 'is-real'}`}
              data-testid={`slide-audio-sample-${id}`}
            >
              <audio
                ref={(el) => { audioRefs.current[id] = el; }}
                src={resolvePublicAsset(smp.src)}
                preload="metadata"
                onEnded={() => {
                  setPlayingId((cur) => (cur === id ? null : cur));
                  setProgressMap((m) => ({ ...m, [id]: 0 }));
                }}
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  if (el.duration > 0) {
                    setProgressMap((m) => ({ ...m, [id]: el.currentTime / el.duration }));
                  }
                }}
              />

              <button
                type="button"
                className={`sl-audio-play-btn ${isPlaying ? 'active' : ''}`}
                onClick={() => toggleAudio(id)}
                data-testid={`slide-audio-play-${id}`}
                aria-label={isPlaying ? ui.stopSound : ui.playSound}
              >
                {isPlaying ? <Square size={12} /> : <Play size={12} />}
              </button>

              <div className="sl-audio-info">
                <div className="sl-audio-top">
                  <strong className="sl-audio-title">{pickText(smp.label || smp.title, lang)}</strong>
                  <span className={`sl-audio-badge ${isFp ? 'fp' : 'real'}`}>
                    {isFp ? <AlertTriangle size={10} /> : <CheckCircle2 size={10} />}
                    <span>{pickText(smp.badge, lang) || (isFp ? ui.radioFpBadge : ui.realEventBadge)}</span>
                  </span>
                </div>
                <div className="sl-audio-sub">
                  {smp.freqBand && <span className="sl-audio-freq">{smp.freqBand}</span>}
                  {smp.note && <span>{pickText(smp.note, lang)}</span>}
                </div>
              </div>

              <div className="sl-audio-wave" aria-hidden="true">
                {bars.map((v, bi) => {
                  const pct = bi / Math.max(1, bars.length - 1);
                  const lit = isPlaying && pct <= prog;
                  return (
                    <span
                      key={bi}
                      className={`sl-wave-bar ${lit ? 'lit' : ''} ${isPlaying ? 'anim' : ''}`}
                      style={{ height: `${Math.max(14, Math.round(v * 100))}%` }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================================
   2. Slide 17: Auto-Playing Muted Micro-MP4 GIF-Style QTE Loop Wall
   ========================================================================= */
export const QteLoopWallPanel: React.FC<{
  data: any;
  isSlideActive: boolean;
  lang: SlideLang;
  ui: SlideUiStrings;
  onExpandVideo?: (clip: { src: string; poster?: string; title: string; cue?: string }) => void;
}> = ({ data, isSlideActive, lang, ui, onExpandVideo }) => {
  const clips: any[] = Array.isArray(data) ? data : data?.clips ?? [];
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([id, v]) => {
      if (!v) return;
      if (isSlideActive && !pausedMap[id]) {
        v.play().catch(() => {});
      } else if (!isSlideActive && !v.paused) {
        v.pause();
      }
    });
  }, [isSlideActive, pausedMap]);

  const toggleClip = (id: string) => {
    const v = videoRefs.current[id];
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPausedMap((m) => ({ ...m, [id]: false }));
    } else {
      v.pause();
      setPausedMap((m) => ({ ...m, [id]: true }));
    }
  };

  if (clips.length === 0) return null;
  const gridCls = clips.length <= 4 ? 'sl-qte-wall cols-2' : 'sl-qte-wall cols-3';

  return (
    <div className={gridCls} data-testid="slide-qte-loop-wall">
      {clips.map((clip: any, idx: number) => {
        const id = clip.id || `qte-${idx}`;
        const isPaused = Boolean(pausedMap[id]);
        const title = pickText(clip.title || clip.label, lang);
        const cue = pickText(clip.buttonCue || clip.cue, lang);
        const desc = pickText(clip.desc || clip.note, lang);

        return (
          <div key={id} className="sl-qte-tile" data-testid={`slide-qte-tile-${id}`}>
            <div className="sl-qte-head">
              <strong className="sl-qte-title">{title}</strong>
              {cue && <span className="sl-qte-cue">{cue}</span>}
            </div>

            <div className="sl-qte-video-wrap" onClick={() => toggleClip(id)}>
              <video
                ref={(el) => { videoRefs.current[id] = el; }}
                src={resolvePublicAsset(clip.src)}
                poster={clip.poster ? resolvePublicAsset(clip.poster) : undefined}
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="sl-qte-video"
              />
              <div className="sl-qte-overlay-btns">
                <span className="sl-qte-pill">
                  {isPaused ? <Play size={10} /> : <Pause size={10} />}
                  <span>{isPaused ? ui.play : 'LOOP'}</span>
                </span>
                {onExpandVideo && (
                  <button
                    type="button"
                    className="sl-qte-expand-btn"
                    title={ui.expandClip}
                    onClick={(e) => {
                      e.stopPropagation();
                      onExpandVideo({ src: resolvePublicAsset(clip.src), poster: clip.poster ? resolvePublicAsset(clip.poster) : undefined, title, cue });
                    }}
                  >
                    <Maximize2 size={11} />
                  </button>
                )}
              </div>
            </div>

            {desc && <div className="sl-qte-desc">{desc}</div>}
          </div>
        );
      })}
    </div>
  );
};

/* =========================================================================
   3. Slide 16: FSM v213 Pre-Impact Throttle Cut Telemetry Chart + Video
   ========================================================================= */
const phase18SpecModules = import.meta.glob('../../research/phase18_10pt_evidence_spec.json', {
  eager: true,
}) as Record<string, { default?: any } | any>;

function getRealV213Trace(): any[] {
  const key = Object.keys(phase18SpecModules)[0];
  const mod = key ? phase18SpecModules[key] : null;
  const spec = mod?.default ?? mod;
  const trace = spec?.item6_slide16V213PreImpactThrottleCutTrace?.real28FrameTrace;
  if (Array.isArray(trace) && trace.length >= 4) return trace;
  return [
    { dtSec: -0.33, cmdArcClearM: 3.25, rawR2: 0.22, postCutR2: 0.22, postCutL2: 0.0, v213CutActive: false },
    { dtSec: -0.10, cmdArcClearM: 3.00, rawR2: 0.32, postCutR2: 0.32, postCutL2: 0.0, v213CutActive: false },
    { dtSec: 0.00, cmdArcClearM: 1.50, rawR2: 0.38, postCutR2: 0.00, postCutL2: 0.625, v213CutActive: true },
    { dtSec: 0.07, cmdArcClearM: 0.75, rawR2: 0.42, postCutR2: 0.00, postCutL2: 0.800, v213CutActive: true },
  ];
}

export const ThrottleCutTelemetryPanel: React.FC<{
  data: any;
  lang: SlideLang;
  ui: SlideUiStrings;
}> = ({ data, lang, ui }) => {
  const rawFrames: any[] =
    (Array.isArray(data?.frames) && data.frames.length >= 4 && data.frames) ||
    (Array.isArray(data?.real28FrameTrace) && data.real28FrameTrace.length >= 4 && data.real28FrameTrace) ||
    getRealV213Trace();

  const frames = rawFrames.map((f: any, idx: number) => ({
    t: typeof f.dtSec === 'number' ? f.dtSec : typeof f.t === 'number' ? f.t : idx,
    label: f.label,
    frameIdx: f.frameIdx,
    distM: Number(f.cmdArcClearM ?? f.distM ?? f.dist ?? 0),
    rawR2: Number(f.rawR2 ?? 0),
    cutR2: Number(f.postCutR2 ?? f.cutR2 ?? 0),
    l2: Number(f.postCutL2 ?? f.l2 ?? f.l2Brake ?? 0),
    cutActive: Boolean(f.v213CutActive || (Number(f.rawR2 ?? 0) > 0.15 && Number(f.postCutR2 ?? f.cutR2 ?? 0) <= 0.05)),
  }));

  const cutIndex = frames.findIndex((f) => f.cutActive);
  const [selectedIdx, setSelectedIdx] = useState<number>(cutIndex >= 0 ? cutIndex : Math.floor(frames.length / 2));

  const W = 540;
  const H = 176;
  const padL = 42;
  const padR = 38;
  const padT = 18;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxDist = Math.max(4, ...frames.map((f) => f.distM));
  const xFor = (i: number) => padL + (i / Math.max(1, frames.length - 1)) * plotW;
  const yCtrl = (v: number) => padT + (1 - Math.max(0, Math.min(1, v))) * plotH;
  const yDist = (d: number) => padT + (1 - Math.max(0, Math.min(1, d / maxDist))) * plotH;

  const toPath = (vals: number[], yFn: (v: number) => number) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFn(v).toFixed(1)}`).join(' ');

  const rawPath = toPath(frames.map((f) => f.rawR2), yCtrl);
  const cutPath = toPath(frames.map((f) => f.cutR2), yCtrl);
  const l2Path = toPath(frames.map((f) => f.l2), yCtrl);
  const distPath = toPath(frames.map((f) => f.distM), yDist);

  const cur = frames[Math.min(selectedIdx, frames.length - 1)] || frames[0];
  const cutStartX = cutIndex >= 0 ? xFor(cutIndex) : xFor(Math.floor(frames.length * 0.5));
  const cutEndIdx = frames.reduce((acc, f, idx) => (f.cutActive ? idx : acc), cutIndex);
  const cutEndX = cutEndIdx >= cutIndex && cutIndex >= 0 ? xFor(Math.min(frames.length - 1, cutEndIdx)) : cutStartX + 70;

  return (
    <div className="sl-telemetry-card" data-testid="slide-throttle-telemetry">
      <div className="sl-panel-head">
        <span className="sl-panel-kicker" style={{ color: 'var(--sl-rose)' }}>
          <ShieldAlert size={13} />
          <span>{pickText(data?.title, lang) || ui.telemetryTitle}</span>
        </span>
        <span className="sl-panel-meta">{pickText(data?.badge, lang) || 'FSM v213 · <0.10s Cut · 131f SELL #11 · 0/21 FP'}</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="sl-telemetry-svg" role="img" aria-label={ui.telemetryTitle}>
        <rect x={padL} y={padT} width={plotW} height={plotH} rx="6" fill="#070d1a" stroke="rgba(148,163,184,0.22)" />

        {/* Pre-Impact Cutoff Highlight Zone */}
        <rect
          x={cutStartX}
          y={padT}
          width={Math.max(24, cutEndX - cutStartX)}
          height={plotH}
          fill="rgba(251, 113, 133, 0.16)"
        />
        <line x1={cutStartX} y1={padT} x2={cutStartX} y2={padT + plotH} stroke="#fb7185" strokeWidth="1.4" strokeDasharray="4 3" />
        <text x={cutStartX + 4} y={padT + 12} fill="#fda4af" fontSize="8.8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
          &lt;0.10s CUT!
        </text>

        {/* Grid lines */}
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={padL} y1={yCtrl(v)} x2={padL + plotW} y2={yCtrl(v)} stroke="rgba(148,163,184,0.12)" />
            <text x={padL - 5} y={yCtrl(v) + 3} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              {v.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Right axis: Distance (m) */}
        <text x={padL + plotW + 5} y={padT + 8} fill="#38bdf8" fontSize="8.2" fontFamily="JetBrains Mono, monospace">{maxDist.toFixed(0)}m</text>
        <text x={padL + plotW + 5} y={padT + plotH} fill="#38bdf8" fontSize="8.2" fontFamily="JetBrains Mono, monospace">0m</text>

        {/* Curves */}
        <path d={distPath} fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="3 3" opacity="0.85" />
        <path d={rawPath} fill="none" stroke="#fbbf24" strokeWidth="2.1" strokeDasharray="5 3" />
        <path d={cutPath} fill="none" stroke="#34d399" strokeWidth="2.6" />
        <path d={l2Path} fill="none" stroke="#fb7185" strokeWidth="2.2" />

        {/* Interactive scrubber markers */}
        <line x1={xFor(selectedIdx)} y1={padT} x2={xFor(selectedIdx)} y2={padT + plotH} stroke="#f8fafc" strokeWidth="1.2" opacity="0.6" />
        <circle cx={xFor(selectedIdx)} cy={yCtrl(cur.cutR2)} r="4.2" fill="#34d399" stroke="#0f172a" strokeWidth="1.4" />
        <circle cx={xFor(selectedIdx)} cy={yCtrl(cur.l2)} r="3.8" fill="#fb7185" stroke="#0f172a" strokeWidth="1.2" />

        {/* X axis ticks */}
        {frames.map((f, i) =>
          i % Math.max(1, Math.floor(frames.length / 5)) === 0 || i === frames.length - 1 ? (
            <text key={i} x={xFor(i)} y={H - 7} textAnchor="middle" fill="#94a3b8" fontSize="8.4" fontFamily="JetBrains Mono, monospace">
              {typeof f.t === 'number' ? `${f.t >= 0 ? '+' : ''}${f.t.toFixed(2)}s` : f.label || `F${i}`}
            </text>
          ) : null
        )}
      </svg>

      <div className="sl-telemetry-footer">
        <div className="sl-telemetry-legend">
          <span style={{ color: '#fbbf24' }}>--- Raw R2: {cur.rawR2.toFixed(2)}</span>
          <span style={{ color: '#34d399' }}>━ Cut R2: {cur.cutR2.toFixed(2)}</span>
          <span style={{ color: '#fb7185' }}>━ L2 Brake: {cur.l2.toFixed(2)}</span>
          <span style={{ color: '#38bdf8' }}>··· Dist: {cur.distM.toFixed(2)}m</span>
        </div>
        <input
          type="range"
          className="distill-slider"
          min={0}
          max={frames.length - 1}
          step={1}
          value={selectedIdx}
          aria-label="Inspect pre-impact frame"
          onChange={(e) => setSelectedIdx(Number(e.target.value))}
          style={{ width: 120 }}
        />
      </div>
    </div>
  );
};

/* =========================================================================
   4. Slide 23: 8-Slot `8D nav_cond` Tensor Anatomy Strip
   ========================================================================= */
export const NavCondAnatomyStrip: React.FC<{
  data: any;
  lang: SlideLang;
  ui: SlideUiStrings;
}> = ({ data, lang, ui }) => {
  const dims: any[] = Array.isArray(data) ? data : data?.dims ?? data?.slots ?? [];
  if (dims.length === 0) return null;

  return (
    <div className="sl-navcond-box" data-testid="slide-navcond-anatomy">
      <div className="sl-panel-head">
        <span className="sl-panel-kicker" style={{ color: 'var(--sl-emerald)' }}>
          <Compass size={13} />
          <span>{pickText(data?.title, lang) || ui.navCondTitle}</span>
        </span>
        <span className="sl-zero-guard-pill">
          {pickText(data?.zeroRuleBadge || data?.zeroRule, lang) || ui.zeroAtZeroBadge}
        </span>
      </div>

      <div className="sl-navcond-grid">
        {dims.map((d: any, idx: number) => (
          <div key={idx} className="sl-navcond-cell" data-testid={`slide-navcond-dim-${idx}`}>
            <div className="sl-navcond-idx">
              <span>[{d.index ?? idx}]</span>
              <span className="sl-navcond-name">{d.name}</span>
            </div>
            <div className="sl-navcond-desc">{pickText(d.meaning || d.desc || d.label, lang)}</div>
            {d.range && <div className="sl-navcond-range">{d.range}</div>}
          </div>
        ))}
      </div>
    </div>
  );
};

/* =========================================================================
   5. Slide 22: Anti-Blur Smoking-Gun Dream Proof Switcher
   ========================================================================= */
export const AntiBlurProofsStrip: React.FC<{
  data: any;
  lang: SlideLang;
  ui: SlideUiStrings;
  onZoom: (req: LightboxRequest) => void;
}> = ({ data, lang, ui, onZoom }) => {
  const items: any[] = Array.isArray(data) ? data : data?.crops ?? data?.samples ?? [];
  const [activeIdx, setActiveIdx] = useState<number>(0);

  if (items.length === 0) return null;
  const active = items[Math.min(activeIdx, items.length - 1)] || items[0];

  return (
    <div className="sl-antiblur-card" data-testid="slide-antiblur-proofs">
      <div className="sl-panel-head">
        <span className="sl-panel-kicker" style={{ color: 'var(--sl-emerald)' }}>
          <Eye size={13} />
          <span>{pickText(data?.title, lang) || ui.antiBlurTitle}</span>
        </span>
        <div className="sl-mini-tabs">
          {items.map((it: any, idx: number) => (
            <button
              key={it.id || idx}
              type="button"
              className={`sl-mini-tab ${idx === activeIdx ? 'active' : ''}`}
              data-testid={`slide-antiblur-tab-${idx}`}
              onClick={() => setActiveIdx(idx)}
            >
              {pickText(it.tabLabel || it.shortLabel, lang) || `#${idx + 1}`}
            </button>
          ))}
        </div>
      </div>

      <div
        className="sl-antiblur-img-well"
        onClick={() =>
          onZoom({
            src: resolvePublicAsset(active.src),
            title: pickText(active.label || active.caption, lang),
            badge: localizeMetric(active.metric || active.badge, lang),
          })
        }
      >
        <img
          src={resolvePublicAsset(active.src)}
          alt={pickText(active.label || active.caption, lang)}
          className="sl-proof-img"
          loading="lazy"
        />
        <span className="sl-antiblur-zoom-pill">
          <Maximize2 size={11} /> 85vh
        </span>
      </div>

      <div className="sl-antiblur-caption">
        {(active.metric || active.oppDiv5f) && (
          <span className="sl-act-pill" style={{ fontSize: '0.66rem', padding: '1px 7px', flexShrink: 0 }}>
            {active.metric ? localizeMetric(active.metric, lang) : `oppDiv ${active.oppDiv5f}`}
          </span>
        )}
        <span>{pickText(active.caption || active.label, lang)}</span>
      </div>
    </div>
  );
};

/* =========================================================================
   6. Slide 12: HSV Optical Flow Color-Wheel Guide + 4-Sample Switcher
   ========================================================================= */
export const OpticalFlowGuideCard: React.FC<{
  guide: any;
  lang: SlideLang;
  ui: SlideUiStrings;
}> = ({ guide, lang, ui }) => {
  const rules: string[] = pickList(guide?.rules, lang);
  const legendItems = [
    { color: '#ef4444', txt: pickText(guide?.rightLabel, lang) || ui.flowRight },
    { color: '#22d3ee', txt: pickText(guide?.leftLabel, lang) || ui.flowLeft },
    { color: '#22c55e', txt: pickText(guide?.downLabel, lang) || ui.flowDown },
    { color: '#a855f7', txt: pickText(guide?.upLabel, lang) || ui.flowUp },
    { color: '#0f172a', border: '#64748b', txt: pickText(guide?.zeroLabel, lang) || ui.flowZero },
  ];

  return (
    <div className="sl-flow-guide" data-testid="slide-flow-guide">
      <div className="sl-flow-wheel-col">
        <div className="sl-hsv-wheel" role="img" aria-label={ui.hsvWheelTitle}>
          <div className="sl-hsv-center">0</div>
        </div>
        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.62rem', color: 'var(--sl-ink-muted)', textAlign: 'center', fontWeight: 700 }}>
          {ui.hsvWheelTitle}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0, flex: 1 }}>
        <div className="sl-flow-legend-pills">
          {legendItems.map((it, idx) => (
            <span key={idx} className="sl-flow-pill">
              <span
                className="sl-flow-dot"
                style={{ background: it.color, border: it.border ? `1px solid ${it.border}` : undefined }}
              />
              <span>{it.txt}</span>
            </span>
          ))}
        </div>
        {rules.length > 0 && (
          <ul className="sl-flow-rules">
            {rules.map((r, i) => (
              <li key={i}>
                <span className="sl-bullet-dot" style={{ width: 5, height: 5, marginTop: '0.48em' }} />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export const OpticalFlowMediaSwitcher: React.FC<{
  samples: any[];
  videoNode: React.ReactNode;
  lang: SlideLang;
  ui: SlideUiStrings;
  onZoom: (req: LightboxRequest) => void;
}> = ({ samples, videoNode, lang, ui, onZoom }) => {
  const [mode, setMode] = useState<'video' | 'samples'>('video');
  const [sampleIdx, setSampleIdx] = useState<number>(0);

  const curSample = samples[Math.min(sampleIdx, samples.length - 1)] || samples[0];

  return (
    <div className="sl-flow-switcher" data-testid="slide-flow-switcher">
      <div className="sl-flow-mode-bar">
        <button
          type="button"
          className={`sl-mini-tab ${mode === 'video' ? 'active' : ''}`}
          data-testid="slide-flow-mode-video"
          onClick={() => setMode('video')}
        >
          <Film size={11} />
          <span>{ui.liveFlowVideo}</span>
        </button>
        <button
          type="button"
          className={`sl-mini-tab ${mode === 'samples' ? 'active' : ''}`}
          data-testid="slide-flow-mode-samples"
          onClick={() => setMode('samples')}
        >
          <Layers size={11} />
          <span>{ui.flowSamplesBtn(samples.length)}</span>
        </button>
        {mode === 'samples' && (
          <div className="sl-mini-tabs" style={{ marginLeft: 'auto' }}>
            {samples.map((s: any, i: number) => (
              <button
                key={s.id || i}
                type="button"
                className={`sl-mini-tab ${i === sampleIdx ? 'active' : ''}`}
                data-testid={`slide-flow-sample-tab-${i}`}
                onClick={() => setSampleIdx(i)}
              >
                {pickText(s.shortLabel || s.tabLabel, lang) || `#${i + 1}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {mode === 'video' ? (
        <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex' }}>{videoNode}</div>
      ) : (
        curSample && (
          <div
            className="sl-proof-card"
            data-testid={`slide-flow-sample-${curSample.id || sampleIdx}`}
            onClick={() =>
              onZoom({
                src: resolvePublicAsset(curSample.src),
                title: pickText(curSample.label || curSample.caption, lang),
                badge: pickText(curSample.badge, lang),
              })
            }
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              {curSample.badge && (
                <span className="sl-act-pill" style={{ fontSize: '0.7rem', padding: '2px 9px' }}>
                  {pickText(curSample.badge, lang)}
                </span>
              )}
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem', color: 'var(--sl-cyan)', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700, marginLeft: 'auto' }}>
                <Maximize2 size={11} /> 85vh
              </span>
            </div>
            <div className="sl-proof-media-well">
              <img
                src={resolvePublicAsset(curSample.src)}
                alt={pickText(curSample.label || curSample.caption, lang)}
                className="sl-proof-img"
                loading="lazy"
              />
            </div>
            <div className="sl-proof-footer">
              <div className="sl-proof-caption">{pickText(curSample.label || curSample.caption, lang)}</div>
              {(curSample.check || (curSample.label && curSample.caption)) && (
                <div className="sl-proof-bullet">
                  <span className="sl-bullet-dot" style={{ marginTop: '0.45em', width: 6, height: 6 }} />
                  <span>{pickText(curSample.check || curSample.caption, lang)}</span>
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
};
