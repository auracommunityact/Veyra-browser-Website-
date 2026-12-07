import React, { useState } from 'react';
import {
  Lock,
  RotateCw,
  ArrowLeft,
  ArrowRight,
  Home,
  Download,
  Plus,
  X,
  Globe,
  BookOpen,
  Code2,
  Newspaper,
  CloudSun,
  Compass,
  Clock,
  Wifi,
  BatteryMedium,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { VeyraLogo } from './VeyraLogo';

interface ShortcutSite {
  id: string;
  name: string;
  domain: string;
  accent: string;
  icon: React.ReactNode;
}

interface MockTab {
  id: string;
  title: string;
  url: string;
}

const SHORTCUTS: ShortcutSite[] = [
  {
    id: 'docs',
    name: 'Web Docs',
    domain: 'developer.web.org',
    accent: 'from-[#38E8FF]/25 to-[#0077E6]/25 border-[#38E8FF]/35 text-[#38E8FF]',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    id: 'code',
    name: 'Dev Hub',
    domain: 'code.auracommunityact.me',
    accent: 'from-[#8B5CF6]/25 to-[#0077E6]/25 border-[#8B5CF6]/35 text-[#C4B5FD]',
    icon: <Code2 className="w-4 h-4" />,
  },
  {
    id: 'news',
    name: 'Tech Wire',
    domain: 'news.openweb.io',
    accent: 'from-[#00B4FF]/25 to-[#8B5CF6]/20 border-[#00B4FF]/35 text-[#7DD3FC]',
    icon: <Newspaper className="w-4 h-4" />,
  },
  {
    id: 'weather',
    name: 'Forecast',
    domain: 'weather.local',
    accent: 'from-[#38E8FF]/20 to-[#8B5CF6]/25 border-[#38E8FF]/30 text-[#38E8FF]',
    icon: <CloudSun className="w-4 h-4" />,
  },
];

const INITIAL_RECENT = [
  { title: 'VEYRA Privacy Architecture', domain: 'veyra.auracommunityact.me/privacy', time: 'Just now' },
  { title: 'Android Passkey Guide', domain: 'developer.android.com/passkeys', time: '12m ago' },
  { title: 'Aura Community Portal', domain: 'auracommunityact.me', time: '1h ago' },
];

export const AndroidBrowserMockup: React.FC = () => {
  const [tabs, setTabs] = useState<MockTab[]>([
    { id: 't1', title: 'VEYRA Start', url: 'veyra.auracommunityact.me' },
    { id: 't2', title: 'Android Passkey Guide', url: 'developer.android.com/passkeys' },
  ]);
  const [activeTabId, setActiveTabId] = useState('t1');
  const [viewMode, setViewMode] = useState<'browser' | 'tabs' | 'downloads'>('browser');
  const [recentSites, setRecentSites] = useState(INITIAL_RECENT);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  const handleOpenSite = (title: string, domain: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, title, url: domain } : t))
    );
    setRecentSites((prev) => {
      const filtered = prev.filter((item) => item.domain !== domain);
      return [{ title, domain, time: 'Just now' }, ...filtered].slice(0, 3);
    });
    setViewMode('browser');
  };

  const handleGoHome = () => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, title: 'VEYRA Start', url: 'veyra.auracommunityact.me' }
          : t
      )
    );
    setViewMode('browser');
  };

  const handleAddTab = () => {
    const id = `t-${Date.now()}`;
    const nextTab: MockTab = {
      id,
      title: 'New Tab',
      url: 'veyra.auracommunityact.me',
    };
    setTabs((prev) => [...prev, nextTab]);
    setActiveTabId(id);
    setViewMode('browser');
  };

  const handleCloseTab = (id: string) => {
    if (tabs.length <= 1) return;
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      setActiveTabId(remaining[0].id);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.setTimeout(() => setIsRefreshing(false), 380);
  };

  return (
    <div className="relative mx-auto w-full max-w-[336px] select-none">
      {/* Subtle Ambient Aura Behind Android Mockup */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-[44px] bg-gradient-to-br from-[#8B5CF6]/25 via-[#0099FF]/20 to-[#38E8FF]/20 blur-2xl opacity-80"
      />

      {/* Original CSS Android Device Frame */}
      <div className="relative rounded-[38px] p-[9px] bg-gradient-to-b from-white/20 via-[#1E2235] to-[#0B0D16] shadow-[0_28px_70px_rgba(0,0,0,0.75)]">
        <div className="rounded-[30px] bg-[#080910] border border-white/[0.08] overflow-hidden flex flex-col h-[590px]">
          {/* Android Status Bar + Camera Punch-Hole */}
          <div className="relative flex items-center justify-between px-5 pt-3 pb-2 text-[11px] font-mono text-[#A5A9BC] bg-[#0B0D16]">
            <span>9:41</span>
            <div
              aria-hidden="true"
              className="w-3 h-3 rounded-full bg-[#040508] ring-1 ring-white/10"
            />
            <div className="flex items-center gap-1.5 text-white/80">
              <Wifi className="w-3 h-3" />
              <BatteryMedium className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Interactive Browser Address Bar */}
          <div className="px-3.5 py-2.5 bg-[#0B0D16] border-b border-white/[0.07]">
            <div className="flex items-center gap-2 h-10 px-3 rounded-2xl bg-[#10121D] border border-white/10">
              <Lock className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
              <span className="flex-1 font-mono text-[11px] text-white/90 truncate">
                {activeTab.url}
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                aria-label="Refresh mobile preview"
                className="p-1 rounded-lg text-[#A5A9BC] hover:text-white transition-colors"
              >
                <RotateCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#38E8FF]' : ''}`}
                />
              </button>
            </div>
          </div>

          {/* Mobile Viewport Canvas */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-gradient-to-b from-[#090B14] to-[#080910]">
            {viewMode === 'browser' && (
              <>
                {/* Start Screen Brand Header */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <VeyraLogo variant="transparent" className="w-6 h-6" />
                    <div>
                      <p className="font-display text-xs font-semibold text-white tracking-tight">
                        {activeTab.title}
                      </p>
                      <p className="text-[10px] text-[#A5A9BC]">Interactive UI Preview</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#38E8FF]">
                    <ShieldCheck className="w-3 h-3" />
                    <span>HTTPS</span>
                  </span>
                </div>

                {/* Website Shortcuts Grid */}
                <div>
                  <p className="text-[11px] font-medium text-[#A5A9BC] mb-2.5">
                    Website Shortcuts
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {SHORTCUTS.map((site) => (
                      <button
                        key={site.id}
                        type="button"
                        onClick={() => handleOpenSite(site.name, site.domain)}
                        className="group flex flex-col items-center gap-1.5 focus-visible:outline-none"
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl bg-gradient-to-br border flex items-center justify-center transition-transform duration-150 group-hover:scale-105 ${site.accent}`}
                        >
                          {site.icon}
                        </div>
                        <span className="text-[10px] text-[#A5A9BC] group-hover:text-white truncate max-w-full">
                          {site.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recently Visited Websites */}
                <div className="rounded-2xl bg-[#10121D]/90 border border-white/[0.08] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-white flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-[#8B5CF6]" />
                      <span>Recently Visited</span>
                    </span>
                    <span className="text-[10px] text-[#A5A9BC]">Favicon ready</span>
                  </div>
                  <div className="space-y-1.5">
                    {recentSites.map((site) => (
                      <button
                        key={site.domain}
                        type="button"
                        onClick={() => handleOpenSite(site.title, site.domain)}
                        className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-[#0A0C14] hover:bg-white/[0.05] border border-white/[0.05] text-left transition-colors"
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#16192B] border border-white/10 flex items-center justify-center shrink-0">
                          <Globe className="w-3.5 h-3.5 text-[#38E8FF]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-white truncate">
                            {site.title}
                          </p>
                          <p className="text-[10px] font-mono text-[#A5A9BC] truncate">
                            {site.domain}
                          </p>
                        </div>
                        <span className="text-[9px] text-[#A5A9BC] shrink-0">{site.time}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Smart Download Mini Card */}
                <button
                  type="button"
                  onClick={() => setViewMode('downloads')}
                  className="w-full text-left rounded-2xl bg-gradient-to-r from-[#10121D] to-[#141729] border border-[#00B4FF]/25 p-3 hover:border-[#38E8FF]/45 transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-white flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-[#38E8FF]" />
                      <span>Smart Download Manager</span>
                    </span>
                    <span className="font-mono text-[10px] text-[#38E8FF]">74%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38E8FF]" />
                  </div>
                  <p className="mt-1.5 text-[10px] text-[#A5A9BC] truncate">
                    Real-time progress &amp; Android notifications
                  </p>
                </button>
              </>
            )}

            {viewMode === 'tabs' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">
                    Open Tabs ({tabs.length})
                  </p>
                  <button
                    type="button"
                    onClick={handleAddTab}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#38E8FF]/15 text-[#38E8FF] border border-[#38E8FF]/30 hover:bg-[#38E8FF]/25 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Tab</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {tabs.map((tab) => {
                    const isCurrent = tab.id === activeTab.id;
                    return (
                      <div
                        key={tab.id}
                        className={`rounded-2xl p-3 border flex flex-col justify-between h-32 transition-colors ${
                          isCurrent
                            ? 'bg-[#14182A] border-[#38E8FF]/55'
                            : 'bg-[#10121D] border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTabId(tab.id);
                              setViewMode('browser');
                            }}
                            className="text-left min-w-0 flex-1"
                          >
                            <p className="text-[11px] font-semibold text-white truncate">
                              {tab.title}
                            </p>
                            <p className="text-[9px] font-mono text-[#A5A9BC] truncate mt-0.5">
                              {tab.url}
                            </p>
                          </button>
                          {tabs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleCloseTab(tab.id)}
                              aria-label={`Close ${tab.title}`}
                              className="p-0.5 text-[#A5A9BC] hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTabId(tab.id);
                            setViewMode('browser');
                          }}
                          className="w-full h-14 rounded-xl bg-[#080910] border border-white/[0.06] flex items-center justify-center"
                        >
                          <Compass className="w-4 h-4 text-[#00B4FF]/70" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {viewMode === 'downloads' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">Downloads Preview</p>
                  <button
                    type="button"
                    onClick={() => setViewMode('browser')}
                    className="text-[11px] text-[#38E8FF] hover:underline"
                  >
                    Back to page
                  </button>
                </div>

                <div className="rounded-2xl bg-[#10121D] border border-white/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-white truncate">project-guide.pdf</span>
                    <span className="font-mono text-[#38E8FF]">74%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38E8FF]" />
                  </div>
                  <p className="text-[10px] text-[#A5A9BC]">
                    Active · Android notification bar synced
                  </p>
                </div>

                <div className="rounded-2xl bg-[#10121D] border border-white/10 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-white truncate">sample-package.apk</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  </div>
                  <p className="text-[10px] text-[#A5A9BC]">
                    Completed · Ready for Android system installer
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Bottom Navigation Bar */}
          <div className="px-4 py-2.5 bg-[#0B0D16] border-t border-white/[0.08] flex items-center justify-between">
            <button
              type="button"
              onClick={handleGoHome}
              aria-label="Mockup back"
              className="p-2 rounded-xl text-[#A5A9BC] hover:text-white hover:bg-white/5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Mockup forward"
              className="p-2 rounded-xl text-[#A5A9BC] hover:text-white hover:bg-white/5 transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleGoHome}
              aria-label="Mockup home"
              className={`p-2 rounded-xl transition-colors ${
                viewMode === 'browser'
                  ? 'text-[#38E8FF] bg-[#38E8FF]/10'
                  : 'text-[#A5A9BC] hover:text-white'
              }`}
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'tabs' ? 'browser' : 'tabs'))}
              aria-label="Toggle mockup tabs view"
              className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono text-[11px] font-semibold border transition-colors ${
                viewMode === 'tabs'
                  ? 'border-[#38E8FF] text-[#38E8FF] bg-[#38E8FF]/10'
                  : 'border-white/25 text-white hover:border-[#38E8FF]/60'
              }`}
            >
              {tabs.length}
            </button>
            <button
              type="button"
              onClick={() =>
                setViewMode((m) => (m === 'downloads' ? 'browser' : 'downloads'))
              }
              aria-label="Toggle mockup downloads view"
              className={`p-2 rounded-xl transition-colors ${
                viewMode === 'downloads'
                  ? 'text-[#38E8FF] bg-[#38E8FF]/10'
                  : 'text-[#A5A9BC] hover:text-white'
              }`}
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Subtle caption below mockup */}
      <p className="mt-3 text-center text-[11px] text-[#A5A9BC]">
        Interactive CSS concept preview · Tap shortcuts, tabs, or downloads
      </p>
    </div>
  );
};
