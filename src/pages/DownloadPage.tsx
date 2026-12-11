import React from 'react';
import { History, ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import {
  CHANGELOG_ENTRIES,
  REPOSITORY_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { StatusText } from '../components/StatusText';
import { AndroidReleaseSection } from '../components/AndroidReleaseSection';

interface DownloadPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-14">
      {/* Page Heading */}
      <div className="max-w-3xl space-y-3 pb-8 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="Release Status" onNavigate={onNavigate} />
        <p className="text-xs font-mono text-[#38E8FF]">
          Official GitHub Releases Integration · Android
        </p>
        <h1
          className="font-display font-bold tracking-tight text-white"
          style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
        >
          VEYRA Browser for Android
        </h1>
        <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
          Release availability, APK downloads, file sizes, release notes, and SHA-256 verification
          details are fetched live from the official{' '}
          <span className="font-mono text-white">{REPOSITORY_CONFIG.name}</span> GitHub Releases
          API. Only stable, non-draft, non-prerelease <span className="font-mono text-white">.apk</span>{' '}
          assets from the official repository are accepted.
        </p>
      </div>

      {/* Live GitHub Releases Download & Verification Section */}
      <AndroidReleaseSection onNavigate={onNavigate} showFullDetails />

      {/* Synchronized Repository Changelog */}
      <section aria-label="Repository Changelog" className="space-y-6 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
              <History className="w-4 h-4" />
              <span>Synchronized with CHANGELOG.md</span>
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Repository Changelog
            </h2>
            <p className="mt-1.5 text-sm text-[#A5A9BC] max-w-2xl">
              Verified unreleased repository milestones tracked in{' '}
              <span className="font-mono text-white">CHANGELOG.md</span> on branch{' '}
              <span className="font-mono text-white">{REPOSITORY_CONFIG.branch}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href={REPOSITORY_CONFIG.links.changelog}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A9BC] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>CHANGELOG.md</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
            <RouteLink
              to="support"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Share feedback or proposals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </RouteLink>
          </div>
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
