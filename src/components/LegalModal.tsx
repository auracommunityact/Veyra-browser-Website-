import React, { useEffect } from 'react';
import { X, Shield, FileText, ExternalLink } from 'lucide-react';
import { BRAND_CONFIG, REPOSITORY_CONFIG } from '../config/veyraConfig';
import type { LegalDocType } from './Footer';

interface LegalModalProps {
  docType: LegalDocType | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ docType, onClose }) => {
  useEffect(() => {
    if (!docType) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [docType, onClose]);

  if (!docType) return null;

  const isPrivacy = docType === 'privacy-policy';
  const sourceUrl = isPrivacy
    ? REPOSITORY_CONFIG.links.privacyPolicy
    : REPOSITORY_CONFIG.links.termsOfUse;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[#10121D] border border-white/12 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            {isPrivacy ? (
              <Shield className="w-5 h-5 text-[#38E8FF]" />
            ) : (
              <FileText className="w-5 h-5 text-[#C4B5FD]" />
            )}
            <h2 id="legal-modal-title" className="text-lg font-semibold text-white">
              {isPrivacy ? 'Privacy Policy (Draft Summary)' : 'Terms of Use (Draft Summary)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#A5A9BC] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm text-[#A5A9BC] leading-relaxed">
          {isPrivacy ? (
            <>
              <p className="text-xs font-mono text-[#38E8FF]">
                {BRAND_CONFIG.name} · Draft synchronized with PRIVACY_POLICY.md
              </p>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">1. Draft Status &amp; Scope</h3>
                <p>
                  The repository privacy policy is currently a draft template describing intended
                  privacy principles for {BRAND_CONFIG.name} for Android by {BRAND_CONFIG.developer}.
                  It must be reviewed and completed against actual application behavior prior to
                  public release.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">2. Browsing Data &amp; Permissions</h3>
                <p>
                  Browsers process visited URLs, page content, cookies, cache, downloads, and site
                  permissions. Permissions (camera, microphone, location, notifications, file
                  access) are intended to be requested only when needed and explained in context.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">3. Private Browsing &amp; External Sites</h3>
                <p>
                  Searches and external websites are governed by their own privacy policies. Private
                  browsing cannot hide activity from destination websites, network operators,
                  employers, schools, or internet service providers.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">4. Diagnostics &amp; Downloads</h3>
                <p>
                  No analytics, advertising SDK, crash-reporting service, or telemetry provider is
                  assumed. Downloaded files follow Android storage rules and are not uploaded unless
                  a disclosed user-requested feature requires it.
                </p>
              </section>
            </>
          ) : (
            <>
              <p className="text-xs font-mono text-[#C4B5FD]">
                {BRAND_CONFIG.name} · Draft synchronized with TERMS_OF_USE.md &amp; LICENSE.md
              </p>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">1. Draft Status &amp; Acceptance</h3>
                <p>
                  The repository Terms of Use are currently a draft template for {BRAND_CONFIG.name},
                  published by {BRAND_CONFIG.developer}, and will undergo final legal review before
                  public app distribution.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">2. Permitted Use &amp; Third-Party Sites</h3>
                <p>
                  VEYRA is a browser, not the publisher or operator of websites users visit.
                  External websites, search providers, downloads, and services are governed by their
                  own terms and policies.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">3. Downloads &amp; Availability</h3>
                <p>
                  Users remain responsible for deciding whether a downloaded file is trustworthy to
                  open or install. Android security warnings and confirmation screens must never be
                  bypassed. Features may change during development.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">4. Proprietary Intellectual Property</h3>
                <p>
                  Per LICENSE.md, VEYRA branding, source code, documentation, and project materials
                  are proprietary to {BRAND_CONFIG.developer} unless explicitly stated otherwise.
                  Viewing the repository on GitHub does not grant additional rights.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#0C0E17]">
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38E8FF] hover:text-white transition-colors"
          >
            <span>Read full document on GitHub</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/15 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
