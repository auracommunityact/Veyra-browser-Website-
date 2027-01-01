import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  FileSpreadsheet,
  FlaskConical,
  Loader2,
  Mail,
  Monitor,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Users,
  X,
} from 'lucide-react';
import { CLOSED_BETA_CONFIG } from '../config/veyraConfig';
import {
  adminFetchEmailHistory,
  adminSendCustomEmail,
  applyEmailPersonalization,
  CLOSED_BETA_INVITE_TEMPLATE,
  DEFAULT_EMAIL_SENDER_NAME,
  EMAIL_LIMITS,
  EMAIL_PERSONALIZATION_TOKENS,
  hasPersonalizationTokens,
  sanitizeEmailHtmlForPreview,
  STARTER_EMAIL_TEMPLATE,
  validateEmailHtml,
  type AdminEmailLogRecord,
  type AdminEmailStatus,
  type AdminRecipient,
  type RecipientSource,
} from '../services/adminEmail';
import type { BetaTesterRecord } from '../services/betaTesters';
import { RecipientChipInput } from './email/RecipientChipInput';
import { CsvImportPanel } from './email/CsvImportPanel';
import { AccountSelectorModal } from './email/AccountSelectorModal';

interface AdminEmailCenterProps {
  user: User;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

type BatchItemStatus = 'pending' | 'sending' | 'sent' | 'skipped' | 'failed';

interface BatchRecipientState {
  recipient: AdminRecipient;
  status: BatchItemStatus;
  resendMessageId: string | null;
  error: string;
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

const BATCH_STATUS_BADGES: Record<
  BatchItemStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pending',
    className: 'bg-white/[0.06] text-[#A5A9BC] border-white/15',
  },
  sending: {
    label: 'Sending…',
    className: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  },
  sent: {
    label: 'Sent',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  },
  skipped: {
    label: 'Skipped (Duplicate)',
    className: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
  },
  failed: {
    label: 'Failed',
    className: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  },
};

const BATCH_PACE_MS = 550; // Safe pacing under Resend's default 2 req/sec limit

function formatUtcTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const AdminEmailCenter: React.FC<AdminEmailCenterProps> = ({ user, onNotice }) => {
  const [recipients, setRecipients] = useState<AdminRecipient[]>([]);
  const recipientsRef = useRef<AdminRecipient[]>([]);
  useEffect(() => {
    recipientsRef.current = recipients;
  }, [recipients]);
  const [csvPanelOpen, setCsvPanelOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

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
  const [batchStates, setBatchStates] = useState<BatchRecipientState[]>([]);
  const [batchStopped, setBatchStopped] = useState(false);
  const isSendingRef = useRef(false);
  const stopRequestedRef = useRef(false);

  const htmlEditorRef = useRef<HTMLTextAreaElement | null>(null);

  const [history, setHistory] = useState<AdminEmailLogRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [configuredFromEmail, setConfiguredFromEmail] = useState<string | null>(null);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const existingEmails = useMemo(
    () => new Set(recipients.map((r) => r.email)),
    [recipients]
  );

  const sourceCounts = useMemo(() => {
    let manual = 0;
    let csv = 0;
    let database = 0;
    for (const r of recipients) {
      if (r.sources.includes('manual')) manual += 1;
      if (r.sources.includes('csv')) csv += 1;
      if (r.sources.includes('database')) database += 1;
    }
    return { manual, csv, database };
  }, [recipients]);

  const htmlValidation = useMemo(() => validateEmailHtml(htmlContent), [htmlContent]);
  const isPersonalized = useMemo(
    () => hasPersonalizationTokens(subject, htmlContent, textFallback),
    [subject, htmlContent, textFallback]
  );

  const previewRecipient = useMemo(
    () =>
      recipients[0] || {
        email: user.email || 'tester@example.com',
        name: 'Beta Tester',
        referenceCode: 'VEYRA-2027-SAMPLE',
      },
    [recipients, user.email]
  );

  const previewSubject = useMemo(() => {
    const raw = subject.trim();
    if (!raw) return '(No subject)';
    return isPersonalized ? applyEmailPersonalization(raw, previewRecipient, 'text') : raw;
  }, [subject, isPersonalized, previewRecipient]);

  const previewSrcDoc = useMemo(() => {
    void previewRevision;
    const html = isPersonalized
      ? applyEmailPersonalization(htmlContent, previewRecipient, 'html')
      : htmlContent;
    return sanitizeEmailHtmlForPreview(html);
  }, [htmlContent, previewRevision, isPersonalized, previewRecipient]);

  const effectiveSenderDisplay = useMemo(() => {
    const cleanName =
      senderName.replace(/[\r\n<>"]/g, '').trim().slice(0, EMAIL_LIMITS.maxSenderNameChars) ||
      DEFAULT_EMAIL_SENDER_NAME;
    const addr = configuredFromEmail || 'noreply@veyra.auracommunityact.me';
    return `${cleanName} <${addr}>`;
  }, [senderName, configuredFromEmail]);

  const batchSummary = useMemo(() => {
    let sent = 0;
    let skipped = 0;
    let failed = 0;
    let pending = 0;
    let sending = 0;
    for (const s of batchStates) {
      if (s.status === 'sent') sent += 1;
      else if (s.status === 'skipped') skipped += 1;
      else if (s.status === 'failed') failed += 1;
      else if (s.status === 'sending') sending += 1;
      else pending += 1;
    }
    const total = batchStates.length;
    const processed = sent + skipped + failed;
    const pct = total > 0 ? Math.round((processed / total) * 100) : 0;
    return { total, processed, pct, sent, skipped, failed, pending, sending };
  }, [batchStates]);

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

  const mergeRecipients = useCallback(
    (
      incoming: Array<{
        email: string;
        name?: string;
        referenceCode?: string;
        status?: AdminRecipient['status'];
      }>,
      source: RecipientSource
    ): { added: number; duplicates: number } => {
      const map = new Map<string, AdminRecipient>();
      for (const item of recipientsRef.current) {
        map.set(item.email, item);
      }

      let added = 0;
      let duplicates = 0;

      for (const entry of incoming) {
        const email = entry.email.trim().toLowerCase();
        if (!email) continue;
        const existing = map.get(email);
        if (existing) {
          duplicates += 1;
          const nextSources = existing.sources.includes(source)
            ? existing.sources
            : [...existing.sources, source];
          map.set(email, {
            ...existing,
            name: existing.name || entry.name,
            referenceCode: existing.referenceCode || entry.referenceCode,
            status: existing.status || entry.status,
            sources: nextSources,
          });
        } else {
          added += 1;
          map.set(email, {
            email,
            name: entry.name,
            referenceCode: entry.referenceCode,
            status: entry.status,
            sources: [source],
          });
        }
      }

      const nextList = Array.from(map.values());
      recipientsRef.current = nextList;
      setRecipients(nextList);

      if (fieldErrors.to) setFieldErrors((p) => ({ ...p, to: '' }));
      return { added, duplicates };
    },
    [fieldErrors.to]
  );

  const handleRemoveRecipient = useCallback((email: string) => {
    const next = recipientsRef.current.filter((r) => r.email !== email);
    recipientsRef.current = next;
    setRecipients(next);
  }, []);

  const handleRemoveAllCsv = useCallback(() => {
    const next: AdminRecipient[] = [];
    for (const item of recipientsRef.current) {
      if (!item.sources.includes('csv')) {
        next.push(item);
      } else if (item.sources.length > 1) {
        next.push({
          ...item,
          sources: item.sources.filter((s) => s !== 'csv'),
        });
      }
    }
    recipientsRef.current = next;
    setRecipients(next);
    onNotice('success', 'Removed all CSV-imported recipients.');
  }, [onNotice]);

  const handleClearAllRecipients = useCallback(() => {
    recipientsRef.current = [];
    setRecipients([]);
  }, []);

  const handleAddDatabaseAccounts = useCallback(
    (accounts: BetaTesterRecord[]) => {
      if (accounts.length === 0) return;
      const incoming = accounts.map((a) => ({
        email: a.email.trim().toLowerCase(),
        name: a.fullName,
        referenceCode: a.referenceCode,
        status: a.status,
      }));
      const result = mergeRecipients(incoming, 'database');
      onNotice(
        'success',
        `Added ${result.added} beta tester account(s)${
          result.duplicates > 0 ? ` (${result.duplicates} duplicate(s) skipped)` : ''
        }.`
      );
    },
    [mergeRecipients, onNotice]
  );

  const validateComposer = (isTest: boolean): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!isTest && recipients.length === 0) {
      errors.to = 'Add at least one recipient using the chip input, CSV upload, or account selector.';
    } else if (isTest && recipients.length === 0 && !user.email) {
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

  const executeTestSend = async () => {
    const errors = validateComposer(true);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      onNotice('error', 'Please fix the highlighted fields before sending a test email.');
      return;
    }

    const target = recipients[0] || {
      email: (user.email || '').trim().toLowerCase(),
      name: 'Beta Tester',
      referenceCode: 'VEYRA-2027-TEST',
    };

    const resolvedSubject = applyEmailPersonalization(
      subject.replace(/[\r\n]+/g, ' ').trim(),
      target,
      'text'
    );
    const resolvedHtml = applyEmailPersonalization(htmlContent, target, 'html');
    const resolvedText = textFallback.trim()
      ? applyEmailPersonalization(textFallback, target, 'text')
      : undefined;

    setIsSendingTest(true);
    try {
      const result = await adminSendCustomEmail(user, {
        to: target.email,
        subject: resolvedSubject,
        senderName: senderName.replace(/[\r\n<>"]/g, '').trim() || DEFAULT_EMAIL_SENDER_NAME,
        html: resolvedHtml,
        text: resolvedText,
        isTest: true,
      });

      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      if (result.migrationRequired) setMigrationRequired(true);

      if (result.ok) {
        onNotice(
          'success',
          `Test email sent to ${target.email}${
            result.resendMessageId ? ` (ID: ${result.resendMessageId})` : ''
          }.`
        );
        await fetchHistory();
      } else {
        onNotice('error', result.error || 'Test email delivery failed.');
        if (result.item) {
          setHistory((prev) => [result.item!, ...prev].slice(0, 50));
        }
      }
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Unable to send test email.');
    } finally {
      setIsSendingTest(false);
    }
  };

  const runBatchSend = async (targets: BatchRecipientState[], isRetryFailed: boolean) => {
    if (isSendingRef.current || targets.length === 0) return;
    isSendingRef.current = true;
    stopRequestedRef.current = false;
    setIsSending(true);
    setBatchStopped(false);

    const baseSubject = subject.replace(/[\r\n]+/g, ' ').trim();
    const baseSender = senderName.replace(/[\r\n<>"]/g, '').trim() || DEFAULT_EMAIL_SENDER_NAME;

    let sentCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    let hitRateLimit = false;

    const targetEmails = new Set(targets.map((t) => t.recipient.email));

    try {
      for (let i = 0; i < targets.length; i += 1) {
        if (stopRequestedRef.current) {
          setBatchStopped(true);
          break;
        }

        const entry = targets[i];
        const emailKey = entry.recipient.email;

        setBatchStates((prev) =>
          prev.map((row) =>
            row.recipient.email === emailKey
              ? { ...row, status: 'sending', error: '' }
              : row
          )
        );

        const resolvedSubject = applyEmailPersonalization(baseSubject, entry.recipient, 'text');
        const resolvedHtml = applyEmailPersonalization(htmlContent, entry.recipient, 'html');
        const resolvedText = textFallback.trim()
          ? applyEmailPersonalization(textFallback, entry.recipient, 'text')
          : undefined;

        try {
          const result = await adminSendCustomEmail(user, {
            to: emailKey,
            subject: resolvedSubject,
            senderName: baseSender,
            html: resolvedHtml,
            text: resolvedText,
            isTest: false,
          });

          if (result.migrationRequired) setMigrationRequired(true);

          if (result.ok) {
            if (result.skipped || result.duplicatePrevented) {
              skippedCount += 1;
              setBatchStates((prev) =>
                prev.map((row) =>
                  row.recipient.email === emailKey
                    ? {
                        ...row,
                        status: 'skipped',
                        resendMessageId: result.resendMessageId,
                        error: 'Already sent recently with same subject.',
                      }
                    : row
                )
              );
            } else {
              sentCount += 1;
              setBatchStates((prev) =>
                prev.map((row) =>
                  row.recipient.email === emailKey
                    ? {
                        ...row,
                        status: 'sent',
                        resendMessageId: result.resendMessageId,
                        error: '',
                      }
                    : row
                )
              );
            }
          } else {
            failedCount += 1;
            const errText = result.error || 'Email delivery failed.';
            setBatchStates((prev) =>
              prev.map((row) =>
                row.recipient.email === emailKey
                  ? { ...row, status: 'failed', error: errText }
                  : row
              )
            );
            if (result.code === 'RATE_LIMITED') {
              hitRateLimit = true;
              break;
            }
            if (result.code === 'EMAIL_NOT_CONFIGURED') {
              // Stop remaining immediately if Worker email config is missing
              break;
            }
          }
        } catch (err) {
          failedCount += 1;
          const errText = err instanceof Error ? err.message : 'Network error';
          setBatchStates((prev) =>
            prev.map((row) =>
              row.recipient.email === emailKey
                ? { ...row, status: 'failed', error: errText }
                : row
            )
          );
        }

        if (i < targets.length - 1 && !stopRequestedRef.current) {
          await sleep(BATCH_PACE_MS);
        }
      }

      // Ensure untouched items after early break stay clearly marked pending
      void targetEmails;
      await fetchHistory();

      if (hitRateLimit) {
        onNotice(
          'error',
          `Rate limit reached after ${sentCount} sent. Wait a moment, then click Retry Failed or continue remaining recipients.`
        );
      } else if (stopRequestedRef.current) {
        onNotice(
          'error',
          `Sending paused: ${sentCount} sent, ${skippedCount} skipped, ${failedCount} failed.`
        );
      } else if (failedCount > 0 && sentCount === 0 && skippedCount === 0) {
        onNotice(
          'error',
          `${isRetryFailed ? 'Retry failed' : 'Batch failed'}: ${failedCount} email(s) could not be delivered.`
        );
      } else if (failedCount > 0) {
        onNotice(
          'error',
          `Batch finished with errors: ${sentCount} sent, ${skippedCount} skipped, ${failedCount} failed. Use Retry Failed to resend.`
        );
      } else {
        onNotice(
          'success',
          `${isRetryFailed ? 'Retry complete' : 'Batch complete'}: ${sentCount} sent${
            skippedCount > 0 ? `, ${skippedCount} duplicate(s) skipped` : ''
          }.`
        );
      }
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleConfirmBatchSend = () => {
    const errors = validateComposer(false);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setConfirmOpen(false);
      onNotice('error', 'Please fix the highlighted fields before sending.');
      return;
    }

    const initialBatch: BatchRecipientState[] = recipients.map((r) => ({
      recipient: r,
      status: 'pending',
      resendMessageId: null,
      error: '',
    }));
    setBatchStates(initialBatch);
    setConfirmOpen(false);
    void runBatchSend(initialBatch, false);
  };

  const handleRetryFailed = () => {
    const failedRows = batchStates.filter((s) => s.status === 'failed');
    if (failedRows.length === 0) return;
    void runBatchSend(failedRows, true);
  };

  const handleResumePending = () => {
    const pendingRows = batchStates.filter((s) => s.status === 'pending');
    if (pendingRows.length === 0) return;
    void runBatchSend(pendingRows, false);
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
    setRecipients([]);
    setSubject('');
    setSenderName(DEFAULT_EMAIL_SENDER_NAME);
    setHtmlContent('');
    setTextFallback('');
    setFieldErrors({});
    setBatchStates([]);
    setBatchStopped(false);
    setPreviewRevision((r) => r + 1);
  };

  const handleInsertToken = (token: string) => {
    const ta = htmlEditorRef.current;
    if (!ta) {
      setHtmlContent((prev) => `${prev}${token}`);
      return;
    }
    const start = ta.selectionStart ?? htmlContent.length;
    const end = ta.selectionEnd ?? htmlContent.length;
    const next = htmlContent.slice(0, start) + token + htmlContent.slice(end);
    setHtmlContent(next);
    window.requestAnimationFrame(() => {
      ta.focus();
      const pos = start + token.length;
      ta.setSelectionRange(pos, pos);
    });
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

  const testTargetDisplay = recipients[0]?.email || user.email || 'your admin email';

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div className="veyra-glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#38E8FF]/12 border border-[#38E8FF]/30 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4 text-[#38E8FF]" />
          </div>
          <div className="space-y-0.5 text-xs">
            <p className="text-sm font-semibold text-white">Multi-Recipient Email Center</p>
            <p className="text-[#A5A9BC] leading-relaxed">
              Send personalized or common branded HTML invitations via chip entry, CSV import, or
              beta tester accounts. Every recipient gets an individual private email via the secured
              Cloudflare Worker and Resend API.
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
              <span>Email Config Missing</span>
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
              The <span className="font-mono">admin_email_logs</span> table has not been applied to
              Cloudflare D1 yet. Run the <span className="font-mono">Deploy VEYRA Beta API</span>{' '}
              workflow with <span className="font-mono">apply_d1_migrations</span> enabled to
              persist email history and cross-session duplicate protection.
            </p>
          </div>
        </div>
      )}

      {/* Composer + Live Preview Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Composer */}
        <div className="xl:col-span-6 veyra-glass-card rounded-2xl p-5 sm:p-6 space-y-5">
          {/* Recipient Management Section */}
          <div className="space-y-3">
            <RecipientChipInput
              recipients={recipients}
              onAddRecipients={(items, source) => mergeRecipients(items, source)}
              onRemoveRecipient={handleRemoveRecipient}
              onClearCsv={handleRemoveAllCsv}
              onClearAll={handleClearAllRecipients}
              error={fieldErrors.to}
              disabled={isSending}
            />

            {/* Recipient Source Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSending || !CLOSED_BETA_CONFIG.isConfigured}
                onClick={() => setAccountModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#38E8FF] bg-[#38E8FF]/10 border border-[#38E8FF]/25 hover:bg-[#38E8FF]/18 disabled:opacity-50 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Select Beta Accounts</span>
              </button>

              <button
                type="button"
                disabled={isSending}
                onClick={() => setCsvPanelOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 cursor-pointer ${
                  csvPanelOpen
                    ? 'text-amber-200 bg-amber-500/15 border-amber-400/35'
                    : 'text-[#D6DAE8] bg-[#10121D] border-white/12 hover:border-white/25'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
                <span>{csvPanelOpen ? 'Hide CSV Importer' : 'Import CSV'}</span>
              </button>
            </div>

            {csvPanelOpen && (
              <CsvImportPanel
                existingEmails={existingEmails}
                csvRecipientCount={sourceCounts.csv}
                disabled={isSending}
                onImportRecipients={(items) => mergeRecipients(items, 'csv')}
                onRemoveAllCsv={handleRemoveAllCsv}
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.07]">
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
              <div
                className="rounded-xl bg-[#0B0D16] border border-white/[0.08] px-3.5 py-2.5 text-xs font-mono text-[#38E8FF] truncate"
                title={effectiveSenderDisplay}
              >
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
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHtmlContent(CLOSED_BETA_INVITE_TEMPLATE);
                    if (!subject.trim()) setSubject("You're Invited to VEYRA Browser Closed Beta!");
                    setFieldErrors((p) => ({ ...p, html: '' }));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-emerald-200 bg-emerald-500/12 border border-emerald-400/25 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Beta Invite</span>
                </button>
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
                  <span>Starter</span>
                </button>
                <span className="text-[11px] font-mono text-[#8B91A8] tabular-nums">
                  {(htmlValidation.byteLength / 1024).toFixed(1)} / 100 KB
                </span>
              </div>
            </div>

            {/* Personalization Token Bar */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#8B91A8] mr-1">Insert token:</span>
              {EMAIL_PERSONALIZATION_TOKENS.map((item) => (
                <button
                  key={item.token}
                  type="button"
                  onClick={() => handleInsertToken(item.token)}
                  title={`Insert ${item.token}`}
                  className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/10 font-mono text-[#D6DAE8] hover:text-white hover:border-[#38E8FF]/40 cursor-pointer"
                >
                  {item.token}
                </button>
              ))}
              {isPersonalized && (
                <span className="ml-auto text-emerald-300 font-mono text-[10px]">
                  Personalized
                </span>
              )}
            </div>

            <textarea
              ref={htmlEditorRef}
              id="email-html-editor"
              value={htmlContent}
              onChange={(e) => {
                setHtmlContent(e.target.value);
                if (fieldErrors.html) setFieldErrors((p) => ({ ...p, html: '' }));
              }}
              spellCheck={false}
              rows={12}
              placeholder="Paste or write custom email HTML with inline CSS here…"
              className="w-full rounded-xl bg-[#06070D] border border-white/12 p-3.5 font-mono text-xs leading-relaxed text-[#E2E8F0] placeholder-[#5B627A] focus:outline-none focus:border-[#38E8FF]/60 resize-y min-h-[220px]"
            />

            {fieldErrors.html && (
              <p role="alert" className="text-xs text-rose-300">{fieldErrors.html}</p>
            )}

            {/* Live HTML Validation */}
            <div className="rounded-xl bg-[#0B0D16] border border-white/[0.08] p-3 space-y-1.5 text-[11px]">
              {htmlContent.trim().length === 0 ? (
                <p className="text-[#8B91A8]">
                  Supports inline CSS, HTML tables, and responsive media queries. Active scripts are
                  blocked in preview.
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
                  <span>
                    HTML structure passed validation ({htmlContent.length.toLocaleString()} chars).
                  </span>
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
              {isSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>
                {isSending
                  ? `Sending (${batchSummary.processed}/${batchSummary.total})…`
                  : recipients.length > 1
                    ? `Send to ${recipients.length} Recipients`
                    : 'Send Email'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void executeTestSend()}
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
            Send Test Email sends one <span className="font-mono text-[#D6DAE8]">[TEST]</span>{' '}
            preview to <span className="font-mono text-[#D6DAE8]">{testTargetDisplay}</span>.
          </p>
        </div>

        {/* Right: Isolated Live Email Preview */}
        <div className="xl:col-span-6 veyra-glass-card rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 bg-[#0B0D16]">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#38E8FF]" />
              <span className="text-xs font-semibold text-white">Live Email Preview</span>
              {isPersonalized && (
                <span className="text-[10px] font-mono text-emerald-300">
                  (Sample: {previewRecipient.name || previewRecipient.email})
                </span>
              )}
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
                {recipients.length === 0
                  ? 'recipient@example.com'
                  : recipients.length === 1
                    ? recipients[0].email
                    : `${recipients[0].email} (+${recipients.length - 1} individual recipient${recipients.length - 1 === 1 ? '' : 's'})`}
              </span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#6B718A] w-14 shrink-0">Subject</span>
              <span className="text-white font-medium truncate">{previewSubject}</span>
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
            <span>
              Isolated sandboxed preview — JavaScript, forms, and embedded frames cannot run.
            </span>
          </div>
        </div>
      </div>

      {/* Batch Sending Progress Panel */}
      {batchStates.length > 0 && (
        <div className="veyra-glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-white">
                {isSending
                  ? 'Sending Emails…'
                  : batchStopped
                    ? 'Sending Paused'
                    : 'Batch Delivery Status'}
              </h2>
              <p className="text-xs font-mono text-[#A5A9BC] tabular-nums">
                {batchSummary.processed}/{batchSummary.total} processed ({batchSummary.pct}%) ·{' '}
                <span className="text-emerald-300">{batchSummary.sent} sent</span>
                {batchSummary.skipped > 0 && (
                  <>
                    {' '}· <span className="text-amber-200">{batchSummary.skipped} skipped</span>
                  </>
                )}{' '}
                · <span className="text-rose-300">{batchSummary.failed} failed</span> ·{' '}
                <span className="text-[#D6DAE8]">{batchSummary.pending} pending</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSending ? (
                <button
                  type="button"
                  onClick={() => {
                    stopRequestedRef.current = true;
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 hover:bg-rose-500/25 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <>
                  {batchSummary.failed > 0 && (
                    <button
                      type="button"
                      onClick={handleRetryFailed}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-100 bg-amber-500/15 border border-amber-400/35 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry Failed ({batchSummary.failed})</span>
                    </button>
                  )}
                  {batchSummary.pending > 0 && (
                    <button
                      type="button"
                      onClick={handleResumePending}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#38E8FF] bg-[#38E8FF]/12 border border-[#38E8FF]/30 hover:bg-[#38E8FF]/20 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Continue Pending ({batchSummary.pending})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setBatchStates([])}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#A5A9BC] bg-white/[0.04] border border-white/10 hover:text-white cursor-pointer"
                  >
                    Dismiss
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-1.5 bg-[#080910] w-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                batchSummary.failed > 0 ? 'bg-amber-400' : 'bg-[#38E8FF]'
              }`}
              style={{ width: `${batchSummary.pct}%` }}
            />
          </div>

          {/* Per-recipient results table */}
          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-left border-collapse min-w-[600px] text-xs">
              <thead className="sticky top-0 bg-[#0B0D16] z-10">
                <tr className="border-b border-white/[0.08] text-[11px] font-mono uppercase tracking-wider text-[#8B91A8]">
                  <th className="py-2.5 px-4">Recipient</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-4">Message ID / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {batchStates.map((row) => {
                  const badge = BATCH_STATUS_BADGES[row.status];
                  return (
                    <tr key={row.recipient.email} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-4 font-mono text-white">
                        {row.recipient.email}
                        {row.recipient.name && (
                          <span className="ml-2 font-sans text-[11px] text-[#8B91A8]">
                            {row.recipient.name}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${badge.className}`}
                        >
                          {row.status === 'sending' && <Loader2 className="w-3 h-3 animate-spin" />}
                          <span>{badge.label}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        {row.resendMessageId ? (
                          <span className="font-mono text-[11px] text-[#38E8FF]">
                            {row.resendMessageId}
                          </span>
                        ) : row.error ? (
                          <span className="text-[11px] text-rose-300 break-words">{row.error}</span>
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
        </div>
      )}

      {/* Email History Section */}
      <div className="veyra-glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-white">Email Sending History</h2>
            <p className="text-xs text-[#A5A9BC] mt-0.5">
              Recent delivery metadata stored in Cloudflare D1 (HTML bodies and credentials are
              never logged).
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
                      <td
                        className="py-3 px-3 font-mono text-[#A5A9BC] max-w-[200px] truncate"
                        title={log.sender}
                      >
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

      {/* Database Multi-Account Selector Modal */}
      <AccountSelectorModal
        open={accountModalOpen}
        user={user}
        existingEmails={existingEmails}
        onClose={() => setAccountModalOpen(false)}
        onConfirmAdd={handleAddDatabaseAccounts}
      />

      {/* In-app Send Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-send-email-title"
        >
          <div className="w-full max-w-lg veyra-glass-card rounded-2xl p-6 space-y-5 border border-white/15">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="confirm-send-email-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Confirm Email Dispatch ({recipients.length})
                </h3>
                <p className="text-xs text-[#A5A9BC] mt-1">
                  Review recipients and message details before sending individual private emails via
                  Resend.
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
                <span className="text-[#8B91A8]">Recipients</span>
                <span className="font-mono text-white tabular-nums">
                  {recipients.length} unique
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#8B91A8]">Mode</span>
                <span className="text-[#D6DAE8]">
                  {isPersonalized ? 'Personalized per recipient' : 'Common message'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#8B91A8]">Subject</span>
                <span className="text-white font-medium text-right break-words">
                  {subject.trim()}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#8B91A8]">HTML Size</span>
                <span className="font-mono text-[#D6DAE8]">
                  {(htmlValidation.byteLength / 1024).toFixed(1)} KB
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#080910] border border-white/10 max-h-36 overflow-y-auto p-3 space-y-1">
              {recipients.slice(0, 30).map((r) => (
                <p key={r.email} className="text-xs font-mono text-[#D6DAE8] truncate">
                  {r.email}
                  {r.name ? (
                    <span className="ml-2 font-sans text-[11px] text-[#8B91A8]">{r.name}</span>
                  ) : null}
                </p>
              ))}
              {recipients.length > 30 && (
                <p className="text-[11px] text-[#8B91A8] pt-1">
                  …and {recipients.length - 30} more recipient(s).
                </p>
              )}
            </div>

            <p className="text-[11px] text-[#8B91A8] leading-relaxed">
              Emails are paced safely to avoid provider rate limits, and duplicate sends with the
              same subject within 10 minutes are automatically skipped on the server.
            </p>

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
                onClick={handleConfirmBatchSend}
                disabled={isSending}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Confirm &amp; Send ({recipients.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
