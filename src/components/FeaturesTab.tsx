import React, { useState } from 'react';
import {
  ShieldCheck,
  Zap,
  Columns2,
  Sparkles,
  BookOpen,
  PanelLeft,
  ArrowRight,
  Search,
  X,
} from 'lucide-react';
import { ENGINE_VISUAL_URL, VEYRA_FEATURES, type TabId } from '../data/veyraData';

interface FeaturesTabProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  highlightedFeatureId: string | null;
  onSelectTab: (tab: TabId) => void;
}

type CategoryFilter = 'all' | 'privacy' | 'performance' | 'workspace';

export const FeaturesTab: React.FC<FeaturesTabProps> = ({
  searchQuery,
  onSearchChange,
  highlightedFeatureId,
  onSelectTab,
}) => {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [shieldActive, setShieldActive] = useState(true);
  const [workspacePreview, setWorkspacePreview] = useState<'split' | 'vertical'>('split');
  const [drawerPreview, setDrawerPreview] = useState<'ai' | 'offline'>('ai');

  const query = searchQuery.trim().toLowerCase();

  const matchesFeature = (id: string) => {
    const item = VEYRA_FEATURES.find((f) => f.id === id);
    if (!item) return false;
    if (category !== 'all' && item.category !== category) return false;
    if (!query) return true;
    return (
      item.title.toLowerCase().includes(query) ||
      item.shortDesc.toLowerCase().includes(query) ||
      item.detail.toLowerCase().includes(query) ||
      item.keywords.some((k) => k.includes(query))
    );
  };

  const showAdBlocker = matchesFeature('ad-blocker');
  const showFastEngine = matchesFeature('fast-engine');
  const showSplitScreen = matchesFeature('split-screen');
  const showAiOffline = matchesFeature('ai-offline');
  const anyVisible = showAdBlocker || showFastEngine || showSplitScreen || showAiOffline;

  const ringClass = (id: string) =>
    highlightedFeatureId === id
      ? 'ring-2 ring-cyan-500/70 dark:ring-cyan-400/70'
      : '';

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-8">
      {/* Header & Interactive Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
            Capabilities & Architecture
          </p>
          <h1
            className="mt-2 font-display font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
          >
            Engineered for Focused, Clutter-Free Browsing
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Every core feature is built directly into Veyra so you never need heavy browser
            extensions to block ads, tile tabs, or save offline articles.
          </p>
        </div>

        {/* Category Segmented Filter + Compact Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter features..."
              aria-label="Filter features in Features tab"
              className="w-full sm:w-44 h-9 pl-8 pr-7 rounded-lg bg-slate-100 dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter by feature category"
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B101D] border border-slate-200/80 dark:border-slate-800"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'privacy', label: 'Privacy' },
                { id: 'performance', label: 'Speed' },
                { id: 'workspace', label: 'Workspace' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setCategory(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  category === btn.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty Search Fallback */}
      {!anyVisible ? (
        <div className="py-16 text-center rounded-2xl bg-slate-50 dark:bg-[#0C1220] border border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No capabilities match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              onSearchChange('');
            }}
            className="mt-4 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        /* Asymmetric 12-Column Bento Grid */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 01. Built-in Ad & Tracker Blocker (7 cols) */}
          {showAdBlocker && (
            <article
              className={`lg:col-span-7 rounded-2xl bg-white/85 dark:bg-[#0E1424]/90 border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between gap-6 transition-all ${ringClass(
                'ad-blocker'
              )}`}
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-mono text-cyan-700 dark:text-cyan-400">
                    01 · Veyra Shield
                  </span>
                  <button
                    type="button"
                    onClick={() => setShieldActive((s) => !s)}
                    aria-pressed={shieldActive}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      shieldActive
                        ? 'bg-cyan-500/12 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{shieldActive ? 'Shield Active' : 'Shield Paused'}</span>
                  </button>
                </div>

                <h2 className="mt-3 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                  Built-in Ad & Tracker Blocker
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Blocks 99% of intrusive ads, pop-ups, and cross-site trackers automatically at the
                  network layer—before ad scripts ever consume CPU or bandwidth.
                </p>
              </div>

              {/* Live Interactive Shield Preview */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#080C15] border border-slate-200/80 dark:border-slate-800 p-4">
                <div className="grid grid-cols-3 gap-3 text-left">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Ads Blocked</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                      {shieldActive ? '99.4%' : '0%'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Trackers Dropped</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-cyan-600 dark:text-cyan-400">
                      {shieldActive ? '38 / page' : 'Unfiltered'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Bandwidth Saved</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-violet-600 dark:text-violet-400">
                      {shieldActive ? '4.8 MB' : '0.0 MB'}
                    </p>
                  </div>
                </div>
                <p className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  {shieldActive
                    ? 'Active: third-party behavioral beacons, video pre-rolls, and canvas fingerprinters are neutralized automatically.'
                    : 'Paused: sites can execute ad auctions and third-party tracking scripts. Click "Shield Paused" above to re-enable.'}
                </p>
              </div>
            </article>
          )}

          {/* 02. Ultra-Fast Engine (5 cols) */}
          {showFastEngine && (
            <article
              className={`lg:col-span-5 rounded-2xl overflow-hidden bg-white/85 dark:bg-[#0E1424]/90 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between transition-all ${ringClass(
                'fast-engine'
              )}`}
            >
              <div className="p-6 pb-4">
                <span className="text-xs font-mono text-violet-700 dark:text-violet-400">
                  02 · Performance Core
                </span>
                <h2 className="mt-2.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                  Ultra-Fast Engine
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  3x faster page loads with low RAM usage. Idle tabs hibernate cleanly in the
                  background without losing your scroll position or form inputs.
                </p>
              </div>

              <div className="relative h-48 sm:h-52 w-full bg-[#070B14] border-t border-slate-200/80 dark:border-slate-800">
                <img
                  src={ENGINE_VISUAL_URL}
                  alt="Veyra Ultra-Fast Engine low-latency optical pipeline"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060912]/90 via-[#060912]/30 to-transparent flex items-end justify-between p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-200">
                    <Zap className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="font-mono tabular-nums">0.38s cold start</span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-violet-300">
                    -64% RAM usage
                  </span>
                </div>
              </div>
            </article>
          )}

          {/* 03. Split-Screen Multitasking & Vertical Tabs (5 cols) */}
          {showSplitScreen && (
            <article
              className={`lg:col-span-5 rounded-2xl bg-white/85 dark:bg-[#0E1424]/90 border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between gap-5 transition-all ${ringClass(
                'split-screen'
              )}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-cyan-700 dark:text-cyan-400">
                    03 · Multitasking
                  </span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#080C15] border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setWorkspacePreview('split')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        workspacePreview === 'split'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Split-Screen
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkspacePreview('vertical')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        workspacePreview === 'vertical'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Vertical Tabs
                    </button>
                  </div>
                </div>

                <h2 className="mt-3 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                  Split-Screen & Vertical Tabs
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  View two websites side-by-side inside one tab frame and switch effortlessly to a
                  collapsible vertical tab rail when researching deeply.
                </p>
              </div>

              {/* Interactive Layout Wireframe Preview */}
              <div className="h-36 rounded-xl bg-slate-50 dark:bg-[#080C15] border border-slate-200/80 dark:border-slate-800 p-3 flex gap-2.5">
                {workspacePreview === 'vertical' && (
                  <div className="w-28 shrink-0 rounded-lg bg-white dark:bg-[#111829] border border-cyan-500/35 p-2 flex flex-col gap-1.5 text-[11px]">
                    <span className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-medium">
                      <PanelLeft className="w-3 h-3" />
                      <span>Workspace</span>
                    </span>
                    <span className="px-1.5 py-1 rounded bg-cyan-500/12 text-slate-900 dark:text-slate-100 truncate">
                      Design System
                    </span>
                    <span className="px-1.5 py-1 rounded text-slate-500 truncate">API Specs</span>
                    <span className="px-1.5 py-1 rounded text-slate-500 truncate">Benchmarks</span>
                  </div>
                )}

                <div className="flex-1 rounded-lg bg-white dark:bg-[#111829] border border-slate-200 dark:border-slate-800 p-3 flex flex-col justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-700 dark:text-cyan-400">
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>{workspacePreview === 'split' ? 'Left Pane' : 'Active Tab'}</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-4/5 rounded bg-slate-200 dark:bg-slate-700/80" />
                    <div className="h-2 w-3/5 rounded bg-slate-200/80 dark:bg-slate-800" />
                  </div>
                </div>

                {workspacePreview === 'split' && (
                  <div className="flex-1 rounded-lg bg-white dark:bg-[#111829] border border-violet-500/35 p-3 flex flex-col justify-between">
                    <span className="text-[11px] font-mono text-violet-700 dark:text-violet-400">
                      Right Pane
                    </span>
                    <div className="space-y-1.5">
                      <div className="h-2 w-3/4 rounded bg-violet-200 dark:bg-violet-500/30" />
                      <div className="h-2 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                  </div>
                )}
              </div>
            </article>
          )}

          {/* 04. AI Assistant Sidebar & Offline Reading Mode (7 cols) */}
          {showAiOffline && (
            <article
              className={`lg:col-span-7 rounded-2xl bg-white/85 dark:bg-[#0E1424]/90 border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between gap-5 transition-all ${ringClass(
                'ai-offline'
              )}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-mono text-violet-700 dark:text-violet-400">
                    04 · Reading & Synthesis
                  </span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#080C15] border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setDrawerPreview('ai')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        drawerPreview === 'ai'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>AI Sidebar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerPreview('offline')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        drawerPreview === 'offline'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Offline Mode</span>
                    </button>
                  </div>
                </div>

                <h2 className="mt-3 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                  AI Assistant Sidebar & Offline Reading Mode
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Distill dense technical docs in a slide-over assistant drawer without switching
                  tabs, or archive clean typography editions locally for zero-signal travel.
                </p>
              </div>

              {/* Interactive Sidebar / Offline Preview */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#080C15] border border-slate-200/80 dark:border-slate-800 p-4">
                {drawerPreview === 'ai' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                    <div className="sm:col-span-7 rounded-lg bg-white dark:bg-[#111829] border border-slate-200 dark:border-slate-800 p-3.5">
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        Active Page · Web Performance Report 2026
                      </p>
                      <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        Modern web bundles average 2.6 MB per load, with third-party ad scripts
                        accounting for over 42% of main-thread blocking time...
                      </p>
                    </div>
                    <div className="sm:col-span-5 rounded-lg bg-violet-500/8 dark:bg-violet-500/12 border border-violet-500/30 p-3.5">
                      <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" />
                        <span>Sidebar Summary</span>
                      </p>
                      <ul className="mt-2 space-y-1 text-[11px] text-slate-700 dark:text-slate-200">
                        <li>• Blocking ad scripts cut load speed by 42%.</li>
                        <li>• Network-level filtering saves ~4.8 MB/page.</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg bg-white dark:bg-[#111829] border border-cyan-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>Offline Reader Archive Ready</span>
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Saved locally with clean serif/sans reader layout, dark parchment theme, and
                        zero network requirement.
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-cyan-700 dark:text-cyan-400 whitespace-nowrap shrink-0">
                      142 KB · Local
                    </span>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>
      )}

      {/* Next Step Callout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-slate-200/80 dark:border-slate-800/80">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Want to see the measured numbers behind Veyra?
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Compare RAM consumption, startup latency, and tracker blocking against traditional
            browsers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectTab('privacy')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-slate-900 dark:bg-cyan-600 hover:bg-slate-800 dark:hover:bg-cyan-500 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Open Privacy & Speed Tab</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
