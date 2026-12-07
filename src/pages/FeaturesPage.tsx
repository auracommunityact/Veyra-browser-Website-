import React, { useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import { VEYRA_FEATURES, type PageRoute } from '../config/veyraConfig';
import { FeatureCard } from '../components/FeatureCard';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';

interface FeaturesPageProps {
  onNavigate: (page: PageRoute) => void;
}

type FilterKey = 'all' | 'browsing' | 'downloads' | 'security' | 'roadmap';

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ onNavigate }) => {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const filtered = VEYRA_FEATURES.filter((item) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'roadmap') return item.status !== 'available';
    return item.category === activeFilter;
  });

  const filterButtons: { id: FilterKey; label: string }[] = [
    { id: 'all', label: `All (${VEYRA_FEATURES.length})` },
    { id: 'browsing', label: 'Browsing' },
    { id: 'downloads', label: 'Downloads & Files' },
    { id: 'security', label: 'Security & Privacy' },
    { id: 'roadmap', label: 'Roadmap' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-10">
      {/* Page Heading */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="space-y-3 max-w-2xl">
          <Breadcrumbs currentLabel="Features" onNavigate={onNavigate} />
          <p className="text-xs font-mono text-[#38E8FF]">VEYRA Browser · Capabilities</p>
          <h1
            className="font-display font-bold tracking-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
          >
            Built for Modern Android Browsing
          </h1>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            Explore every capability engineered into VEYRA Browser—from favicon-rich shortcuts and
            real-time Android download management to Passkey sign-ins and our transparent
            development roadmap.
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

      {/* Configurable Status Transparency Note */}
      <div className="rounded-2xl bg-[#10121D]/80 border border-[#8B5CF6]/25 p-4 sm:p-5 flex items-start gap-3.5 text-sm text-[#A5A9BC]">
        <Info className="w-5 h-5 text-[#C4B5FD] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <span className="text-white font-medium">Transparent Feature Availability:</span> Core
          capabilities are clearly distinguished from planned roadmap milestones. Native{' '}
          <span className="text-white">Ad Blocking</span> is marked as a{' '}
          <span className="text-[#C4B5FD]">Development Roadmap</span> feature and is not claimed as
          available until officially shipped and documented in release notes.
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((feature) => (
          <FeatureCard key={feature.id} feature={feature} />
        ))}
      </div>

      {/* Bottom Navigation Link */}
      <div className="pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Want to learn how VEYRA handles privacy and security?
          </h2>
          <p className="text-sm text-[#A5A9BC] mt-1">
            Review our approach to private sessions, HTTPS connections, Private DNS, and data
            transparency.
          </p>
        </div>
        <RouteLink
          to="privacy"
          onNavigate={onNavigate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Privacy &amp; Security</span>
          <ArrowRight className="w-4 h-4 text-[#38E8FF]" />
        </RouteLink>
      </div>
    </div>
  );
};
