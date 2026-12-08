import React, { useState } from 'react';
import {
  Bug,
  Lightbulb,
  MessageSquare,
  AlertTriangle,
  Copy,
  Check,
  Mail,
  ExternalLink,
  CheckCircle2,
  Send,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  REPOSITORY_CONFIG,
  SUPPORT_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { GitHubIcon } from '../components/GitHubIcon';

interface SupportPageProps {
  onNavigate: (page: PageRoute) => void;
}

type FormTab = 'bug' | 'feature' | 'feedback';

interface FormValues {
  name: string;
  email: string;
  subject: string;
  deviceInfo: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  deviceInfo?: string;
  message?: string;
}

const INITIAL_VALUES: FormValues = {
  name: '',
  email: '',
  subject: '',
  deviceInfo: '',
  message: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SupportPage: React.FC<SupportPageProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<FormTab>('bug');
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitState, setSubmitState] = useState<
    'idle' | 'submitting' | 'not_configured' | 'sent' | 'error'
  >('idle');
  const [submitMessage, setSubmitMessage] = useState('');
  const [formattedPayload, setFormattedPayload] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);

  const handleTabSwitch = (nextTab: FormTab) => {
    setActiveTab(nextTab);
    setErrors({});
    setSubmitState('idle');
    setSubmitMessage('');
  };

  const handleFieldChange = (field: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitState !== 'idle') {
      setSubmitState('idle');
    }
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (values.name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!EMAIL_PATTERN.test(values.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (values.subject.trim().length < 4) {
      next.subject =
        activeTab === 'bug'
          ? 'Please enter a concise bug summary (at least 4 characters).'
          : activeTab === 'feature'
            ? 'Please enter a feature title (at least 4 characters).'
            : 'Please enter a feedback topic (at least 4 characters).';
    }
    if (activeTab === 'bug' && values.deviceInfo.trim().length < 3) {
      next.deviceInfo = 'Please include your Android version and device model.';
    }
    if (values.message.trim().length < 15) {
      next.message = 'Please provide at least 15 characters of detail so the team can review it.';
    }
    return next;
  };

  const buildStructuredReport = () => {
    const labelMap: Record<FormTab, string> = {
      bug: 'VEYRA Bug Report',
      feature: 'VEYRA Feature Request',
      feedback: 'VEYRA General Feedback',
    };
    const lines = [
      `Type: ${labelMap[activeTab]}`,
      `Name: ${values.name.trim()}`,
      `Email: ${values.email.trim()}`,
      `Subject: ${values.subject.trim()}`,
    ];
    if (activeTab === 'bug') {
      lines.push(`Android Device / OS: ${values.deviceInfo.trim()}`);
    }
    lines.push('', 'Details:', values.message.trim());
    return lines.join('\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const reportText = buildStructuredReport();
    setFormattedPayload(reportText);

    // Honest check: Do NOT pretend submission succeeded if no backend endpoint is configured
    if (!SUPPORT_CONFIG.submissionEndpoint) {
      setSubmitState('not_configured');
      setSubmitMessage(
        'Your input passed validation, but no live backend or email delivery endpoint is configured on this website yet. Nothing was transmitted automatically.'
      );
      return;
    }

    setSubmitState('submitting');
    try {
      const response = await fetch(SUPPORT_CONFIG.submissionEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: activeTab,
          ...values,
        }),
      });
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      setSubmitState('sent');
      setSubmitMessage('Your submission was delivered to the VEYRA support endpoint.');
      setValues(INITIAL_VALUES);
    } catch {
      setSubmitState('error');
      setSubmitMessage(
        'Unable to reach the configured support endpoint right now. You can copy your formatted report below.'
      );
    }
  };

  const handleCopyReport = async () => {
    if (!formattedPayload) return;
    try {
      await navigator.clipboard.writeText(formattedPayload);
    } catch {
      // Ignore restricted iframe clipboard error
    }
    setCopiedReport(true);
    window.setTimeout(() => setCopiedReport(false), 2000);
  };

  const tabMeta: Record<
    FormTab,
    { label: string; icon: React.ReactNode; subjectLabel: string; messageLabel: string; placeholder: string }
  > = {
    bug: {
      label: 'Bug Report',
      icon: <Bug className="w-4 h-4" />,
      subjectLabel: 'Bug Summary',
      messageLabel: 'Steps to Reproduce & Expected Behavior',
      placeholder: 'Describe what happened, the steps to reproduce it, and what you expected...',
    },
    feature: {
      label: 'Feature Request',
      icon: <Lightbulb className="w-4 h-4" />,
      subjectLabel: 'Proposed Feature Title',
      messageLabel: 'Use Case & Details',
      placeholder: 'Explain the capability you would like to see in VEYRA on Android and how it helps...',
    },
    feedback: {
      label: 'Feedback',
      icon: <MessageSquare className="w-4 h-4" />,
      subjectLabel: 'Feedback Topic',
      messageLabel: 'Your Feedback',
      placeholder: 'Share your thoughts about VEYRA Browser design, usability, or documentation...',
    },
  };

  const activeMeta = tabMeta[activeTab];

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-12">
      {/* Header */}
      <div className="max-w-3xl space-y-3 pb-8 border-b border-white/[0.08]">
        <Breadcrumbs currentLabel="Contact & Support" onNavigate={onNavigate} />
        <p className="text-xs font-mono text-[#38E8FF]">Contact &amp; Support</p>
        <h1
          className="font-display font-bold tracking-tight text-white"
          style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
        >
          Reach the VEYRA Development Team
        </h1>
        <p className="text-sm sm:text-base text-[#A5A9BC] leading-relaxed">
          Report a bug, propose a feature, or share general feedback with {BRAND_CONFIG.developer}.
          All forms validate inputs locally before formatting or sending.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Contact Info Column */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="veyra-glass-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Official Channels</h2>
            <p className="text-sm text-[#A5A9BC] leading-relaxed">
              VEYRA Browser is maintained by {BRAND_CONFIG.developer}. Visit our official web
              properties for project announcements and release updates.
            </p>
            <div className="space-y-2.5 pt-2 border-t border-white/[0.08] text-xs font-mono">
              <a
                href={REPOSITORY_CONFIG.links.repository}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-white hover:border-[#38E8FF]/45 transition-colors"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <GitHubIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{REPOSITORY_CONFIG.name}</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-[#38E8FF] shrink-0" />
              </a>
              <a
                href={REPOSITORY_CONFIG.links.contributing}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-[#A5A9BC] hover:text-white hover:border-white/20 transition-colors"
              >
                <span>CONTRIBUTING.md</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={REPOSITORY_CONFIG.links.security}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-[#A5A9BC] hover:text-white hover:border-white/20 transition-colors"
              >
                <span>SECURITY.md (Vulnerability Policy)</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={SUPPORT_CONFIG.developerWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-[#38E8FF] hover:border-[#38E8FF]/40 transition-colors"
              >
                <span>{BRAND_CONFIG.developerDomain}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={SUPPORT_CONFIG.productWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#080910] border border-white/[0.07] text-[#A5A9BC] hover:text-white hover:border-white/20 transition-colors"
              >
                <span>{BRAND_CONFIG.productDomain}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>

          <div className="rounded-2xl bg-[#10121D] border border-white/10 p-6 space-y-2.5 text-xs text-[#A5A9BC]">
            <p className="font-semibold text-white text-sm">Submission Delivery Status</p>
            <p className="leading-relaxed">
              {SUPPORT_CONFIG.submissionEndpoint ? (
                <>
                  Direct API submission is configured and active for this site.
                </>
              ) : (
                <>
                  Backend submission is currently{' '}
                  <span className="font-mono text-[#C4B5FD]">not configured</span>. Validated forms
                  will never pretend to submit; instead, you can copy a clean formatted report
                  instantly.
                </>
              )}
            </p>
          </div>
        </aside>

        {/* Right Interactive Validated Forms Column */}
        <div className="lg:col-span-8 veyra-glass-card rounded-3xl p-6 sm:p-8 space-y-6">
          {/* Form Type Switcher */}
          <div
            role="tablist"
            aria-label="Select support form type"
            className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#080910] border border-white/[0.08]"
          >
            {(['bug', 'feature', 'feedback'] as const).map((tabKey) => {
              const isSelected = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTabSwitch(tabKey)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#0077E6] text-white shadow-sm'
                      : 'text-[#A5A9BC] hover:text-white'
                  }`}
                >
                  {tabMeta[tabKey].icon}
                  <span className="truncate">{tabMeta[tabKey].label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label htmlFor="support-name" className="block text-xs font-medium text-white">
                  Your Name
                </label>
                <input
                  id="support-name"
                  type="text"
                  value={values.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  placeholder="Alex Rivera"
                  className={`w-full h-11 px-3.5 rounded-xl bg-[#080910] border text-sm text-white placeholder:text-[#A5A9BC]/50 focus:outline-none focus:ring-2 focus:ring-[#38E8FF]/30 transition-colors ${
                    errors.name
                      ? 'border-rose-400/80'
                      : 'border-white/12 focus:border-[#38E8FF]/70'
                  }`}
                />
                {errors.name && (
                  <p role="alert" className="text-xs text-rose-300">
                    {errors.name}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label htmlFor="support-email" className="block text-xs font-medium text-white">
                  Email Address
                </label>
                <input
                  id="support-email"
                  type="email"
                  value={values.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  placeholder="you@example.com"
                  className={`w-full h-11 px-3.5 rounded-xl bg-[#080910] border text-sm text-white placeholder:text-[#A5A9BC]/50 focus:outline-none focus:ring-2 focus:ring-[#38E8FF]/30 transition-colors ${
                    errors.email
                      ? 'border-rose-400/80'
                      : 'border-white/12 focus:border-[#38E8FF]/70'
                  }`}
                />
                {errors.email && (
                  <p role="alert" className="text-xs text-rose-300">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            {/* Subject / Title */}
            <div className="space-y-1.5">
              <label htmlFor="support-subject" className="block text-xs font-medium text-white">
                {activeMeta.subjectLabel}
              </label>
              <input
                id="support-subject"
                type="text"
                value={values.subject}
                onChange={(e) => handleFieldChange('subject', e.target.value)}
                aria-invalid={Boolean(errors.subject)}
                placeholder={
                  activeTab === 'bug'
                    ? 'e.g. Download notification paused on screen lock'
                    : activeTab === 'feature'
                      ? 'e.g. Custom shortcut icon ordering'
                      : 'e.g. Start page readability'
                }
                className={`w-full h-11 px-3.5 rounded-xl bg-[#080910] border text-sm text-white placeholder:text-[#A5A9BC]/50 focus:outline-none focus:ring-2 focus:ring-[#38E8FF]/30 transition-colors ${
                  errors.subject
                    ? 'border-rose-400/80'
                    : 'border-white/12 focus:border-[#38E8FF]/70'
                }`}
              />
              {errors.subject && (
                <p role="alert" className="text-xs text-rose-300">
                  {errors.subject}
                </p>
              )}
            </div>

            {/* Android Device / OS Info (Bug Report only) */}
            {activeTab === 'bug' && (
              <div className="space-y-1.5">
                <label htmlFor="support-device" className="block text-xs font-medium text-white">
                  Android Device &amp; OS Version
                </label>
                <input
                  id="support-device"
                  type="text"
                  value={values.deviceInfo}
                  onChange={(e) => handleFieldChange('deviceInfo', e.target.value)}
                  aria-invalid={Boolean(errors.deviceInfo)}
                  placeholder="e.g. Pixel 8 · Android 15"
                  className={`w-full h-11 px-3.5 rounded-xl bg-[#080910] border text-sm text-white placeholder:text-[#A5A9BC]/50 focus:outline-none focus:ring-2 focus:ring-[#38E8FF]/30 transition-colors ${
                    errors.deviceInfo
                      ? 'border-rose-400/80'
                      : 'border-white/12 focus:border-[#38E8FF]/70'
                  }`}
                />
                {errors.deviceInfo && (
                  <p role="alert" className="text-xs text-rose-300">
                    {errors.deviceInfo}
                  </p>
                )}
              </div>
            )}

            {/* Details Message */}
            <div className="space-y-1.5">
              <label htmlFor="support-message" className="block text-xs font-medium text-white">
                {activeMeta.messageLabel}
              </label>
              <textarea
                id="support-message"
                rows={5}
                value={values.message}
                onChange={(e) => handleFieldChange('message', e.target.value)}
                aria-invalid={Boolean(errors.message)}
                placeholder={activeMeta.placeholder}
                className={`w-full p-3.5 rounded-xl bg-[#080910] border text-sm text-white placeholder:text-[#A5A9BC]/50 focus:outline-none focus:ring-2 focus:ring-[#38E8FF]/30 transition-colors resize-y ${
                  errors.message
                    ? 'border-rose-400/80'
                    : 'border-white/12 focus:border-[#38E8FF]/70'
                }`}
              />
              {errors.message && (
                <p role="alert" className="text-xs text-rose-300">
                  {errors.message}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <button
                type="submit"
                disabled={submitState === 'submitting'}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 disabled:opacity-60 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>
                  {submitState === 'submitting'
                    ? 'Submitting...'
                    : `Validate & Prepare ${activeMeta.label}`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setValues(INITIAL_VALUES);
                  setErrors({});
                  setSubmitState('idle');
                  setFormattedPayload('');
                }}
                className="text-xs font-medium text-[#A5A9BC] hover:text-white transition-colors"
              >
                Clear form
              </button>
            </div>
          </form>

          {/* Honest Feedback Panel — Never fakes success without a backend */}
          {submitState === 'not_configured' && (
            <div
              role="status"
              className="rounded-2xl bg-[#141728] border border-amber-400/35 p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">
                    Validated Locally — Delivery Endpoint Not Configured
                  </p>
                  <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                    {submitMessage}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
                >
                  {copiedReport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#38E8FF]" />
                      <span>Formatted Report Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#38E8FF]" />
                      <span>Copy Formatted Report</span>
                    </>
                  )}
                </button>

                {SUPPORT_CONFIG.supportEmail && (
                  <a
                    href={`mailto:${SUPPORT_CONFIG.supportEmail}?subject=${encodeURIComponent(
                      `[VEYRA ${activeMeta.label}] ${values.subject}`
                    )}&body=${encodeURIComponent(formattedPayload)}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[#38E8FF] bg-[#38E8FF]/10 hover:bg-[#38E8FF]/20 border border-[#38E8FF]/30 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Open Email Draft</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {submitState === 'sent' && (
            <div
              role="status"
              className="rounded-2xl bg-[#38E8FF]/10 border border-[#38E8FF]/35 p-4 flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-[#38E8FF] shrink-0 mt-0.5" />
              <p className="text-sm text-white">{submitMessage}</p>
            </div>
          )}

          {submitState === 'error' && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-500/10 border border-rose-400/35 p-4 space-y-3"
            >
              <p className="text-sm text-rose-200">{submitMessage}</p>
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-white/10 hover:bg-white/15"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedReport ? 'Copied' : 'Copy Formatted Report'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
