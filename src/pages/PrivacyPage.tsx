import React from 'react';
import {
  ShieldCheck,
  UserCheck,
  FolderDown,
  KeyRound,
  Network,
  AlertCircle,
  ExternalLink,
  ArrowRight,
  Lock,
} from 'lucide-react';
import {
  PRIVACY_PRINCIPLES,
  REPOSITORY_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { StatusText } from '../components/StatusText';
import { GitHubIcon } from '../components/GitHubIcon';

interface PrivacyPageProps {
  onNavigate: (page: PageRoute) => void;
}

const PRINCIPLE_ICONS = {
  'privacy-principles': ShieldCheck,
  'user-controlled-permissions': UserCheck,
  'safe-download-handling': FolderDown,
  'passkey-security': KeyRound,
} as const;

const SECURITY_DOC_LINKS = [
  {
    label: 'PRIVACY_POLICY.md',
    note: 'Draft policy template',
    href: REPOSITORY_CONFIG.links.privacyPolicy,
  },
  {
    label: 'SECURITY.md',
    note: 'Private vulnerability reporting',
    href: REPOSITORY_CONFIG.links.security,
  },
  {
    label: 'docs/SECURITY_ARCHITECTURE.md',
    note: 'Threat-aware browser design',
    href: `${REPOSITORY_CONFIG.links.repository}/blob/main/docs/SECURITY_ARCHITECTURE.md`,
  },
  {
    label: 'docs/AD_BLOCKER.md',
    note: 'Content blocking & Private DNS boundaries',
    href: `${REPOSITORY_CONFIG.links.repository}/blob/main/docs/AD_BLOCKER.md`,
  },
];

export const PrivacyPage: React.FC<PrivacyPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="max-w-3xl space-y-3">
          <Breadcrumbs currentLabel="Privacy" onNavigate={onNavigate} />
          <p className="text-xs font-mono text-[#38E8FF]">
            Privacy &amp; Security Architecture
          </p>
          <h1
            className="font-display font-bold tracking-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
          >
            Privacy Principles &amp; Honest Security Boundaries
          </h1>
          <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
            Every privacy and security commitment below is synchronized directly with{' '}
            <span className="font-mono text-white">README.md</span>,{' '}
            <span className="font-mono text-white">PRIVACY_POLICY.md</span>,{' '}
            <span className="font-mono text-white">SECURITY.md</span>, and the engineering design
            documents in <span className="font-mono text-white">VEYRA-Browser-Android</span>.
          </p>
        </div>

        <a
          href={REPOSITORY_CONFIG.links.security}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors whitespace-nowrap shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
          <span>Read SECURITY.md</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>

      {/* Four Core Privacy & Security Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PRIVACY_PRINCIPLES.map((pillar) => {
          const Icon =
            PRINCIPLE_ICONS[pillar.id as keyof typeof PRINCIPLE_ICONS] ?? ShieldCheck;
          return (
            <article
              key={pillar.id}
              className="veyra-glass-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#00B4FF]/10 border border-[#38E8FF]/25 text-[#38E8FF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <StatusText status={pillar.status} prefix={pillar.index} />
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

      {/* Private DNS & Content Blocking Boundary */}
      <section
        aria-label="Private DNS and Content Blocking Scope"
        className="rounded-2xl bg-[#10121D] border border-white/12 p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-center gap-2.5 text-white">
          <Network className="w-5 h-5 text-[#38E8FF] shrink-0" />
          <h2 className="font-display text-lg sm:text-xl font-semibold">
            Android Private DNS vs. Browser Content Blocking
          </h2>
        </div>
        <p className="text-sm text-[#A5A9BC] leading-relaxed max-w-4xl">
          Per <span className="font-mono text-white">docs/AD_BLOCKER.md</span>, Android Private DNS
          is an operating-system setting—VEYRA will never silently change Android’s device-wide
          Private DNS setting or claim device-wide blocking from an in-app browser toggle. Planned
          browser-level content blocking will clearly explain its scope, offer protection on/off and
          per-site controls where supported, and never ship a fake toggle that changes no network
          behavior.
        </p>
      </section>

      {/* Explicit Transparency Notice */}
      <section
        aria-label="Important Privacy Clarification"
        className="rounded-2xl bg-[#10121D] border border-white/12 p-6 sm:p-8 space-y-3"
      >
        <div className="flex items-center gap-2.5 text-white">
          <AlertCircle className="w-5 h-5 text-[#C4B5FD] shrink-0" />
          <h2 className="font-display text-lg sm:text-xl font-semibold">
            What VEYRA Browser Does Not Claim
          </h2>
        </div>
        <p className="text-sm text-[#A5A9BC] leading-relaxed max-w-4xl">
          VEYRA Browser is an Android browser project—it{' '}
          <strong className="text-white">does not include a built-in VPN</strong>,{' '}
          <strong className="text-white">does not guarantee complete online anonymity</strong>,
          and <strong className="text-white">never silently installs APK files</strong>. Even in
          private mode, destination websites, internet service providers, employers, schools, and
          network operators can still observe standard network traffic.
        </p>
      </section>

      {/* Authoritative Repository Security Documents */}
      <section aria-label="Security Documentation on GitHub" className="space-y-4">
        <p className="text-xs font-mono text-[#A5A9BC]">
          Authoritative Privacy &amp; Security Documents in VEYRA-Browser-Android
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {SECURITY_DOC_LINKS.map((doc) => (
            <a
              key={doc.label}
              href={doc.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl bg-[#10121D]/85 border border-white/[0.09] hover:border-[#38E8FF]/45 p-4 flex items-start justify-between gap-3 transition-colors"
            >
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium text-white group-hover:text-[#38E8FF] transition-colors break-words">
                  {doc.label}
                </p>
                <p className="mt-1 text-xs text-[#A5A9BC]">{doc.note}</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#A5A9BC] group-hover:text-[#38E8FF] shrink-0 mt-0.5" />
            </a>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
        <p className="text-sm text-[#A5A9BC]">
          Need to report a security concern privately? Review SECURITY.md before opening any public
          issue.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={REPOSITORY_CONFIG.links.security}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 transition-colors"
          >
            <GitHubIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Security Policy</span>
          </a>
          <RouteLink
            to="roadmap"
            onNavigate={onNavigate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors"
          >
            <span>View Roadmap</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#38E8FF]" />
          </RouteLink>
        </div>
      </div>
    </div>
  );
};
