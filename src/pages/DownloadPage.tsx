import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Calendar,
  HardDrive,
  Tag,
  Cpu,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  History,
  Sparkles,
  Wrench,
  Bug,
  Copy,
  Check,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  RELEASE_CONFIG,
  RELEASE_HISTORY,
  type PageRoute,
} from '../config/veyraConfig';
import { VeyraLogo } from '../components/VeyraLogo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';

interface DownloadPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({ onNavigate }) => {
  const [showConfigGuide, setShowConfigGuide] = useState(false);
  const [showPendingNotice, setShowPendingNotice] = useState(false);
  const [copiedSha, setCopiedSha] = useState(false);

  const isReleaseConfigured = Boolean(RELEASE_CONFIG.apkDownloadUrl);
  const versionDisplay = RELEASE_CONFIG.currentVersion ?? '[CONFIGURE_VERSION]';
  const fileSizeDisplay = RELEASE_CONFIG.fileSize ?? '[CONFIGURE_FILE_SIZE]';
  const releaseDateDisplay = RELEASE_CONFIG.releaseDate ?? '[CONFIGURE_RELEASE_DATE]';
  const minAndroidDisplay = RELEASE_CONFIG.minAndroidVersion ?? '[CONFIGURE_MIN_ANDROID]';

  const handleCopySha = async () => {
    if (!RELEASE_CONFIG.sha256Checksum) return;
    try {
      await navigator.clipboard.writeText(RELEASE_CONFIG.sha256Checksum);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
    setCopiedSha(true);
    window.setTimeout(() => setCopiedSha(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-14">
      {/* Page Heading */}
      <div className="max-w-3xl space-y-3 pb-8 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="Download" onNavigate={onNavigate} />
        <p className="text-xs font-mono text-[#38E8FF]">Official Android Distribution</p>
        <h1
          className="font-display font-bold tracking-tight text-white"
          style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
        >
          VEYRA Download Center
        </h1>
        <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
          Official Android APK releases for {BRAND_CONFIG.name} are managed directly through
          configurable release metadata so every version number, file size, and download link stays
          verified and accurate.
        </p>
      </div>

      {/* Main Release Download Card */}
      <section aria-label="Android APK Download Card">
        <div className="veyra-glass-card rounded-3xl p-6 sm:p-9 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Identity + Release Metadata */}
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
                      <span>Android Platform</span>
                    </span>
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                    <span>{BRAND_CONFIG.developer}</span>
                  </p>
                </div>
              </div>

              {/* Configurable Metadata Grid */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <Tag className="w-3.5 h-3.5 text-[#38E8FF]" />
                    <span>Current Version</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-white tabular-nums">
                    {versionDisplay}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <HardDrive className="w-3.5 h-3.5 text-[#00B4FF]" />
                    <span>File Size</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-white tabular-nums">
                    {fileSizeDisplay}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <Calendar className="w-3.5 h-3.5 text-[#8B5CF6]" />
                    <span>Release Date</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-white tabular-nums">
                    {releaseDateDisplay}
                  </dd>
                </div>

                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4">
                  <dt className="flex items-center gap-2 text-xs text-[#A5A9BC]">
                    <Cpu className="w-3.5 h-3.5 text-[#38E8FF]" />
                    <span>Minimum Android Version</span>
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm font-medium text-white tabular-nums">
                    {minAndroidDisplay}
                  </dd>
                </div>
              </dl>

              {/* What's New Summary inside Download Card */}
              <div className="rounded-xl bg-[#080910]/80 border border-white/[0.07] p-4 space-y-2">
                <p className="text-xs font-semibold text-white">What&apos;s New</p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                  {RELEASE_CONFIG.whatsNewSummary.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Action Panel */}
            <div className="lg:col-span-5 rounded-2xl bg-[#080910] border border-white/[0.09] p-6 space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-mono text-[#38E8FF]">Android Package (.apk)</p>
                <h3 className="font-display text-lg font-semibold text-white">
                  {isReleaseConfigured
                    ? 'Ready for Official Download'
                    : 'V1.0 APK Coming Soon'}
                </h3>
                <p className="text-xs text-[#A5A9BC] leading-relaxed">
                  {isReleaseConfigured
                    ? 'Download the verified VEYRA Browser Android APK directly from the official release channel.'
                    : 'The VEYRA Browser V1.0 Android package is preparing for release. The official APK download link will appear here once published by Aura Community ACT.'}
                </p>
              </div>

              {isReleaseConfigured && RELEASE_CONFIG.apkDownloadUrl ? (
                <a
                  href={RELEASE_CONFIG.apkDownloadUrl}
                  download
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_28px_rgba(0,180,255,0.25)] transition-all"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download Android APK</span>
                </a>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowPendingNotice(true)}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-[#A5A9BC] bg-[#141727] border border-white/15 hover:border-[#38E8FF]/40 hover:text-white transition-colors"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>APK Download — Coming Soon</span>
                  </button>

                  {showPendingNotice && (
                    <div
                      role="status"
                      className="rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 p-3.5 text-xs text-[#D6DAE8] flex items-start gap-2.5"
                    >
                      <AlertTriangle className="w-4 h-4 text-[#C4B5FD] shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        Official APK download link is not yet published. Maintainers can set{' '}
                        <span className="font-mono text-[#38E8FF]">apkDownloadUrl</span> inside{' '}
                        <span className="font-mono text-white">src/config/veyraConfig.ts</span> when
                        the signed V1.0 release is ready.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Optional Checksum Row */}
              <div className="pt-4 border-t border-white/[0.08] space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#A5A9BC]">SHA-256 Verification</span>
                  {RELEASE_CONFIG.sha256Checksum && (
                    <button
                      type="button"
                      onClick={handleCopySha}
                      className="inline-flex items-center gap-1 text-[#38E8FF] hover:text-white transition-colors"
                    >
                      {copiedSha ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedSha ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                <p className="font-mono text-[11px] text-[#A5A9BC] break-all">
                  {RELEASE_CONFIG.sha256Checksum ?? 'Available upon V1.0 release'}
                </p>
              </div>

              {/* Collapsible Maintainer Configuration Helper */}
              <div className="pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowConfigGuide((v) => !v)}
                  aria-expanded={showConfigGuide}
                  className="w-full flex items-center justify-between text-xs font-medium text-[#A5A9BC] hover:text-white transition-colors"
                >
                  <span>Maintainer Release Configuration Keys</span>
                  {showConfigGuide ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {showConfigGuide && (
                  <div className="mt-3 rounded-xl bg-[#0D101B] border border-white/[0.07] p-3 font-mono text-[11px] text-[#A5A9BC] space-y-1">
                    <p className="text-[#38E8FF]">src/config/veyraConfig.ts</p>
                    <p>• currentVersion</p>
                    <p>• apkDownloadUrl</p>
                    <p>• fileSize</p>
                    <p>• releaseDate</p>
                    <p>• minAndroidVersion</p>
                    <p>• sha256Checksum</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What's New / Extensible Update History */}
      <section aria-label="Update History" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#38E8FF]">
              <History className="w-4 h-4" />
              <span>Release Timeline</span>
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              What&apos;s New &amp; Update History
            </h2>
            <p className="mt-1.5 text-sm text-[#A5A9BC] max-w-2xl">
              Every official Android release is tracked below with new features, improvements, and
              bug fixes. Adding new releases only requires appending an entry to{' '}
              <span className="font-mono text-xs text-white/90">RELEASE_HISTORY</span>.
            </p>
          </div>

          <RouteLink
            to="support"
            onNavigate={onNavigate}
            className="text-xs font-semibold text-[#38E8FF] hover:text-white transition-colors whitespace-nowrap"
          >
            Report an issue or suggest a feature →
          </RouteLink>
        </div>

        <div className="space-y-5">
          {RELEASE_HISTORY.map((entry) => (
            <article
              key={entry.id}
              className="veyra-glass-card rounded-2xl p-6 sm:p-7 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="font-mono text-base font-semibold text-white">
                    Version {entry.version}
                  </h3>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span className="font-mono text-xs text-[#A5A9BC]">{entry.releaseDate}</span>
                </div>
                {entry.isPlaceholder && (
                  <span className="text-xs font-mono text-[#C4B5FD]">
                    Awaiting First Published Build
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#38E8FF] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>New Features</span>
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                    {entry.newFeatures.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#00B4FF] flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Improvements</span>
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                    {entry.improvements.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-[#C4B5FD] flex items-center gap-1.5">
                    <Bug className="w-3.5 h-3.5" />
                    <span>Bug Fixes</span>
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                    {entry.bugFixes.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
