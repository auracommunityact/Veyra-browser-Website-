import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  FlaskConical,
  Loader2,
  Lock,
  MailCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  CLOSED_BETA_CONFIG,
  REPOSITORY_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { BLUEPRINT_LIMITS } from '../config/firebaseSchema';
import {
  ANDROID_MANUFACTURERS,
  ANDROID_VERSIONS,
  COUNTRIES,
} from '../data/betaOptions';
import {
  checkBetaApplicationStatus,
  submitBetaApplication,
  validateBetaForm,
  type BetaApplicationStatusResponse,
  type BetaRegistrationInput,
} from '../services/betaTesters';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { RouteLink } from '../components/RouteLink';
import { SearchableCountrySelect } from '../components/SearchableCountrySelect';
import { VeyraLogo } from '../components/VeyraLogo';
import { GooglePlayBadge } from '../components/GooglePlayBadge';

interface ClosedBetaPageProps {
  onNavigate: (page: PageRoute) => void;
}

const INITIAL_FORM: BetaRegistrationInput = {
  fullName: '',
  email: '',
  country: '',
  deviceManufacturer: '',
  deviceModel: '',
  androidVersion: '',
  testingAgreement: false,
  additionalFeedback: '',
  website: '',
};

export const ClosedBetaPage: React.FC<ClosedBetaPageProps> = ({ onNavigate }) => {
  const formRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef(false);

  const [form, setForm] = useState<BetaRegistrationInput>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    message: string;
    referenceCode?: string;
    manualGooglePlayNotice?: string;
  } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Application status check state
  const [statusEmail, setStatusEmail] = useState('');
  const [statusRef, setStatusRef] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusResult, setStatusResult] = useState<BetaApplicationStatusResponse | null>(null);

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const updateField = <K extends keyof BetaRegistrationInput>(
    key: K,
    value: BetaRegistrationInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const submitApplication = async () => {
    if (isSubmitting || inFlightRef.current) return;

    setSubmitError(null);
    setCanRetry(false);
    const errors = validateBetaForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    inFlightRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await submitBetaApplication(form);
      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        setSubmitError(res.error || 'Could not submit your application.');
        setCanRetry(res.code === 'NETWORK_ERROR' || res.code === 'DATABASE_UNAVAILABLE' || res.code === 'DATABASE_ERROR');
        return;
      }

      setSubmittedResult({
        message: res.message || CLOSED_BETA_CONFIG.successMessage,
        referenceCode: res.referenceCode,
        manualGooglePlayNotice: res.manualGooglePlayNotice,
      });
      if (res.referenceCode) {
        setStatusEmail(form.email.trim().toLowerCase());
        setStatusRef(res.referenceCode);
      }
      setForm(INITIAL_FORM);
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitApplication();
  };

  const handleCopyReference = async () => {
    if (!submittedResult?.referenceCode) return;
    try {
      await navigator.clipboard.writeText(submittedResult.referenceCode);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      setCopiedRef(false);
    }
  };

  const handleStatusCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (statusLoading) return;
    setStatusLoading(true);
    setStatusResult(null);
    try {
      const res = await checkBetaApplicationStatus({
        email: statusEmail,
        referenceCode: statusRef,
      });
      setStatusResult(res);
    } finally {
      setStatusLoading(false);
    }
  };

  const inputBaseClass =
    'w-full rounded-xl bg-[#080910] border border-white/12 px-4 py-3 text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/70 focus:ring-1 focus:ring-[#38E8FF]/50 transition-colors disabled:opacity-60';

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
                onClick={scrollToForm}
                className="group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_28px_rgba(0,180,255,0.3)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>Become a Beta Tester</span>
                <ArrowDown className="w-4 h-4 shrink-0 transition-transform group-hover:translate-y-0.5" />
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
                Submitting this form does not automatically grant access. Selected applicants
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
          aria-labelledby="beta-methods-heading"
          className="space-y-6"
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
                    <FlaskConical className="w-5 h-5 text-[#38E8FF]" aria-hidden="true" />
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
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_24px_rgba(0,180,255,0.24)] transition-all duration-150 active:translate-y-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
                >
                  <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Apply with Application</span>
                  <ArrowDown className="w-4 h-4 shrink-0 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
                </button>
                <p className="text-[11px] text-[#8B91A8] leading-relaxed">
                  Applications are reviewed manually for Android version and device coverage. No
                  Google password or sign-in is ever requested.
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

        {/* Registration Form Section */}
        <section
          ref={formRef}
          id="beta-application-form"
          aria-labelledby="beta-form-heading"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-24"
        >
          {/* Left: Form */}
          <div className="lg:col-span-8 veyra-glass-card rounded-3xl p-6 sm:p-9 space-y-6">
            <div className="space-y-2 pb-4 border-b border-white/[0.08]">
              <p className="text-xs font-mono text-[#38E8FF]">Closed Beta Application</p>
              <h2
                id="beta-form-heading"
                className="font-display text-2xl font-bold text-white tracking-tight"
              >
                Apply for VEYRA Closed Beta
              </h2>
              <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                Provide your Google Account Gmail address (used for Google Play Closed Testing
                invitations) and Android device details. Required fields are marked with{' '}
                <span className="text-[#38E8FF]">*</span>.
              </p>
            </div>

            {!CLOSED_BETA_CONFIG.isConfigured && (
              <div
                role="status"
                className="rounded-xl bg-[#1A160B] border border-amber-400/35 p-4 flex items-start gap-3 text-xs text-amber-100 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-amber-200">Registrations Temporarily Unavailable</p>
                  <p className="mt-1 text-amber-100/85">
                    Online beta registrations are temporarily unavailable. Please check back soon.
                    No applications are accepted or confirmed while the registration service is
                    offline.
                  </p>
                </div>
              </div>
            )}

            {submittedResult ? (
              <div
                role="status"
                className="rounded-2xl bg-[#091A22] border border-[#38E8FF]/40 p-6 sm:p-8 space-y-4 text-center"
              >
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#38E8FF]/15 border border-[#38E8FF]/35 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-[#38E8FF]" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold text-white">
                  Application Submitted
                </h3>
                <p className="text-sm text-[#D6DAE8] leading-relaxed max-w-lg mx-auto">
                  {submittedResult.message}
                </p>
                {submittedResult.referenceCode && (
                  <div className="max-w-sm mx-auto rounded-xl bg-[#080910] border border-[#38E8FF]/30 p-3.5 space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#8B91A8]">
                      Your Reference Code (Save to Check Status)
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="font-mono text-sm font-semibold text-[#38E8FF]">
                        {submittedResult.referenceCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyReference()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-white bg-white/10 hover:bg-white/15 cursor-pointer"
                      >
                        <ClipboardCopy className="w-3 h-3" />
                        <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                )}
                <p className="text-xs text-[#A5A9BC]">
                  {submittedResult.manualGooglePlayNotice ||
                    'Please note that submitting an application does not guarantee immediate access to Google Play testing.'}
                </p>
                <div className="pt-2">
                  <RouteLink
                    to="home"
                    onNavigate={onNavigate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/45 transition-colors"
                  >
                    <span>Return to Home</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#38E8FF]" />
                  </RouteLink>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#240F14] border border-rose-400/40 p-4 flex flex-wrap items-start justify-between gap-3 text-xs sm:text-sm text-rose-100"
                  >
                    <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
                      <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => void submitApplication()}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Honeypot anti-spam field — hidden from real users */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="beta-website">Website</label>
                  <input
                    id="beta-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website || ''}
                    onChange={(e) => updateField('website', e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label htmlFor="beta-fullName" className="block text-xs font-medium text-[#D6DAE8]">
                      Full Name <span className="text-[#38E8FF]">*</span>
                    </label>
                    <input
                      id="beta-fullName"
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.betaFullName.max}
                      placeholder="Your full name"
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      className={inputBaseClass}
                    />
                    {fieldErrors.fullName && (
                      <p className="text-xs text-rose-300">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  {/* Gmail Address */}
                  <div className="space-y-1.5">
                    <label htmlFor="beta-email" className="block text-xs font-medium text-[#D6DAE8]">
                      Google Account Gmail Address <span className="text-[#38E8FF]">*</span>
                    </label>
                    <input
                      id="beta-email"
                      type="email"
                      required
                      autoComplete="email"
                      maxLength={BLUEPRINT_LIMITS.gmail.max}
                      placeholder="name@gmail.com"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(fieldErrors.email)}
                      className={inputBaseClass}
                    />
                    {fieldErrors.email && (
                      <p className="text-xs text-rose-300">{fieldErrors.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Country */}
                  <div className="space-y-1.5">
                    <label htmlFor="beta-country" className="block text-xs font-medium text-[#D6DAE8]">
                      Country <span className="text-[#38E8FF]">*</span>
                    </label>
                    <SearchableCountrySelect
                      id="beta-country"
                      options={COUNTRIES}
                      value={form.country}
                      onChange={(selected) => updateField('country', selected)}
                      placeholder="Select your country"
                      disabled={isSubmitting}
                      hasError={Boolean(fieldErrors.country)}
                    />
                    {fieldErrors.country && (
                      <p className="text-xs text-rose-300">{fieldErrors.country}</p>
                    )}
                  </div>

                  {/* Device Manufacturer */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="beta-manufacturer"
                      className="block text-xs font-medium text-[#D6DAE8]"
                    >
                      Android Device Manufacturer <span className="text-[#38E8FF]">*</span>
                    </label>
                    <select
                      id="beta-manufacturer"
                      required
                      value={form.deviceManufacturer}
                      onChange={(e) => updateField('deviceManufacturer', e.target.value)}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(fieldErrors.deviceManufacturer)}
                      className={inputBaseClass}
                    >
                      <option value="">Select manufacturer</option>
                      {ANDROID_MANUFACTURERS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.deviceManufacturer && (
                      <p className="text-xs text-rose-300">{fieldErrors.deviceManufacturer}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Device Model */}
                  <div className="space-y-1.5">
                    <label htmlFor="beta-model" className="block text-xs font-medium text-[#D6DAE8]">
                      Android Device Model <span className="text-[#38E8FF]">*</span>
                    </label>
                    <input
                      id="beta-model"
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.betaDeviceModel.max}
                      placeholder="e.g. Pixel 8 Pro, Galaxy S24"
                      value={form.deviceModel}
                      onChange={(e) => updateField('deviceModel', e.target.value)}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(fieldErrors.deviceModel)}
                      className={inputBaseClass}
                    />
                    {fieldErrors.deviceModel && (
                      <p className="text-xs text-rose-300">{fieldErrors.deviceModel}</p>
                    )}
                  </div>

                  {/* Android Version */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="beta-androidVersion"
                      className="block text-xs font-medium text-[#D6DAE8]"
                    >
                      Android Version <span className="text-[#38E8FF]">*</span>
                    </label>
                    <select
                      id="beta-androidVersion"
                      required
                      value={form.androidVersion}
                      onChange={(e) => updateField('androidVersion', e.target.value)}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(fieldErrors.androidVersion)}
                      className={inputBaseClass}
                    >
                      <option value="">Select Android version</option>
                      {ANDROID_VERSIONS.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.androidVersion && (
                      <p className="text-xs text-rose-300">{fieldErrors.androidVersion}</p>
                    )}
                  </div>
                </div>

                {/* Optional Feedback */}
                <div className="space-y-1.5">
                  <label htmlFor="beta-feedback" className="block text-xs font-medium text-[#D6DAE8]">
                    Additional Feedback or Testing Experience{' '}
                    <span className="text-[#6B718A]">(Optional)</span>
                  </label>
                  <textarea
                    id="beta-feedback"
                    rows={4}
                    maxLength={BLUEPRINT_LIMITS.betaFeedback.max}
                    placeholder="Share previous beta testing experience or what features you are most interested in testing."
                    value={form.additionalFeedback}
                    onChange={(e) => updateField('additionalFeedback', e.target.value)}
                    disabled={isSubmitting}
                    className={inputBaseClass}
                  />
                  <div className="flex items-center justify-between text-[11px] text-[#6B718A]">
                    <span>{fieldErrors.additionalFeedback || ''}</span>
                    <span className="tabular-nums">
                      {form.additionalFeedback.length}/{BLUEPRINT_LIMITS.betaFeedback.max}
                    </span>
                  </div>
                </div>

                {/* Confirmation Checkbox */}
                <div className="space-y-1.5 pt-1">
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      id="beta-agreement"
                      type="checkbox"
                      checked={form.testingAgreement}
                      onChange={(e) => updateField('testingAgreement', e.target.checked)}
                      disabled={isSubmitting}
                      className="mt-0.5 w-4 h-4 rounded border-white/25 bg-[#080910] accent-[#38E8FF]"
                    />
                    <span className="text-xs sm:text-sm text-[#D6DAE8] leading-relaxed">
                      I agree to participate in VEYRA Browser Closed Beta testing and provide
                      feedback about bugs and usability. <span className="text-[#38E8FF]">*</span>
                    </span>
                  </label>
                  {fieldErrors.testingAgreement && (
                    <p className="text-xs text-rose-300 pl-7">{fieldErrors.testingAgreement}</p>
                  )}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 shadow-[0_0_24px_rgba(0,180,255,0.28)] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Submitting Application…</span>
                      </>
                    ) : (
                      <>
                        <FlaskConical className="w-4 h-4 shrink-0" />
                        <span>Submit Beta Application</span>
                      </>
                    )}
                  </button>

                  <p className="text-xs text-[#A5A9BC]">
                    No Google password or sign-in is ever requested here.
                  </p>
                </div>
              </form>
            )}
          </div>

          {/* Right: How It Works & Privacy Notice */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="veyra-glass-card rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-white">
                How Google Play Closed Beta Works
              </h3>
              <ol className="space-y-3 text-xs text-[#A5A9BC] leading-relaxed list-decimal list-inside">
                <li><strong className="text-white">Apply:</strong> Submit your Google Play Gmail address and Android device details.</li>
                <li><strong className="text-white">Review:</strong> Our team manually reviews applications across Android versions and hardware.</li>
                <li><strong className="text-white">Selection:</strong> Approved testers are added to Google Play Console Closed Testing.</li>
                <li><strong className="text-white">Google Play Opt-In:</strong> Selected testers receive official opt-in instructions by email.</li>
                <li><strong className="text-white">Install:</strong> Accept the opt-in invitation and install VEYRA Browser through Google Play.</li>
                <li><strong className="text-white">Feedback:</strong> Share bug reports and usability feedback through our Support page.</li>
              </ol>
              <p className="text-[11px] text-[#8B91A8] pt-2 border-t border-white/[0.08]">
                Submitting this form confirms your application only and does not guarantee
                immediate access. No public Play Store link is issued prior to selection.
              </p>
            </div>

            <div className="veyra-glass-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-[#38E8FF] shrink-0" aria-hidden="true" />
                <span>Privacy &amp; Data Notice</span>
              </div>
              <p className="text-xs text-[#A5A9BC] leading-relaxed">
                We collect only the details needed to evaluate compatibility and manage Google Play
                Closed Beta invitations. Your Gmail address is never displayed publicly and is
                accessible only to authorized VEYRA administrators.
              </p>
              <p className="text-xs text-[#A5A9BC] leading-relaxed">
                We never collect Google passwords or authentication credentials through this form.
              </p>
              <div className="pt-2 flex flex-col gap-2 text-xs font-medium">
                <a
                  href={REPOSITORY_CONFIG.links.privacyPolicy}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#38E8FF] hover:text-white transition-colors"
                >
                  Read Privacy Policy →
                </a>
              </div>
            </div>
          </aside>
        </section>

        {/* Application Status Lookup Section */}
        <section
          aria-labelledby="beta-status-heading"
          className="veyra-glass-card rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <div className="space-y-1.5">
            <p className="text-xs font-mono text-[#38E8FF]">Application Status</p>
            <h2
              id="beta-status-heading"
              className="font-display text-xl font-bold text-white tracking-tight"
            >
              Already Applied? Check Your Status
            </h2>
            <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
              Enter both the Gmail address and reference code issued when you submitted your
              application. No personal details are exposed through status lookups.
            </p>
          </div>

          <form onSubmit={handleStatusCheck} className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-5 space-y-1.5">
              <label htmlFor="status-email" className="block text-xs font-medium text-[#D6DAE8]">
                Gmail Address
              </label>
              <input
                id="status-email"
                type="email"
                required
                placeholder="name@gmail.com"
                value={statusEmail}
                onChange={(e) => setStatusEmail(e.target.value)}
                disabled={statusLoading}
                className={inputBaseClass}
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="status-ref" className="block text-xs font-medium text-[#D6DAE8]">
                Reference Code
              </label>
              <input
                id="status-ref"
                type="text"
                required
                placeholder="VEYRA-XXXXX-XXXXX"
                value={statusRef}
                onChange={(e) => setStatusRef(e.target.value.toUpperCase())}
                disabled={statusLoading}
                className={`${inputBaseClass} font-mono uppercase`}
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={statusLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#10121D] border border-[#38E8FF]/40 hover:border-[#38E8FF] hover:bg-[#14192C] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {statusLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4 text-[#38E8FF]" />
                )}
                <span>Check Status</span>
              </button>
            </div>
          </form>

          {statusResult && (
            <div
              role="status"
              className={`rounded-2xl p-4 text-xs sm:text-sm border ${
                !statusResult.ok
                  ? 'bg-[#240F14] border-rose-400/40 text-rose-100'
                  : statusResult.found
                  ? 'bg-[#091A22] border-[#38E8FF]/35 text-[#D6DAE8]'
                  : 'bg-[#141728] border-white/12 text-[#D6DAE8]'
              }`}
            >
              {!statusResult.ok ? (
                <p>{statusResult.error}</p>
              ) : !statusResult.found ? (
                <p>{statusResult.message}</p>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[#38E8FF] font-semibold">
                      {statusResult.referenceCode}
                    </span>
                    <span className="font-semibold text-white">
                      {statusResult.statusLabel || statusResult.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#A5A9BC] font-mono">
                    {statusResult.submittedAt && (
                      <span>Submitted: {statusResult.submittedAt.replace('T', ' ').slice(0, 16)} UTC</span>
                    )}
                    {statusResult.invitedAt && (
                      <span>Invited: {statusResult.invitedAt.replace('T', ' ').slice(0, 16)} UTC</span>
                    )}
                  </div>
                  <p className="text-xs text-[#A5A9BC]">
                    {statusResult.manualGooglePlayNotice ||
                      'Approval does not automatically grant Google Play testing access.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
