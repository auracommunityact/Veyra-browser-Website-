import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Lock,
  Sun,
  Moon,
  Plus,
  ShieldCheck,
  Download,
  Compass,
  Layers,
  Gauge,
  CheckCircle2,
  X,
} from 'lucide-react';
import { BROWSER_TABS, type TabId } from '../data/veyraData';

export interface ActiveDownload {
  fileName: string;
  platformName: string;
  fileSize: string;
  progress: number;
  done: boolean;
}

interface BrowserChromeProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
  isLoading: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  isMaximized: boolean;
  onToggleMaximize: () => void;
  onResetToHome: () => void;
  onOmniboxSubmit: (value: string) => void;
  activeDownload: ActiveDownload | null;
  onDismissDownload: () => void;
}

function VeyraBrandGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 5.5L12 19.5L20 5.5H16.2L12 13.1L7.8 5.5H4Z"
        fill="url(#veyra-grad)"
      />
      <path
        d="M9.6 5.5L12 9.8L14.4 5.5H9.6Z"
        className="fill-cyan-400 dark:fill-cyan-300"
      />
      <defs>
        <linearGradient id="veyra-grad" x1="4" y1="5.5" x2="20" y2="19.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#06B6D4" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function getTabIcon(id: TabId, active: boolean) {
  const cls = active
    ? 'w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0'
    : 'w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0';
  switch (id) {
    case 'home':
      return <VeyraBrandGlyph className="w-3.5 h-3.5 shrink-0" />;
    case 'features':
      return <Layers className={cls} />;
    case 'privacy':
      return <Gauge className={cls} />;
    case 'download':
      return <Download className={cls} />;
    default:
      return <Compass className={cls} />;
  }
}

export const BrowserChrome: React.FC<BrowserChromeProps> = ({
  activeTab,
  onSelectTab,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  onRefresh,
  isLoading,
  isDark,
  onToggleTheme,
  isMaximized,
  onToggleMaximize,
  onResetToHome,
  onOmniboxSubmit,
  activeDownload,
  onDismissDownload,
}) => {
  const currentTabObj = BROWSER_TABS.find((t) => t.id === activeTab) ?? BROWSER_TABS[0];
  const [addressValue, setAddressValue] = useState(currentTabObj.url);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [showCertPopover, setShowCertPopover] = useState(false);
  const [showDownloadPopover, setShowDownloadPopover] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditingAddress) {
      setAddressValue(currentTabObj.url);
    }
  }, [currentTabObj.url, isEditingAddress]);

  useEffect(() => {
    if (activeDownload && !activeDownload.done) {
      setShowDownloadPopover(true);
    }
  }, [activeDownload]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowCertPopover(false);
      }
    }
    if (showCertPopover) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showCertPopover]);

  const handleAddressFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsEditingAddress(false);
    addressInputRef.current?.blur();
    onOmniboxSubmit(addressValue);
  };

  return (
    <header className="shrink-0 select-none bg-slate-100/95 dark:bg-[#0B0F19]/95 border-b border-slate-200/90 dark:border-slate-800/90 transition-colors duration-200">
      {/* Top Tab Strip + Window Controls */}
      <div className="flex items-end gap-2 px-3 pt-2.5 sm:px-4">
        {/* macOS-style Window Control Dots */}
        <div
          className="hidden sm:flex items-center gap-2 pb-2.5 pr-2 shrink-0 group"
          aria-label="Window controls"
        >
          <button
            type="button"
            onClick={onResetToHome}
            title="Reset to Home Tab"
            aria-label="Reset to Home Tab"
            className="w-3 h-3 rounded-full bg-rose-500/90 hover:bg-rose-500 flex items-center justify-center transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <span className="text-[9px] leading-none font-bold text-rose-950 opacity-0 group-hover:opacity-100 transition-opacity">
              ×
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            title={isMaximized ? 'Switch to Framed Window' : 'Expand Window'}
            aria-label={isMaximized ? 'Switch to Framed Window' : 'Expand Window'}
            className="w-3 h-3 rounded-full bg-amber-400/90 hover:bg-amber-400 flex items-center justify-center transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <span className="text-[9px] leading-none font-bold text-amber-950 opacity-0 group-hover:opacity-100 transition-opacity">
              −
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            title={isMaximized ? 'Restore Framed Window' : 'Maximize Window'}
            aria-label={isMaximized ? 'Restore Framed Window' : 'Maximize Window'}
            className="w-3 h-3 rounded-full bg-emerald-500/90 hover:bg-emerald-400 flex items-center justify-center transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <span className="text-[9px] leading-none font-bold text-emerald-950 opacity-0 group-hover:opacity-100 transition-opacity">
              +
            </span>
          </button>
        </div>

        {/* Browser Tabs Row */}
        <nav
          aria-label="Browser tabs"
          role="tablist"
          className="flex items-end gap-1 overflow-x-auto no-scrollbar flex-1 min-w-0"
        >
          {BROWSER_TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 ${
                  isActive
                    ? 'bg-white dark:bg-[#111726] text-slate-900 dark:text-slate-100 border-t border-x border-slate-200/90 dark:border-slate-700/80 shadow-[0_-2px_10px_rgba(6,182,212,0.08)] z-10'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 top-0 h-[2px] rounded-full bg-gradient-to-r from-cyan-500 to-violet-500"
                  />
                )}
                {getTabIcon(tab.id, isActive)}
                <span className="hidden sm:inline">{tab.title}</span>
                <span className="sm:hidden">{tab.shortTitle}</span>
              </button>
            );
          })}

          {/* New Tab Quick Trigger */}
          <button
            type="button"
            onClick={onResetToHome}
            title="New Tab (Home)"
            aria-label="Open Home New Tab"
            className="mb-1.5 ml-0.5 p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </nav>

        {/* Subtle Brand Label on Desktop Right */}
        <div className="hidden lg:flex items-center gap-2 pb-2 pl-2 shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
          <VeyraBrandGlyph className="w-3.5 h-3.5" />
          <span className="font-display tracking-tight text-slate-700 dark:text-slate-300">
            Veyra
          </span>
        </div>
      </div>

      {/* Navigation Toolbar & Omnibox */}
      <div className="relative flex items-center gap-2 px-3 py-2 sm:px-4 bg-white dark:bg-[#111726] border-t border-slate-200/80 dark:border-slate-800/80">
        {/* Back / Forward / Refresh */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Go back"
            title="Back"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onForward}
            disabled={!canGoForward}
            aria-label="Go forward"
            title="Forward"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh page"
            title="Refresh"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RotateCw
              className={`w-3.5 h-3.5 transition-transform duration-300 ${
                isLoading ? 'animate-spin text-cyan-500' : ''
              }`}
            />
          </button>
        </div>

        {/* Realistic Omnibox / Address Bar */}
        <div className="relative flex-1 min-w-0" ref={popoverRef}>
          <form
            onSubmit={handleAddressFormSubmit}
            className={`flex items-center gap-2 h-9 px-3 rounded-xl bg-slate-100/90 dark:bg-[#090D16] border transition-colors ${
              isEditingAddress
                ? 'border-cyan-500/80 ring-2 ring-cyan-500/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <button
              type="button"
              onClick={() => setShowCertPopover((prev) => !prev)}
              aria-label="View connection security details"
              title="Connection verified · Veyra Shield active"
              className="flex items-center justify-center w-6 h-6 -ml-1 rounded-md text-cyan-600 dark:text-cyan-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>

            <input
              ref={addressInputRef}
              type="text"
              value={addressValue}
              onFocus={(e) => {
                setIsEditingAddress(true);
                e.currentTarget.select();
              }}
              onBlur={() => {
                setIsEditingAddress(false);
                setAddressValue(currentTabObj.url);
              }}
              onChange={(e) => setAddressValue(e.target.value)}
              aria-label="Browser address bar"
              spellCheck={false}
              className="w-full bg-transparent font-mono text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none truncate"
            />

            <button
              type="button"
              onClick={() => setShowCertPopover((prev) => !prev)}
              aria-label="Veyra Shield protection summary"
              className="hidden md:flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Shield On</span>
            </button>
          </form>

          {/* Site Certificate & Veyra Shield Popover */}
          {showCertPopover && (
            <div
              role="dialog"
              aria-label="Site Security and Veyra Shield"
              className="absolute left-0 top-11 z-40 w-72 sm:w-80 rounded-xl bg-white dark:bg-[#121827] border border-slate-200 dark:border-slate-700/80 shadow-xl p-4 text-left"
            >
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Connection is secure
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      veyra.browser · TLS 1.3
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCertPopover(false)}
                  aria-label="Close security details"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="pt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <span>Trackers on this page</span>
                  <span className="font-mono tabular-nums font-medium text-cyan-600 dark:text-cyan-400">
                    0 allowed
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>HTTPS-Everywhere</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    Enforced
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Telemetry & cookies</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                    Zero stored
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCertPopover(false);
                  onSelectTab('privacy');
                }}
                className="mt-3 w-full py-2 px-3 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Inspect Privacy & Speed Benchmarks
              </button>
            </div>
          )}
        </div>

        {/* Right Toolbar Actions: Download Indicator + Theme Switch */}
        <div className="flex items-center gap-1.5 shrink-0">
          {activeDownload && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowDownloadPopover((prev) => !prev)}
                aria-label="View download status"
                className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 transition-colors whitespace-nowrap"
              >
                {activeDownload.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                )}
                <span className="hidden sm:inline font-mono tabular-nums">
                  {activeDownload.done ? 'Saved' : `${activeDownload.progress}%`}
                </span>
              </button>

              {showDownloadPopover && (
                <div
                  role="status"
                  className="absolute right-0 top-10 z-40 w-72 rounded-xl bg-white dark:bg-[#121827] border border-slate-200 dark:border-slate-700/80 shadow-xl p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {activeDownload.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {activeDownload.done
                          ? `${activeDownload.fileSize} · Verified package ready`
                          : `Downloading ${activeDownload.platformName} · ${activeDownload.progress}%`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDownloadPopover(false);
                        if (activeDownload.done) onDismissDownload();
                      }}
                      aria-label="Dismiss download notification"
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-150"
                      style={{ width: `${activeDownload.progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="h-9 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 hover:border-cyan-500/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden md:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-violet-600" />
                <span className="hidden md:inline">Dark</span>
              </>
            )}
          </button>
        </div>

        {/* Subtle Page Loading Bar */}
        {isLoading && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
          >
            <div className="h-full w-full bg-gradient-to-r from-cyan-400 via-violet-500 to-cyan-400 animate-veyra-load" />
          </div>
        )}
      </div>
    </header>
  );
};
