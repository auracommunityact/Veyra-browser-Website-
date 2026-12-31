import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  Eye,
  FlaskConical,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MailWarning,
  Menu,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { CLOSED_BETA_CONFIG, type PageRoute } from '../config/veyraConfig';
import {
  ADMIN_EMAIL,
  BETA_STATUSES,
  BLUEPRINT_LIMITS,
  type BetaTesterStatus,
} from '../config/firebaseSchema';
import { useFirebase } from '../context/FirebaseContext';
import {
  adminDeleteBetaTester,
  adminExportCsv,
  adminFetchAllApprovedTesters,
  adminFetchAuditLogs,
  adminFetchBetaTesters,
  adminFetchEmailHealth,
  adminRetryNotification,
  adminSendTestNotification,
  adminUpdateBetaTester,
  adminUpdateBetaTesterDetailed,
  extractApprovedEmails,
  triggerCsvDownload,
  type AdminTestEmailResult,
  type BetaAuditLogRecord,
  type BetaStats,
  type BetaTesterRecord,
  type EmailHealthReport,
} from '../services/betaTesters';
import { VeyraLogo } from '../components/VeyraLogo';
import { AdminEmailCenter } from '../components/AdminEmailCenter';

interface AdminBetaTestersPageProps {
  onNavigate: (page: PageRoute) => void;
}

type SidebarTab = 'all' | BetaTesterStatus | 'email-center' | 'audit' | 'workflow';

const STATUS_META: Record<
  BetaTesterStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  },
  approved: {
    label: 'Approved',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  },
  invited: {
    label: 'Invited',
    className: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  },
  joined: {
    label: 'Joined',
    className: 'bg-cyan-500/15 text-[#38E8FF] border-[#38E8FF]/35',
  },
  completed: {
    label: 'Completed',
    className: 'bg-violet-500/15 text-violet-300 border-violet-400/35',
  },
};

const EMPTY_STATS: BetaStats = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  invited: 0,
  joined: 0,
  completed: 0,
  notificationFailed: 0,
};

function formatUtcDate(iso: string | null): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

function legacyCopyViaTextarea(value: string): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.setAttribute('aria-hidden', 'true');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  textarea.style.width = '1px';
  textarea.style.height = '1px';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';

  const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  document.body.appendChild(textarea);
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, value.length);
    return typeof document.execCommand === 'function' && document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
    if (activeEl) {
      try {
        activeEl.focus({ preventScroll: true });
      } catch {
        // Ignore focus restoration failures on mobile browsers
      }
    }
  }
}

async function copyTextWithFallback(value: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function' &&
    (typeof window === 'undefined' || window.isSecureContext)
  ) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to execCommand fallback for mobile/restricted clipboards
    }
  }
  return legacyCopyViaTextarea(value);
}

export const AdminBetaTestersPage: React.FC<AdminBetaTestersPageProps> = ({ onNavigate }) => {
  const { user, authReady, authError, isSigningIn, signInWithGoogle, signOutUser } =
    useFirebase();
  const isAuthorizedAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [items, setItems] = useState<BetaTesterRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<BetaAuditLogRecord[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [stats, setStats] = useState<BetaStats>(EMPTY_STATS);
  const [countries, setCountries] = useState<string[]>([]);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [emailHealth, setEmailHealth] = useState<EmailHealthReport | null>(null);
  const [emailHealthLoading, setEmailHealthLoading] = useState(false);
  const [isTestingEmail, setIsTestingEmail] = useState(false);
  const [lastTestResult, setLastTestResult] = useState<AdminTestEmailResult | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeRecord, setActiveRecord] = useState<BetaTesterRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isCopyingApproved, setIsCopyingApproved] = useState(false);
  const [isPreparingInvite, setIsPreparingInvite] = useState(false);
  const [isMarkingInvited, setIsMarkingInvited] = useState(false);
  const isMarkingInvitedRef = useRef(false);
  const manualCopyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [manualCopyModal, setManualCopyModal] = useState<{
    emails: string[];
    text: string;
  } | null>(null);
  const [bulkInvitePreview, setBulkInvitePreview] = useState<{
    targets: BetaTesterRecord[];
  } | null>(null);
  const [isRetryingEmail, setIsRetryingEmail] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    | { type: 'delete'; record: BetaTesterRecord }
    | { type: 'reject'; record: BetaTesterRecord }
    | null
  >(null);

  const statusFilter =
    activeTab === 'workflow' || activeTab === 'audit' || activeTab === 'email-center'
      ? 'all'
      : activeTab;

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const fetchRecords = useCallback(async () => {
    if (
      !authReady ||
      !user ||
      !isAuthorizedAdmin ||
      !CLOSED_BETA_CONFIG.isConfigured ||
      activeTab === 'workflow' ||
      activeTab === 'audit' ||
      activeTab === 'email-center'
    ) {
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminFetchBetaTesters(user, {
        status: statusFilter,
        country: countryFilter,
        search: searchQuery,
        sort: sortOrder,
        page,
        pageSize,
      });
      setItems(result.items);
      setTotalFiltered(result.totalFiltered);
      setStats(result.stats);
      setCountries(result.countries);
      setEmailConfigured(result.emailConfigured);
      setSelectedIds(new Set());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load beta tester records.');
    } finally {
      setIsLoading(false);
    }
  }, [
    authReady,
    user,
    isAuthorizedAdmin,
    activeTab,
    statusFilter,
    countryFilter,
    searchQuery,
    sortOrder,
    page,
    pageSize,
  ]);

  const fetchAuditLogs = useCallback(async () => {
    if (!authReady || !user || !isAuthorizedAdmin || !CLOSED_BETA_CONFIG.isConfigured) return;
    setAuditLoading(true);
    setAuditError(null);
    try {
      const logs = await adminFetchAuditLogs(user, 100);
      setAuditLogs(logs);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Unable to load audit logs.');
    } finally {
      setAuditLoading(false);
    }
  }, [authReady, user, isAuthorizedAdmin]);

  const fetchEmailHealth = useCallback(async () => {
    if (!authReady || !user || !isAuthorizedAdmin || !CLOSED_BETA_CONFIG.isConfigured) return;
    setEmailHealthLoading(true);
    try {
      const report = await adminFetchEmailHealth(user);
      setEmailHealth(report);
      setEmailConfigured(report.emailConfigured);
    } catch {
      // Older Worker builds may not expose /v1/beta/admin/email/health yet
      setEmailHealth(null);
    } finally {
      setEmailHealthLoading(false);
    }
  }, [authReady, user, isAuthorizedAdmin]);

  const handleSendTestEmail = useCallback(async () => {
    if (!user || !isAuthorizedAdmin || !CLOSED_BETA_CONFIG.isConfigured) return;
    setIsTestingEmail(true);
    setLastTestResult(null);
    try {
      const result = await adminSendTestNotification(user);
      setLastTestResult(result);
      if (result.health) {
        setEmailHealth(result.health);
        setEmailConfigured(result.health.emailConfigured);
      } else {
        void fetchEmailHealth();
      }
      if (result.ok) {
        showToast(
          'success',
          `Test email sent to ${result.recipient || 'ADMIN_NOTIFICATION_EMAIL'}${
            result.resendMessageId ? ` (ID: ${result.resendMessageId})` : ''
          }.`
        );
      } else {
        showToast('error', result.error || 'Test email delivery failed.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send test email.';
      setLastTestResult({
        ok: false,
        status: 'failed',
        error: msg,
        missing: [],
        httpStatus: null,
        resendMessageId: null,
        sender: '',
        recipient: null,
      });
      showToast('error', msg);
    } finally {
      setIsTestingEmail(false);
    }
  }, [user, isAuthorizedAdmin, fetchEmailHealth, showToast]);

  useEffect(() => {
    if (activeTab === 'audit') {
      void fetchAuditLogs();
    } else if (activeTab !== 'email-center') {
      void fetchRecords();
      void fetchEmailHealth();
    }
  }, [activeTab, fetchRecords, fetchAuditLogs, fetchEmailHealth]);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));

  const allVisibleSelected = useMemo(
    () => items.length > 0 && items.every((item) => selectedIds.has(item.id)),
    [items, selectedIds]
  );

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((r) => r.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyText = useCallback(
    async (value: string, label: string) => {
      const copied = await copyTextWithFallback(value);
      if (copied) {
        showToast('success', label);
      } else {
        showToast('error', 'Clipboard access was blocked by your browser. Please copy manually.');
      }
      return copied;
    },
    [showToast]
  );

  const handleCopyApprovedList = async () => {
    if (!user || isCopyingApproved) return;
    setIsCopyingApproved(true);
    try {
      const approvedTesters = await adminFetchAllApprovedTesters(user);
      const uniqueEmails = extractApprovedEmails(approvedTesters);
      if (uniqueEmails.length === 0) {
        showToast('error', 'No approved testers found to copy.');
        return;
      }

      const listText = uniqueEmails.join('\n');
      const copied = await copyTextWithFallback(listText);
      if (copied) {
        showToast(
          'success',
          `Copied ${uniqueEmails.length} approved Gmail address(es) (one per line) for Google Play Console.`
        );
      } else {
        setManualCopyModal({ emails: uniqueEmails, text: listText });
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? `Failed to load approved testers: ${err.message}`
          : 'Failed to load approved testers from the server.'
      );
    } finally {
      setIsCopyingApproved(false);
    }
  };

  const handleManualCopyConfirm = () => {
    if (!manualCopyModal) return;
    const text = manualCopyModal.text;
    const ta = manualCopyTextareaRef.current;
    let copied = false;
    if (ta) {
      try {
        ta.focus({ preventScroll: true });
        ta.select();
        ta.setSelectionRange(0, text.length);
        copied = typeof document.execCommand === 'function' && document.execCommand('copy');
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      copied = legacyCopyViaTextarea(text);
    }
    if (copied) {
      showToast(
        'success',
        `Copied ${manualCopyModal.emails.length} approved Gmail address(es) (one per line).`
      );
      setManualCopyModal(null);
      return;
    }
    void copyTextWithFallback(text).then((ok) => {
      if (ok) {
        showToast(
          'success',
          `Copied ${manualCopyModal.emails.length} approved Gmail address(es) (one per line).`
        );
        setManualCopyModal(null);
      } else {
        showToast(
          'error',
          'Browser blocked automatic copy. Long-press inside the box to select and copy.'
        );
      }
    });
  };

  const handleExportCsv = async (mode: 'selected' | 'all') => {
    if (!user) return;
    try {
      const ids = mode === 'selected' ? Array.from(selectedIds) : undefined;
      if (mode === 'selected' && (!ids || ids.length === 0)) {
        showToast('error', 'Select at least one applicant before exporting selected records.');
        return;
      }
      const csv = await adminExportCsv(user, {
        ids,
        status: statusFilter,
        country: countryFilter,
        search: searchQuery,
        sort: sortOrder,
      });
      triggerCsvDownload(
        csv,
        `veyra-beta-testers-${new Date().toISOString().slice(0, 10)}.csv`
      );
      showToast('success', 'CSV export downloaded.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to export CSV.');
    }
  };

  const handleStatusChange = async (record: BetaTesterRecord, nextStatus: BetaTesterStatus) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const result = await adminUpdateBetaTesterDetailed(user, record.id, { status: nextStatus });
      if (result.skipped) {
        showToast(
          'success',
          `${record.fullName} is already marked as ${STATUS_META[nextStatus].label}.`
        );
      } else if (nextStatus === 'invited') {
        showToast(
          'success',
          `Updated ${record.fullName} to Invited. Share the official Google Play link after adding them in Play Console.`
        );
      } else {
        showToast('success', `Updated ${record.fullName} to ${STATUS_META[nextStatus].label}.`);
      }
      setActiveRecord((prev) =>
        prev && prev.id === record.id
          ? result.item || {
              ...prev,
              status: nextStatus,
              invitedAt: nextStatus === 'invited' && !prev.invitedAt ? new Date().toISOString() : prev.invitedAt,
            }
          : prev
      );
      setConfirmAction(null);
      await fetchRecords();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestBulkMarkInvited = async () => {
    if (!user || isPreparingInvite || isMarkingInvitedRef.current) return;
    setIsPreparingInvite(true);
    try {
      const approvedTesters = await adminFetchAllApprovedTesters(user);
      if (approvedTesters.length === 0) {
        showToast('error', 'No approved testers are currently waiting to be marked as Invited.');
        return;
      }
      setBulkInvitePreview({ targets: approvedTesters });
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? `Failed to fetch approved testers: ${err.message}`
          : 'Failed to fetch approved testers from the server.'
      );
    } finally {
      setIsPreparingInvite(false);
    }
  };

  const handleConfirmBulkMarkInvited = async () => {
    if (!user || !bulkInvitePreview || isMarkingInvitedRef.current) return;
    const seen = new Set<string>();
    const targets = bulkInvitePreview.targets.filter((r) => {
      if (r.status !== 'approved' || seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
    if (targets.length === 0) {
      setBulkInvitePreview(null);
      showToast('error', 'No approved testers are waiting to be marked as Invited.');
      return;
    }

    isMarkingInvitedRef.current = true;
    setIsMarkingInvited(true);
    setIsSaving(true);

    let updatedCount = 0;
    let skippedCount = 0;
    const failedItems: Array<{ email: string; error: string }> = [];
    const processedIds = new Set<string>();

    try {
      for (const tester of targets) {
        try {
          const result = await adminUpdateBetaTesterDetailed(user, tester.id, {
            status: 'invited',
          });
          processedIds.add(tester.id);
          if (result.skipped || result.alreadyInvited) {
            skippedCount += 1;
          } else {
            updatedCount += 1;
          }
        } catch (err) {
          failedItems.push({
            email: tester.email,
            error: err instanceof Error ? err.message : 'Network or server error',
          });
        }
      }

      setBulkInvitePreview(null);
      setSelectedIds((prev) => {
        if (prev.size === 0) return prev;
        const next = new Set(prev);
        for (const id of processedIds) next.delete(id);
        return next;
      });

      await fetchRecords();

      if (failedItems.length > 0 && updatedCount === 0 && skippedCount === 0) {
        showToast(
          'error',
          `Failed to mark ${failedItems.length} approved tester(s) as Invited: ${failedItems[0].error}`
        );
      } else if (failedItems.length > 0) {
        showToast(
          'error',
          `Marked ${updatedCount} tester(s) as Invited${
            skippedCount > 0 ? ` (${skippedCount} already invited)` : ''
          }; ${failedItems.length} failed. Refresh completed — retry the remaining approved testers.`
        );
      } else if (updatedCount === 0 && skippedCount > 0) {
        showToast(
          'success',
          `All ${skippedCount} tester(s) were already marked as Invited — no duplicate updates made.`
        );
      } else {
        showToast(
          'success',
          `Marked ${updatedCount} approved tester(s) as Invited${
            skippedCount > 0 ? ` (${skippedCount} already invited and skipped)` : ''
          }. Remember to add them in Google Play Console and share the official Play Store link.`
        );
      }
    } finally {
      isMarkingInvitedRef.current = false;
      setIsMarkingInvited(false);
      setIsSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!user || !activeRecord) return;
    setIsSaving(true);
    try {
      await adminUpdateBetaTester(user, activeRecord.id, { adminNotes: notesDraft });
      setActiveRecord((prev) => (prev ? { ...prev, adminNotes: notesDraft.trim() } : prev));
      showToast('success', 'Private admin notes saved.');
      await fetchRecords();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save admin notes.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRetryEmail = async (record: BetaTesterRecord) => {
    if (!user) return;
    setIsRetryingEmail(true);
    try {
      const res = await adminRetryNotification(user, record.id);
      setActiveRecord(res.item);
      if (res.status === 'sent') {
        showToast('success', 'Admin notification email sent.');
      } else {
        showToast('error', res.error || `Notification status: ${res.status}`);
      }
      await fetchRecords();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setIsRetryingEmail(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !confirmAction || confirmAction.type !== 'delete') return;
    setIsSaving(true);
    try {
      await adminDeleteBetaTester(user, confirmAction.record.id);
      showToast('success', `Deleted application for ${confirmAction.record.fullName}.`);
      if (activeRecord?.id === confirmAction.record.id) setActiveRecord(null);
      setConfirmAction(null);
      await fetchRecords();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete record.');
    } finally {
      setIsSaving(false);
    }
  };

  const openDetails = (record: BetaTesterRecord) => {
    setActiveRecord(record);
    setNotesDraft(record.adminNotes || '');
  };

  // Gate 1: Auth loading
  if (!authReady) {
    return (
      <div className="max-w-xl mx-auto px-5 py-28 text-center space-y-4">
        <Loader2 className="w-6 h-6 text-[#38E8FF] animate-spin mx-auto" />
        <p className="text-sm text-[#A5A9BC]">Verifying authentication status…</p>
      </div>
    );
  }

  // Gate 2: Not signed in
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20">
        <div className="veyra-glass-card rounded-3xl p-8 text-center space-y-6">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#38E8FF]/10 border border-[#38E8FF]/30 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-[#38E8FF]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-white">
              Admin Sign-In Required
            </h1>
            <p className="text-sm text-[#A5A9BC] leading-relaxed">
              The VEYRA Closed Beta Tester dashboard is restricted to the authorized administrator
              account. Sign in with Google to continue.
            </p>
          </div>
          {authError && (
            <p role="alert" className="text-xs text-rose-300 bg-[#240F14] border border-rose-400/30 rounded-xl p-3">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={isSigningIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 transition-all disabled:opacity-60 cursor-pointer"
          >
            {isSigningIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            <span>{isSigningIn ? 'Signing in…' : 'Continue with Google'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('closed-beta')}
            className="text-xs text-[#A5A9BC] hover:text-white transition-colors"
          >
            ← Go to Closed Beta Application Page
          </button>
        </div>
      </div>
    );
  }

  // Gate 3: Signed in, NOT authorized admin
  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20">
        <div className="veyra-glass-card rounded-3xl p-8 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-rose-300" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-white">Access Denied</h1>
            <p className="text-sm text-[#A5A9BC] leading-relaxed">
              The account <span className="font-mono text-white">{user.email}</span> is not
              authorized to view or manage VEYRA Closed Beta tester registrations.
            </p>
            <p className="text-xs text-[#8B91A8]">
              Administrator permissions are enforced server-side.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-white/15 hover:border-white/30 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-[#38E8FF] bg-[#10121D] border border-[#38E8FF]/30 hover:border-[#38E8FF] cursor-pointer"
            >
              <span>Return Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sidebarItems: { id: SidebarTab; label: string; count?: number }[] = [
    { id: 'all', label: 'All Applications', count: stats.total },
    { id: 'pending', label: 'Pending', count: stats.pending },
    { id: 'approved', label: 'Approved', count: stats.approved },
    { id: 'invited', label: 'Invited', count: stats.invited },
    { id: 'joined', label: 'Joined', count: stats.joined },
    { id: 'completed', label: 'Completed', count: stats.completed },
    { id: 'rejected', label: 'Rejected', count: stats.rejected },
    { id: 'email-center', label: 'Email Center' },
    { id: 'audit', label: 'Audit Logs' },
    { id: 'workflow', label: 'Google Play Workflow' },
  ];

  const kpiCards = [
    { label: 'Total Registrations', value: stats.total, accent: 'text-white' },
    { label: 'Pending Applications', value: stats.pending, accent: 'text-amber-300' },
    { label: 'Approved Testers', value: stats.approved, accent: 'text-emerald-300' },
    { label: 'Rejected Applications', value: stats.rejected, accent: 'text-rose-300' },
    { label: 'Invited Testers', value: stats.invited, accent: 'text-sky-300' },
    { label: 'Completed Testers', value: stats.completed, accent: 'text-violet-300' },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full gap-6">
      <div className="flex items-center gap-2.5 px-2">
        <VeyraLogo variant="transparent" className="w-8 h-8 shrink-0" />
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-white leading-tight">VEYRA Admin</p>
          <p className="text-[11px] font-mono text-[#38E8FF] truncate">Closed Beta Console</p>
        </div>
      </div>

      <nav aria-label="Admin sidebar" className="flex-1 space-y-1">
        {sidebarItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setPage(1);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#38E8FF]/12 text-[#38E8FF] border border-[#38E8FF]/30'
                  : 'text-[#A5A9BC] hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                {item.id === 'all' ? (
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                ) : item.id === 'email-center' ? (
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                ) : item.id === 'audit' ? (
                  <History className="w-3.5 h-3.5 shrink-0" />
                ) : item.id === 'workflow' ? (
                  <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Users className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span className="font-mono text-[11px] tabular-nums opacity-80">{item.count}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-white/[0.08] space-y-2.5 text-xs">
        <div className="px-2 space-y-0.5">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[#6B718A]">
            Signed in as
          </p>
          <p className="font-mono text-[11px] text-white truncate">{user.email || ADMIN_EMAIL}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('closed-beta')}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#A5A9BC] hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          <span>Public Beta Page</span>
        </button>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Mobile Sidebar Trigger */}
      <div className="lg:hidden flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <VeyraLogo variant="transparent" className="w-7 h-7" />
          <span className="font-display text-base font-bold text-white">Beta Testers Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[#10121D] border border-white/15 cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>Menu</span>
        </button>
      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0B0D16] border-r border-white/10 p-5 z-10 h-full overflow-y-auto">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-4 right-4 text-[#A5A9BC] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-20 veyra-glass-card rounded-2xl p-4 min-h-[600px]">
          {renderSidebarContent()}
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 xl:col-span-10 space-y-6 min-w-0">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#38E8FF]">
                VEYRA Browser · Authorized Super Admin
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {activeTab === 'workflow'
                  ? 'Google Play Closed Testing Workflow'
                  : activeTab === 'audit'
                  ? 'Administrator Audit Logs'
                  : activeTab === 'email-center'
                  ? 'Email Center'
                  : 'Closed Beta Testers'}
              </h1>
            </div>

            {activeTab !== 'workflow' && activeTab !== 'audit' && activeTab !== 'email-center' && (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void fetchRecords()}
                  disabled={isLoading || !CLOSED_BETA_CONFIG.isConfigured}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/45 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportCsv('all')}
                  disabled={!CLOSED_BETA_CONFIG.isConfigured}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-white/15 hover:border-[#38E8FF]/45 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#38E8FF]" />
                  <span>Export CSV</span>
                </button>
              </div>
            )}
          </div>

          {/* Toast Notice */}
          {notice && (
            <div
              role="status"
              className={`rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm border ${
                notice.type === 'success'
                  ? 'bg-[#091A22] border-[#38E8FF]/40 text-white'
                  : 'bg-[#240F14] border-rose-400/40 text-rose-100'
              }`}
            >
              <span className="flex items-center gap-2">
                {notice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#38E8FF] shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
                )}
                <span>{notice.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-[#A5A9BC] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Backend / Email Configuration Status Banners */}
          {!CLOSED_BETA_CONFIG.isConfigured && (
            <div className="rounded-xl bg-[#1A160B] border border-amber-400/35 p-4 flex items-start gap-3 text-xs text-amber-100 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-200">
                  Registration API Temporarily Unavailable
                </p>
                <p className="mt-0.5 text-amber-100/85">
                  The Closed Beta API endpoint is not currently configured for this build.
                  Applications, statistics, and audit logs will load once connected.
                </p>
              </div>
            </div>
          )}

          {CLOSED_BETA_CONFIG.isConfigured &&
            emailConfigured !== null &&
            activeTab !== 'workflow' &&
            activeTab !== 'audit' &&
            activeTab !== 'email-center' &&
            (() => {
              const status =
                emailHealth?.healthStatus ??
                (emailConfigured ? 'not_yet_tested' : 'configuration_missing');

              const meta =
                status === 'configured_working'
                  ? {
                      wrapper: 'bg-emerald-500/[0.08] border-emerald-400/30 text-emerald-100',
                      titleClass: 'text-emerald-200',
                      icon: <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />,
                      title: 'Email service configured and working',
                      description: emailHealth?.lastAttemptAt
                        ? `Last verified delivery succeeded at ${formatUtcDate(emailHealth.lastAttemptAt)}.`
                        : 'Resend admin email notifications are active.',
                    }
                  : status === 'delivery_failed'
                    ? {
                        wrapper: 'bg-rose-500/[0.08] border-rose-400/35 text-rose-100',
                        titleClass: 'text-rose-200',
                        icon: <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />,
                        title: 'Email delivery failed',
                        description:
                          emailHealth?.lastError ||
                          'The last admin notification attempt failed. Registrations are still saved safely.',
                      }
                    : status === 'not_yet_tested'
                      ? {
                          wrapper: 'bg-[#111629] border-[#38E8FF]/25 text-[#D6DAE8]',
                          titleClass: 'text-[#38E8FF]',
                          icon: <Mail className="w-4 h-4 text-[#38E8FF] shrink-0 mt-0.5" />,
                          title: 'Email service not yet tested',
                          description:
                            'Required Resend configuration is present. Send a test email to confirm live delivery.',
                        }
                      : {
                          wrapper: 'bg-[#1A160B] border-amber-400/35 text-amber-100',
                          titleClass: 'text-amber-200',
                          icon: <MailWarning className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />,
                          title: 'Email service configuration missing',
                          description:
                            emailHealth && emailHealth.missing.length > 0
                              ? `Missing or invalid on Worker: ${emailHealth.missing.join(', ')}. Registrations are still saved safely.`
                              : 'Required Worker email configuration (RESEND_API_KEY / EMAIL_FROM) was not detected. Registrations are still saved safely.',
                        };

              return (
                <div
                  className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs leading-relaxed ${meta.wrapper}`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {meta.icon}
                    <div className="space-y-1 min-w-0">
                      <p className={`font-semibold ${meta.titleClass}`}>{meta.title}</p>
                      <p className="opacity-90 break-words">{meta.description}</p>
                      {emailHealth && (
                        <p className="text-[11px] font-mono opacity-75 break-words">
                          Sender: {emailHealth.fromEmail || 'not set'} · Recipient:{' '}
                          {emailHealth.notificationRecipient || 'not set'} · Applicant confirmation:{' '}
                          {emailHealth.applicantConfirmationEnabled ? 'on' : 'off (admin alerts active)'}
                        </p>
                      )}
                      {lastTestResult && (
                        <p
                          className={`text-[11px] font-mono break-words ${
                            lastTestResult.ok ? 'text-emerald-300' : 'text-rose-200'
                          }`}
                        >
                          {lastTestResult.ok
                            ? `Test succeeded${lastTestResult.httpStatus ? ` (HTTP ${lastTestResult.httpStatus})` : ''}${
                                lastTestResult.resendMessageId
                                  ? ` · ID: ${lastTestResult.resendMessageId}`
                                  : ''
                              }`
                            : `Test failed${lastTestResult.httpStatus ? ` (HTTP ${lastTestResult.httpStatus})` : ''}: ${lastTestResult.error}`}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void fetchEmailHealth()}
                      disabled={emailHealthLoading || isTestingEmail}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-white bg-[#10121D] border border-white/15 hover:border-white/30 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${emailHealthLoading ? 'animate-spin' : ''}`} />
                      <span>Check</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSendTestEmail()}
                      disabled={isTestingEmail}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#080910] bg-[#38E8FF] hover:bg-[#5CEDFF] disabled:opacity-50 cursor-pointer"
                    >
                      {isTestingEmail ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Send className="w-3 h-3" />
                      )}
                      <span>{isTestingEmail ? 'Sending...' : 'Send Test Email'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}

          {activeTab === 'email-center' ? (
            <AdminEmailCenter user={user} onNotice={showToast} />
          ) : activeTab === 'audit' ? (
            <div className="veyra-glass-card rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
                <p className="text-xs text-[#A5A9BC]">
                  Server-recorded administrative actions.
                </p>
                <button
                  type="button"
                  onClick={() => void fetchAuditLogs()}
                  disabled={auditLoading || !CLOSED_BETA_CONFIG.isConfigured}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#10121D] border border-white/15 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
              {auditError ? (
                <div className="p-8 text-center text-xs text-rose-200">{auditError}</div>
              ) : auditLoading && auditLogs.length === 0 ? (
                <div className="p-10 text-center">
                  <Loader2 className="w-5 h-5 text-[#38E8FF] animate-spin mx-auto" />
                </div>
              ) : auditLogs.length === 0 ? (
                <div className="p-10 text-center text-xs text-[#A5A9BC]">
                  No audit log entries recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[700px] text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.08] bg-[#0B0D16] text-[11px] font-mono uppercase tracking-wider text-[#8B91A8]">
                        <th className="py-3 px-4">Timestamp (UTC)</th>
                        <th className="py-3 px-3">Action</th>
                        <th className="py-3 px-3">Summary</th>
                        <th className="py-3 px-4">Actor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-white/[0.025]">
                          <td className="py-3 px-4 font-mono text-[#A5A9BC] whitespace-nowrap">
                            {formatUtcDate(log.createdAt)}
                          </td>
                          <td className="py-3 px-3 font-mono text-[#38E8FF] whitespace-nowrap">
                            {log.action}
                          </td>
                          <td className="py-3 px-3 text-[#D6DAE8]">{log.summary}</td>
                          <td className="py-3 px-4 font-mono text-[#A5A9BC] whitespace-nowrap">
                            {log.actorEmail}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : activeTab === 'workflow' ? (
            <div className="veyra-glass-card rounded-2xl p-6 sm:p-8 space-y-5">
              <p className="text-sm text-[#A5A9BC] leading-relaxed">
                This dashboard supports a truthful, manual Google Play Closed Testing workflow.
                Marking a tester as <span className="text-sky-300 font-semibold">Invited</span>{' '}
                does <strong className="text-white">not</strong> automatically add them to Google
                Play Console or mark them as Joined.
              </p>
              <ol className="space-y-3 text-sm text-[#D6DAE8] list-decimal list-inside leading-relaxed">
                <li>Applicant submits the registration form on <span className="font-mono text-[#38E8FF]">/closed-beta/</span>.</li>
                <li>Registration is saved server-side with <span className="font-mono text-amber-300">pending</span> status.</li>
                <li>Admin reviews the application, device model, and Android version.</li>
                <li>Admin approves selected applicants (<span className="font-mono text-emerald-300">approved</span>).</li>
                <li>Admin clicks <strong>Copy Approved Gmail List</strong> to copy every approved tester across all pages.</li>
                <li>Admin manually pastes those Gmail addresses into Google Play Console Closed Testing.</li>
                <li>Admin sends the official Google Play opt-in link to approved applicants.</li>
                <li>Admin clicks <strong>Mark Approved Invited</strong> to update all approved testers to <span className="font-mono text-sky-300">invited</span>.</li>
                <li>Applicants opt in and install via Google Play.</li>
                <li>Once confirmed, admin updates status to <span className="font-mono text-[#38E8FF]">joined</span> and later <span className="font-mono text-violet-300">completed</span>.</li>
              </ol>
              <div className="rounded-xl bg-[#080910] border border-sky-400/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-sky-200">
                    Official Google Play Closed Testing Link
                  </p>
                  <p className="text-xs font-mono text-[#A5A9BC] break-all">
                    {CLOSED_BETA_CONFIG.googlePlayInviteUrl}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        CLOSED_BETA_CONFIG.googlePlayInviteUrl,
                        'Copied official Google Play link.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-200 bg-sky-500/12 border border-sky-400/30 hover:bg-sky-500/20 cursor-pointer"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </button>
                  <a
                    href={CLOSED_BETA_CONFIG.googlePlayInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-white/10 border border-white/15 hover:bg-white/15"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* KPI Overview Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
                {kpiCards.map((kpi) => (
                  <div key={kpi.label} className="veyra-glass-card rounded-2xl p-4 space-y-1">
                    <p className="text-[11px] text-[#A5A9BC] leading-snug">{kpi.label}</p>
                    <p className={`font-display text-2xl font-bold tabular-nums ${kpi.accent}`}>
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Filter & Search Toolbar */}
              <div className="veyra-glass-card rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5 relative">
                    <Search className="w-4 h-4 text-[#6B718A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search name, Gmail, or device…"
                      aria-label="Search applicants by name or Gmail"
                      className="w-full rounded-xl bg-[#080910] border border-white/12 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/60"
                    />
                  </div>

                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => {
                      setActiveTab(e.target.value as SidebarTab);
                      setPage(1);
                    }}
                    className="md:col-span-2 rounded-xl bg-[#080910] border border-white/12 px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#38E8FF]/60"
                  >
                    <option value="all">All statuses</option>
                    {BETA_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s].label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by country"
                    value={countryFilter}
                    onChange={(e) => {
                      setCountryFilter(e.target.value);
                      setPage(1);
                    }}
                    className="md:col-span-3 rounded-xl bg-[#080910] border border-white/12 px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#38E8FF]/60"
                  >
                    <option value="all">All countries</option>
                    {countries.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort by registration date"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
                    className="md:col-span-2 rounded-xl bg-[#080910] border border-white/12 px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#38E8FF]/60"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </div>

                {/* Bulk Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/[0.07]">
                  <p className="text-xs text-[#A5A9BC] tabular-nums">
                    {selectedIds.size > 0
                      ? `${selectedIds.size} selected`
                      : `${totalFiltered} matching application(s)`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyApprovedList()}
                      disabled={isCopyingApproved || isMarkingInvited}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-200 bg-emerald-500/12 border border-emerald-400/30 hover:bg-emerald-500/20 disabled:opacity-60 cursor-pointer"
                    >
                      {isCopyingApproved ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ClipboardCopy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isCopyingApproved ? 'Fetching Approved…' : 'Copy Approved Gmail List'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRequestBulkMarkInvited()}
                      disabled={isSaving || isPreparingInvite || isMarkingInvited}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-200 bg-sky-500/12 border border-sky-400/30 hover:bg-sky-500/20 disabled:opacity-60 cursor-pointer"
                    >
                      {isPreparingInvite || isMarkingInvited ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isMarkingInvited
                          ? 'Updating…'
                          : isPreparingInvite
                            ? 'Loading Approved…'
                            : 'Mark Approved Invited'}
                      </span>
                    </button>
                    {selectedIds.size > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleExportCsv('selected')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-white/10 border border-white/15 hover:bg-white/15 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export Selected</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="veyra-glass-card rounded-2xl overflow-hidden">
                {loadError ? (
                  <div className="p-10 text-center space-y-3">
                    <AlertCircle className="w-6 h-6 text-rose-300 mx-auto" />
                    <p className="text-sm text-rose-200">{loadError}</p>
                    <button
                      type="button"
                      onClick={() => void fetchRecords()}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#10121D] border border-white/15 cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                ) : isLoading && items.length === 0 ? (
                  <div className="p-12 text-center space-y-3">
                    <Loader2 className="w-6 h-6 text-[#38E8FF] animate-spin mx-auto" />
                    <p className="text-sm text-[#A5A9BC]">Loading applications…</p>
                  </div>
                ) : items.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <Users className="w-7 h-7 text-[#6B718A] mx-auto" />
                    <p className="text-sm font-medium text-white">No beta tester applications found</p>
                    <p className="text-xs text-[#A5A9BC]">
                      Applications submitted on /closed-beta/ will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="border-b border-white/[0.08] bg-[#0B0D16] text-[11px] font-mono uppercase tracking-wider text-[#8B91A8]">
                          <th className="py-3 pl-4 pr-2 w-10">
                            <input
                              type="checkbox"
                              aria-label="Select all visible applicants"
                              checked={allVisibleSelected}
                              onChange={toggleSelectAllVisible}
                              className="w-4 h-4 accent-[#38E8FF]"
                            />
                          </th>
                          <th className="py-3 px-3">Applicant</th>
                          <th className="py-3 px-3">Gmail Address</th>
                          <th className="py-3 px-3">Country</th>
                          <th className="py-3 px-3">Device</th>
                          <th className="py-3 px-3">Android</th>
                          <th className="py-3 px-3">Registered (UTC)</th>
                          <th className="py-3 px-3">Status</th>
                          <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-xs">
                        {items.map((r) => {
                          const meta = STATUS_META[r.status];
                          const isSelected = selectedIds.has(r.id);
                          return (
                            <tr
                              key={r.id}
                              className={`hover:bg-white/[0.025] transition-colors ${
                                isSelected ? 'bg-[#38E8FF]/[0.05]' : ''
                              }`}
                            >
                              <td className="py-3.5 pl-4 pr-2">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${r.fullName}`}
                                  checked={isSelected}
                                  onChange={() => toggleSelectOne(r.id)}
                                  className="w-4 h-4 accent-[#38E8FF]"
                                />
                              </td>
                              <td className="py-3.5 px-3 font-medium text-white whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <span>{r.fullName}</span>
                                  {(r.notificationStatus === 'failed' ||
                                    r.applicantEmailStatus === 'failed') && (
                                    <span
                                      title={
                                        r.notificationStatus === 'failed' &&
                                        r.applicantEmailStatus === 'failed'
                                          ? 'Admin notification and tester confirmation emails failed — open to inspect'
                                          : r.notificationStatus === 'failed'
                                            ? 'Admin email notification failed — open to retry'
                                            : 'Tester confirmation email failed — open to inspect'
                                      }
                                    >
                                      <MailWarning className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-3 font-mono text-[#D6DAE8] whitespace-nowrap">
                                {r.email}
                              </td>
                              <td className="py-3.5 px-3 text-[#A5A9BC] whitespace-nowrap">
                                {r.country}
                              </td>
                              <td className="py-3.5 px-3 text-[#D6DAE8] whitespace-nowrap">
                                {r.deviceManufacturer} {r.deviceModel}
                              </td>
                              <td className="py-3.5 px-3 font-mono text-[#A5A9BC] whitespace-nowrap">
                                {r.androidVersion}
                              </td>
                              <td className="py-3.5 px-3 font-mono text-[#A5A9BC] whitespace-nowrap tabular-nums">
                                {formatUtcDate(r.createdAt)}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${meta.className}`}
                                >
                                  {meta.label}
                                </span>
                              </td>
                              <td className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="View details"
                                    onClick={() => openDetails(r)}
                                    className="p-1.5 rounded-lg text-[#A5A9BC] hover:text-white hover:bg-white/10 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Copy Gmail address"
                                    onClick={() =>
                                      void copyText(r.email, `Copied ${r.email}`)
                                    }
                                    className="p-1.5 rounded-lg text-[#A5A9BC] hover:text-[#38E8FF] hover:bg-white/10 cursor-pointer"
                                  >
                                    <ClipboardCopy className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Delete application"
                                    onClick={() => setConfirmAction({ type: 'delete', record: r })}
                                    className="p-1.5 rounded-lg text-[#A5A9BC] hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                {totalFiltered > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-white/[0.08] text-xs text-[#A5A9BC]">
                    <div className="flex items-center gap-2">
                      <span>Rows per page:</span>
                      <select
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setPage(1);
                        }}
                        className="rounded-lg bg-[#080910] border border-white/12 px-2 py-1 text-white"
                      >
                        {[10, 25, 50].map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span>
                        Page {page} of {totalPages}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="px-2.5 py-1 rounded-lg bg-[#080910] border border-white/12 disabled:opacity-40 cursor-pointer"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="px-2.5 py-1 rounded-lg bg-[#080910] border border-white/12 disabled:opacity-40 cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Applicant Details Drawer Modal */}
      {activeRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Applicant details"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#0D101B] border border-white/15 p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-white">
                    {activeRecord.fullName}
                  </h2>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_META[activeRecord.status].className}`}
                  >
                    {STATUS_META[activeRecord.status].label}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-[#38E8FF] break-all">
                  {activeRecord.email}
                </p>
                {activeRecord.referenceCode && (
                  <p className="mt-0.5 font-mono text-[11px] text-[#8B91A8]">
                    Ref: <span className="text-[#D6DAE8]">{activeRecord.referenceCode}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close applicant details"
                onClick={() => setActiveRecord(null)}
                className="text-[#A5A9BC] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-3">
                <dt className="text-[#8B91A8]">Country</dt>
                <dd className="mt-1 text-white font-medium">{activeRecord.country}</dd>
              </div>
              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-3">
                <dt className="text-[#8B91A8]">Device</dt>
                <dd className="mt-1 text-white font-medium">
                  {activeRecord.deviceManufacturer} {activeRecord.deviceModel}
                </dd>
              </div>
              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-3">
                <dt className="text-[#8B91A8]">Android Version</dt>
                <dd className="mt-1 font-mono text-white">{activeRecord.androidVersion}</dd>
              </div>
              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-3">
                <dt className="text-[#8B91A8]">Registered (UTC)</dt>
                <dd className="mt-1 font-mono text-white">{formatUtcDate(activeRecord.createdAt)}</dd>
              </div>
              {activeRecord.invitedAt && (
                <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-3 sm:col-span-2">
                  <dt className="text-[#8B91A8]">Marked Invited (UTC)</dt>
                  <dd className="mt-1 font-mono text-sky-300">
                    {formatUtcDate(activeRecord.invitedAt)}
                  </dd>
                </div>
              )}
            </dl>

            {activeRecord.additionalFeedback && (
              <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4 space-y-1.5">
                <p className="text-xs font-medium text-[#8B91A8]">
                  Additional Feedback / Testing Experience
                </p>
                <p className="text-xs sm:text-sm text-[#D6DAE8] whitespace-pre-wrap leading-relaxed">
                  {activeRecord.additionalFeedback}
                </p>
              </div>
            )}

            {/* Email Notification Status */}
            <div className="rounded-xl bg-[#080910] border border-white/[0.08] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <p className="text-[#8B91A8]">
                    Admin notification:{' '}
                    <span
                      className={`font-mono font-semibold ${
                        activeRecord.notificationStatus === 'sent'
                          ? 'text-emerald-300'
                          : activeRecord.notificationStatus === 'failed'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {activeRecord.notificationStatus === 'sent'
                        ? 'Sent'
                        : activeRecord.notificationStatus === 'failed'
                          ? 'Failed'
                          : activeRecord.notificationStatus === 'not_configured'
                            ? 'Not Configured'
                            : 'Pending'}
                    </span>{' '}
                    ({activeRecord.notificationAttempts} attempt(s))
                  </p>
                  <p className="text-[#8B91A8]">
                    Tester confirmation:{' '}
                    <span
                      className={`font-mono font-semibold ${
                        activeRecord.applicantEmailStatus === 'sent'
                          ? 'text-emerald-300'
                          : activeRecord.applicantEmailStatus === 'failed'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {activeRecord.applicantEmailStatus === 'sent'
                        ? 'Sent'
                        : activeRecord.applicantEmailStatus === 'failed'
                          ? 'Failed'
                          : activeRecord.applicantEmailStatus === 'not_configured'
                            ? 'Not Configured'
                            : activeRecord.applicantEmailStatus === 'skipped'
                              ? 'Skipped'
                              : 'Pending'}
                    </span>
                  </p>
                </div>
                {activeRecord.notificationError && (
                  <p className="text-[11px] text-amber-300">{activeRecord.notificationError}</p>
                )}
              </div>
              <button
                type="button"
                disabled={isRetryingEmail || !CLOSED_BETA_CONFIG.isConfigured}
                onClick={() => void handleRetryEmail(activeRecord)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#38E8FF] bg-[#38E8FF]/10 border border-[#38E8FF]/30 disabled:opacity-45 cursor-pointer"
              >
                {isRetryingEmail ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Retry Admin Email</span>
              </button>
            </div>

            {/* Status Update Controls */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-white">Update Workflow Status</p>
              <div className="flex flex-wrap gap-2">
                {BETA_STATUSES.map((s) => {
                  const isCurrent = activeRecord.status === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={isSaving || isCurrent}
                      onClick={() => {
                        if (s === 'rejected') {
                          setConfirmAction({ type: 'reject', record: activeRecord });
                        } else {
                          void handleStatusChange(activeRecord, s);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                        isCurrent
                          ? STATUS_META[s].className
                          : 'bg-[#080910] border-white/12 text-[#D6DAE8] hover:border-[#38E8FF]/45'
                      }`}
                    >
                      {isCurrent && <Check className="w-3 h-3" />}
                      <span>{STATUS_META[s].label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1.5 text-[11px] text-[#8B91A8]">
                <p>
                  Note: Marking an applicant as Invited does not automatically add them to Google
                  Play Console or mark them as Joined.
                </p>
                {(activeRecord.status === 'approved' || activeRecord.status === 'invited') && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <a
                      href={CLOSED_BETA_CONFIG.googlePlayInviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 underline underline-offset-2"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Google Play Testing Link</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          CLOSED_BETA_CONFIG.googlePlayInviteUrl,
                          'Copied official Google Play link.'
                        )
                      }
                      className="inline-flex items-center gap-1 text-[#A5A9BC] hover:text-white cursor-pointer"
                    >
                      <ClipboardCopy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Private Admin Notes */}
            <div className="space-y-2">
              <label htmlFor="admin-notes" className="block text-xs font-semibold text-white">
                Private Admin Notes
              </label>
              <textarea
                id="admin-notes"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.betaAdminNotes.max}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Internal review notes (never shown to applicants)…"
                className="w-full rounded-xl bg-[#080910] border border-white/12 p-3 text-xs sm:text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/60"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void handleSaveNotes()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Notes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(activeRecord.email, `Copied ${activeRecord.email}`)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[#10121D] border border-white/15 cursor-pointer"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5 text-[#38E8FF]" />
                    <span>Copy Gmail</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'delete', record: activeRecord })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-400/25 hover:bg-rose-500/20 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Record</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Destructive Actions (Reject / Delete) */}
      {confirmAction && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0D101B] border border-white/15 p-6 space-y-4">
            <div className="flex items-start gap-3">
              {confirmAction.type === 'delete' ? (
                <Trash2 className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-white">
                  {confirmAction.type === 'delete'
                    ? 'Delete Application?'
                    : 'Reject Application?'}
                </h3>
                <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                  {confirmAction.type === 'delete'
                    ? `Permanently delete the Closed Beta application for ${confirmAction.record.fullName} (${confirmAction.record.email})? This cannot be undone.`
                    : `Mark ${confirmAction.record.fullName} (${confirmAction.record.email}) as Rejected?`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#A5A9BC] hover:text-white bg-[#080910] border border-white/12 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  if (confirmAction.type === 'delete') {
                    void handleConfirmDelete();
                  } else {
                    void handleStatusChange(confirmAction.record, 'rejected');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-60 cursor-pointer"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {confirmAction.type === 'delete' ? 'Permanently Delete' : 'Confirm Reject'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Copy Fallback Modal (for mobile browsers that block async clipboard writes) */}
      {manualCopyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-copy-title"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0D101B] border border-white/15 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 id="manual-copy-title" className="font-display text-lg font-bold text-white">
                  Approved Gmail List ({manualCopyModal.emails.length})
                </h3>
                <p className="text-xs text-[#A5A9BC] leading-relaxed">
                  Your browser blocked automatic copying after fetching. Tap{' '}
                  <strong className="text-white">Copy List</strong> below or long-press inside the
                  box.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualCopyModal(null)}
                aria-label="Close copy dialog"
                className="p-1.5 rounded-lg text-[#A5A9BC] hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              ref={manualCopyTextareaRef}
              readOnly
              rows={Math.min(10, Math.max(4, manualCopyModal.emails.length))}
              value={manualCopyModal.text}
              onFocus={(e) => {
                e.currentTarget.select();
                e.currentTarget.setSelectionRange(0, manualCopyModal.text.length);
              }}
              aria-label="Approved tester Gmail addresses"
              className="w-full rounded-xl bg-[#080910] border border-white/15 p-3 font-mono text-xs text-emerald-200 focus:outline-none focus:border-emerald-400/60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <a
                href={CLOSED_BETA_CONFIG.googlePlayInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-sky-300 hover:text-sky-200 underline underline-offset-2"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Google Play Link</span>
              </a>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setManualCopyModal(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#A5A9BC] hover:text-white bg-[#080910] border border-white/12 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleManualCopyConfirm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer"
                >
                  <ClipboardCopy className="w-3.5 h-3.5" />
                  <span>Copy List</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Bulk Mark Approved Invited */}
      {bulkInvitePreview && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="bulk-invite-title"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#0D101B] border border-white/15 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Send className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <h3 id="bulk-invite-title" className="font-display text-lg font-bold text-white">
                  Mark {bulkInvitePreview.targets.length} Approved Tester(s) as Invited?
                </h3>
                <p className="text-xs sm:text-sm text-[#A5A9BC] leading-relaxed">
                  Only testers currently in <span className="text-emerald-300 font-semibold">Approved</span>{' '}
                  status will be updated to <span className="text-sky-300 font-semibold">Invited</span>.
                  Pending, rejected, already-invited, joined, and completed records will not be
                  modified.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#080910] border border-white/10 max-h-40 overflow-y-auto p-3 space-y-1">
              {bulkInvitePreview.targets.slice(0, 20).map((t) => (
                <p key={t.id} className="text-xs font-mono text-[#D6DAE8] truncate">
                  {t.email}
                </p>
              ))}
              {bulkInvitePreview.targets.length > 20 && (
                <p className="text-[11px] text-[#8B91A8] pt-1">
                  …and {bulkInvitePreview.targets.length - 20} more approved tester(s).
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#08131E] border border-sky-400/25 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-sky-200">
                  Official Google Play Closed Testing Link
                </p>
                <p className="text-[11px] font-mono text-[#A5A9BC] break-all">
                  {CLOSED_BETA_CONFIG.googlePlayInviteUrl}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    CLOSED_BETA_CONFIG.googlePlayInviteUrl,
                    'Copied official Google Play link.'
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-sky-200 bg-sky-500/15 border border-sky-400/30 hover:bg-sky-500/25 shrink-0 cursor-pointer"
              >
                <ClipboardCopy className="w-3 h-3" />
                <span>Copy Link</span>
              </button>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isMarkingInvited}
                onClick={() => setBulkInvitePreview(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#A5A9BC] hover:text-white bg-[#080910] border border-white/12 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMarkingInvited}
                onClick={() => void handleConfirmBulkMarkInvited()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-60 cursor-pointer"
              >
                {isMarkingInvited ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  {isMarkingInvited
                    ? 'Updating Testers…'
                    : `Mark ${bulkInvitePreview.targets.length} Invited`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
