import React, { useState } from 'react';
import { ArrowRight, ExternalLink, Info } from 'lucide-react';
import {
  REPOSITORY_CONFIG,
  VEYRA_FEATURES,
  type PageRoute,
  type VeyraFeature,
} from '../config/veyraConfig';
import { FeatureCard } from '../components/FeatureCard';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { GitHubIcon } from '../components/GitHubIcon';

interface FeaturesPageProps {
  onNavigate: (page: PageRoute) => void;
}

type FilterKey = 'all' | VeyraFeature['category'];

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ onNavigate }) => {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const filtered = VEYRA_FEATURES.filter((item) => {
    if (activeFilter === 'all') return true;
    return item.category === activeFilter;
  });

  const filterButtons: { id: FilterKey; label: string }[] = [
    { id: 'all', label: `All (${VEYRA_FEATURES.length})` },
    { id: 'experience', label: 'Browser Experience' },
    { id: 'tabs', label: 'Tabs & Bookmarks' },
    { id: 'privacy', label: 'Privacy & Blocking' },
    { id: 'downloads', label: 'Downloads' },
    { id: 'passkeys', label: 'Passkeys' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-10">
      {/* Page Heading */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="space-y-3 max-w-2xl">
          <Breadcrumbs currentLabel="Features" onNavigate={onNavigate} />
          <p className="text-xs font-mono text-[#C4B5FD]">
            VEYRA Browser · Verified v1.0.0 &amp; Roadmap Catalog
          </p>
          <h1
            className="font-display font-bold tracking-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
          >
            Features for Android Browsing
          </h1>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            Features verified in the published <span className="font-mono text-white">v1.0.0</span>{' '}
            Android release notes are marked <span className="font-mono text-[#38E8FF]">Available</span>.
            Capabilities still being refined or not yet verified remain clearly labeled{' '}
            <span className="font-mono text-[#60A5FA]">In Development</span> or{' '}
            <span className="font-mono text-[#C4B5FD]">Planned</span>.
          </p>
        </div>

        {/* Category Filter Bar */}
        <div
          role="group"
          aria-label="Filter features by category"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#10121D] border border-white/10"
        >
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setActiveFilter(btn.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                activeFilter === btn.id
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#0077E6] text-white shadow-sm'
                  : 'text-[#A5A9BC] hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Repository Status Transparency Notice */}
      <div className="rounded-2xl bg-[#10121D]/80 border border-[#8B5CF6]/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#A5A9BC]">
        <div className="flex items-start gap-3.5">
          <Info className="w-5 h-5 text-[#C4B5FD] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <span className="text-white font-medium">Honest Status Tracking:</span> Only features
            confirmed in the <span className="font-mono text-white">v1.0.0</span> release notes are
            marked <span className="font-mono text-[#38E8FF]">Available</span>. PC Mode is
            temporarily hidden while testing continues, and unverified items remain{' '}
            <span className="font-mono text-[#C4B5FD]">Planned</span>.
          </p>
        </div>
        <a
          href={`${REPOSITORY_CONFIG.links.repository}/blob/main/docs/FEATURES.md`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <GitHubIcon className="w-3.5 h-3.5 shrink-0" />
          <span>docs/FEATURES.md</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((feature) => (
          <FeatureCard key={feature.id} feature={feature} />
        ))}
      </div>

      {/* Bottom Navigation Links */}
      <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Explore the planned architecture and delivery roadmap
          </h2>
          <p className="text-sm text-[#A5A9BC] mt-1">
            Review how Kotlin, Jetpack Compose, and Mozilla GeckoView power Phases 1 through 4.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <RouteLink
            to="technology"
            onNavigate={onNavigate}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap"
          >
            <span>Technology Stack</span>
            <ArrowRight className="w-4 h-4 text-[#38E8FF]" />
          </RouteLink>
          <RouteLink
            to="roadmap"
            onNavigate={onNavigate}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap"
          >
            <span>Roadmap</span>
            <ArrowRight className="w-4 h-4 text-[#38E8FF]" />
          </RouteLink>
        </div>
      </div>
    </div>
  );
};
