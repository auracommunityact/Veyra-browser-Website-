import React, { useEffect } from 'react';
import { X, Shield, FileText } from 'lucide-react';
import { BRAND_CONFIG } from '../config/veyraConfig';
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
              <FileText className="w-5 h-5 text-[#8B5CF6]" />
            )}
            <h2 id="legal-modal-title" className="text-lg font-semibold text-white">
              {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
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
                {BRAND_CONFIG.name} · {BRAND_CONFIG.developer}
              </p>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">1. Website &amp; App Scope</h3>
                <p>
                  This Privacy Policy describes how {BRAND_CONFIG.developer} approaches user data
                  for the official {BRAND_CONFIG.name} website ({BRAND_CONFIG.productDomain}) and
                  the {BRAND_CONFIG.name} Android application.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">2. Local-First Browsing Data</h3>
                <p>
                  Browsing shortcuts, recently visited websites, download history, and private
                  browsing sessions in {BRAND_CONFIG.name} are intended to reside locally on your
                  Android device. Private browsing sessions avoid retaining local history and
                  cookies once closed.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">3. Network &amp; Third-Party Sites</h3>
                <p>
                  When you visit external websites through {BRAND_CONFIG.name}, those websites
                  receive standard internet connection metadata governed by their own privacy
                  policies. {BRAND_CONFIG.name} does not operate a VPN service and does not
                  guarantee complete online anonymity.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">4. Support Submissions</h3>
                <p>
                  Information entered in the Contact &amp; Support forms is validated locally in your
                  browser and is only transmitted if a backend endpoint or email channel is
                  explicitly configured and initiated by you.
                </p>
              </section>
            </>
          ) : (
            <>
              <p className="text-xs font-mono text-[#8B5CF6]">
                {BRAND_CONFIG.name} · {BRAND_CONFIG.developer}
              </p>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">1. Acceptance of Terms</h3>
                <p>
                  By accessing {BRAND_CONFIG.productDomain} or installing official releases of{' '}
                  {BRAND_CONFIG.name}, you agree to these Terms &amp; Conditions set forth by{' '}
                  {BRAND_CONFIG.developer}.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">2. Software Distribution</h3>
                <p>
                  Official Android APK packages should only be downloaded from the verified Download
                  Center once published by {BRAND_CONFIG.developer}. Users are responsible for
                  reviewing Android device permissions when installing files or APK packages.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">3. Feature Availability</h3>
                <p>
                  Capabilities labeled as Development Roadmap (such as native Ad Blocking) represent
                  planned engineering work and are not guaranteed for immediate availability until
                  officially documented in release notes.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">4. Intellectual Property</h3>
                <p>
                  The {BRAND_CONFIG.name} name, logo artwork, and website design belong to{' '}
                  {BRAND_CONFIG.developer}. Provided as-is without implied warranties to the extent
                  permitted by applicable law.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-white/10 flex justify-end bg-[#0C0E17]">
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
