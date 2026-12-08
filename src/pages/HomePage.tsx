import React from 'react';
import {
  Download,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  ExternalLink,
  Code2,
  GitBranch,
  Eye,
  Building2,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  REPOSITORY_CONFIG,
  VEYRA_FEATURES,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from '../components/VeyraLogo';
import { FeatureCard } from '../components/FeatureCard';
import { RouteLink } from '../components/RouteLink';
import { GitHubIcon } from '../components/GitHubIcon';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
}

const FEATURED_IDS = [
  'modern-browsing',
  'smart-download-manager',
  'passkey-support',
  'ad-blocking-roadmap',
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const featuredList = VEYRA_FEATURES.filter((f) => FEATURED_IDS.includes(f.id));

  return (
    <div className="relative overflow-hidden">
      {/* Subtle Ambient Background Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 w-[520px] h-[420px] rounded-full bg-[#8B5CF6]/14 blur-[120px] veyra-ambient-orb"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 right-1/6 w-[440px] h-[380px] rounded-full bg-[#00B4FF]/12 blur-[120px] veyra-ambient-orb"
      />

      {/* Hero Section */}
      <section className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="flex items-center justify-center gap-3">
            <VeyraLogo variant="transparent" className="w-11 h-11 shrink-0" />
            <div className="text-xs sm:text-sm font-medium text-[#A5A9BC]">
              <span className="text-white font-semibold">{BRAND_CONFIG.name}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span className="text-[#38E8FF]">Android Web Browser</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span>{BRAND_CONFIG.developer}</span>
            </div>
          </div>

          <h1
            className="font-display font-bold tracking-tight text-white leading-[1.06]"
            style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.5rem)', textWrap: 'balance' }}
          >
            Browse Beyond{' '}
            <span className="bg-gradient-to-r from-[#38E8FF] via-[#00B4FF] to-[#8B5CF6] bg-clip-text text-transparent">
              Limits.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#A5A9BC] leading-relaxed max-w-2xl">
            Experience a new generation of browsing with a modern interface, smarter tools and a
            privacy-focused browsing experience.
          </p>

          {/* Hero Primary & Secondary Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <RouteLink
              to="download"
              onNavigate={onNavigate}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_32px_rgba(0,180,255,0.28)] transition-all active:scale-[0.99] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download VEYRA</span>
            </RouteLink>

            <RouteLink
              to="features"
              onNavigate={onNavigate}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#10121D]/90 border border-white/15 hover:border-[#38E8FF]/50 hover:bg-[#141728] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
            >
              <span>Explore Features</span>
              <ArrowRight className="w-4 h-4 text-[#38E8FF] shrink-0" />
            </RouteLink>

            <a
              href={REPOSITORY_CONFIG.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View VEYRA Browser Android repository on GitHub (opens in a new tab)"
              className="group inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
            >
              <GitHubIcon className="w-4 h-4 text-white shrink-0 transition-transform duration-150 group-hover:scale-105" />
              <span>View on GitHub</span>
            </a>
          </div>
        </div>
      </section>

      {/* Core Capabilities Preview Section */}
      <section className="relative border-t border-white/[0.07] bg-[#0A0C15]/70">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-mono text-[#38E8FF]">Core Capabilities</p>
              <h2
                className="mt-2 font-display font-bold tracking-tight text-white"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
              >
                Thoughtful Tools Built for Everyday Android Browsing
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#A5A9BC] max-w-2xl">
                Every capability in VEYRA is designed around clarity, download control, and honest
                communication about what is shipped versus what is on our roadmap.
              </p>
            </div>
            <RouteLink
              to="features"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>View all 11 features</span>
              <ArrowRight className="w-4 h-4" />
            </RouteLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featuredList.map((feature) => (
              <FeatureCard key={feature.id} feature={feature} />
            ))}
          </div>
        </div>
      </section>

      {/* Open Source Development Section */}
      <section
        aria-labelledby="open-source-heading"
        className="relative border-t border-white/[0.07]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="veyra-glass-card rounded-3xl p-7 sm:p-10 lg:p-12 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
                  <GitHubIcon className="w-4 h-4 text-white shrink-0" />
                  <span>GitHub · {REPOSITORY_CONFIG.name}</span>
                </div>
                <h2
                  id="open-source-heading"
                  className="font-display font-bold tracking-tight text-white"
                  style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
                >
                  Open Source Development
                </h2>
                <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                  Explore the VEYRA Browser Android project, discover its source code, follow
                  development updates and contribute to building a faster and more private browsing
                  experience.
                </p>
              </div>

              <div className="shrink-0">
                <a
                  href={REPOSITORY_CONFIG.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="View Repository VEYRA-Browser-Android on GitHub (opens in a new tab)"
                  className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10121D]"
                >
                  <GitHubIcon className="w-4 h-4 text-white shrink-0" />
                  <span>View Repository</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 pt-2 border-t border-white/[0.08]">
              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <GitBranch className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  <span>Repository</span>
                </dt>
                <dd className="mt-1.5 font-mono text-xs sm:text-sm font-medium text-white break-words">
                  {REPOSITORY_CONFIG.name}
                </dd>
              </div>

              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <Building2 className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
                  <span>Organization</span>
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-white">
                  {REPOSITORY_CONFIG.organization}
                </dd>
              </div>

              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <Smartphone className="w-3.5 h-3.5 text-[#00B4FF] shrink-0" />
                  <span>Platform</span>
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-white">
                  {REPOSITORY_CONFIG.platform}
                </dd>
              </div>

              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4 sm:col-span-2 lg:col-span-1">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <Code2 className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  <span>Technology</span>
                </dt>
                <dd className="mt-1.5 text-xs sm:text-sm font-medium text-white leading-snug">
                  {REPOSITORY_CONFIG.technology}
                </dd>
              </div>

              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <Eye className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                  <span>Visibility</span>
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-medium text-[#38E8FF]">
                  {REPOSITORY_CONFIG.visibility}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Privacy Commitment Split Section */}
      <section className="relative border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="veyra-glass-card rounded-3xl p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
                <ShieldCheck className="w-4 h-4" />
                <span>Privacy &amp; Transparency First</span>
              </div>
              <h2
                className="font-display font-bold tracking-tight text-white"
                style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.35rem)', textWrap: 'balance' }}
              >
                Honest Privacy Protection Without Exaggerated Claims
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed max-w-2xl">
                VEYRA supports private browsing sessions, HTTPS connection visibility, Android
                Private DNS compatibility, and clear local data controls. We document clearly how
                privacy works—without falsely claiming VPN routing or complete anonymity.
              </p>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <RouteLink
                to="privacy"
                onNavigate={onNavigate}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 transition-colors whitespace-nowrap"
              >
                <span>Read Privacy &amp; Security</span>
                <ArrowRight className="w-4 h-4 text-[#38E8FF]" />
              </RouteLink>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA Banner */}
      <section className="relative border-t border-white/[0.07] bg-gradient-to-b from-[#0A0C15] to-[#080910]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Ready to follow VEYRA on Android?
            </h2>
            <p className="text-sm sm:text-base text-[#A5A9BC] max-w-xl">
              Check the Download Center for official APK release availability, update history, and
              system requirements from {BRAND_CONFIG.developer}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <RouteLink
              to="download"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 transition-all whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Visit Download Center</span>
            </RouteLink>
            <RouteLink
              to="about"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium text-[#A5A9BC] hover:text-white bg-[#10121D] border border-white/10 transition-colors whitespace-nowrap"
            >
              <span>About &amp; FAQ</span>
            </RouteLink>
          </div>
        </div>
      </section>
    </div>
  );
};
