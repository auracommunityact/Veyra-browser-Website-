import { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BROWSER_TABS,
  detectUserPlatform,
  type DownloadPlatform,
  type PlatformId,
  type TabId,
} from './data/veyraData';
import { BrowserChrome, type ActiveDownload } from './components/BrowserChrome';
import { BrowserStatusBar } from './components/BrowserStatusBar';
import { HomeTab } from './components/HomeTab';
import { FeaturesTab } from './components/FeaturesTab';
import { PrivacySpeedTab } from './components/PrivacySpeedTab';
import { DownloadTab } from './components/DownloadTab';
import { DemoModal } from './components/DemoModal';

export default function App() {
  const [history, setHistory] = useState<TabId[]>(['home']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [isMaximized, setIsMaximized] = useState(false);
  const [detectedPlatform] = useState<PlatformId>(() => detectUserPlatform());
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedFeatureId, setHighlightedFeatureId] = useState<string | null>(null);
  const [focusSearchTrigger, setFocusSearchTrigger] = useState(0);
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [activeDownload, setActiveDownload] = useState<ActiveDownload | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const loadTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);

  const activeTab = history[historyIndex];
  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Keep document title synchronized with the active browser tab
  useEffect(() => {
    const current = BROWSER_TABS.find((t) => t.id === activeTab);
    if (current) {
      document.title =
        current.id === 'home'
          ? 'Veyra Browser — Browse Faster. Stay Private.'
          : `${current.title} — Veyra Browser`;
    }
  }, [activeTab]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
      if (downloadTimerRef.current) window.clearInterval(downloadTimerRef.current);
    };
  }, []);

  const triggerLoadingBar = useCallback(() => {
    setIsLoading(false);
    if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
    window.requestAnimationFrame(() => {
      setIsLoading(true);
      loadTimerRef.current = window.setTimeout(() => {
        setIsLoading(false);
      }, 460);
    });
  }, []);

  const scrollViewportTop = useCallback(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const navigateToTab = useCallback(
    (tab: TabId) => {
      if (tab === activeTab) {
        scrollViewportTop();
        return;
      }
      setHistory((prev) => [...prev.slice(0, historyIndex + 1), tab]);
      setHistoryIndex((prev) => prev + 1);
      triggerLoadingBar();
      scrollViewportTop();
    },
    [activeTab, historyIndex, scrollViewportTop, triggerLoadingBar]
  );

  const handleBack = useCallback(() => {
    if (!canGoBack) return;
    setHistoryIndex((prev) => prev - 1);
    triggerLoadingBar();
    scrollViewportTop();
  }, [canGoBack, scrollViewportTop, triggerLoadingBar]);

  const handleForward = useCallback(() => {
    if (!canGoForward) return;
    setHistoryIndex((prev) => prev + 1);
    triggerLoadingBar();
    scrollViewportTop();
  }, [canGoForward, scrollViewportTop, triggerLoadingBar]);

  const handleRefresh = useCallback(() => {
    triggerLoadingBar();
    scrollViewportTop();
  }, [scrollViewportTop, triggerLoadingBar]);

  const handleResetToHome = useCallback(() => {
    setHighlightedFeatureId(null);
    if (activeTab !== 'home') {
      navigateToTab('home');
    } else {
      scrollViewportTop();
    }
    setFocusSearchTrigger((n) => n + 1);
  }, [activeTab, navigateToTab, scrollViewportTop]);

  const handleInspectFeature = useCallback(
    (featureId: string) => {
      setHighlightedFeatureId(featureId);
      navigateToTab('features');
    },
    [navigateToTab]
  );

  const handleOmniboxSubmit = useCallback(
    (rawInput: string) => {
      const value = rawInput.trim().toLowerCase();
      if (!value) return;

      if (value.includes('download') || value.includes('release') || value.includes('apk')) {
        navigateToTab('download');
        return;
      }
      if (
        value.includes('privacy') ||
        value.includes('speed') ||
        value.includes('benchmark') ||
        value.includes('ram')
      ) {
        navigateToTab('privacy');
        return;
      }
      if (
        value.includes('feature') ||
        value.includes('shield') ||
        value.includes('split') ||
        value.includes('vertical') ||
        value.includes('offline') ||
        value.includes('ai')
      ) {
        const cleanQuery = value
          .replace(/^https?:\/\//, '')
          .replace(/^veyra\.browser\/?/, '')
          .replace(/^features\/?/, '')
          .trim();
        if (cleanQuery) {
          setSearchQuery(cleanQuery);
        }
        navigateToTab('features');
        return;
      }
      if (value.includes('welcome') || value.includes('home') || value === 'veyra.browser') {
        navigateToTab('home');
        return;
      }

      // Treat arbitrary text in omnibox as a live feature filter
      setSearchQuery(rawInput.trim());
      navigateToTab('features');
    },
    [navigateToTab]
  );

  const handleStartDownload = useCallback((platform: DownloadPlatform) => {
    if (downloadTimerRef.current) {
      window.clearInterval(downloadTimerRef.current);
    }

    setActiveDownload({
      fileName: platform.fileName,
      platformName: platform.name,
      fileSize: platform.fileSize,
      progress: 8,
      done: false,
    });

    downloadTimerRef.current = window.setInterval(() => {
      setActiveDownload((prev) => {
        if (!prev) return null;
        const next = Math.min(100, prev.progress + 19);
        if (next >= 100) {
          if (downloadTimerRef.current) {
            window.clearInterval(downloadTimerRef.current);
            downloadTimerRef.current = null;
          }
          return { ...prev, progress: 100, done: true };
        }
        return { ...prev, progress: next };
      });
    }, 180);
  }, []);

  return (
    <div
      className={`min-h-screen w-full transition-colors duration-200 ${
        isDark
          ? 'bg-[#05070C] text-slate-100'
          : 'bg-slate-200/80 text-slate-900'
      } ${isMaximized ? 'p-0' : 'p-0 sm:p-3 lg:p-5'} flex items-center justify-center`}
    >
      {/* Realistic Desktop / Mobile Browser Window Frame */}
      <div
        className={`w-full flex flex-col overflow-hidden bg-slate-50 dark:bg-[#080C15] transition-all duration-200 ${
          isMaximized
            ? 'h-screen max-w-none rounded-none border-0'
            : 'h-screen sm:h-[calc(100vh-1.5rem)] lg:h-[calc(100vh-2.5rem)] max-w-[1440px] sm:rounded-2xl sm:border sm:border-slate-300/90 dark:sm:border-slate-800/90 sm:shadow-[0_24px_70px_rgba(2,6,23,0.45)]'
        }`}
      >
        {/* Top Browser Chrome (Controls, Tabs, Nav Buttons, Omnibox, Theme Switch) */}
        <BrowserChrome
          activeTab={activeTab}
          onSelectTab={navigateToTab}
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          onBack={handleBack}
          onForward={handleForward}
          onRefresh={handleRefresh}
          isLoading={isLoading}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          isMaximized={isMaximized}
          onToggleMaximize={() => setIsMaximized((m) => !m)}
          onResetToHome={handleResetToHome}
          onOmniboxSubmit={handleOmniboxSubmit}
          activeDownload={activeDownload}
          onDismissDownload={() => setActiveDownload(null)}
        />

        {/* Scrollable Inner Browser Viewport */}
        <main
          ref={viewportRef}
          className="flex-1 overflow-y-auto veyra-scroll relative bg-slate-50 dark:bg-[#080C15] transition-colors duration-200"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="min-h-full"
            >
              {activeTab === 'home' && (
                <HomeTab
                  detectedPlatform={detectedPlatform}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onOpenDemo={() => setIsDemoOpen(true)}
                  onSelectTab={navigateToTab}
                  onInspectFeature={handleInspectFeature}
                  focusSearchTrigger={focusSearchTrigger}
                />
              )}

              {activeTab === 'features' && (
                <FeaturesTab
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  highlightedFeatureId={highlightedFeatureId}
                  onSelectTab={navigateToTab}
                />
              )}

              {activeTab === 'privacy' && (
                <PrivacySpeedTab onSelectTab={navigateToTab} />
              )}

              {activeTab === 'download' && (
                <DownloadTab
                  detectedPlatform={detectedPlatform}
                  onStartDownload={handleStartDownload}
                  activeDownloadFile={
                    activeDownload && !activeDownload.done ? activeDownload.fileName : null
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bottom Browser Status Bar */}
        <BrowserStatusBar activeTab={activeTab} onSelectTab={navigateToTab} />
      </div>

      {/* Interactive Product Demo Modal */}
      <DemoModal
        isOpen={isDemoOpen}
        onClose={() => setIsDemoOpen(false)}
        onNavigateDownload={() => navigateToTab('download')}
      />
    </div>
  );
}
