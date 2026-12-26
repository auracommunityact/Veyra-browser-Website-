import React, { useCallback, useEffect, useState } from 'react';
import {
  Bug,
  Lightbulb,
  MessageSquare,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
  Send,
  LogIn,
  LogOut,
  Trash2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  BRAND_CONFIG,
  REPOSITORY_CONFIG,
  SUPPORT_CONFIG,
  type PageRoute,
} from '../config/veyraConfig';
import {
  BLUEPRINT_LIMITS,
  BLUEPRINT_PATTERNS,
  SUBMISSION_STATUSES,
  type SubmissionStatus,
  type SubmissionType,
} from '../config/firebaseSchema';
import { useFirebase } from '../context/FirebaseContext';
import {
  createSupportSubmission,
  deleteSupportSubmission,
  listSupportSubmissions,
  updateSubmissionTriage,
  type SupportSubmissionRecord,
} from '../services/supportSubmissions';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { GitHubIcon } from '../components/GitHubIcon';

interface SupportPageProps {
  onNavigate: (page: PageRoute) => void;
}

type FormTab = SubmissionType;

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

const STATUS_LABELS: Record<SubmissionStatus, string> = {
  open: 'Open',
  in_review: 'In Review',
  resolved: 'Resolved',
  closed: 'Closed',
};

const TYPE_LABELS: Record<SubmissionType, string> = {
  bug: 'Bug Report',
  feature: 'Feature Request',
  feedback: 'Feedback',
};

function formatTimestamp(ms: number): string {
  if (!ms) return 'Just now';
  return new Date(ms).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const SupportPage: React.FC<SupportPageProps> = ({ onNavigate }) => {
  const { user, authReady, authError, isSigningIn, isAdmin, signInWithGoogle, signOutUser } =
    useFirebase();

  const [activeTab, setActiveTab] = useState<FormTab>('bug');
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [submitMessage, setSubmitMessage] = useState('');
  const [formattedPayload, setFormattedPayload] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);

  const [submissions, setSubmissions] = useState<SupportSubmissionRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [triageDrafts, setTriageDrafts] = useState<
    Record<string, { status: SubmissionStatus; adminNote: string; saving?: boolean }>
  >({});

  // Pre-fill verified Google account name/email if empty
  useEffect(() => {
    if (user) {
      setValues((prev) => ({
        ...prev,
        name: prev.name || (user.displayName || '').slice(0, BLUEPRINT_LIMITS.name.max),
        email: prev.email || (user.email || '').slice(0, BLUEPRINT_LIMITS.email.max),
      }));
    }
  }, [user]);

  const loadSubmissions = useCallback(async () => {
    if (!authReady || !user || !user.emailVerified) {
      setSubmissions([]);
      return;
    }
    setLoadingList(true);
    setListError(null);
    try {
      const records = await listSupportSubmissions(user.uid, isAdmin);
      setSubmissions(records);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load submitted reports right now.';
      setListError(message.includes('permission') ? 'Access denied by database rules.' : message);
    } finally {
      setLoadingList(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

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
    const name = values.name.trim();
    const email = values.email.trim();
    const subject = values.subject.trim();
    const deviceInfo = values.deviceInfo.trim();
    const message = values.message.trim();

    if (name.length < BLUEPRINT_LIMITS.name.min || name.length > BLUEPRINT_LIMITS.name.max) {
      next.name = `Please enter your name (${BLUEPRINT_LIMITS.name.min}–${BLUEPRINT_LIMITS.name.max} characters).`;
    }
    if (!BLUEPRINT_PATTERNS.email.test(email) || email.length > BLUEPRINT_LIMITS.email.max) {
      next.email = 'Please enter a valid email address.';
    }
    if (
      subject.length < BLUEPRINT_LIMITS.subject.min ||
      subject.length > BLUEPRINT_LIMITS.subject.max
    ) {
      next.subject =
        activeTab === 'bug'
          ? `Please enter a bug summary (${BLUEPRINT_LIMITS.subject.min}–${BLUEPRINT_LIMITS.subject.max} characters).`
          : activeTab === 'feature'
            ? `Please enter a feature title (${BLUEPRINT_LIMITS.subject.min}–${BLUEPRINT_LIMITS.subject.max} characters).`
            : `Please enter a feedback topic (${BLUEPRINT_LIMITS.subject.min}–${BLUEPRINT_LIMITS.subject.max} characters).`;
    }
    if (
      activeTab === 'bug' &&
      (deviceInfo.length < BLUEPRINT_LIMITS.deviceInfo.bugMin ||
        deviceInfo.length > BLUEPRINT_LIMITS.deviceInfo.max)
    ) {
      next.deviceInfo = 'Please include your Android version and device model.';
    }
    if (
      message.length < BLUEPRINT_LIMITS.message.min ||
      message.length > BLUEPRINT_LIMITS.message.max
    ) {
      next.message = `Please provide ${BLUEPRINT_LIMITS.message.min}–${BLUEPRINT_LIMITS.message.max} characters of detail.`;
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

    if (!user || !user.emailVerified) {
      setSubmitState('error');
      setSubmitMessage(
        'Sign in with a verified Google account to save directly to Firestore, or copy your formatted report below.'
      );
      return;
    }

    setSubmitState('submitting');
    try {
      await createSupportSubmission({
        ownerId: user.uid,
        type: activeTab,
        name: values.name,
        email: values.email,
        subject: values.subject,
        deviceInfo: values.deviceInfo,
        message: values.message,
      });
      setSubmitState('sent');
      setSubmitMessage('Your submission was saved to the VEYRA database.');
      setValues((prev) => ({
        ...INITIAL_VALUES,
        name: prev.name,
        email: prev.email,
      }));
      await loadSubmissions();
    } catch (error) {
      setSubmitState('error');
      setSubmitMessage(
        error instanceof Error && error.message.includes('Quota exceeded')
          ? 'Daily database quota has been reached. Quota resets at midnight Pacific. You can copy your formatted report below.'
          : 'Unable to save your submission right now. You can copy your formatted report below.'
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

  const handleDeleteSubmission = async (submissionId: string) => {
    setListError(null);
    try {
      await deleteSupportSubmission(submissionId);
      setSubmissions((prev) => prev.filter((item) => item.id !== submissionId));
    } catch {
      setListError('Unable to delete this submission.');
    }
  };

  const handleSaveTriage = async (record: SupportSubmissionRecord) => {
    const draft = triageDrafts[record.id];
    if (!draft) return;
    setTriageDrafts((prev) => ({ ...prev, [record.id]: { ...draft, saving: true } }));
    setListError(null);
    try {
      await updateSubmissionTriage(record.id, draft.status, draft.adminNote);
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? { ...item, status: draft.status, adminNote: draft.adminNote.trim() }
            : item
        )
      );
      setTriageDrafts((prev) => ({
        ...prev,
        [record.id]: { ...draft, saving: false },
      }));
    } catch {
      setTriageDrafts((prev) => ({ ...prev, [record.id]: { ...draft, saving: false } }));
      setListError('Unable to update submission status.');
    }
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
          Sign in with Google to submit directly and track your reports.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Contact Info & Account Column */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Firebase Google Auth Card */}
          <div className="veyra-glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#38E8FF] shrink-0" />
              <h2 className="font-display text-lg font-semibold text-white">Direct Submission</h2>
            </div>

            {!authReady ? (
              <p className="text-xs text-[#A5A9BC]">Checking sign-in status…</p>
            ) : user ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-3.5 space-y-1">
                  <p className="text-sm font-medium text-white truncate">
                    {user.displayName || 'Signed in'}
                  </p>
                  <p className="text-xs font-mono text-[#A5A9BC] truncate">{user.email}</p>
                  {isAdmin && (
                    <p className="text-[11px] font-mono text-[#38E8FF] pt-1">
                      Project Admin Access
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#A5A9BC] hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#A5A9BC] leading-relaxed">
                  Sign in with Google to save reports directly to Firestore and view status updates.
                  Without signing in, you can still validate and copy a formatted report.
                </p>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void signInWithGoogle()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0066CC] via-[#0077E6] to-[#00B4FF] hover:brightness-110 disabled:opacity-60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38E8FF]"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
                </button>
                {authError && (
                  <p role="alert" className="text-xs text-rose-300">
                    {authError}
                  </p>
                )}
              </div>
            )}
          </div>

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
        </aside>

        {/* Right Form & Submissions Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="veyra-glass-card rounded-3xl p-6 sm:p-8 space-y-6">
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
                    maxLength={BLUEPRINT_LIMITS.name.max}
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
                    maxLength={BLUEPRINT_LIMITS.email.max}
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
                  maxLength={BLUEPRINT_LIMITS.subject.max}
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
                    maxLength={BLUEPRINT_LIMITS.deviceInfo.max}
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
                  maxLength={BLUEPRINT_LIMITS.message.max}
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
                      : user
                        ? `Submit ${activeMeta.label}`
                        : `Validate & Prepare ${activeMeta.label}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setValues((prev) => ({
                      ...INITIAL_VALUES,
                      name: user?.displayName ? prev.name : '',
                      email: user?.email ? prev.email : '',
                    }));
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
                <div className="flex flex-wrap items-center gap-3">
                  {!user && (
                    <button
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#0077E6] hover:bg-[#00B4FF]/90 transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign in with Google</span>
                    </button>
                  )}
                  {formattedPayload && (
                    <button
                      type="button"
                      onClick={handleCopyReport}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-white/10 hover:bg-white/15"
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
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Saved Submissions Panel (Authenticated Users & Admins) */}
          {user && (
            <section className="veyra-glass-card rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    {isAdmin ? 'All Support Submissions' : 'Your Submitted Reports'}
                  </h2>
                  <p className="text-xs text-[#A5A9BC] mt-0.5">
                    {isAdmin
                      ? 'Review and update status for user reports.'
                      : 'Private reports saved under your verified Google account.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loadingList}
                  onClick={() => void loadSubmissions()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#A5A9BC] hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {listError && (
                <p role="alert" className="text-xs text-rose-300">
                  {listError}
                </p>
              )}

              {loadingList ? (
                <p className="text-xs text-[#A5A9BC]">Loading submissions…</p>
              ) : submissions.length === 0 ? (
                <p className="text-xs text-[#A5A9BC]">No submissions saved yet.</p>
              ) : (
                <div className="space-y-3">
                  {submissions.map((item) => {
                    const draft = triageDrafts[item.id] ?? {
                      status: item.status,
                      adminNote: item.adminNote || '',
                    };
                    return (
                      <article
                        key={item.id}
                        className="rounded-2xl bg-[#080910] border border-white/[0.08] p-4 sm:p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <p className="text-[11px] font-mono text-[#38E8FF]">
                              {TYPE_LABELS[item.type]} · {STATUS_LABELS[item.status]} ·{' '}
                              {formatTimestamp(item.createdAtMs)}
                            </p>
                            <h3 className="text-sm font-semibold text-white break-words">
                              {item.subject}
                            </h3>
                          </div>
                          {(isAdmin || item.ownerId === user.uid) && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteSubmission(item.id)}
                              aria-label={`Delete submission ${item.subject}`}
                              className="p-2 rounded-lg text-[#A5A9BC] hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {item.deviceInfo && (
                          <p className="text-xs font-mono text-[#A5A9BC]">
                            Device: {item.deviceInfo}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-[#C8CCE0] leading-relaxed whitespace-pre-wrap break-words">
                          {item.message}
                        </p>

                        {!isAdmin && item.adminNote && (
                          <div className="rounded-xl bg-[#10121D] border border-[#38E8FF]/20 p-3 text-xs text-[#C8CCE0]">
                            <span className="font-mono text-[#38E8FF] block mb-1">
                              Team Response
                            </span>
                            {item.adminNote}
                          </div>
                        )}

                        {isAdmin && (
                          <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
                            <p className="text-[11px] font-mono text-[#A5A9BC]">
                              From: {item.name} ({item.email})
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <select
                                value={draft.status}
                                aria-label={`Status for ${item.subject}`}
                                onChange={(e) =>
                                  setTriageDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: {
                                      ...draft,
                                      status: e.target.value as SubmissionStatus,
                                    },
                                  }))
                                }
                                className="h-9 px-3 rounded-lg bg-[#10121D] border border-white/15 text-xs text-white focus:outline-none focus:border-[#38E8FF]"
                              >
                                {SUBMISSION_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                maxLength={BLUEPRINT_LIMITS.adminNote.max}
                                value={draft.adminNote}
                                onChange={(e) =>
                                  setTriageDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...draft, adminNote: e.target.value },
                                  }))
                                }
                                placeholder="Optional team response note..."
                                className="flex-1 h-9 px-3 rounded-lg bg-[#10121D] border border-white/15 text-xs text-white placeholder:text-[#A5A9BC]/50 focus:outline-none focus:border-[#38E8FF]"
                              />
                              <button
                                type="button"
                                disabled={Boolean(draft.saving)}
                                onClick={() => void handleSaveTriage(item)}
                                className="h-9 px-4 rounded-lg text-xs font-semibold text-white bg-[#0077E6] hover:bg-[#00B4FF]/90 disabled:opacity-60 transition-colors whitespace-nowrap"
                              >
                                {draft.saving ? 'Saving…' : 'Update'}
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
