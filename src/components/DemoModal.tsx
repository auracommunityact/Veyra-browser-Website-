import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Columns2,
  Zap,
  Download,
} from 'lucide-react';
import { ENGINE_VISUAL_URL } from '../data/veyraData';

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateDownload: () => void;
}

const DEMO_SCENES = [
  {
    id: 'engine',
    index: '01',
    title: 'Sub-Second Cold Start & Low RAM Architecture',
    caption:
      'Veyra starts in 0.38s and suspends inactive tabs automatically, reclaiming up to 71% of system memory compared to traditional browsers.',
    metric: '0.38s launch · 310 MB baseline',
  },
  {
    id: 'split',
    index: '02',
    title: 'Native Split-Screen & Vertical Tab Workspace',
    caption:
      'Drag any tab into a side-by-side pane and toggle the collapsible vertical rail to keep 30+ research tabs readable without truncation.',
    metric: 'Zero window juggling',
  },
  {
    id: 'shield',
    index: '03',
    title: 'Veyra Shield Network-Level Ad & Tracker Blocking',
    caption:
      'Ad networks, session replay scripts, and fingerprinting APIs are dropped before the DOM parses—requiring zero third-party extensions.',
    metric: '99.4% trackers blocked by default',
  },
];

export const DemoModal: React.FC<DemoModalProps> = ({
  isOpen,
  onClose,
  onNavigateDownload,
}) => {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [splitRatio, setSplitRatio] = useState<50 | 65 | 35>(50);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !isPlaying) return;
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % DEMO_SCENES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isOpen, isPlaying]);

  if (!isOpen) return null;

  const scene = DEMO_SCENES[sceneIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="veyra-demo-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#0D1321] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
              Interactive Product Tour · {scene.index} / 03
            </p>
            <h2
              id="veyra-demo-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5"
            >
              {scene.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo preview"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Stage */}
        <div className="p-5 sm:p-6 bg-slate-50 dark:bg-[#080C15]">
          {scene.id === 'engine' && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-video bg-[#070B14]">
              <img
                src={ENGINE_VISUAL_URL}
                alt="Veyra lightweight rendering core architecture"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent flex flex-col justify-end p-5">
                <div className="grid grid-cols-3 gap-3 max-w-lg">
                  <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-700/70 backdrop-blur-md">
                    <p className="text-[11px] text-slate-400">Cold Start</p>
                    <p className="text-lg font-semibold font-mono tabular-nums text-cyan-300">
                      0.38s
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-700/70 backdrop-blur-md">
                    <p className="text-[11px] text-slate-400">Idle Tab RAM</p>
                    <p className="text-lg font-semibold font-mono tabular-nums text-violet-300">
                      14 MB
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-700/70 backdrop-blur-md">
                    <p className="text-[11px] text-slate-400">Page Load</p>
                    <p className="text-lg font-semibold font-mono tabular-nums text-slate-100">
                      3.1x
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {scene.id === 'split' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 aspect-video flex flex-col">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <Columns2 className="w-4 h-4 text-cyan-500" />
                  <span>Live Split-Screen Ratio</span>
                </div>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {([50, 65, 35] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setSplitRatio(ratio)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
                        splitRatio === ratio
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {ratio}/{100 - ratio}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 flex gap-2.5 min-h-0">
                <div className="hidden sm:flex flex-col w-28 shrink-0 rounded-lg bg-slate-100 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 p-2 gap-1.5 text-[11px]">
                  <span className="px-2 py-1 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-medium truncate">
                    API Docs
                  </span>
                  <span className="px-2 py-1 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300 font-medium truncate">
                    Design Spec
                  </span>
                  <span className="px-2 py-1 rounded text-slate-500 truncate">
                    Release v1.0
                  </span>
                  <span className="px-2 py-1 rounded text-slate-500 truncate">
                    Benchmarks
                  </span>
                </div>
                <div
                  style={{ width: `${splitRatio}%` }}
                  className="rounded-lg bg-slate-50 dark:bg-[#111829] border border-cyan-500/30 p-3.5 transition-all duration-200 overflow-hidden"
                >
                  <p className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
                    Pane A · docs.veyra.browser
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                    Zero-Copy Rendering Pipeline
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    Read reference docs alongside your active workspace without Alt-Tabbing or resizing OS windows.
                  </p>
                </div>
                <div
                  style={{ width: `${100 - splitRatio}%` }}
                  className="rounded-lg bg-slate-50 dark:bg-[#111829] border border-violet-500/30 p-3.5 transition-all duration-200 overflow-hidden"
                >
                  <p className="text-[11px] font-mono text-violet-600 dark:text-violet-400">
                    Pane B · notes.local
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                    Offline Reading Summary
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    AI Assistant extracts key highlights locally while keeping every tab isolated.
                  </p>
                </div>
              </div>
            </div>
          )}

          {scene.id === 'shield' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 aspect-video flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-500" />
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Veyra Shield Interception Log
                  </span>
                </div>
                <span className="text-xs font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                  47 requests blocked in 120ms
                </span>
              </div>
              <div className="space-y-2.5 my-3 font-mono text-xs">
                {[
                  { host: 'ads.cross-track-network.net/pixel.js', reason: 'Third-party Ad Script', saved: '412 KB' },
                  { host: 'fp.canvas-telemetry.io/collect', reason: 'Device Fingerprinter', saved: '188 KB' },
                  { host: 'beacon.behavioral-sync.com/v2', reason: 'Cross-Site Tracker', saved: '264 KB' },
                  { host: 'autoplay.pre-roll-media.org/ad.mp4', reason: 'Intrusive Video Ad', saved: '2.4 MB' },
                ].map((item) => (
                  <div
                    key={item.host}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#090D16] border border-slate-200/80 dark:border-slate-800"
                  >
                    <span className="text-slate-700 dark:text-slate-300 truncate">{item.host}</span>
                    <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                      {item.reason}
                    </span>
                    <span className="text-cyan-600 dark:text-cyan-400 tabular-nums shrink-0">
                      Blocked · {item.saved}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-violet-500" />
                  <span>3.26 MB unnecessary payload stripped automatically</span>
                </span>
                <span className="font-mono">TLS 1.3</span>
              </div>
            </div>
          )}

          {/* Scene Description */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {scene.caption}
            </p>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {scene.metric}
            </span>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause tour' : 'Play tour'}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 transition-colors"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSceneIdx((prev) => (prev - 1 + DEMO_SCENES.length) % DEMO_SCENES.length)}
              aria-label="Previous scene"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 px-1">
              {DEMO_SCENES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSceneIdx(idx)}
                  aria-label={`View scene ${idx + 1}: ${s.title}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === sceneIdx
                      ? 'w-6 bg-cyan-500'
                      : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSceneIdx((prev) => (prev + 1) % DEMO_SCENES.length)}
              aria-label="Next scene"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateDownload();
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Veyra Browser</span>
          </button>
        </div>
      </div>
    </div>
  );
};
