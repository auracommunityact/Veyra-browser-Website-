import React from 'react';
import {
  EyeOff,
  Lock,
  Network,
  ShieldBan,
  UserCheck,
  FileSearch,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import type { PageRoute } from '../config/veyraConfig';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';

interface PrivacyPageProps {
  onNavigate: (page: PageRoute) => void;
}

const PRIVACY_PILLARS = [
  {
    id: 'private-browsing',
    index: '01',
    title: 'Private Browsing',
    icon: EyeOff,
    summary:
      'Open isolated private browsing sessions when you prefer not to keep browsing history, site cookies, or form entries stored locally on your Android device after closing the session.',
    details:
      'Private sessions separate local storage from standard tabs, while downloaded files explicitly saved by you remain in your Android device storage.',
  },
  {
    id: 'secure-connections',
    index: '02',
    title: 'Secure Website Connections',
    icon: Lock,
    summary:
      'VEYRA highlights encrypted HTTPS website connections directly in the address bar so you can verify when traffic between your browser and a website is protected in transit.',
    details:
      'Encrypted HTTPS connections help protect page content and credentials from eavesdropping on public Wi-Fi networks.',
  },
  {
    id: 'private-dns',
    index: '03',
    title: 'Private DNS Information',
    icon: Network,
    summary:
      'VEYRA respects Android’s native Private DNS (DNS-over-TLS) configuration so domain name lookups follow the encrypted DNS provider you configure in Android Settings.',
    details:
      'To enable or review Private DNS, open Android Settings → Network & Internet → Private DNS on your device.',
  },
  {
    id: 'ad-blocking-roadmap',
    index: '04',
    title: 'Ad-Blocking Roadmap',
    icon: ShieldBan,
    summary:
      'Native ad blocking is planned on the VEYRA development roadmap and is not yet active in initial builds.',
    details:
      'Rather than rushing fragile filters or making premature claims, Aura Community ACT is designing user-controlled filtering to be released once thoroughly tested for page compatibility.',
  },
  {
    id: 'user-privacy',
    index: '05',
    title: 'User Privacy',
    icon: UserCheck,
    summary:
      'VEYRA is designed around keeping browsing personal and giving users clear control over browsing history, recently visited shortcuts, and local site data.',
    details:
      'You can clear local browsing data directly from the browser without needing an external account or cloud profile.',
  },
  {
    id: 'data-transparency',
    index: '06',
    title: 'Data Transparency',
    icon: FileSearch,
    summary:
      'We believe privacy tools should explain clearly how data moves on the web instead of hiding behind marketing slogans.',
    details:
      'Websites you choose to visit still receive standard HTTP/HTTPS request metadata, and Android OS services handle network transport and system-level credential prompts.',
  },
];

export const PrivacyPage: React.FC<PrivacyPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-12">
      {/* Header */}
      <div className="max-w-3xl space-y-3 pb-8 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="Privacy & Security" onNavigate={onNavigate} />
        <p className="text-xs font-mono text-[#38E8FF]">Privacy &amp; Security</p>
        <h1
          className="font-display font-bold tracking-tight text-white"
          style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
        >
          Clear Privacy Controls &amp; Honest Security Boundaries
        </h1>
        <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
          Understanding how your browser handles sessions, website encryption, DNS settings, and
          local storage should be straightforward. Below is our transparent overview of privacy and
          security in VEYRA Browser.
        </p>
      </div>

      {/* Six Core Privacy & Security Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PRIVACY_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          const isRoadmap = pillar.id === 'ad-blocking-roadmap';
          return (
            <article
              key={pillar.id}
              className="veyra-glass-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
                      isRoadmap
                        ? 'bg-[#8B5CF6]/12 border-[#8B5CF6]/30 text-[#C4B5FD]'
                        : 'bg-[#00B4FF]/10 border-[#38E8FF]/25 text-[#38E8FF]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono text-[#A5A9BC]">
                    {pillar.index}
                    {isRoadmap ? ' · Roadmap' : ''}
                  </span>
                </div>

                <h2 className="mt-5 font-display text-xl font-semibold text-white tracking-tight">
                  {pillar.title}
                </h2>
                <p className="mt-2.5 text-sm text-[#D6DAE8] leading-relaxed">{pillar.summary}</p>
              </div>

              <p className="pt-3.5 border-t border-white/[0.07] text-xs text-[#A5A9BC] leading-relaxed">
                {pillar.details}
              </p>
            </article>
          );
        })}
      </div>

      {/* Explicit Transparency Notice: No VPN or Complete Anonymity Claim */}
      <section
        aria-label="Important Privacy Clarification"
        className="rounded-2xl bg-[#10121D] border border-white/12 p-6 sm:p-8 space-y-3"
      >
        <div className="flex items-center gap-2.5 text-white">
          <AlertCircle className="w-5 h-5 text-[#38E8FF] shrink-0" />
          <h2 className="font-display text-lg sm:text-xl font-semibold">
            What VEYRA Browser Does Not Claim
          </h2>
        </div>
        <p className="text-sm text-[#A5A9BC] leading-relaxed max-w-4xl">
          VEYRA Browser is an Android web browser—it <strong className="text-white">does not include a built-in VPN service</strong> and{' '}
          <strong className="text-white">does not guarantee complete online anonymity</strong>.
          Even during private browsing sessions, your internet service provider (ISP), local network
          administrator, mobile carrier, and the destination websites you visit may still observe
          your IP address and standard network traffic patterns.
        </p>
      </section>

      {/* Bottom CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4">
        <p className="text-sm text-[#A5A9BC]">
          Have a security question or want to report a privacy concern?
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <RouteLink
            to="support"
            onNavigate={onNavigate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors"
          >
            <span>Contact Support</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#38E8FF]" />
          </RouteLink>
          <RouteLink
            to="download"
            onNavigate={onNavigate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#0077E6] hover:brightness-110 transition-all"
          >
            <span>Download Center</span>
          </RouteLink>
        </div>
      </div>
    </div>
  );
};
