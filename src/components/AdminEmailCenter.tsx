import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  Eraser,
  Eye,
  FlaskConical,
  Loader2,
  Mail,
  Monitor,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { CLOSED_BETA_CONFIG } from '../config/veyraConfig';
import {
  adminFetchEmailHistory,
  adminSendCustomEmail,
  DEFAULT_EMAIL_SENDER_NAME,
  EMAIL_LIMITS,
  sanitizeEmailHtmlForPreview,
  STARTER_EMAIL_TEMPLATE,
  validateEmailHtml,
  validateSingleRecipientEmail,
  type AdminEmailLogRecord,
  type AdminEmailStatus,
} from '../services/adminEmail';

interface AdminEmailCenterProps {
  user: User;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

const EMAIL_STATUS_BADGES: Record<
  AdminEmailStatus,
  { label: string; className: string }
> = {
  sent: {
    label: 'Sent',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  },
  failed: {
    label: 'Failed',
    className: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  },
  not_configured: {
    label: 'Not Configured',
    className: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  },
};

function formatUtcTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export const AdminEmailCenter: React.FC<AdminEmailCenterProps> = ({ user, onNotice }) => {
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [senderName, setSenderName] = useState(DEFAULT_EMAIL_SENDER_NAME);
  const [htmlContent, setHtmlContent] = useState('');
  const [textFallback, setTextFallback] = useState('');

  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewRevision, setPreviewRevision] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [isSending, setIsSending] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [history, setHistory] = useState<AdminEmailLogRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [configuredFromEmail, setConfiguredFromEmail] = useState<string | null>(null);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const htmlValidation = useMemo(() => validateEmailHtml(htmlContent), [htmlContent]);

  const previewSrcDoc = useMemo(() => {
    void previewRevision;
    return sanitizeEmailHtmlForPreview(htmlContent);
  }, [htmlContent, previewRevision]);

  const effectiveSenderDisplay = useMemo(() => {
    const cleanName =
      senderName.replace(/[\r\n<>"]/g, '').trim().slice(0, EMAIL_LIMITS.maxSenderNameChars) ||
      DEFAULT_EMAIL_SENDER_NAME;
    const addr = configuredFromEmail || 'noreply@veyra.auracommunityact.me';
    return `${cleanName} <${addr}>`;
  }, [senderName, configuredFromEmail]);

  const fetchHistory = useCallback(async () => {
    if (!CLOSED_BETA_CONFIG.isConfigured) return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await adminFetchEmailHistory(user, 50);
      setHistory(result.items);
      setEmailConfigured(result.emailConfigured);
      setConfiguredFromEmail(result.configuredFromEmail);
      setMigrationRequired(result.migrationRequired);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'Unable to load email history.');
    } finally {
      setHistoryLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  const validateComposer = (isTest: boolean): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!isTest || recipient.trim().length > 0) {
      const emailCheck = validateSingleRecipientEmail(recipient);
      if (!emailCheck.valid) {
        errors.to = emailCheck.error;
      }
    } else if (!user.email) {
      errors.to = 'Enter a recipient email address to send a test email.';
    }

    const cleanSubject = subject.replace(/[\r\n]+/g, ' ').trim();
    if (cleanSubject.length < 2) {
      errors.subject = 'Email subject must be at least 2 characters.';
    } else if (cleanSubject.length > EMAIL_LIMITS.maxSubjectChars) {
      errors.subject = `Email subject must be ${EMAIL_LIMITS.maxSubjectChars} characters or fewer.`;
    }

    const cleanSender = senderName.replace(/[\r\n<>"]/g, '').trim();
    if (cleanSender.length > EMAIL_LIMITS.maxSenderNameChars) {
      errors.senderName = `Sender name must be ${EMAIL_LIMITS.maxSenderNameChars} characters or fewer.`;
    }

    if (!htmlValidation.isValid) {
      errors.html = htmlValidation.errors[0] || 'Invalid HTML content.';
    }

    if (textFallback.length > EMAIL_LIMITS.maxTextChars) {
      errors.text = `Plain text fallback must be ${Math.round(EMAIL_LIMITS.maxTextChars / 1024)} KB or fewer.`;
    }

    return errors;
  };

  const executeSend = async (isTest: boolean) => {
    const targetEmail =
      isTest && !recipient.trim() ? (user.email || '').trim().toLowerCase() : recipient.trim().toLowerCase();

    const errors = validateComposer(isTest);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      onNotice('error', 'Please fix the highlighted fields before sending.');
      return;
    }

    if (isTest) setIsSendingTest(true);
    else setIsSending(true);

    try {
      const result = await adminSendCustomEmail(user, {
        to: targetEmail,
        subject: subject.replace(/[\r\n]+/g, ' ').trim(),
        senderName: senderName.replace(/[\r\n<>"]/g, '').trim() || DEFAULT_EMAIL_SENDER_NAME,
        html: htmlContent,
        text: textFallback.trim() ? textFallback : undefined,
        isTest,
      });

      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      }

      if (result.migrationRequired) {
        setMigrationRequired(true);
      }

      if (result.ok) {
        onNotice(
          'success',
          `${isTest ? 'Test email' : 'Email'} sent to ${targetEmail}${
            result.resendMessageId ? ` (ID: ${result.resendMessageId})` : ''
          }.`
        );
        setConfirmOpen(false);
        await fetchHistory();
      } else {
        onNotice('error', result.error || 'Email delivery failed.');
        if (result.item) {
          setHistory((prev) => [result.item!, ...prev].slice(0, 50));
        }
      }
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Unable to send email.');
    } finally {
      setIsSending(false);
      setIsSendingTest(false);
    }
  };

  const handleOpenSendConfirm = () => {
    const errors = validateComposer(false);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      onNotice('error', 'Please complete all required email fields before sending.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleClearForm = () => {
    setRecipient('');
    setSubject('');
    setSenderName(DEFAULT_EMAIL_SENDER_NAME);
    setHtmlContent('');
    setTextFallback('');
    setFieldErrors({});
    setPreviewRevision((r) => r + 1);
  };

  const handleCopyMessageId = async (messageId: string) => {
    try {
      await navigator.clipboard.writeText(messageId);
      setCopiedId(messageId);
      window.setTimeout(() => setCopiedId((curr) => (curr === messageId ? null : curr)), 1800);
      onNotice('success', 'Resend message ID copied.');
    } catch {
      onNotice('error', 'Clipboard access was blocked by your browser.');
    }
  };

  const testTargetDisplay = recipient.trim() || user.email || 'your admin email';

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div className="veyra-glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#38E8FF]/12 border border-[#38E8FF]/30 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4 text-[#38E8FF]" />
          </div>
          <div className="space-y-0.5 text-xs">
            <p className="text-sm font-semibold text-white">Custom HTML Email Composer</p>
            <p className="text-[#A5A9BC] leading-relaxed">
              Send branded, single-recipient HTML emails via the secured Cloudflare Worker and Resend API.
              API credentials remain exclusively on the server.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {emailConfigured === true ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono bg-emerald-500/12 text-emerald-300 border border-emerald-400/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Resend Ready</span>
            </span>
          ) : emailConfigured === false ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono bg-amber-500/12 text-amber-300 border border-amber-400/30">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Email Secrets Missing</span>
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono bg-white/[0.04] text-[#D6DAE8] border border-white/10">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38E8FF]" />
            <span>Super Admin Only</span>
          </span>
        </div>
      </div>

      {migrationRequired && (
        <div className="rounded-xl bg-[#1A160B] border border-amber-400/35 p-4 flex items-start gap-3 text-xs text-amber-100 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-200">Database Migration Pending</p>
            <p className="mt-0.5 text-amber-100/85">
              The <span className="font-mono">admin_email_logs</span> table has not been applied to Cloudflare D1 yet.
              Run the <span className="font-mono">Deploy VEYRA Beta API</span> workflow with{' '}
              <span className="font-mono">apply_d1_migrations</span> enabled to persist email history.
            </p>
          </div>
        </div>
      )}

      {/* Composer + Live Preview Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Composer */}
        <div className="xl:col-span-6 veyra-glass-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="email-recipient" className="block text-xs font-medium text-[#D6DAE8]">
                Recipient Email Address (To) <span className="text-rose-300">*</span>
              </label>
              <input
                id="email-recipient"
                type="email"
                value={recipient}
                onChange={(e) => {
                  setRecipient(e.target.value);
                  if (fieldErrors.to) setFieldErrors((p) => ({ ...p, to: '' }));
                }}
                placeholder="recipient@example.com"
                autoComplete="off"
                className="w-full rounded-xl bg-[#080910] border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/60"
              />
              {fieldErrors.to ? (
                <p role="alert" className="text-xs text-rose-300">{fieldErrors.to}</p>
              ) : (
                <p className="text-[11px] text-[#8B91A8]">
                  Single recipient only. Bulk sending is disabled to protect sender reputation.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email-sender-name" className="block text-xs font-medium text-[#D6DAE8]">
                Sender Name
              </label>
              <input
                id="email-sender-name"
                type="text"
                maxLength={EMAIL_LIMITS.maxSenderNameChars}
                value={senderName}
                onChange={(e) => {
                  setSenderName(e.target.value);
                  if (fieldErrors.senderName) setFieldErrors((p) => ({ ...p, senderName: '' }));
                }}
                placeholder={DEFAULT_EMAIL_SENDER_NAME}
                className="w-full rounded-xl bg-[#080910] border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/60"
              />
              {fieldErrors.senderName && (
                <p role="alert" className="text-xs text-rose-300">{fieldErrors.senderName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#D6DAE8]">Verified From Identity</span>
              <div className="rounded-xl bg-[#0B0D16] border border-white/[0.08] px-3.5 py-2.5 text-xs font-mono text-[#38E8FF] truncate" title={effectiveSenderDisplay}>
                {effectiveSenderDisplay}
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="email-subject" className="text-xs font-medium text-[#D6DAE8]">
                  Email Subject <span className="text-rose-300">*</span>
                </label>
                <span className="text-[11px] font-mono text-[#8B91A8] tabular-nums">
                  {subject.length}/{EMAIL_LIMITS.maxSubjectChars}
                </span>
              </div>
              <input
                id="email-subject"
                type="text"
                maxLength={EMAIL_LIMITS.maxSubjectChars}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) setFieldErrors((p) => ({ ...p, subject: '' }));
                }}
                placeholder="Enter email subject line…"
                className="w-full rounded-xl bg-[#080910] border border-white/12 px-3.5 py-2.5 text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/60"
              />
              {fieldErrors.subject && (
                <p role="alert" className="text-xs text-rose-300">{fieldErrors.subject}</p>
              )}
            </div>
          </div>

          {/* HTML Editor */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="email-html-editor"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6DAE8]"
              >
                <Code2 className="w-3.5 h-3.5 text-[#38E8FF]" />
                <span>HTML Email Editor</span>
                <span className="text-rose-300">*</span>
              </label>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setHtmlContent(STARTER_EMAIL_TEMPLATE);
                    if (!subject.trim()) setSubject('VEYRA Browser Official Update');
                    setFieldErrors((p) => ({ ...p, html: '' }));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#38E8FF] bg-[#38E8FF]/10 border border-[#38E8FF]/25 hover:bg-[#38E8FF]/18 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Starter Template</span>
                </button>
                <span className="text-[11px] font-mono text-[#8B91A8] tabular-nums">
                  {(htmlValidation.byteLength / 1024).toFixed(1)} / 100 KB
                </span>
              </div>
            </div>

            <textarea
              id="email-html-editor"
              value={htmlContent}
              onChange={(e) => {
                setHtmlContent(e.target.value);
                if (fieldErrors.html) setFieldErrors((p) => ({ ...p, html: '' }));
              }}
              spellCheck={false}
              rows={13}
              placeholder="Paste or write custom email HTML with inline CSS here…"
              className="w-full rounded-xl bg-[#06070D] border border-white/12 p-3.5 font-mono text-xs leading-relaxed text-[#E2E8F0] placeholder-[#5B627A] focus:outline-none focus:border-[#38E8FF]/60 resize-y min-h-[240px]"
            />

            {fieldErrors.html && (
              <p role="alert" className="text-xs text-rose-300">{fieldErrors.html}</p>
            )}

            {/* Live HTML Validation */}
            <div className="rounded-xl bg-[#0B0D16] border border-white/[0.08] p-3 space-y-1.5 text-[11px]">
              {htmlContent.trim().length === 0 ? (
                <p className="text-[#8B91A8]">
                  Supports inline CSS, HTML tables, and responsive media queries. Active scripts are blocked in preview.
                </p>
              ) : htmlValidation.errors.length > 0 ? (
                <div className="space-y-1 text-rose-300">
                  {htmlValidation.errors.map((err) => (
                    <p key={err} className="flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{err}</span>
                    </p>
                  ))}
                </div>
              ) : (
                <p className="flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>HTML structure passed validation ({htmlContent.length.toLocaleString()} chars).</span>
                </p>
              )}

              {htmlValidation.warnings.length > 0 && (
                <div className="space-y-1 pt-1 text-amber-200">
                  {htmlValidation.warnings.map((warn) => (
                    <p key={warn} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                      <span>{warn}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Plain Text Fallback */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="email-plain-text" className="text-xs font-medium text-[#D6DAE8]">
                Plain Text Fallback <span className="text-[#8B91A8] font-normal">(optional)</span>
              </label>
              <span className="text-[11px] font-mono text-[#8B91A8] tabular-nums">
                {textFallback.length.toLocaleString()}/{EMAIL_LIMITS.maxTextChars.toLocaleString()}
              </span>
            </div>
            <textarea
              id="email-plain-text"
              value={textFallback}
              onChange={(e) => {
                setTextFallback(e.target.value);
                if (fieldErrors.text) setFieldErrors((p) => ({ ...p, text: '' }));
              }}
              rows={3}
              placeholder="Optional plain-text version for clients that disable HTML…"
              className="w-full rounded-xl bg-[#080910] border border-white/12 p-3 text-xs leading-relaxed text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/60 resize-y"
            />
            {fieldErrors.text && (
              <p role="alert" className="text-xs text-rose-300">{fieldErrors.text}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={handleOpenSendConfirm}
              disabled={isSending || isSendingTest || !CLOSED_BETA_CONFIG.isConfigured}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{isSending ? 'Sending…' : 'Send Email'}</span>
            </button>

            <button
              type="button"
              onClick={() => void executeSend(true)}
              disabled={isSending || isSendingTest || !CLOSED_BETA_CONFIG.isConfigured}
              title={`Sends a [TEST] email to ${testTargetDisplay}`}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#38E8FF] bg-[#38E8FF]/10 border border-[#38E8FF]/30 hover:bg-[#38E8FF]/18 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSendingTest ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FlaskConical className="w-3.5 h-3.5" />
              )}
              <span>{isSendingTest ? 'Sending Test…' : 'Send Test Email'}</span>
            </button>

            <button
              type="button"
              onClick={handleClearForm}
              disabled={isSending || isSendingTest}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#A5A9BC] bg-[#10121D] border border-white/12 hover:text-white hover:border-white/25 transition-colors disabled:opacity-50 cursor-pointer sm:ml-auto"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear Form</span>
            </button>
          </div>
          <p className="text-[11px] text-[#8B91A8]">
            Send Test Email sends with a <span className="font-mono text-[#D6DAE8]">[TEST]</span> prefix to{' '}
            <span className="font-mono text-[#D6DAE8]">{testTargetDisplay}</span>.
          </p>
        </div>

        {/* Right: Isolated Live Email Preview */}
        <div className="xl:col-span-6 veyra-glass-card rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 bg-[#0B0D16]">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#38E8FF]" />
              <span className="text-xs font-semibold text-white">Live Email Preview</span>
            </div>

            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="Preview viewport mode"
                className="inline-flex items-center rounded-lg bg-[#06070D] border border-white/10 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    previewMode === 'desktop'
                      ? 'bg-[#38E8FF]/18 text-[#38E8FF]'
                      : 'text-[#8B91A8] hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    previewMode === 'mobile'
                      ? 'bg-[#38E8FF]/18 text-[#38E8FF]'
                      : 'text-[#8B91A8] hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPreviewRevision((r) => r + 1)}
                title="Refresh preview"
                aria-label="Refresh email preview"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#D6DAE8] bg-[#10121D] border border-white/12 hover:border-[#38E8FF]/45 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {/* Simulated Envelope Header */}
          <div className="px-4 sm:px-5 py-3 border-b border-white/[0.06] bg-[#090B12] space-y-1 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#6B718A] w-14 shrink-0">From</span>
              <span className="font-mono text-[#D6DAE8] truncate">{effectiveSenderDisplay}</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#6B718A] w-14 shrink-0">To</span>
              <span className="font-mono text-[#D6DAE8] truncate">
                {recipient.trim() || 'recipient@example.com'}
              </span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#6B718A] w-14 shrink-0">Subject</span>
              <span className="text-white font-medium truncate">
                {subject.trim() || '(No subject)'}
              </span>
            </div>
          </div>

          {/* Strictly Sandboxed Preview Frame */}
          <div className="bg-[#05060B] p-3 sm:p-4 flex justify-center min-h-[480px] overflow-x-auto">
            <div
              className={`transition-all duration-200 w-full ${
                previewMode === 'mobile'
                  ? 'max-w-[375px] rounded-2xl border-2 border-white/15 overflow-hidden shadow-2xl'
                  : 'max-w-full rounded-xl border border-white/10 overflow-hidden'
              } bg-white`}
            >
              <iframe
                key={previewRevision}
                title="Isolated email HTML preview"
                sandbox=""
                referrerPolicy="no-referrer"
                srcDoc={previewSrcDoc}
                className="w-full h-[520px] border-0 bg-white block"
              />
            </div>
          </div>

          <div className="px-4 py-2.5 border-t border-white/[0.06] bg-[#090B12] flex items-center gap-2 text-[11px] text-[#8B91A8]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Isolated sandboxed preview — JavaScript, forms, and embedded frames cannot run.</span>
          </div>
        </div>
      </div>

      {/* Email History Section */}
      <div className="veyra-glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-white">Email Sending History</h2>
            <p className="text-xs text-[#A5A9BC] mt-0.5">
              Recent delivery metadata stored in Cloudflare D1 (HTML bodies and credentials are never logged).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchHistory()}
            disabled={historyLoading || !CLOSED_BETA_CONFIG.isConfigured}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/45 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {historyError ? (
          <div className="p-8 text-center text-xs text-rose-200">{historyError}</div>
        ) : historyLoading && history.length === 0 ? (
          <div className="p-10 text-center">
            <Loader2 className="w-5 h-5 text-[#38E8FF] animate-spin mx-auto" />
          </div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#A5A9BC]">
            No custom emails have been sent yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px] text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0B0D16] text-[11px] font-mono uppercase tracking-wider text-[#8B91A8]">
                  <th className="py-3 px-4">Date &amp; Time (UTC)</th>
                  <th className="py-3 px-3">Recipient</th>
                  <th className="py-3 px-3">Subject</th>
                  <th className="py-3 px-3">Sender</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4">Resend Message ID / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {history.map((log) => {
                  const badge = EMAIL_STATUS_BADGES[log.status] || EMAIL_STATUS_BADGES.failed;
                  return (
                    <tr key={log.id} className="hover:bg-white/[0.025] align-top">
                      <td className="py-3 px-4 font-mono text-[#A5A9BC] whitespace-nowrap">
                        {formatUtcTimestamp(log.createdAt)}
                      </td>
                      <td className="py-3 px-3 font-mono text-white whitespace-nowrap">
                        {log.recipientEmail}
                      </td>
                      <td className="py-3 px-3 text-[#D6DAE8] max-w-[260px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {log.isTest && (
                            <span className="px-1.5 py-0.5 rounded bg-[#38E8FF]/12 text-[#38E8FF] border border-[#38E8FF]/30 font-mono text-[10px] shrink-0">
                              TEST
                            </span>
                          )}
                          <span className="truncate" title={log.subject}>
                            {log.subject}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#A5A9BC] max-w-[200px] truncate" title={log.sender}>
                        {log.sender}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[280px]">
                        {log.resendMessageId ? (
                          <button
                            type="button"
                            onClick={() => void handleCopyMessageId(log.resendMessageId!)}
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#38E8FF] hover:text-white cursor-pointer"
                            title="Click to copy Resend message ID"
                          >
                            <span className="truncate max-w-[190px]">{log.resendMessageId}</span>
                            {copiedId === log.resendMessageId ? (
                              <Check className="w-3 h-3 shrink-0" />
                            ) : (
                              <ClipboardCopy className="w-3 h-3 shrink-0 opacity-75" />
                            )}
                          </button>
                        ) : log.errorMessage ? (
                          <p className="text-[11px] text-rose-300 leading-snug break-words">
                            {log.errorMessage}
                          </p>
                        ) : (
                          <span className="text-[#6B718A]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* In-app Send Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-send-email-title"
        >
          <div className="w-full max-w-md veyra-glass-card rounded-2xl p-6 space-y-5 border border-white/15">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="confirm-send-email-title" className="font-display text-lg font-bold text-white">
                  Confirm Email Dispatch
                </h3>
                <p className="text-xs text-[#A5A9BC] mt-1">
                  Review the recipient and subject before sending via Resend.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Close confirmation dialog"
                className="text-[#8B91A8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#080910] border border-white/10 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-[#8B91A8]">From</span>
                <span className="font-mono text-[#38E8FF] truncate">{effectiveSenderDisplay}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#8B91A8]">To</span>
                <span className="font-mono text-white truncate">{recipient.trim().toLowerCase()}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#8B91A8]">Subject</span>
                <span className="text-white font-medium text-right break-words">{subject.trim()}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#8B91A8]">HTML Size</span>
                <span className="font-mono text-[#D6DAE8]">
                  {(htmlValidation.byteLength / 1024).toFixed(1)} KB
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isSending}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#D6DAE8] bg-[#10121D] border border-white/15 hover:border-white/30 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeSend(false)}
                disabled={isSending}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {isSending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{isSending ? 'Sending…' : 'Confirm & Send'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
