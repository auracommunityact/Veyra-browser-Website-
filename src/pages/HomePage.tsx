import React from 'react';
import {
  ArrowRight,
  Download,
  ShieldCheck,
  ExternalLink,
  Code2,
  GitBranch,
  Building2,
  FileText,
  Scale,
  CheckCircle2,
  Circle,
  BookOpen,
  Lock,
  FlaskConical,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  PRIVACY_PRINCIPLES,
  RELEASE_CONFIG,
  REPOSITORY_CONFIG,
  ROADMAP_PHASES,
  TECHNOLOGY_STACK,
  VEYRA_FEATURES,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from '../components/VeyraLogo';
import { FeatureCard } from '../components/FeatureCard';
import { RouteLink } from '../components/RouteLink';
import { GitHubIcon } from '../components/GitHubIcon';
import { StatusText } from '../components/StatusText';
import { AndroidReleaseSection } from '../components/AndroidReleaseSection';
import { SponsorSection } from '../components/SponsorSection';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
}

const FEATURED_IDS = [
  'modern-browser-interface',
  'multiple-browser-tabs',
  'privacy-content-blocking',
  'download-manager',
  'apk-installation-handoff',
  'passkey-webauthn-support',
];

const REPOSITORY_DOC_LINKS = [
  { label: 'README.md', description: 'Project overview & goals', href: REPOSITORY_CONFIG.links.readme },
  { label: 'ROADMAP.md', description: 'Phases 0–4 milestones', href: REPOSITORY_CONFIG.links.roadmap },
  { label: 'CHANGELOG.md', description: 'Unreleased scaffold log', href: REPOSITORY_CONFIG.links.changelog },
  { label: 'docs/', description: 'Engineering architecture', href: REPOSITORY_CONFIG.links.docs },
  { label: 'CONTRIBUTING.md', description: 'Contribution guidelines', href: REPOSITORY_CONFIG.links.contributing },
  { label: 'SECURITY.md', description: 'Vulnerability reporting', href: REPOSITORY_CONFIG.links.security },
  { label: 'PRIVACY_POLICY.md', description: 'Draft privacy policy', href: REPOSITORY_CONFIG.links.privacyPolicy },
  { label: 'TERMS_OF_USE.md', description: 'Draft terms of use', href: REPOSITORY_CONFIG.links.termsOfUse },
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

      {/* 1. Hero Section */}
      <section className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-16 pb-20 lg:pt-24 lg:pb-24">
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <VeyraLogo variant="transparent" className="w-11 h-11 shrink-0" />
            <div className="text-xs sm:text-sm font-medium text-[#A5A9BC]">
              <span className="text-white font-semibold">{BRAND_CONFIG.name}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span className="text-[#38E8FF]">Android Browser Project</span>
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
            {BRAND_CONFIG.description}
          </p>

          {/* Official Release / Closed Beta Status Line */}
          <p className="text-xs sm:text-sm font-mono text-[#A5A9BC] max-w-2xl">
            <span className="text-[#38E8FF]">
              {RELEASE_CONFIG.closedBetaActive ? 'Closed Beta' : RELEASE_CONFIG.currentVersion}
            </span>
            <span aria-hidden="true" className="mx-2 text-white/30">
              ·
            </span>
            <span className="text-white">Android</span>
            <span aria-hidden="true" className="mx-2 text-white/30">
              ·
            </span>
            <span>
              {RELEASE_CONFIG.closedBetaActive
                ? 'Limited Access · Google Play Testing'
                : 'Official APK · GitHub Releases'}
            </span>
          </p>

          {/* Hero Primary & Secondary Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            {RELEASE_CONFIG.closedBetaActive ? (
              <RouteLink
                to="closed-beta"
                onNavigate={onNavigate}
                className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_32px_rgba(0,180,255,0.32)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>Become a Beta Tester</span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
              </RouteLink>
            ) : (
              <a
                href={RELEASE_CONFIG.apkDownloadUrl}
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_32px_rgba(0,180,255,0.32)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
              >
                <Download className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-y-0.5" />
                <span>Download for Android</span>
              </a>
            )}

            <a
              href={RELEASE_CONFIG.verifiedGithubReleaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#10121D]/90 border border-white/15 hover:border-[#38E8FF]/50 hover:bg-[#141728] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
            >
              <span>View Release Notes</span>
              <ExternalLink className="w-4 h-4 text-[#38E8FF] shrink-0" />
            </a>

            <a
              href={REPOSITORY_CONFIG.links.repository}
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

      {/* 2. About VEYRA Section */}
      <section aria-labelledby="about-veyra-heading" className="relative border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-mono text-[#38E8FF]">About VEYRA Browser</p>
              <h2
                id="about-veyra-heading"
                className="font-display font-bold tracking-tight text-white"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
              >
                Designed in the Open with Honest Engineering Milestones
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed max-w-2xl">
                {BRAND_CONFIG.description} Maintained by{' '}
                <span className="text-white font-medium">{BRAND_CONFIG.developer}</span>, the
                project starts from clear architecture specifications, threat-aware security
                guidelines, and transparent roadmap tracking before writing production Android code.
              </p>
            </div>

            <div className="lg:col-span-5 veyra-glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono text-[#A5A9BC]">Current Access</span>
                <StatusText status={RELEASE_CONFIG.closedBetaActive ? 'In Development' : 'Available'} />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                {RELEASE_CONFIG.projectStage}
              </h3>
              <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                {RELEASE_CONFIG.closedBetaActive
                  ? 'Public APK downloads are currently paused. Apply for our limited Closed Beta program to receive Google Play testing instructions if selected.'
                  : `VEYRA Browser ${RELEASE_CONFIG.currentVersion} for Android is published via official GitHub Releases with release notes and SHA-256 verification.`}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold">
                <RouteLink
                  to="closed-beta"
                  onNavigate={onNavigate}
                  className="inline-flex items-center gap-1.5 text-[#38E8FF] hover:text-white transition-colors"
                >
                  <span>Apply for Closed Beta</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </RouteLink>
                <RouteLink
                  to="about"
                  onNavigate={onNavigate}
                  className="inline-flex items-center gap-1.5 text-[#A5A9BC] hover:text-white transition-colors"
                >
                  <span>About Aura Community ACT</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </RouteLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Planned Features Section */}
      <section
        aria-labelledby="features-heading"
        className="relative border-t border-white/[0.07] bg-[#0A0C15]/70"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-mono text-[#C4B5FD]">
                Planned Features · Synchronized with docs/FEATURES.md
              </p>
              <h2
                id="features-heading"
                className="font-display font-bold tracking-tight text-white"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
              >
                Core Browsing, Privacy, Downloads &amp; Passkeys
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                All 13 browser capabilities are transparently labeled{' '}
                <span className="font-mono text-[#C4B5FD]">Planned</span> until implemented and
                tested in the Android source code.
              </p>
            </div>
            <RouteLink
              to="features"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>View all {VEYRA_FEATURES.length} planned features</span>
              <ArrowRight className="w-4 h-4" />
            </RouteLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredList.map((feature) => (
              <FeatureCard key={feature.id} feature={feature} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Planned Technology Section */}
      <section aria-labelledby="technology-heading" className="relative border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-mono text-[#38E8FF]">
                Planned Technology · Synchronized with README.md
              </p>
              <h2
                id="technology-heading"
                className="font-display font-bold tracking-tight text-white"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
              >
                Modern Native Android Engineering Stack
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                Planned around Kotlin, Jetpack Compose, Material 3, and Mozilla GeckoView with
                Room, DataStore, Kotlin Coroutines &amp; Flow, Android Credential Manager, and
                GitHub Actions CI.
              </p>
            </div>
            <RouteLink
              to="technology"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore full architecture</span>
              <ArrowRight className="w-4 h-4" />
            </RouteLink>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TECHNOLOGY_STACK.map((tech) => (
              <article
                key={tech.id}
                className="rounded-2xl bg-[#10121D]/80 border border-white/[0.09] hover:border-[#38E8FF]/30 transition-colors p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#A5A9BC]">{tech.area}</span>
                  <StatusText status={tech.status} />
                </div>
                <h3 className="font-display text-base font-semibold text-white">{tech.name}</h3>
                <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">{tech.role}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Development Roadmap Section */}
      <section
        aria-labelledby="roadmap-heading"
        className="relative border-t border-white/[0.07] bg-[#0A0C15]/70"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-mono text-[#38E8FF]">
                Development Roadmap · Synchronized with ROADMAP.md
              </p>
              <h2
                id="roadmap-heading"
                className="font-display font-bold tracking-tight text-white"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
              >
                Five Phases from Foundation to Signed Release
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                This roadmap describes intended work, not completed functionality. Only verified
                Phase 0 documentation milestones are marked implemented.
              </p>
            </div>
            <RouteLink
              to="roadmap"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Inspect detailed roadmap</span>
              <ArrowRight className="w-4 h-4" />
            </RouteLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {ROADMAP_PHASES.map((phase) => {
              const doneCount = phase.tasks.filter((t) => t.status === 'Implemented').length;
              return (
                <article
                  key={phase.id}
                  className="veyra-glass-card rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[#38E8FF]">{phase.phaseNumber}</span>
                      <StatusText status={phase.status} />
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {phase.title}
                    </h3>
                    <ul className="space-y-1.5 pt-1 text-xs text-[#A5A9BC]">
                      {phase.tasks.slice(0, 3).map((task) => (
                        <li key={task.label} className="flex items-start gap-2">
                          {task.status === 'Implemented' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#38E8FF] shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-white/25 shrink-0 mt-0.5" />
                          )}
                          <span className="leading-snug">{task.label}</span>
                        </li>
                      ))}
                      {phase.tasks.length > 3 && (
                        <li className="text-[11px] font-mono text-[#A5A9BC]/80 pl-5">
                          +{phase.tasks.length - 3} more milestones
                        </li>
                      )}
                    </ul>
                  </div>

                  <p className="pt-3 border-t border-white/[0.07] text-[11px] font-mono text-[#A5A9BC] tabular-nums">
                    {doneCount}/{phase.tasks.length} completed
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Privacy & Security Section */}
      <section aria-labelledby="privacy-heading" className="relative border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Privacy &amp; Security Principles</span>
              </div>
              <h2
                id="privacy-heading"
                className="font-display font-bold tracking-tight text-white"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
              >
                Transparent Controls &amp; Threat-Aware Design
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                Synchronized with PRIVACY_POLICY.md, SECURITY.md, and docs/SECURITY_ARCHITECTURE.md
                — clear permissions, safe APK hand-off, passkey isolation, and zero exaggerated
                anonymity claims.
              </p>
            </div>
            <RouteLink
              to="privacy"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Read Privacy &amp; Security</span>
              <ArrowRight className="w-4 h-4" />
            </RouteLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PRIVACY_PRINCIPLES.map((item) => (
              <article
                key={item.id}
                className="veyra-glass-card rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#38E8FF] tabular-nums">{item.index}</span>
                  <StatusText status={item.status} />
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-[#D6DAE8] leading-relaxed">{item.summary}</p>
                <p className="pt-2.5 border-t border-white/[0.07] text-xs text-[#A5A9BC] leading-relaxed">
                  {item.details}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. GitHub Repository & Documentation Section */}
      <section
        aria-labelledby="github-repo-heading"
        className="relative border-t border-white/[0.07] bg-[#0A0C15]/70"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
          <div className="veyra-glass-card rounded-3xl p-7 sm:p-10 lg:p-12 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
                  <GitHubIcon className="w-4 h-4 text-white shrink-0" />
                  <span>Official Repository · {REPOSITORY_CONFIG.name}</span>
                </div>
                <h2
                  id="github-repo-heading"
                  className="font-display font-bold tracking-tight text-white"
                  style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
                >
                  Official Android Repository &amp; Documentation
                </h2>
                <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
                  Explore the VEYRA Browser Android repository, read the engineering architecture,
                  review security and contribution guidelines, and track development progress on
                  GitHub.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href={REPOSITORY_CONFIG.links.repository}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="View VEYRA-Browser-Android source code on GitHub (opens in a new tab)"
                  className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
                >
                  <GitHubIcon className="w-4 h-4 text-white shrink-0" />
                  <span>View Source Code</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                </a>
                <a
                  href={REPOSITORY_CONFIG.links.docs}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium text-white bg-[#10121D] border border-white/12 hover:border-[#38E8FF]/40 transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 text-[#38E8FF] shrink-0" />
                  <span>Documentation</span>
                </a>
              </div>
            </div>

            {/* Verified Repository Metadata (No fake stars/forks/release counts) */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2 border-t border-white/[0.08]">
              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <GitBranch className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  <span>Repository &amp; Branch</span>
                </dt>
                <dd className="mt-1.5 font-mono text-xs sm:text-sm font-medium text-white break-words">
                  {REPOSITORY_CONFIG.name} ({REPOSITORY_CONFIG.branch})
                </dd>
              </div>

              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <Building2 className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
                  <span>Organization</span>
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-white">
                  {REPOSITORY_CONFIG.organization}
                </dd>
              </div>

              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <Code2 className="w-3.5 h-3.5 text-[#00B4FF] shrink-0" />
                  <span>Planned Stack</span>
                </dt>
                <dd className="mt-1.5 text-xs sm:text-sm font-medium text-white leading-snug">
                  Kotlin, Jetpack Compose &amp; GeckoView
                </dd>
              </div>

              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                <dt className="flex items-center gap-1.5 text-xs text-[#A5A9BC]">
                  <Scale className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  <span>License</span>
                </dt>
                <dd className="mt-1.5 text-xs sm:text-sm font-medium text-white leading-snug">
                  {REPOSITORY_CONFIG.license}
                </dd>
              </div>
            </dl>

            {/* Direct Working Links to All Official Repository Documents */}
            <div className="space-y-3 pt-2 border-t border-white/[0.08]">
              <p className="text-xs font-mono text-[#A5A9BC]">
                Direct Repository Documents (branch: main)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {REPOSITORY_DOC_LINKS.map((doc) => (
                  <a
                    key={doc.label}
                    href={doc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-xl bg-[#080910] border border-white/[0.08] hover:border-[#38E8FF]/45 p-3.5 flex items-start justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-medium text-white group-hover:text-[#38E8FF] transition-colors truncate flex items-center gap-1.5">
                        {doc.label === 'SECURITY.md' ? (
                          <Lock className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-[#A5A9BC] shrink-0" />
                        )}
                        <span className="truncate">{doc.label}</span>
                      </p>
                      <p className="mt-1 text-xs text-[#A5A9BC]">{doc.description}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[#A5A9BC] group-hover:text-[#38E8FF] shrink-0 mt-0.5 transition-colors" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Support VEYRA Development / Sponsor Section */}
      <SponsorSection />

      {/* 9. Live GitHub Releases Android Download Section */}
      <section
        id="android-download"
        aria-labelledby="android-download-heading"
        className="relative border-t border-white/[0.07] bg-gradient-to-b from-[#0A0C15] to-[#080910]"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono text-[#38E8FF]">
                {RELEASE_CONFIG.closedBetaActive
                  ? 'Google Play Closed Beta · Limited Access'
                  : 'Official GitHub Releases · Android Download'}
              </p>
              <h2
                id="android-download-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight"
              >
                {RELEASE_CONFIG.closedBetaActive
                  ? 'Join the VEYRA Closed Beta'
                  : 'Android Releases & Verification'}
              </h2>
              <p className="text-sm sm:text-base text-[#A5A9BC]">
                {RELEASE_CONFIG.closedBetaActive
                  ? 'Public direct APK downloads are disabled while Closed Beta testing is active. Selected testers receive Google Play opt-in instructions.'
                  : (
                    <>
                      Live release status synchronized directly with the official{' '}
                      <span className="font-mono text-white">{REPOSITORY_CONFIG.name}</span> GitHub
                      Releases API.
                    </>
                  )}
              </p>
            </div>
            <RouteLink
              to={RELEASE_CONFIG.closedBetaActive ? 'closed-beta' : 'download'}
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>
                {RELEASE_CONFIG.closedBetaActive
                  ? 'Apply for Closed Beta'
                  : 'Full release & verification details'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </RouteLink>
          </div>

          <AndroidReleaseSection onNavigate={onNavigate} showFullDetails={false} />
        </div>
      </section>
    </div>
  );
};
