import React from 'react';
import {
  ArrowRight,
  ExternalLink,
  FileText,
  FlaskConical,
  Lock,
  MailCheck,
  Smartphone,
} from 'lucide-react';
import { CLOSED_BETA_CONFIG, type PageRoute } from '../config/veyraConfig';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { VeyraLogo } from '../components/VeyraLogo';
import { GooglePlayBadge } from '../components/GooglePlayBadge';

interface ClosedBetaPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const ClosedBetaPage: React.FC<ClosedBetaPageProps> = ({ onNavigate }) => {
  return (
    <div className="relative overflow-hidden">
      {/* Ambient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 w-[500px] h-[380px] rounded-full bg-[#8B5CF6]/14 blur-[120px] veyra-ambient-orb"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-44 right-1/6 w-[420px] h-[340px] rounded-full bg-[#00B4FF]/12 blur-[120px] veyra-ambient-orb"
      />

      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-14">
        {/* Hero Section */}
        <section className="space-y-6 pb-10 border-b border-white/[0.08]">
          <Breadcrumbs currentLabel="Closed Beta" onNavigate={onNavigate} />

          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2.5 text-xs font-mono text-[#38E8FF]">
              <VeyraLogo variant="transparent" className="w-7 h-7 shrink-0" />
              <span>Limited Closed Beta · Google Play Testing</span>
            </div>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.1rem, 4.4vw, 3.6rem)', textWrap: 'balance' }}
            >
              VEYRA Browser –{' '}
              <span className="bg-gradient-to-r from-[#38E8FF] via-[#00B4FF] to-[#8B5CF6] bg-clip-text text-transparent">
                Closed Beta Testing
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed max-w-2xl">
              VEYRA Browser is currently available through a limited Closed Beta program on Android.
              Public direct APK downloads are paused while we test stability, performance, and
              privacy features with selected community testers.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const target = document.getElementById('choose-how-to-join');
                  if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_28px_rgba(0,180,255,0.3)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF] cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>Become a Beta Tester</span>
                <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>

              <RouteLink
                to="roadmap"
                onNavigate={onNavigate}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium text-white bg-[#10121D]/90 border border-white/15 hover:border-[#38E8FF]/45 transition-colors"
              >
                <span>View Roadmap</span>
                <ArrowRight className="w-4 h-4 text-[#38E8FF] shrink-0" />
              </RouteLink>
            </div>

            <div className="pt-1">
              <GooglePlayBadge align="start" compact showNote />
            </div>
          </div>

          {/* Transparent Program Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <div className="veyra-glass-card rounded-2xl p-5 space-y-2">
              <Smartphone className="w-5 h-5 text-[#38E8FF]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Limited Testing Cohorts
              </h2>
              <p className="text-xs text-[#A5A9BC] leading-relaxed">
                Spots are limited and reviewed manually by our team to cover a diverse range of
                Android devices and OS versions.
              </p>
            </div>

            <div className="veyra-glass-card rounded-2xl p-5 space-y-2">
              <MailCheck className="w-5 h-5 text-[#00B4FF]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Google Play Invitation Only
              </h2>
              <p className="text-xs text-[#A5A9BC] leading-relaxed">
                Submitting an application does not automatically grant access. Selected applicants
                receive instructions to join testing through Google Play.
              </p>
            </div>

            <div className="veyra-glass-card rounded-2xl p-5 space-y-2">
              <Lock className="w-5 h-5 text-[#C4B5FD]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Privacy-First Collection
              </h2>
              <p className="text-xs text-[#A5A9BC] leading-relaxed">
                We never ask for your Google password or sign-in credentials. Applicant records are
                restricted strictly to authorized administrators.
              </p>
            </div>
          </div>
        </section>

        {/* Choose Registration Method: Two Balanced Options with OR Separator */}
        <section
          id="choose-how-to-join"
          aria-labelledby="beta-methods-heading"
          className="space-y-6 scroll-mt-24"
        >
          <div className="space-y-1.5 text-center sm:text-left">
            <p className="text-xs font-mono text-[#38E8FF]">Two Ways to Participate</p>
            <h2
              id="beta-methods-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight"
            >
              Choose How to Join Closed Beta
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-5 md:gap-6 items-stretch">
            {/* Option 1: Apply with Application */}
            <div className="group veyra-glass-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 border border-white/10 hover:border-[#38E8FF]/40 transition-all duration-200 hover:-translate-y-0.5">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7C3AED]/25 via-[#0077E6]/25 to-[#00B4FF]/25 border border-[#38E8FF]/35 flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6 text-[#38E8FF]" strokeWidth={1.85} aria-hidden="true" />
                  </div>
                  <span className="text-xs font-mono uppercase tracking-wider text-[#38E8FF]">
                    Apply with Application
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold text-white tracking-tight">
                    Apply via Beta Application Form
                  </h3>
                  <p className="text-sm text-[#A5A9BC] leading-relaxed">
                    Submit your Google Account Gmail address and Android device details for manual
                    review. Receive a reference code on submission to track your review status.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <RouteLink
                  to="closed-beta-form"
                  onNavigate={onNavigate}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_24px_rgba(0,180,255,0.24)] transition-all duration-150 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Apply with Application</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </RouteLink>
                <p className="text-[11px] text-[#8B91A8] leading-relaxed">
                  Applications are reviewed manually for Android version and device coverage. No
                  Google password or sign-in is ever requested.{' '}
                  <RouteLink
                    to="closed-beta-form"
                    onNavigate={onNavigate}
                    className="text-[#38E8FF] hover:text-white underline underline-offset-2"
                  >
                    Check application status
                  </RouteLink>
                  .
                </p>
              </div>
            </div>

            {/* Clear OR Separator */}
            <div
              role="separator"
              aria-label="OR"
              className="flex md:flex-col items-center justify-center gap-3 py-1 md:py-6"
            >
              <span className="h-px flex-1 md:h-auto md:w-px bg-white/12" aria-hidden="true" />
              <span className="text-xs font-mono font-semibold tracking-[0.2em] text-[#A5A9BC] bg-[#0B0E18] border border-white/15 rounded-full px-3.5 py-1.5 select-none">
                OR
              </span>
              <span className="h-px flex-1 md:h-auto md:w-px bg-white/12" aria-hidden="true" />
            </div>

            {/* Option 2: Join with Google Groups */}
            <div className="group veyra-glass-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 border border-white/10 hover:border-[#4285F4]/50 transition-all duration-200 hover:-translate-y-0.5">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                    <img
                      src={CLOSED_BETA_CONFIG.googleGroupsIconPath}
                      alt="Google Groups"
                      width={32}
                      height={32}
                      className="w-8 h-8 object-contain"
                    />
                  </div>
                  <span className="text-xs font-mono uppercase tracking-wider text-[#93C5FD]">
                    Join with Google Groups
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold text-white tracking-tight">
                    Join VEYRA Beta via Google Groups
                  </h3>
                  <p className="text-sm text-[#A5A9BC] leading-relaxed">
                    Want to join our community directly? Join the official AURA COMMUNITY ACT Google
                    Group and connect with the VEYRA Beta community.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <a
                  href={CLOSED_BETA_CONFIG.googleGroupsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Join Google Group (opens in a new browser tab)"
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#101628] border border-[#4285F4]/50 hover:bg-[#16203A] hover:border-[#60A5FA] shadow-[0_0_24px_rgba(66,133,244,0.16)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
                >
                  <span>Join Google Group</span>
                  <ExternalLink className="w-4 h-4 text-[#93C5FD] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </a>
                <p className="text-[11px] text-[#8B91A8] leading-relaxed">
                  Google Groups membership is subject to group access settings and approval
                  requirements. Joining the group does not automatically guarantee VEYRA Beta
                  testing access or a Google Play testing invitation.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
