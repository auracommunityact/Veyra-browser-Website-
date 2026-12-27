import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { CLOSED_BETA_CONFIG } from '../config/veyraConfig';
import {
  BLUEPRINT_LIMITS,
  BLUEPRINT_PATTERNS,
  type BetaApplicantEmailStatus,
  type BetaNotificationStatus,
  type BetaTesterStatus,
} from '../config/firebaseSchema';
import { db, handleFirestoreError, OperationType } from '../firebase';

const COLLECTION_NAME = 'beta_testers';

export interface BetaTesterRecord {
  id: string;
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
  notificationStatus: BetaNotificationStatus;
  notificationError: string;
  notificationAttempts: number;
  lastNotificationAt: string | null;
  applicantEmailStatus: BetaApplicantEmailStatus;
  source: 'worker' | 'web';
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
  turnstileToken?: string;
}

export interface BetaRegistrationResponse {
  ok: boolean;
  code?: string;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  notificationStatus?: BetaNotificationStatus;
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

export interface AdminListResult {
  items: BetaTesterRecord[];
  totalFiltered: number;
  stats: BetaStats;
  countries: string[];
  emailConfigured: boolean;
  backendMode: 'worker' | 'firestore-fallback';
}

export function normalizeGmailInput(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateGmailAddress(raw: string): { valid: true; normalized: string } | { valid: false; error: string } {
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

  if (country.length < BLUEPRINT_LIMITS.betaCountry.min) {
    errors.country = 'Please select your country.';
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

export async function submitBetaApplication(
  input: BetaRegistrationInput
): Promise<BetaRegistrationResponse> {
  if (!CLOSED_BETA_CONFIG.isConfigured) {
    return {
      ok: false,
      code: 'BACKEND_NOT_CONFIGURED',
      error:
        'The Closed Beta registration backend is not configured yet. Deploy the veyra-beta-api Cloudflare Worker and set VITE_BETA_API_ENDPOINT to enable live submissions.',
    };
  }

  try {
    const response = await fetch(`${CLOSED_BETA_CONFIG.apiEndpoint}/api/beta/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fullName: input.fullName.trim(),
        email: normalizeGmailInput(input.email),
        country: input.country.trim(),
        deviceManufacturer: input.deviceManufacturer.trim(),
        deviceModel: input.deviceModel.trim(),
        androidVersion: input.androidVersion.trim(),
        testingAgreement: input.testingAgreement,
        additionalFeedback: input.additionalFeedback.trim(),
        website: input.website || '',
        turnstileToken: input.turnstileToken || '',
      }),
    });

    const data = (await response.json().catch(() => ({}))) as BetaRegistrationResponse;
    if (!response.ok) {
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
      notificationStatus: data.notificationStatus,
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error:
        'Unable to reach the Closed Beta registration server. Check your internet connection and try again.',
    };
  }
}

function timestampToIso(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value) {
    const ts = value as Timestamp;
    if (typeof ts.toDate === 'function') {
      return ts.toDate().toISOString();
    }
  }
  return new Date(0).toISOString();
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

async function getBearerHeader(user: User): Promise<Record<string, string>> {
  const token = await user.getIdToken(false);
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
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
  if (CLOSED_BETA_CONFIG.isConfigured) {
    const url = new URL(`${CLOSED_BETA_CONFIG.apiEndpoint}/api/admin/beta-testers`);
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

  // Fallback when Worker URL isn't configured yet: still enforced server-side by firestore.rules `isAdmin()`
  try {
    const snapshot = await getDocs(query(collection(db, COLLECTION_NAME), limit(500)));
    const all: BetaTesterRecord[] = snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id || docSnap.id),
        fullName: String(d.fullName || ''),
        email: String(d.email || ''),
        emailCanonical: String(d.emailCanonical || ''),
        country: String(d.country || ''),
        deviceManufacturer: String(d.deviceManufacturer || ''),
        deviceModel: String(d.deviceModel || ''),
        androidVersion: String(d.androidVersion || ''),
        testingAgreement: d.testingAgreement === true,
        additionalFeedback: String(d.additionalFeedback || ''),
        status: (d.status as BetaTesterStatus) || 'pending',
        createdAt: timestampToIso(d.createdAt),
        updatedAt: timestampToIso(d.updatedAt),
        adminNotes: String(d.adminNotes || ''),
        invitedAt: d.invitedAt ? timestampToIso(d.invitedAt) : null,
        notificationStatus: (d.notificationStatus as BetaNotificationStatus) || 'not_configured',
        notificationError: String(d.notificationError || ''),
        notificationAttempts: Number(d.notificationAttempts || 0),
        lastNotificationAt: d.lastNotificationAt ? timestampToIso(d.lastNotificationAt) : null,
        applicantEmailStatus: (d.applicantEmailStatus as BetaApplicantEmailStatus) || 'skipped',
        source: d.source === 'web' ? 'web' : 'worker',
      };
    });

    const stats = computeBetaStats(all);
    const countries = Array.from(new Set(all.map((r) => r.country).filter(Boolean))).sort();
    const search = (params.search || '').trim().toLowerCase();
    const filtered = all.filter((r) => {
      if (params.status && params.status !== 'all' && r.status !== params.status) return false;
      if (
        params.country &&
        params.country !== 'all' &&
        r.country.toLowerCase() !== params.country.toLowerCase()
      ) {
        return false;
      }
      if (search) {
        const hay = `${r.fullName} ${r.email} ${r.deviceManufacturer} ${r.deviceModel}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
      return params.sort === 'oldest' ? -diff : diff;
    });

    const page = Math.max(1, params.page || 1);
    const pageSize = Math.max(1, params.pageSize || 25);
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      totalFiltered: filtered.length,
      stats,
      countries,
      emailConfigured: false,
      backendMode: 'firestore-fallback',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function adminUpdateBetaTester(
  user: User,
  testerId: string,
  updates: { status?: BetaTesterStatus; adminNotes?: string }
): Promise<BetaTesterRecord | null> {
  if (CLOSED_BETA_CONFIG.isConfigured) {
    const res = await fetch(
      `${CLOSED_BETA_CONFIG.apiEndpoint}/api/admin/beta-testers/${encodeURIComponent(testerId)}`,
      {
        method: 'PATCH',
        headers: await getBearerHeader(user),
        body: JSON.stringify(updates),
      }
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      item?: BetaTesterRecord;
    };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Update failed (HTTP ${res.status}).`);
    }
    return data.item || null;
  }

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status !== undefined) {
    payload.status = updates.status;
    if (updates.status === 'invited') {
      payload.invitedAt = serverTimestamp();
    }
  }
  if (updates.adminNotes !== undefined) {
    payload.adminNotes = updates.adminNotes.trim().slice(0, BLUEPRINT_LIMITS.betaAdminNotes.max);
  }
  try {
    await updateDoc(doc(db, COLLECTION_NAME, testerId), payload);
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_NAME}/${testerId}`);
  }
}

export async function adminDeleteBetaTester(user: User, testerId: string): Promise<void> {
  if (CLOSED_BETA_CONFIG.isConfigured) {
    const res = await fetch(
      `${CLOSED_BETA_CONFIG.apiEndpoint}/api/admin/beta-testers/${encodeURIComponent(testerId)}`,
      {
        method: 'DELETE',
        headers: await getBearerHeader(user),
      }
    );
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Delete failed (HTTP ${res.status}).`);
    }
    return;
  }

  try {
    await deleteDoc(doc(db, COLLECTION_NAME, testerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${testerId}`);
  }
}

export async function adminRetryNotification(
  user: User,
  testerId: string
): Promise<{ item: BetaTesterRecord; status: BetaNotificationStatus; error: string }> {
  if (!CLOSED_BETA_CONFIG.isConfigured) {
    throw new Error(
      'Retrying email notifications requires the deployed veyra-beta-api Cloudflare Worker (VITE_BETA_API_ENDPOINT).'
    );
  }
  const res = await fetch(
    `${CLOSED_BETA_CONFIG.apiEndpoint}/api/admin/beta-testers/${encodeURIComponent(testerId)}/retry-notification`,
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
    fallbackRecords: BetaTesterRecord[];
  }
): Promise<string> {
  if (CLOSED_BETA_CONFIG.isConfigured) {
    const res = await fetch(`${CLOSED_BETA_CONFIG.apiEndpoint}/api/admin/beta-testers/export`, {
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
  return buildClientCsv(options.fallbackRecords);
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
