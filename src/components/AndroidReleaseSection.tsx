import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Calendar,
  HardDrive,
  Tag,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  FileText,
  History,
  FlaskConical,
  ArrowRight,
  Lock,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  RELEASE_CONFIG,
  REPOSITORY_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import {
  OFFICIAL_RELEASES_PAGE_URL,
  formatFileSize,
  formatReleaseDate,
  parseSafeReleaseNotes,
  type OfficialStableRelease,
} from '../services/githubReleases';
import { useGithubReleases } from '../hooks/useGithubReleases';
import { VeyraLogo } from './VeyraLogo';
import { StatusText } from './StatusText';
import { RouteLink } from './RouteLink';
import { GooglePlayBadge } from './GooglePlayBadge';

interface AndroidReleaseSectionProps {
  onNavigate: (page: PageRoute) => void;
  /** Shows full release notes, SHA-256 verification card, and Previous Releases list */
  showFullDetails?: boolean;
}

const OFFICIAL_RELEASE_NOTES_URL = RELEASE_CONFIG.verifiedGithubReleaseUrl;

const ReleaseNotesView: React.FC<{ body: string }> = ({ body }) => {
  const blocks = parseSafeReleaseNotes(body);

  if (blocks.length === 0) {
    return (
      <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
        Read the complete v1.0.0 release notes, highlights, and verification details directly on
        GitHub Releases.
      </p>
    );
  }

  return (
    <div className="space-y-2 text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={`${block.type}-${index}`}
              className="font-display text-sm font-semibold text-white pt-1.5 first:pt-0"
            >
              {block.text}
            </h4>
          );
        }
        if (block.type === 'bullet') {
          return (
            <p key={`${block.type}-${index}`} className="pl-3 relative">
              <span aria-hidden="true" className="absolute left-0 text-[#38E8FF]">
                •
              </span>
              {block.text}
            </p>
          );
        }
        return (
          <p key={`${block.type}-${index}`} className="break-words">
            {block.text}
          </p>
        );
      })}
    </div>
  );
};

const PreviousReleasesList: React.FC<{ releases: OfficialStableRelease[] }> = ({ releases }) => {
  if (releases.length === 0) return null;

  return (
    <section aria-label="Previous Releases" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
            <History className="w-4 h-4 shrink-0" />
            <span>GitHub Releases Archive</span>
          </div>
          <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
            Previous Releases
          </h2>
        </div>
        <a
          href={OFFICIAL_RELEASES_PAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap"
        >
          <span>View all on GitHub Releases</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>

      <div className="space-y-3.5">
        {releases.map((release) => (
          <article
            key={release.id}
            className="veyra-glass-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h3 className="font-mono text-sm sm:text-base font-semibold text-white">
                  {release.version}
                </h3>
                {release.name !== release.version && (
                  <>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="text-sm text-[#D6DAE8]">{release.name}</span>
                  </>
                )}
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span className="font-mono text-xs text-[#A5A9BC] tabular-nums">
                  {formatReleaseDate(release.publishedAt)}
                </span>
              </div>

              {release.primaryApk ? (
                <p className="text-xs font-mono text-[#A5A9BC] break-all">
                  {release.primaryApk.name} · {formatFileSize(release.primaryApk.size)}
                </p>
              ) : (
                <p className="text-xs text-[#A5A9BC]">
                  No .apk asset attached to this release.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!RELEASE_CONFIG.closedBetaActive && release.primaryApk && (
                <a
                  href={release.primaryApk.downloadUrl}
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-[#38E8FF]/35 hover:border-[#38E8FF] hover:bg-[#14182B] transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                  <span>Download APK</span>
                </a>
              )}
              <a
                href={release.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium text-[#A5A9BC] hover:text-white bg-[#080910] border border-white/10 hover:border-white/25 transition-colors whitespace-nowrap"
              >
                <span>View Release Notes</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export const AndroidReleaseSection: React.FC<AndroidReleaseSectionProps> = ({
  onNavigate,
  showFullDetails = true,
}) => {
  const { data, isRefreshing, refresh } = useGithubReleases();
  const [copiedSha, setCopiedSha] = useState(false);

  const liveRelease = data?.latestApkRelease ?? null;
  const liveApk = liveRelease?.primaryApk ?? null;

  // Always preserve the exact official v1.0.0 APK URL and Release Notes URL
  const displayVersion = RELEASE_CONFIG.currentVersion;
  const displayFileName = RELEASE_CONFIG.apkFileName;
  const displayFileSize = liveApk ? formatFileSize(liveApk.size) : RELEASE_CONFIG.fileSize;
  const displayReleaseDate = liveRelease?.publishedAt
    ? formatReleaseDate(liveRelease.publishedAt)
    : RELEASE_CONFIG.releaseDate;
  const displaySha256 = liveRelease?.sha256.hash ?? RELEASE_CONFIG.sha256Checksum;
  const displayChecksumUrl =
    liveRelease?.sha256.checksumAsset?.downloadUrl ?? RELEASE_CONFIG.sha256AssetUrl;
  const displayChecksumName = liveRelease?.sha256.checksumAsset?.name ?? 'SHA256SUMS.txt';
  const previousReleases = data?.previousReleases ?? [];

  const handleCopySha = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
    } catch {
      // Ignore restricted clipboard environments
    }
    setCopiedSha(true);
    window.setTimeout(() => setCopiedSha(false), 2000);
  };

  return (
    <div className="space-y-10">
      <section aria-label="Download VEYRA Browser for Android">
        <div className="veyra-glass-card rounded-3xl p-6 sm:p-9 lg:p-10 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Product Identity + Version / Platform Metadata + Release Notes */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#38E8FF]/30 bg-black shrink-0 shadow-[0_0_24px_rgba(0,180,255,0.2)]">
                  <VeyraLogo variant="solid" className="w-full h-full" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                    {BRAND_CONFIG.name}
                  </h2>
                  <p className="text-sm text-[#A5A9BC] mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span className="inline-flex items-center gap-1.5 text-[#38E8FF]">
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span>Android</span>
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="font-mono text-white tabular-nums">{displayVersion}</span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span className="font-mono text-[#A5A9BC] tabular-nums">
                      Code {RELEASE_CONFIG.versionCode}
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <StatusText
                      status={RELEASE_CONFIG.closedBetaActive ? 'In Development' : 'Available'}
                      prefix={RELEASE_CONFIG.closedBetaActive ? 'Closed Beta' : 'GitHub Releases'}
                    />
                  </p>
                </div>
              </div>

              {/* Release Metadata Grid */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <Tag className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                    <span>Version</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-white tabular-nums">
                    {displayVersion}{' '}
                    <span className="text-xs font-normal text-[#A5A9BC]">
                      (versionCode {RELEASE_CONFIG.versionCode})
                    </span>
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <Smartphone className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                    <span>Platform</span>
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-white">Android</dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <HardDrive className="w-3.5 h-3.5 text-[#00B4FF] shrink-0" />
                    <span>APK File Size</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-white tabular-nums">
                    {displayFileSize}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <Calendar className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
                    <span>Release Date</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-white tabular-nums">
                    {displayReleaseDate}
                  </dd>
                </div>
              </dl>

              {/* Release Notes (rendered safely from GitHub Releases API when available) */}
              {showFullDetails && (
                <div className="rounded-xl bg-[#080910]/85 border border-white/[0.07] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.06]">
                    <p className="text-xs font-semibold text-white flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                      <span>Release Notes ({displayVersion})</span>
                    </p>
                    <a
                      href={OFFICIAL_RELEASE_NOTES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-[#38E8FF] hover:text-white transition-colors"
                    >
                      <span>View Release Notes</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                  <ReleaseNotesView body={liveRelease?.body ?? ''} />
                </div>
              )}
            </div>

            {/* Right Column: Closed Beta CTA (while active) or Official Download Card */}
            <div className="lg:col-span-5 rounded-2xl bg-[#080910] border border-[#38E8FF]/20 p-6 space-y-5">
              {RELEASE_CONFIG.closedBetaActive ? (
                <>
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#38E8FF]">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Public APK Downloads Paused</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-white tracking-tight">
                      Closed Beta via Google Play
                    </h3>
                    <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                      VEYRA Browser is currently available only through a limited Closed Beta
                      program. Public direct APK download links are disabled while testing is
                      active. Selected applicants receive Google Play testing instructions.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <RouteLink
                      to="closed-beta"
                      onNavigate={onNavigate}
                      className="group w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_32px_rgba(0,180,255,0.34)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
                    >
                      <FlaskConical className="w-4 h-4 shrink-0" />
                      <span>Become a Beta Tester</span>
                      <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </RouteLink>

                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-[#A5A9BC]/70 bg-[#10121D]/60 border border-white/10 cursor-not-allowed whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Public APK Download Disabled (Closed Beta)</span>
                    </button>

                    <a
                      href={OFFICIAL_RELEASE_NOTES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#10121D] hover:bg-[#161A2B] border border-white/15 hover:border-[#38E8FF]/45 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
                    >
                      <span>View Release Notes</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono text-[#38E8FF]">
                      Official APK · GitHub Releases
                    </p>
                    <h3 className="font-display text-xl font-bold text-white tracking-tight">
                      Download VEYRA {displayVersion}
                    </h3>
                    <p className="text-xs font-mono text-[#A5A9BC] break-all">
                      {displayFileName} · Android
                    </p>
                  </div>

                  <div className="space-y-3">
                    <a
                      href={RELEASE_CONFIG.apkDownloadUrl}
                      rel="noopener noreferrer"
                      className="group w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_32px_rgba(0,180,255,0.34)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080910]"
                    >
                      <Download className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-y-0.5" />
                      <span>Download for Android</span>
                    </a>

                    <p className="text-center text-xs font-mono text-[#A5A9BC]">
                      Official APK · GitHub Releases
                    </p>

                    <a
                      href={OFFICIAL_RELEASE_NOTES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#10121D] hover:bg-[#161A2B] border border-white/15 hover:border-[#38E8FF]/45 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
                    >
                      <span>View Release Notes</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                    </a>
                  </div>

                  {displaySha256 && (
                    <div className="pt-4 border-t border-white/[0.08] space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-white font-medium flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
                          <span>SHA-256 Verification</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopySha(displaySha256)}
                          className="inline-flex items-center gap-1 text-[#38E8FF] hover:text-white transition-colors"
                        >
                          {copiedSha ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedSha ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>

                      <p className="font-mono text-[11px] text-[#D6DAE8] bg-[#10121D] border border-white/[0.07] rounded-lg p-2.5 break-all">
                        {displaySha256}
                      </p>

                      {displayChecksumUrl && (
                        <a
                          href={displayChecksumUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-[#38E8FF] hover:text-white transition-colors"
                        >
                          <span>{displayChecksumName}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Public Google Play Store Listing Status (Distinct from Closed Beta) */}
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#A5A9BC]">
                  Public Store Availability
                </p>
                <GooglePlayBadge align="start" compact showNote />
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2 text-xs text-[#A5A9BC]">
                <span className="font-mono truncate">{REPOSITORY_CONFIG.name}</span>
                <button
                  type="button"
                  onClick={refresh}
                  disabled={isRefreshing}
                  className="inline-flex items-center gap-1.5 text-[#38E8FF] hover:text-white transition-colors shrink-0 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{isRefreshing ? 'Refreshing…' : 'Refresh'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {showFullDetails && <PreviousReleasesList releases={previousReleases} />}
    </div>
  );
};
