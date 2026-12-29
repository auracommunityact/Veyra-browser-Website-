export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[]; success: boolean }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  BETA_DB: D1Database;
  ALLOWED_ORIGINS?: string;
  ADMIN_EMAIL?: string;
  ADMIN_NOTIFICATION_EMAIL?: string;
  ADMIN_DASHBOARD_URL?: string;
  FIREBASE_PROJECT_ID?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  SEND_APPLICANT_CONFIRMATION?: string;
  RATE_LIMIT_PER_HOUR?: string;
  RATE_LIMIT_PER_DAY?: string;
  STATUS_RATE_LIMIT_PER_HOUR?: string;
  ADMIN_EMAIL_LIMIT_PER_HOUR?: string;
  ADMIN_EMAIL_LIMIT_PER_DAY?: string;
  ADMIN_SESSION_TTL_HOURS?: string;
  // Secrets (configured exclusively via `wrangler secret put`)
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  RATE_LIMIT_SALT?: string;
}

export const BETA_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'invited',
  'joined',
  'completed',
] as const;

export type BetaStatus = (typeof BETA_STATUSES)[number];
export type NotificationStatus = 'pending' | 'sent' | 'failed' | 'not_configured';
export type ApplicantEmailStatus = 'pending' | 'sent' | 'failed' | 'not_configured' | 'skipped';
export type AdminEmailStatus = 'sent' | 'failed' | 'not_configured';

export const STATUS_LABELS: Record<BetaStatus, string> = {
  pending: 'Pending Review',
  approved: 'Approved (Pending Google Play Console Addition)',
  rejected: 'Not Selected',
  invited: 'Invited (Added to Google Play Console)',
  joined: 'Joined Testing',
  completed: 'Completed Testing',
};

export interface BetaApplicationRow {
  id: string;
  reference_code: string;
  status_token_hash: string;
  full_name: string;
  email: string;
  email_canonical: string;
  country: string;
  device_manufacturer: string;
  device_model: string;
  android_version: string;
  testing_agreement: number;
  additional_feedback: string;
  status: BetaStatus;
  admin_notes: string;
  invited_at: string | null;
  notification_status: NotificationStatus;
  notification_error: string;
  notification_attempts: number;
  last_notification_at: string | null;
  applicant_email_status: ApplicantEmailStatus;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface BetaApplicationDto {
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
  status: BetaStatus;
  createdAt: string;
  updatedAt: string;
  adminNotes: string;
  invitedAt: string | null;
  notificationStatus: NotificationStatus;
  notificationError: string;
  notificationAttempts: number;
  lastNotificationAt: string | null;
  applicantEmailStatus: ApplicantEmailStatus;
  source: string;
}

export interface BetaAuditLogRow {
  id: string;
  actor_email: string;
  actor_provider: string;
  action: string;
  target_application_id: string | null;
  previous_status: string | null;
  next_status: string | null;
  summary: string;
  metadata_json: string;
  created_at: string;
}

export interface BetaAuditLogDto {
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

export interface VerifiedIdentity {
  email: string;
  emailCanonical: string;
  emailVerified: boolean;
  subjectId: string;
  provider: 'firebase' | 'google-oauth';
  sessionId?: string;
}

export function mapApplicationRow(row: BetaApplicationRow): BetaApplicationDto {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    fullName: row.full_name,
    email: row.email,
    emailCanonical: row.email_canonical,
    country: row.country,
    deviceManufacturer: row.device_manufacturer,
    deviceModel: row.device_model,
    androidVersion: row.android_version,
    testingAgreement: row.testing_agreement === 1,
    additionalFeedback: row.additional_feedback,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    adminNotes: row.admin_notes,
    invitedAt: row.invited_at,
    notificationStatus: row.notification_status,
    notificationError: row.notification_error,
    notificationAttempts: row.notification_attempts,
    lastNotificationAt: row.last_notification_at,
    applicantEmailStatus: row.applicant_email_status,
    source: row.source,
  };
}

export function mapAuditLogRow(row: BetaAuditLogRow): BetaAuditLogDto {
  let metadata: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(row.metadata_json);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      metadata = parsed as Record<string, unknown>;
    }
  } catch {
    metadata = {};
  }
  return {
    id: row.id,
    actorEmail: row.actor_email,
    actorProvider: row.actor_provider,
    action: row.action,
    targetApplicationId: row.target_application_id,
    previousStatus: row.previous_status,
    nextStatus: row.next_status,
    summary: row.summary,
    metadata,
    createdAt: row.created_at,
  };
}

export interface AdminEmailLogRow {
  id: string;
  recipient_email: string;
  sender: string;
  subject: string;
  is_test: number;
  status: AdminEmailStatus;
  resend_message_id: string | null;
  error_message: string;
  actor_email: string;
  actor_provider: string;
  created_at: string;
}

export interface AdminEmailLogDto {
  id: string;
  recipientEmail: string;
  sender: string;
  subject: string;
  isTest: boolean;
  status: AdminEmailStatus;
  resendMessageId: string | null;
  errorMessage: string;
  actorEmail: string;
  actorProvider: string;
  createdAt: string;
}

export function mapAdminEmailLogRow(row: AdminEmailLogRow): AdminEmailLogDto {
  return {
    id: row.id,
    recipientEmail: row.recipient_email,
    sender: row.sender,
    subject: row.subject,
    isTest: row.is_test === 1,
    status: row.status,
    resendMessageId: row.resend_message_id,
    errorMessage: row.error_message,
    actorEmail: row.actor_email,
    actorProvider: row.actor_provider,
    createdAt: row.created_at,
  };
}

