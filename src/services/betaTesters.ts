import type { User } from 'firebase/auth';
import { CLOSED_BETA_CONFIG } from '../config/veyraConfig';
import {
  BLUEPRINT_LIMITS,
  BLUEPRINT_PATTERNS,
  type BetaApplicantEmailStatus,
  type BetaNotificationStatus,
  type BetaTesterStatus,
} from '../config/firebaseSchema';
import { normalizeApprovedCountry } from '../data/betaOptions';

export interface BetaTesterRecord {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  emailCanonical: string;
  country: string;
  deviceManufacturer: string;
  deviceModel: string;
  androidVersion: string;
  testingAgreement: boolean;
  additionalFeedback: string;
  status: BetaTesterStatus;
  createdAt: string;
  updatedAt: string;
  adminNotes: string;
  invitedAt: string | null;
  notificationStatus: NotificationStatus;
  notificationError: string;
  notificationAttempts: number;
  lastNotificationAt: string | null;
  applicantEmailStatus: BetaApplicantEmailStatus;
  source: string;
}

type NotificationStatus = BetaNotificationStatus;

export interface BetaAuditLogRecord {
  id: string;
  actorEmail: string;
  actorProvider: string;
  action: string;
  targetApplicationId: string | null;
  previousStatus: string | null;
  nextStatus: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface BetaRegistrationInput {
  fullName: string;
  email: string;
  country: string;
  deviceManufacturer: string;
  deviceModel: string;
  androidVersion: string;
  testingAgreement: boolean;
  additionalFeedback: string;
  website?: string; // honeypot
}

export interface BetaRegistrationResponse {
  ok: boolean;
  code?: string;
  message?: string;
  error?: string;
  referenceCode?: string;
  statusToken?: string;
  status?: BetaTesterStatus;
  statusLabel?: string;
  manualGooglePlayNotice?: string;
  fieldErrors?: Record<string, string>;
  notificationStatus?: BetaNotificationStatus;
}

export interface BetaApplicationStatusResponse {
  ok: boolean;
  found?: boolean;
  code?: string;
  message?: string;
  error?: string;
  referenceCode?: string;
  status?: BetaTesterStatus;
  statusLabel?: string;
  submittedAt?: string;
  updatedAt?: string;
  invitedAt?: string | null;
  manualGooglePlayNotice?: string;
}

export interface BetaStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  invited: number;
  joined: number;
  completed: number;
  notificationFailed: number;
}

export type EmailHealthStatus =
  | 'configured_working'
  | 'configuration_missing'
  | 'delivery_failed'
  | 'not_yet_tested';

export interface EmailHealthReport {
  healthStatus: EmailHealthStatus;
  emailConfigured: boolean;
  hasResendApiKey: boolean;
  hasEmailFrom: boolean;
  emailFromValid: boolean;
  hasAdminNotificationEmail: boolean;
  adminNotificationEmailValid: boolean;
  applicantConfirmationEnabled: boolean;
  missing: string[];
  fromEmail: string | null;
  notificationRecipient: string | null;
  lastAttemptAt: string | null;
  lastAttemptStatus: 'sent' | 'failed' | 'not_configured' | null;
  lastAttemptSource: string | null;
  lastError: string | null;
  failedNotificationCount: number;
}

export interface AdminTestEmailResult {
  ok: boolean;
  status: 'sent' | 'failed' | 'not_configured';
  error: string;
  missing: string[];
  httpStatus: number | null;
  resendMessageId: string | null;
  sender: string;
  recipient: string | null;
  health?: EmailHealthReport;
}

export interface AdminListResult {
  items: BetaTesterRecord[];
  totalFiltered: number;
  stats: BetaStats;
  countries: string[];
  emailConfigured: boolean;
  backendMode: 'worker';
}

export function normalizeGmailInput(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateGmailAddress(
  raw: string
): { valid: true; normalized: string } | { valid: false; error: string } {
  const normalized = normalizeGmailInput(raw);
  if (
    normalized.length < BLUEPRINT_LIMITS.gmail.min ||
    normalized.length > BLUEPRINT_LIMITS.gmail.max ||
    !BLUEPRINT_PATTERNS.gmail.test(normalized)
  ) {
    return {
      valid: false,
      error: 'Please enter a valid Google Account Gmail address (@gmail.com).',
    };
  }
  const local = normalized.slice(0, normalized.indexOf('@'));
  if (!local || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return {
      valid: false,
      error: 'Please enter a valid Gmail address format.',
    };
  }
  return { valid: true, normalized };
}

export function validateBetaForm(input: BetaRegistrationInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const country = input.country.trim();
  const manufacturer = input.deviceManufacturer.trim();
  const model = input.deviceModel.trim();
  const androidVersion = input.androidVersion.trim();
  const feedback = input.additionalFeedback.trim();

  if (fullName.length < BLUEPRINT_LIMITS.betaFullName.min) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  } else if (fullName.length > BLUEPRINT_LIMITS.betaFullName.max) {
    errors.fullName = `Full name must be under ${BLUEPRINT_LIMITS.betaFullName.max} characters.`;
  }

  const emailCheck = validateGmailAddress(input.email);
  if (!emailCheck.valid) {
    errors.email = emailCheck.error;
  }

  if (country.length === 0) {
    errors.country = 'Please select your country.';
  } else if (!normalizeApprovedCountry(country)) {
    errors.country = 'Please select a valid country or territory from the approved list.';
  }

  if (manufacturer.length < BLUEPRINT_LIMITS.betaManufacturer.min) {
    errors.deviceManufacturer = 'Please select your Android device manufacturer.';
  }

  if (model.length < BLUEPRINT_LIMITS.betaDeviceModel.min) {
    errors.deviceModel = 'Please enter your Android device model (e.g. Pixel 8, Galaxy S24).';
  } else if (model.length > BLUEPRINT_LIMITS.betaDeviceModel.max) {
    errors.deviceModel = `Device model must be under ${BLUEPRINT_LIMITS.betaDeviceModel.max} characters.`;
  }

  if (androidVersion.length < BLUEPRINT_LIMITS.betaAndroidVersion.min) {
    errors.androidVersion = 'Please select your Android version.';
  }

  if (!input.testingAgreement) {
    errors.testingAgreement =
      'You must agree to participate in VEYRA Browser Closed Beta testing and provide feedback.';
  }

  if (feedback.length > BLUEPRINT_LIMITS.betaFeedback.max) {
    errors.additionalFeedback = `Feedback must be under ${BLUEPRINT_LIMITS.betaFeedback.max} characters.`;
  }

  return errors;
}

function apiUrl(path: string): string {
  return `${CLOSED_BETA_CONFIG.apiEndpoint}${path}`;
}

async function getBearerHeader(user: User): Promise<Record<string, string>> {
  const token = await user.getIdToken(false);
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function submitBetaApplication(
  input: BetaRegistrationInput
): Promise<BetaRegistrationResponse> {
  if (!CLOSED_BETA_CONFIG.isConfigured) {
    return {
      ok: false,
      code: 'BACKEND_NOT_CONFIGURED',
      error:
        'The Closed Beta registration service is temporarily unavailable. Please try again later.',
    };
  }

  try {
    const response = await fetch(apiUrl('/v1/beta/register'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fullName: input.fullName.trim(),
        email: normalizeGmailInput(input.email),
        country: normalizeApprovedCountry(input.country) ?? input.country.trim(),
        deviceManufacturer: input.deviceManufacturer.trim(),
        deviceModel: input.deviceModel.trim(),
        androidVersion: input.androidVersion.trim(),
        testingAgreement: input.testingAgreement,
        additionalFeedback: input.additionalFeedback.trim(),
        website: input.website || '',
      }),
    });

    const data = (await response.json().catch(() => ({}))) as BetaRegistrationResponse;
    if (!response.ok || !data.ok) {
      return {
        ok: false,
        code: data.code || `HTTP_${response.status}`,
        error:
          data.error ||
          'We could not submit your application right now. Please try again shortly.',
        fieldErrors: data.fieldErrors,
      };
    }

    return {
      ok: true,
      message: data.message || CLOSED_BETA_CONFIG.successMessage,
      referenceCode: data.referenceCode,
      statusToken: data.statusToken,
      status: data.status,
      statusLabel: data.statusLabel,
      manualGooglePlayNotice: data.manualGooglePlayNotice,
      notificationStatus: data.notificationStatus,
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error:
        'Unable to reach the Closed Beta registration API. Check your internet connection and click Retry.',
    };
  }
}

export async function checkBetaApplicationStatus(params: {
  email: string;
  referenceCode: string;
}): Promise<BetaApplicationStatusResponse> {
  if (!CLOSED_BETA_CONFIG.isConfigured) {
    return {
      ok: false,
      code: 'BACKEND_NOT_CONFIGURED',
      error:
        'Application status checks are temporarily unavailable. Please try again later.',
    };
  }

  const emailCheck = validateGmailAddress(params.email);
  if (!emailCheck.valid) {
    return { ok: false, code: 'VALIDATION_ERROR', error: emailCheck.error };
  }

  const ref = params.referenceCode.trim().toUpperCase();
  if (!/^VEYRA-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(ref)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Enter a valid reference code (format: VEYRA-XXXXX-XXXXX).',
    };
  }

  try {
    const url = new URL(apiUrl('/v1/beta/application-status'));
    url.searchParams.set('email', emailCheck.normalized);
    url.searchParams.set('reference', ref);

    const response = await fetch(url.toString(), { method: 'GET' });
    const data = (await response.json().catch(() => ({}))) as BetaApplicationStatusResponse;
    if (response.status === 404) {
      return {
        ok: true,
        found: false,
        message:
          data.message ||
          'No matching Closed Beta application was found for that Gmail address and reference code.',
      };
    }
    if (!response.ok || !data.ok) {
      return {
        ok: false,
        code: data.code || `HTTP_${response.status}`,
        error: data.error || 'Unable to check application status right now.',
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error: 'Unable to reach the status API right now. Please try again shortly.',
    };
  }
}

export function computeBetaStats(records: BetaTesterRecord[]): BetaStats {
  const stats: BetaStats = {
    total: records.length,
    pending: 0,
    approved: 0,
    rejected: 0,
    invited: 0,
    joined: 0,
    completed: 0,
    notificationFailed: 0,
  };
  for (const r of records) {
    stats[r.status] += 1;
    if (r.notificationStatus === 'failed') stats.notificationFailed += 1;
  }
  return stats;
}

function assertConfigured(): void {
  if (!CLOSED_BETA_CONFIG.isConfigured) {
    throw new Error(
      'The Closed Beta service is temporarily unavailable. Please try again later.'
    );
  }
}

export async function adminFetchBetaTesters(
  user: User,
  params: {
    status?: string;
    country?: string;
    search?: string;
    sort?: 'newest' | 'oldest';
    page?: number;
    pageSize?: number;
  }
): Promise<AdminListResult> {
  assertConfigured();
  const url = new URL(apiUrl('/v1/beta/admin/applications'));
  if (params.status && params.status !== 'all') url.searchParams.set('status', params.status);
  if (params.country && params.country !== 'all') url.searchParams.set('country', params.country);
  if (params.search?.trim()) url.searchParams.set('search', params.search.trim());
  if (params.sort) url.searchParams.set('sort', params.sort);
  url.searchParams.set('page', String(params.page || 1));
  url.searchParams.set('pageSize', String(params.pageSize || 25));

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: await getBearerHeader(user),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    items?: BetaTesterRecord[];
    totalFiltered?: number;
    stats?: BetaStats;
    countries?: string[];
    emailConfigured?: boolean;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Failed to load applications (HTTP ${res.status}).`);
  }
  return {
    items: data.items || [],
    totalFiltered: data.totalFiltered ?? (data.items?.length || 0),
    stats: data.stats || computeBetaStats(data.items || []),
    countries: data.countries || [],
    emailConfigured: Boolean(data.emailConfigured),
    backendMode: 'worker',
  };
}

/**
 * Extracts unique, trimmed, non-empty email addresses exclusively from approved testers.
 * Preserves deterministic order and deduplicates case-insensitively.
 */
export function extractApprovedEmails(records: BetaTesterRecord[]): string[] {
  const seen = new Set<string>();
  const emails: string[] = [];
  for (const record of records) {
    if (record.status !== 'approved') continue;
    const raw = (record.email || '').trim();
    if (!raw || !raw.includes('@')) continue;
    const key = raw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    emails.push(key);
  }
  return emails;
}

/**
 * Fetches every application with status === 'approved' across all pages from the Worker API.
 * Strictly deduplicates by ID and guarantees no non-approved testers are returned.
 */
export async function adminFetchAllApprovedTesters(user: User): Promise<BetaTesterRecord[]> {
  assertConfigured();
  const pageSize = 100;
  const maxPages = 50;
  const byId = new Map<string, BetaTesterRecord>();

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await adminFetchBetaTesters(user, {
      status: 'approved',
      sort: 'oldest',
      page,
      pageSize,
    });

    for (const item of result.items) {
      if (item.status === 'approved' && !byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }

    if (
      result.items.length < pageSize ||
      page * pageSize >= result.totalFiltered
    ) {
      break;
    }
  }

  return Array.from(byId.values());
}

/**
 * Fetches beta tester accounts across all pages from the Worker API (optionally filtered by status).
 * Deduplicates by ID and reuses the existing paginated admin applications endpoint.
 */
export async function adminFetchAllBetaTesters(
  user: User,
  options?: { status?: BetaTesterStatus | 'all'; maxPages?: number }
): Promise<BetaTesterRecord[]> {
  assertConfigured();
  const pageSize = 100;
  const maxPages = options?.maxPages ?? 50;
  const statusFilter = options?.status && options.status !== 'all' ? options.status : undefined;
  const byId = new Map<string, BetaTesterRecord>();

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await adminFetchBetaTesters(user, {
      status: statusFilter,
      sort: 'newest',
      page,
      pageSize,
    });

    for (const item of result.items) {
      if (!byId.has(item.id)) {
        if (!statusFilter || item.status === statusFilter) {
          byId.set(item.id, item);
        }
      }
    }

    if (
      result.items.length < pageSize ||
      page * pageSize >= result.totalFiltered
    ) {
      break;
    }
  }

  return Array.from(byId.values());
}

export async function adminFetchBetaStats(user: User): Promise<BetaStats> {
  assertConfigured();
  const res = await fetch(apiUrl('/v1/beta/admin/stats'), {
    method: 'GET',
    headers: await getBearerHeader(user),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    stats?: BetaStats;
  };
  if (!res.ok || !data.ok || !data.stats) {
    throw new Error(data.error || `Failed to load beta statistics (HTTP ${res.status}).`);
  }
  return data.stats;
}

export async function adminFetchEmailHealth(user: User): Promise<EmailHealthReport> {
  assertConfigured();
  const res = await fetch(apiUrl('/v1/beta/admin/email/health'), {
    method: 'GET',
    headers: await getBearerHeader(user),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<EmailHealthReport> & {
    ok?: boolean;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.healthStatus) {
    throw new Error(data.error || `Email health check unavailable (HTTP ${res.status}).`);
  }
  return {
    healthStatus: data.healthStatus,
    emailConfigured: Boolean(data.emailConfigured),
    hasResendApiKey: Boolean(data.hasResendApiKey),
    hasEmailFrom: Boolean(data.hasEmailFrom),
    emailFromValid: Boolean(data.emailFromValid),
    hasAdminNotificationEmail: Boolean(data.hasAdminNotificationEmail),
    adminNotificationEmailValid: Boolean(data.adminNotificationEmailValid),
    applicantConfirmationEnabled: Boolean(data.applicantConfirmationEnabled),
    missing: Array.isArray(data.missing) ? data.missing : [],
    fromEmail: typeof data.fromEmail === 'string' ? data.fromEmail : null,
    notificationRecipient:
      typeof data.notificationRecipient === 'string' ? data.notificationRecipient : null,
    lastAttemptAt: typeof data.lastAttemptAt === 'string' ? data.lastAttemptAt : null,
    lastAttemptStatus:
      data.lastAttemptStatus === 'sent' ||
      data.lastAttemptStatus === 'failed' ||
      data.lastAttemptStatus === 'not_configured'
        ? data.lastAttemptStatus
        : null,
    lastAttemptSource: typeof data.lastAttemptSource === 'string' ? data.lastAttemptSource : null,
    lastError: typeof data.lastError === 'string' ? data.lastError : null,
    failedNotificationCount: Number(data.failedNotificationCount || 0),
  };
}

export async function adminSendTestNotification(user: User): Promise<AdminTestEmailResult> {
  assertConfigured();
  const res = await fetch(apiUrl('/v1/beta/admin/email/test'), {
    method: 'POST',
    headers: await getBearerHeader(user),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminTestEmailResult>;
  if (
    data.status === 'sent' ||
    data.status === 'failed' ||
    data.status === 'not_configured'
  ) {
    return {
      ok: Boolean(res.ok && data.ok),
      status: data.status,
      error: typeof data.error === 'string' ? data.error : '',
      missing: Array.isArray(data.missing) ? data.missing : [],
      httpStatus: typeof data.httpStatus === 'number' ? data.httpStatus : null,
      resendMessageId: typeof data.resendMessageId === 'string' ? data.resendMessageId : null,
      sender: typeof data.sender === 'string' ? data.sender : '',
      recipient: typeof data.recipient === 'string' ? data.recipient : null,
      health: data.health,
    };
  }
  return {
    ok: false,
    status: 'failed',
    error:
      (typeof data.error === 'string' && data.error) ||
      `Test email request failed (HTTP ${res.status}).`,
    missing: [],
    httpStatus: res.status,
    resendMessageId: null,
    sender: '',
    recipient: null,
  };
}

export async function adminFetchAuditLogs(
  user: User,
  limit = 50
): Promise<BetaAuditLogRecord[]> {
  assertConfigured();
  const url = new URL(apiUrl('/v1/beta/admin/audit-logs'));
  url.searchParams.set('limit', String(limit));
  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: await getBearerHeader(user),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    items?: BetaAuditLogRecord[];
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Failed to load audit logs (HTTP ${res.status}).`);
  }
  return data.items || [];
}

export interface AdminUpdateBetaTesterResult {
  item: BetaTesterRecord | null;
  skipped: boolean;
  alreadyInvited: boolean;
  statusNotificationStatus?: string;
}

export async function adminUpdateBetaTesterDetailed(
  user: User,
  testerId: string,
  updates: { status?: BetaTesterStatus; adminNotes?: string }
): Promise<AdminUpdateBetaTesterResult> {
  assertConfigured();
  const res = await fetch(apiUrl(`/v1/beta/admin/applications/${encodeURIComponent(testerId)}`), {
    method: 'PATCH',
    headers: await getBearerHeader(user),
    body: JSON.stringify(updates),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    skipped?: boolean;
    alreadyInvited?: boolean;
    statusNotificationStatus?: string;
    item?: BetaTesterRecord;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Update failed (HTTP ${res.status}).`);
  }
  return {
    item: data.item || null,
    skipped: Boolean(data.skipped),
    alreadyInvited: Boolean(data.alreadyInvited),
    statusNotificationStatus: data.statusNotificationStatus,
  };
}

export async function adminUpdateBetaTester(
  user: User,
  testerId: string,
  updates: { status?: BetaTesterStatus; adminNotes?: string }
): Promise<BetaTesterRecord | null> {
  const result = await adminUpdateBetaTesterDetailed(user, testerId, updates);
  return result.item;
}

export async function adminDeleteBetaTester(user: User, testerId: string): Promise<void> {
  assertConfigured();
  const res = await fetch(apiUrl(`/v1/beta/admin/applications/${encodeURIComponent(testerId)}`), {
    method: 'DELETE',
    headers: await getBearerHeader(user),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Delete failed (HTTP ${res.status}).`);
  }
}

export async function adminRetryNotification(
  user: User,
  testerId: string
): Promise<{ item: BetaTesterRecord; status: BetaNotificationStatus; error: string }> {
  assertConfigured();
  const res = await fetch(
    apiUrl(`/v1/beta/admin/applications/${encodeURIComponent(testerId)}/retry-notification`),
    {
      method: 'POST',
      headers: await getBearerHeader(user),
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    item?: BetaTesterRecord;
    emailResult?: { status: BetaNotificationStatus; error: string };
  };
  if (!res.ok || !data.ok || !data.item) {
    throw new Error(data.error || `Retry failed (HTTP ${res.status}).`);
  }
  return {
    item: data.item,
    status: data.emailResult?.status || data.item.notificationStatus,
    error: data.emailResult?.error || data.item.notificationError,
  };
}

function neutralizeCsvFormula(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function escapeCsvCell(value: string): string {
  return `"${neutralizeCsvFormula(value).replace(/"/g, '""')}"`;
}

export function buildClientCsv(records: BetaTesterRecord[]): string {
  const headers = [
    'ID',
    'Reference Code',
    'Full Name',
    'Gmail Address',
    'Country',
    'Device Manufacturer',
    'Device Model',
    'Android Version',
    'Status',
    'Created At (UTC)',
    'Updated At (UTC)',
    'Invited At (UTC)',
    'Notification Status',
    'Applicant Email Status',
    'Additional Feedback',
    'Admin Notes',
  ];
  const rows = records.map((r) =>
    [
      r.id,
      r.referenceCode,
      r.fullName,
      r.email,
      r.country,
      r.deviceManufacturer,
      r.deviceModel,
      r.androidVersion,
      r.status,
      r.createdAt,
      r.updatedAt,
      r.invitedAt || '',
      r.notificationStatus,
      r.applicantEmailStatus,
      r.additionalFeedback,
      r.adminNotes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export async function adminExportCsv(
  user: User,
  options: {
    ids?: string[];
    status?: string;
    country?: string;
    search?: string;
    sort?: 'newest' | 'oldest';
  }
): Promise<string> {
  assertConfigured();
  const res = await fetch(apiUrl('/v1/beta/admin/applications/export'), {
    method: 'POST',
    headers: await getBearerHeader(user),
    body: JSON.stringify({
      ids: options.ids && options.ids.length > 0 ? options.ids : undefined,
      status: options.status,
      country: options.country,
      search: options.search,
      sort: options.sort,
    }),
  });
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || `Export failed (HTTP ${res.status}).`);
  }
  return res.text();
}

export function triggerCsvDownload(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
