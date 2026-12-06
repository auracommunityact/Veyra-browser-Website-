import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { BROWSER_TABS, type TabId } from '../data/veyraData';

interface BrowserStatusBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

export const BrowserStatusBar: React.FC<BrowserStatusBarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  return (
    <footer className="shrink-0 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 py-2 bg-slate-100/95 dark:bg-[#0B0F19]/95 border-t border-slate-200/90 dark:border-slate-800/90 text-xs text-slate-600 dark:text-slate-400 select-none">
      {/* Status Indicator */}
      <div className="flex items-center gap-2 min-w-0">
        <ShieldCheck className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
        <span className="truncate">Ready · Protected by Veyra Shield</span>
      </div>

      {/* Version & Quick Links */}
      <div className="flex items-center gap-4 flex-wrap">
        <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
          Veyra v1.0.0
        </span>
        <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">
          |
        </span>
        <nav aria-label="Browser quick links" className="flex items-center gap-3.5">
          {BROWSER_TABS.map((tab) => {
            const isCurrent = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                  isCurrent
                    ? 'text-cyan-700 dark:text-cyan-400 font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.shortTitle}
              </button>
            );
          })}
        </nav>
      </div>
    </footer>
  );
};
