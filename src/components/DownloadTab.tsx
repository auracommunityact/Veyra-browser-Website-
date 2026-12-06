import React, { useState } from 'react';
import {
  Download,
  Monitor,
  Apple,
  Smartphone,
  Terminal,
  Copy,
  Check,
  FileCheck2,
} from 'lucide-react';
import {
  DOWNLOAD_PLATFORMS,
  RELEASE_NOTES_V1,
  type DownloadPlatform,
  type PlatformId,
} from '../data/veyraData';

interface DownloadTabProps {
  detectedPlatform: PlatformId;
  onStartDownload: (platform: DownloadPlatform) => void;
  activeDownloadFile: string | null;
}

function getPlatformIcon(id: PlatformId) {
  switch (id) {
    case 'windows':
      return <Monitor className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
    case 'macos':
      return <Apple className="w-5 h-5 text-slate-900 dark:text-slate-100" />;
    case 'android':
      return <Smartphone className="w-5 h-5 text-violet-600 dark:text-violet-400" />;
    case 'linux':
      return <Terminal className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />;
  }
}

export const DownloadTab: React.FC<DownloadTabProps> = ({
  detectedPlatform,
  onStartDownload,
  activeDownloadFile,
}) => {
  const [copiedId, setCopiedId] = useState<PlatformId | null>(null);

  const handleCopySha = async (platform: DownloadPlatform) => {
    try {
      await navigator.clipboard.writeText(platform.sha256);
    } catch {
      // Fallback for restricted iframe clipboard permissions
    }
    setCopiedId(platform.id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === platform.id ? null : current));
    }, 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-10">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
            Official Releases · Signed Packages
          </p>
          <h1
            className="mt-2 font-display font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
          >
            Download Veyra Browser
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Choose your operating system below. All installers are cryptographically signed and
            contain zero bundled adware.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
          Latest Stable · v1.0.0
        </div>
      </div>

      {/* Platform Download Cards */}
      <section aria-label="Download platforms" className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {DOWNLOAD_PLATFORMS.map((platform) => {
          const isRecommended = platform.id === detectedPlatform;
          const isDownloadingThis = activeDownloadFile === platform.fileName;

          return (
            <article
              key={platform.id}
              className={`rounded-2xl p-6 flex flex-col justify-between gap-5 transition-all ${
                isRecommended
                  ? 'bg-white dark:bg-[#10182B] border border-cyan-500/55 shadow-lg shadow-cyan-950/10'
                  : 'bg-white/85 dark:bg-[#0E1424]/90 border border-slate-200/90 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#080C15] border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
                      {getPlatformIcon(platform.id)}
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-white leading-tight">
                        {platform.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {platform.arch}
                      </p>
                    </div>
                  </div>
                  {isRecommended && (
                    <span className="text-xs font-medium text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                      Detected OS
                    </span>
                  )}
                </div>

                {/* Clean Unboxed Metadata Line */}
                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span>{platform.version}</span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span>{platform.fileSize}</span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span>{platform.format}</span>
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Requires {platform.requirements}
                </p>

                <ul className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {platform.notes.map((note) => (
                    <li key={note} className="leading-relaxed">
                      • {note}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => onStartDownload(platform)}
                  className={`w-full py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isRecommended
                      ? 'text-white bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500'
                      : 'text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {isDownloadingThis
                      ? `Downloading ${platform.name}...`
                      : `Download for ${platform.name}`}
                  </span>
                </button>

                {/* Verifiable SHA-256 Checksum Copy */}
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <span className="truncate">
                    SHA-256: {platform.sha256.slice(0, 22)}...
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopySha(platform)}
                    aria-label={`Copy SHA-256 checksum for ${platform.name}`}
                    className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedId === platform.id ? (
                      <>
                        <Check className="w-3 h-3 text-cyan-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy hash</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Release Notes v1.0.0 */}
      <section
        aria-label="Version 1.0.0 Release Notes"
        className="rounded-2xl bg-white/80 dark:bg-[#0D1322]/85 border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Release Notes — Veyra v1.0.0
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Stable Channel · Dec 2026
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {RELEASE_NOTES_V1.map((entry) => (
            <div
              key={entry.category}
              className="p-4 rounded-xl bg-slate-50 dark:bg-[#080C15] border border-slate-200/80 dark:border-slate-800/80"
            >
              <p className="text-xs font-mono font-medium text-cyan-700 dark:text-cyan-400">
                {entry.category}
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {entry.text}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
