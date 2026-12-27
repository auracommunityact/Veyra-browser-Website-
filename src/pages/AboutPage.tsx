import React, { useState } from 'react';
import {
  Compass,
  Layers,
  Building2,
  ExternalLink,
  ChevronDown,
  ArrowRight,
  Scale,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  FAQ_ITEMS,
  REPOSITORY_CONFIG,
  ROADMAP_PHASES,
  SUPPORT_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from '../components/VeyraLogo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { GitHubIcon } from '../components/GitHubIcon';
import { StatusText } from '../components/StatusText';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-16">
      {/* Intro & Official Description */}
      <section className="max-w-4xl space-y-5 pb-10 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="About" onNavigate={onNavigate} />
        <div className="flex items-center gap-3">
          <VeyraLogo variant="transparent" className="w-10 h-10 shrink-0" />
          <span className="text-xs font-mono text-[#38E8FF]">
            About {BRAND_CONFIG.name} · {BRAND_CONFIG.developer}
          </span>
        </div>

        <h1
          className="font-display font-bold tracking-tight text-white"
          style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
        >
          {BRAND_CONFIG.mission}
        </h1>

        <p className="text-base sm:text-lg text-[#A5A9BC] leading-relaxed max-w-3xl">
          {BRAND_CONFIG.description} Following the initial v1.0.0 Android release, active testing
          is running through a limited Google Play Closed Beta program to validate performance,
          stability, and device compatibility across real-world hardware.
        </p>
      </section>

      {/* Vision & Engineering Principles */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <article className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#00B4FF]/10 border border-[#38E8FF]/25 flex items-center justify-center text-[#38E8FF]">
            <Compass className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-white tracking-tight">
            Project Goals
          </h2>
          <p className="text-sm text-[#A5A9BC] leading-relaxed">
            Build an intuitive Android browser using Kotlin, Jetpack Compose, Material 3, and
            Mozilla GeckoView—combining clean browsing, dependable downloads, transparent privacy
            controls, and WebAuthn/passkey compatibility.
          </p>
        </article>

        <article className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#8B5CF6]/12 border border-[#8B5CF6]/30 flex items-center justify-center text-[#C4B5FD]">
            <Layers className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-white tracking-tight">
            Honest Milestone Discipline
          </h2>
          <p className="text-sm text-[#A5A9BC] leading-relaxed">
            Features confirmed in the published v1.0.0 release notes are clearly separated from
            active Closed Beta work and planned milestones. We never advertise unverified features
            as shipped.
          </p>
        </article>

        <article className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#00B4FF]/10 border border-[#38E8FF]/25 flex items-center justify-center text-[#38E8FF]">
            <Scale className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-white tracking-tight">
            Licensing &amp; Governance
          </h2>
          <p className="text-sm text-[#A5A9BC] leading-relaxed">
            Per <span className="font-mono text-white">LICENSE.md</span>, VEYRA Browser source
            materials, designs, and documentation are proprietary to {BRAND_CONFIG.developer} and
            publicly viewable on GitHub. Viewing the repository does not grant redistribution
            rights.
          </p>
        </article>
      </section>

      {/* Roadmap Summary */}
      <section aria-label="Roadmap Overview" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-mono text-[#38E8FF]">Phases 0–4 · ROADMAP.md</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Development Progression
            </h2>
          </div>
          <RouteLink
            to="roadmap"
            onNavigate={onNavigate}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap"
          >
            <span>Open full roadmap</span>
            <ArrowRight className="w-4 h-4" />
          </RouteLink>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {ROADMAP_PHASES.map((phase) => (
            <div key={phase.id} className="veyra-glass-card rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-mono text-[#38E8FF]">{phase.phaseNumber}</p>
                <StatusText status={phase.status} />
              </div>
              <h3 className="font-display text-base font-semibold text-white">{phase.title}</h3>
              <p className="text-xs text-[#A5A9BC] leading-relaxed">{phase.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Organization Profile: Aura Community ACT */}
      <section
        aria-label="Developer Organization"
        className="rounded-3xl bg-[#10121D] border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#C4B5FD]">
            <Building2 className="w-4 h-4" />
            <span>Organization</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white">{BRAND_CONFIG.developer}</h2>
          <p className="text-sm text-[#A5A9BC] leading-relaxed">
            {BRAND_CONFIG.name} is created and maintained by {BRAND_CONFIG.developer}. Explore our
            official website, inspect repository documentation on GitHub, or review CONTRIBUTING.md
            and SECURITY.md to collaborate responsibly.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <a
            href={REPOSITORY_CONFIG.links.repository}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 transition-colors whitespace-nowrap"
          >
            <GitHubIcon className="w-4 h-4 shrink-0" />
            <span>View on GitHub</span>
          </a>
          <a
            href={SUPPORT_CONFIG.developerWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 transition-colors whitespace-nowrap"
          >
            <span>{BRAND_CONFIG.developerDomain}</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF]" />
          </a>
          <RouteLink
            to="support"
            onNavigate={onNavigate}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#0077E6] hover:brightness-110 transition-all whitespace-nowrap"
          >
            <span>Support</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </RouteLink>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" aria-label="Frequently Asked Questions" className="space-y-6 pt-2">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-mono text-[#38E8FF]">FAQ</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[#A5A9BC]">
            Accurate answers grounded directly in verified v1.0.0 release notes and official
            VEYRA-Browser-Android documentation.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#10121D]/85 border border-white/[0.09] overflow-hidden transition-colors hover:border-white/18"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4.5 flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#38E8FF]"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#38E8FF] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 pt-0 text-sm text-[#A5A9BC] leading-relaxed border-t border-white/[0.06]">
                    <p className="pt-3.5">{item.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
