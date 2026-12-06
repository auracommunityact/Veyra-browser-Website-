import React, { useState } from 'react';
import { ShieldCheck, Lock, EyeOff, ArrowRight } from 'lucide-react';
import {
  BENCHMARK_PROFILES,
  SECURITY_GUARANTEES,
  type TabId,
} from '../data/veyraData';

interface PrivacySpeedTabProps {
  onSelectTab: (tab: TabId) => void;
}

function getSecurityIcon(id: string) {
  switch (id) {
    case 'zero-data':
      return <EyeOff className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
    case 'e2e-sync':
      return <Lock className="w-5 h-5 text-violet-600 dark:text-violet-400" />;
    default:
      return <ShieldCheck className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
  }
}

export const PrivacySpeedTab: React.FC<PrivacySpeedTabProps> = ({ onSelectTab }) => {
  const [profileKey, setProfileKey] = useState<'10' | '25' | '50'>('25');
  const activeProfile = BENCHMARK_PROFILES[profileKey];

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-12">
      {/* Header & Workload Profile Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
            Measured Performance & Privacy Architecture
          </p>
          <h1
            className="mt-2 font-display font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
          >
            Built to Outpace Heavy Browsers
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Independent internal benchmarks comparing Veyra v1.0.0 against Chromium-based and
            legacy browsers on identical desktop hardware (16 GB RAM, NVMe SSD).
          </p>
        </div>

        {/* Tab Load Selector */}
        <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400">Benchmark workload</span>
          <div
            role="group"
            aria-label="Select tab count workload"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B101D] border border-slate-200/80 dark:border-slate-800"
          >
            {(['10', '25', '50'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setProfileKey(key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap font-mono tabular-nums ${
                  profileKey === key
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {key} Tabs
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Comparison Bar Charts */}
      <section aria-label="Browser Performance Comparison" className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {activeProfile.metrics.map((metric) => {
            const rows = [
              {
                name: 'Veyra Browser',
                value: metric.veyra,
                isVeyra: true,
              },
              {
                name: 'Chrome',
                value: metric.chrome,
                isVeyra: false,
              },
              {
                name: 'Traditional Browsers',
                value: metric.traditional,
                isVeyra: false,
              },
            ];

            return (
              <div
                key={metric.id}
                className="rounded-2xl bg-white/85 dark:bg-[#0E1424]/90 border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      {metric.label}
                    </h2>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {metric.higherIsBetter ? 'Higher is better' : 'Lower is better'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {metric.summary}
                  </p>
                </div>

                {/* Comparison Bars */}
                <div className="space-y-4">
                  {rows.map((row) => {
                    const pct = Math.min(100, Math.max(6, (row.value / metric.maxScale) * 100));
                    const formattedVal =
                      metric.unit === 'sec'
                        ? `${row.value.toFixed(2)}s`
                        : metric.unit === '%'
                          ? `${row.value.toFixed(1)}%`
                          : `${row.value.toLocaleString()} ${metric.unit}`;

                    return (
                      <div key={row.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={
                              row.isVeyra
                                ? 'font-semibold text-slate-900 dark:text-white'
                                : 'text-slate-600 dark:text-slate-400'
                            }
                          >
                            {row.name}
                          </span>
                          <span
                            className={`font-mono tabular-nums ${
                              row.isVeyra
                                ? 'font-semibold text-cyan-700 dark:text-cyan-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {formattedVal}
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800/90 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ease-out ${
                              row.isVeyra
                                ? 'bg-gradient-to-r from-cyan-500 to-violet-500'
                                : 'bg-slate-300 dark:bg-slate-600/80'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security Guarantees / Badges */}
      <section aria-label="Security Architecture" className="space-y-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
            Privacy Verified by Architecture, Not Promises
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Every Veyra build ships with zero-telemetry defaults and verifiable cryptographic
            boundaries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SECURITY_GUARANTEES.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white/85 dark:bg-[#0E1424]/90 border border-slate-200/90 dark:border-slate-800 p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#080C15] border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                  {getSecurityIcon(item.id)}
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <p className="pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs font-mono text-cyan-700 dark:text-cyan-400">
                {item.metric}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer CTA to Download */}
      <div className="rounded-2xl bg-gradient-to-r from-cyan-500/10 via-violet-500/10 to-cyan-500/10 border border-cyan-500/25 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Switch to Veyra in under 60 seconds
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Import your bookmarks and saved passwords locally during first launch—zero cloud upload
            required.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectTab('download')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 transition-all whitespace-nowrap shrink-0"
        >
          <span>Go to Downloads</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
