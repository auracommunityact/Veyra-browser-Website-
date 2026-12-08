import React, { useState } from 'react';
import {
  Smartphone,
  GitBranch,
  History,
  ExternalLink,
  ArrowRight,
  CheckCircle2,
  Copy,
  Check,
  Milestone,
  Info,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  CHANGELOG_ENTRIES,
  RELEASE_CONFIG,
  REPOSITORY_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from '../components/VeyraLogo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { GitHubIcon } from '../components/GitHubIcon';
import { StatusText } from '../components/StatusText';

interface DownloadPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({ onNavigate }) => {
  const [copiedSha, setCopiedSha] = useState(false);
  const hasVerifiedRelease = Boolean(RELEASE_CONFIG.verifiedGithubReleaseUrl);

  const handleCopySha = async () => {
    if (!RELEASE_CONFIG.sha256Checksum) return;
    try {
      await navigator.clipboard.writeText(RELEASE_CONFIG.sha256Checksum);
    } catch {
      // Ignore clipboard permission restrictions
    }
    setCopiedSha(true);
    window.setTimeout(() => setCopiedSha(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-14">
      {/* Page Heading */}
      <div className="max-w-3xl space-y-3 pb-8 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="Release Status" onNavigate={onNavigate} />
        <p className="text-xs font-mono text-[#38E8FF]">
          Official Android Release Status · No Fabricated APK Links
        </p>
        <h1
          className="font-display font-bold tracking-tight text-white"
          style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
        >
          VEYRA Browser Release Status
        </h1>
        <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
          Per <span className="font-mono text-white">README.md</span> and{' '}
          <span className="font-mono text-white">CHANGELOG.md</span> in{' '}
          <span className="font-mono text-white">{REPOSITORY_CONFIG.name}</span>, the Android
          project is currently a documentation and project-planning scaffold and does not yet
          publish a release APK.
        </p>
      </div>

      {/* Main Development Status Card */}
      <section aria-label="Android Project Development Status">
        <div className="veyra-glass-card rounded-3xl p-6 sm:p-9 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Identity + Honest Status */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#38E8FF]/30 bg-black shrink-0 shadow-[0_0_24px_rgba(0,180,255,0.2)]">
                  <VeyraLogo variant="solid" className="w-full h-full" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                    {BRAND_CONFIG.name}
                  </h2>
                  <p className="text-sm text-[#A5A9BC] mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span className="inline-flex items-center gap-1.5 text-[#38E8FF]">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Android</span>
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span>{BRAND_CONFIG.developer}</span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <StatusText status={hasVerifiedRelease ? 'Available' : 'In Development'} />
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="text-xs text-[#A5A9BC]">Current Stage</dt>
                  <dd className="mt-1.5 text-sm font-medium text-white">
                    {RELEASE_CONFIG.projectStage}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="text-xs text-[#A5A9BC]">Published Android APK</dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-[#C4B5FD]">
                    {RELEASE_CONFIG.currentVersion ?? 'Not yet published'}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="text-xs text-[#A5A9BC]">Android SDK / Gradle</dt>
                  <dd className="mt-1.5 text-sm font-medium text-white">
                    {RELEASE_CONFIG.minAndroidVersion ?? 'To be pinned in Phase 0/1'}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="text-xs text-[#A5A9BC]">Official Distribution Channel</dt>
                  <dd className="mt-1.5 font-mono text-xs sm:text-sm font-medium text-[#38E8FF]">
                    GitHub Releases (when published)
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl bg-[#080910]/80 border border-white/[0.07] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-white flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  <span>Repository Status Summary</span>
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                  {RELEASE_CONFIG.statusNotes.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Action Panel — NO FAKE APK DOWNLOAD BUTTON */}
            <div className="lg:col-span-5 rounded-2xl bg-[#080910] border border-white/[0.09] p-6 space-y-5">
              <div className="space-y-2">
                <StatusText
                  status={hasVerifiedRelease ? 'Available' : 'In Development'}
                  prefix="GitHub Releases"
                />
                <h3 className="font-display text-lg font-semibold text-white">
                  {hasVerifiedRelease
                    ? `Verified Release ${RELEASE_CONFIG.currentVersion}`
                    : 'No Release APK Available Yet'}
                </h3>
                <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                  {hasVerifiedRelease
                    ? 'Download the verified Android release directly from the official Aura Community ACT GitHub Releases page.'
                    : 'We do not display a placeholder APK download button while no signed Android build exists. Follow the official repository and roadmap for verified release announcements.'}
                </p>
              </div>

              <div className="space-y-3">
                {hasVerifiedRelease && RELEASE_CONFIG.verifiedGithubReleaseUrl ? (
                  <a
                    href={RELEASE_CONFIG.verifiedGithubReleaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_28px_rgba(0,180,255,0.25)] transition-all"
                  >
                    <GitHubIcon className="w-4 h-4 shrink-0" />
                    <span>Open Verified GitHub Release</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                ) : (
                  <a
                    href={REPOSITORY_CONFIG.links.repository}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#161B22] hover:bg-[#21262D] border border-white/15 hover:border-[#38E8FF]/50 transition-all"
                  >
                    <GitHubIcon className="w-4 h-4 shrink-0" />
                    <span>View on GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  </a>
                )}

                <RouteLink
                  to="roadmap"
                  onNavigate={onNavigate}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/50 transition-colors"
                >
                  <Milestone className="w-4 h-4 text-[#38E8FF] shrink-0" />
                  <span>View Development Roadmap</span>
                </RouteLink>
              </div>

              {/* Optional Checksum block — appears cleanly only when a real release publishes one */}
              {RELEASE_CONFIG.sha256Checksum && (
                <div className="pt-4 border-t border-white/[0.08] space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#A5A9BC]">SHA-256 Checksum</span>
                    <button
                      type="button"
                      onClick={handleCopySha}
                      className="inline-flex items-center gap-1 text-[#38E8FF] hover:text-white transition-colors"
                    >
                      {copiedSha ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedSha ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="font-mono text-[11px] text-[#A5A9BC] break-all">
                    {RELEASE_CONFIG.sha256Checksum}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-2 text-xs text-[#A5A9BC]">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <GitBranch className="w-3.5 h-3.5 text-[#38E8FF]" />
                  <span>Branch: {REPOSITORY_CONFIG.branch}</span>
                </span>
                <a
                  href={REPOSITORY_CONFIG.links.changelog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#38E8FF] hover:text-white transition-colors inline-flex items-center gap-1"
                >
                  <span>CHANGELOG.md</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Synchronized Changelog */}
      <section aria-label="Repository Changelog" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
              <History className="w-4 h-4" />
              <span>Synchronized with CHANGELOG.md</span>
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Project Changelog
            </h2>
            <p className="mt-1.5 text-sm text-[#A5A9BC] max-w-2xl">
              The project has not published a stable Android release yet. Below are the verified
              unreleased repository milestones currently present on <span className="font-mono text-white">main</span>.
            </p>
          </div>

          <RouteLink
            to="support"
            onNavigate={onNavigate}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap"
          >
            <span>Share feedback or proposals</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </RouteLink>
        </div>

        <div className="space-y-5">
          {CHANGELOG_ENTRIES.map((entry) => (
            <article
              key={entry.id}
              className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <h3 className="font-display text-lg font-semibold text-white">{entry.heading}</h3>
                <StatusText status={entry.status} />
              </div>

              <ul className="space-y-2.5 text-sm text-[#A5A9BC] leading-relaxed">
                {entry.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#38E8FF] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
