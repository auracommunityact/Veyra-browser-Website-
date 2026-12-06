import React, { useRef, useEffect } from 'react';
import {
  Download,
  Play,
  Search,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Columns2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  HERO_VISUAL_URL,
  VEYRA_FEATURES,
  getPlatformLabel,
  type PlatformId,
  type TabId,
} from '../data/veyraData';

interface HomeTabProps {
  detectedPlatform: PlatformId;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenDemo: () => void;
  onSelectTab: (tab: TabId) => void;
  onInspectFeature: (featureId: string) => void;
  focusSearchTrigger: number;
}

const QUICK_SEARCH_TERMS = ['Ad blocker', 'Fast engine', 'Split-screen', 'AI sidebar', 'Offline'];

function getFeatureGlyph(id: string) {
  switch (id) {
    case 'ad-blocker':
      return <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />;
    case 'fast-engine':
      return <Zap className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />;
    case 'split-screen':
      return <Columns2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />;
    default:
      return <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />;
  }
}

export const HomeTab: React.FC<HomeTabProps> = ({
  detectedPlatform,
  searchQuery,
  onSearchChange,
  onOpenDemo,
  onSelectTab,
  onInspectFeature,
  focusSearchTrigger,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearchTrigger > 0) {
      searchInputRef.current?.focus();
    }
  }, [focusSearchTrigger]);

  const trimmed = searchQuery.trim().toLowerCase();
  const filteredFeatures = trimmed
    ? VEYRA_FEATURES.filter(
        (f) =>
          f.title.toLowerCase().includes(trimmed) ||
          f.shortDesc.toLowerCase().includes(trimmed) ||
          f.category.toLowerCase().includes(trimmed) ||
          f.keywords.some((kw) => kw.includes(trimmed))
      )
    : VEYRA_FEATURES;

  const platformLabel = getPlatformLabel(detectedPlatform);

  return (
    <div className="relative overflow-hidden">
      {/* Subtle Ambient Light Refraction Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[760px] h-[360px] rounded-full bg-gradient-to-r from-cyan-500/12 via-violet-500/12 to-cyan-400/10 blur-3xl dark:from-cyan-500/18 dark:via-violet-600/16 dark:to-cyan-500/10"
      />

      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-12">
        {/* Hero Two-Column Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-cyan-700 dark:text-cyan-400 tracking-wide">
              Veyra Browser v1.0 · Lightweight Desktop & Mobile
            </p>

            <h1
              className="mt-3 font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
            >
              Browse Faster. Stay Private.{' '}
              <span className="bg-gradient-to-r from-cyan-500 to-violet-500 dark:from-cyan-400 dark:to-violet-400 bg-clip-text text-transparent">
                Experience Veyra.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Next-generation lightweight web browser built for speed, zero trackers, and effortless
              multitasking.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onSelectTab('download')}
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 shadow-lg shadow-cyan-950/20 transition-all duration-150 active:scale-[0.99] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090D16]"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download Veyra Browser</span>
                <span className="text-xs font-normal text-cyan-100/90 pl-1 border-l border-white/25">
                  {platformLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white/80 dark:bg-slate-900/70 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 hover:border-cyan-500/60 dark:hover:border-cyan-400/60 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Play className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                <span>Watch Demo</span>
              </button>
            </div>

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Free & open to download · Available for Windows, macOS, Android, and Linux
            </p>
          </div>

          {/* Right Architectural Visual Frame */}
          <div className="lg:col-span-5 flex">
            <div className="relative w-full min-h-[260px] lg:min-h-[340px] rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-[#070B14] shadow-xl">
              <img
                src={HERO_VISUAL_URL}
                alt="Veyra Browser precision optical glass light refraction"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060912]/95 via-[#060912]/30 to-transparent flex flex-col justify-end p-5">
                <p className="text-xs font-medium text-cyan-300">
                  Built on the Veyra Core Engine
                </p>
                <p className="text-sm text-slate-200 mt-1 leading-snug">
                  Zero ad bloat, hardware-accelerated rendering, and strict per-tab memory
                  isolation.
                </p>
                <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-3 gap-3 text-left">
                  <div>
                    <p className="font-mono text-base font-semibold tabular-nums text-white">3x</p>
                    <p className="text-[11px] text-slate-300">Faster loads</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-semibold tabular-nums text-cyan-300">
                      99%
                    </p>
                    <p className="text-[11px] text-slate-300">Ads blocked</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-semibold tabular-nums text-violet-300">
                      0 B
                    </p>
                    <p className="text-[11px] text-slate-300">Telemetry sent</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Center New Tab Interactive Search Bar & Live Feature Filter */}
        <section
          aria-label="New Tab Feature Search"
          className="rounded-2xl bg-white/80 dark:bg-[#0F1524]/80 backdrop-blur-md border border-slate-200/90 dark:border-slate-800/90 p-5 sm:p-7"
        >
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
              Explore Veyra from the New Tab Bar
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Type a capability like ad blocking, split-screen, RAM, or AI sidebar to filter
              features instantly.
            </p>

            {/* Interactive Search Input */}
            <div className="relative mt-5">
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search Veyra features (e.g. tracker blocker, vertical tabs, offline)..."
                aria-label="Filter Veyra browser features"
                className="w-full h-12 pl-11 pr-10 rounded-xl bg-slate-50 dark:bg-[#080C15] border border-slate-200 dark:border-slate-700/90 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear feature search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick Interactive Filter Buttons */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {QUICK_SEARCH_TERMS.map((term) => {
                const isSelected = searchQuery.toLowerCase() === term.toLowerCase();
                return (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onSearchChange(isSelected ? '' : term)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                        : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-transparent hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {term}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Filtered Feature Results */}
          <div className="mt-6">
            {filteredFeatures.length === 0 ? (
              <div className="py-8 text-center border-t border-slate-200/80 dark:border-slate-800/80">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  No features matched <span className="font-mono text-cyan-600 dark:text-cyan-400">"{searchQuery}"</span>.
                </p>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="mt-3 px-4 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Show all features
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-5 border-t border-slate-200/80 dark:border-slate-800/80">
                {filteredFeatures.map((feature) => (
                  <button
                    key={feature.id}
                    type="button"
                    onClick={() => onInspectFeature(feature.id)}
                    className="group text-left p-4 rounded-xl bg-slate-50/90 dark:bg-[#0B101D] border border-slate-200/80 dark:border-slate-800/90 hover:border-cyan-500/50 dark:hover:border-cyan-400/50 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {getFeatureGlyph(feature.id)}
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {feature.title}
                        </h3>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-500 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                    <p className="mt-2 text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feature.shortDesc}
                    </p>
                    <p className="mt-2.5 text-[11px] font-mono text-cyan-700 dark:text-cyan-400">
                      {feature.metric} · Inspect in Features tab
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Bottom Direct Navigation Strip across Browser Tabs */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <button
            type="button"
            onClick={() => onSelectTab('features')}
            className="text-left p-5 rounded-xl bg-white/70 dark:bg-[#0D1322]/70 border border-slate-200/80 dark:border-slate-800/80 hover:border-cyan-500/50 transition-colors"
          >
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Tab 02 · Capabilities</p>
            <p className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
              Inspect All Features
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Try interactive previews of Shield, Split-Screen, and AI Sidebar.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('privacy')}
            className="text-left p-5 rounded-xl bg-white/70 dark:bg-[#0D1322]/70 border border-slate-200/80 dark:border-slate-800/80 hover:border-violet-500/50 transition-colors"
          >
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Tab 03 · Proof</p>
            <p className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
              Compare RAM & Speed
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              See side-by-side memory and tracker benchmarks across 10–50 tabs.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('download')}
            className="text-left p-5 rounded-xl bg-white/70 dark:bg-[#0D1322]/70 border border-slate-200/80 dark:border-slate-800/80 hover:border-cyan-500/50 transition-colors"
          >
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Tab 04 · v1.0.0</p>
            <p className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
              Download for {platformLabel}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Verified installers for Windows, macOS, Android APK, and Linux.
            </p>
          </button>
        </section>
      </div>
    </div>
  );
};
