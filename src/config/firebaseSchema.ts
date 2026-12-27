/**
 * Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules.
 */
export const ADMIN_EMAIL = 'auracommunityact@gmail.com';

export const BLUEPRINT_PATTERNS = {
  id: /^[a-zA-Z0-9_\-]+$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  gmail: /^[a-zA-Z0-9._%+\-]+@(gmail|googlemail)\.com$/,
  gmailCanonical: /^[a-zA-Z0-9._%+\-]+@gmail\.com$/,
} as const;

export const BLUEPRINT_LIMITS = {
  id: { min: 1, max: 128 },
  testerId: { min: 16, max: 128 },
  email: { min: 3, max: 254 },
  gmail: { min: 10, max: 254 },
  displayName: { min: 1, max: 120 },
  name: { min: 2, max: 100 },
  subject: { min: 4, max: 160 },
  deviceInfo: { min: 0, max: 160, bugMin: 3 },
  message: { min: 15, max: 4000 },
  adminNote: { min: 0, max: 1000 },
  betaFullName: { min: 2, max: 100 },
  betaCountry: { min: 2, max: 80 },
  betaManufacturer: { min: 2, max: 80 },
  betaDeviceModel: { min: 2, max: 100 },
  betaAndroidVersion: { min: 1, max: 40 },
  betaFeedback: { min: 0, max: 2000 },
  betaAdminNotes: { min: 0, max: 2000 },
  betaNotificationError: { min: 0, max: 500 },
} as const;

export const SUBMISSION_TYPES = ['bug', 'feature', 'feedback'] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const SUBMISSION_STATUSES = ['open', 'in_review', 'resolved', 'closed'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const BETA_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'invited',
  'joined',
  'completed',
] as const;
export type BetaTesterStatus = (typeof BETA_STATUSES)[number];

export const BETA_NOTIFICATION_STATUSES = [
  'pending',
  'sent',
  'failed',
  'not_configured',
] as const;
export type BetaNotificationStatus = (typeof BETA_NOTIFICATION_STATUSES)[number];

export const BETA_APPLICANT_EMAIL_STATUSES = [
  'pending',
  'sent',
  'failed',
  'not_configured',
  'skipped',
] as const;
export type BetaApplicantEmailStatus = (typeof BETA_APPLICANT_EMAIL_STATUSES)[number];
