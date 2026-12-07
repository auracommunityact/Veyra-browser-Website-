import React from 'react';
import {
  Download,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  KeyRound,
  FolderDown,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  VEYRA_FEATURES,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from '../components/VeyraLogo';
import { AndroidBrowserMockup } from '../components/AndroidBrowserMockup';
import { FeatureCard } from '../components/FeatureCard';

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
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Narrative Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3">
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
              style={{ fontSize: 'clamp(2.5rem, 5vw, 4.35rem)', textWrap: 'balance' }}
            >
              Browse Beyond{' '}
              <span className="bg-gradient-to-r from-[#38E8FF] via-[#00B4FF] to-[#8B5CF6] bg-clip-text text-transparent">
                Limits.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#A5A9BC] leading-relaxed max-w-xl">
              Experience a new generation of browsing with a modern interface, smarter tools and a
              privacy-focused browsing experience.
            </p>

            {/* Hero Primary & Secondary Actions */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('download')}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_32px_rgba(0,180,255,0.28)] transition-all active:scale-[0.99] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download VEYRA</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('features')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#10121D]/90 border border-white/15 hover:border-[#38E8FF]/50 hover:bg-[#141728] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
              >
                <span>Explore Features</span>
                <ArrowRight className="w-4 h-4 text-[#38E8FF] shrink-0" />
              </button>
            </div>

            {/* Grounded Architecture Notes (No fake stats or invented ratings) */}
            <div className="pt-6 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
              <div className="flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-[#38E8FF] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Built for Android</p>
                  <p className="text-xs text-[#A5A9BC] mt-0.5">
                    Thumb-friendly bottom bar &amp; native notifications
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FolderDown className="w-4 h-4 text-[#00B4FF] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Smart Downloads</p>
                  <p className="text-xs text-[#A5A9BC] mt-0.5">
                    Real-time progress &amp; APK install handoff
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-[#8B5CF6] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Passkey Ready</p>
                  <p className="text-xs text-[#A5A9BC] mt-0.5">
                    Modern passwordless sign-in standards
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive CSS Android Mockup */}
          <div className="lg:col-span-5 flex justify-center">
            <AndroidBrowserMockup />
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
            <button
              type="button"
              onClick={() => onNavigate('features')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>View all 11 features</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featuredList.map((feature) => (
              <FeatureCard key={feature.id} feature={feature} />
            ))}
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
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 transition-colors whitespace-nowrap"
              >
                <span>Read Privacy &amp; Security</span>
                <ArrowRight className="w-4 h-4 text-[#38E8FF]" />
              </button>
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
            <button
              type="button"
              onClick={() => onNavigate('download')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 transition-all whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Visit Download Center</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium text-[#A5A9BC] hover:text-white bg-[#10121D] border border-white/10 transition-colors whitespace-nowrap"
            >
              <span>About &amp; FAQ</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
