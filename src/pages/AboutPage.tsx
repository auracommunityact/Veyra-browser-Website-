import React, { useState } from 'react';
import {
  Compass,
  Layers,
  Milestone,
  Building2,
  ExternalLink,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  FAQ_ITEMS,
  SUPPORT_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from '../components/VeyraLogo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const ROADMAP_ITEMS = [
  {
    phase: 'Stage 01 · Foundation',
    title: 'Modern Android Browsing Core',
    description:
      'Clean start page with website shortcuts, favicon support, recently visited history, smart download tracking, and Passkey integration.',
  },
  {
    phase: 'Stage 02 · Planned Roadmap',
    title: 'Native Ad Blocking & Content Controls',
    description:
      'Transparent, user-controlled ad blocking currently under design and testing before release.',
  },
  {
    phase: 'Stage 03 · Future Exploration',
    title: 'Expanded Customization & Efficiency',
    description:
      'Refining tab organization, layout personalization, and battery-conscious Android performance based on real community feedback.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-16">
      {/* Intro & Mission Statement */}
      <section className="max-w-4xl space-y-5 pb-10 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="About & FAQ" onNavigate={onNavigate} />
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
          {BRAND_CONFIG.name} is a modern Android web browsing project created by{' '}
          <span className="text-white font-medium">{BRAND_CONFIG.developer}</span>. We focus on
          practical everyday tools—clear navigation, dependable download management, Passkey
          readiness, and honest privacy practices—without bloated interfaces or exaggerated claims.
        </p>
      </section>

      {/* Vision & Development Philosophy */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="veyra-glass-card rounded-2xl p-6 sm:p-8 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#00B4FF]/10 border border-[#38E8FF]/25 flex items-center justify-center text-[#38E8FF]">
            <Compass className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white tracking-tight">
            Our Vision
          </h2>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            Mobile browsers are where millions of people read, research, download files, and sign in
            to services every day. Our vision for VEYRA is a focused Android browser that feels fast,
            modern, and respectful of user attention from the very first tap.
          </p>
        </article>

        <article className="veyra-glass-card rounded-2xl p-6 sm:p-8 space-y-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#8B5CF6]/12 border border-[#8B5CF6]/30 flex items-center justify-center text-[#C4B5FD]">
            <Layers className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white tracking-tight">
            Development Philosophy
          </h2>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            We ship incrementally, document feature readiness honestly, and prioritize stability on
            real Android devices. Unfinished roadmap features are labeled clearly rather than
            marketed prematurely, and community feedback guides each iteration.
          </p>
        </article>
      </section>

      {/* Future Roadmap */}
      <section aria-label="Future Roadmap" className="space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
            <Milestone className="w-4 h-4" />
            <span>Project Direction</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Future Roadmap
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {ROADMAP_ITEMS.map((step) => (
            <div key={step.phase} className="veyra-glass-card rounded-2xl p-6 space-y-3">
              <p className="text-xs font-mono text-[#38E8FF]">{step.phase}</p>
              <h3 className="font-display text-lg font-semibold text-white">{step.title}</h3>
              <p className="text-sm text-[#A5A9BC] leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Developer Profile: Aura Community ACT */}
      <section
        aria-label="Developer Information"
        className="rounded-3xl bg-[#10121D] border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#C4B5FD]">
            <Building2 className="w-4 h-4" />
            <span>Developer Organization</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white">{BRAND_CONFIG.developer}</h2>
          <p className="text-sm text-[#A5A9BC] leading-relaxed">
            {BRAND_CONFIG.name} is designed and maintained by {BRAND_CONFIG.developer}, dedicated to
            building accessible, thoughtfully engineered software tools for everyday users.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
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
            <span>Contact Team</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </RouteLink>
        </div>
      </section>

      {/* FAQ Section (All 8 Required Questions) */}
      <section id="faq" aria-label="Frequently Asked Questions" className="space-y-6 pt-2">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-mono text-[#38E8FF]">FAQ</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[#A5A9BC]">
            Clear, accurate answers about VEYRA Browser on Android, downloads, passkeys, roadmap
            items, and contacting the team.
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
