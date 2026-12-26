/**
 * Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules.
 */
export const ADMIN_EMAIL = 'auracommunityact@gmail.com';

export const BLUEPRINT_PATTERNS = {
  id: /^[a-zA-Z0-9_\-]+$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export const BLUEPRINT_LIMITS = {
  id: { min: 1, max: 128 },
  email: { min: 3, max: 254 },
  displayName: { min: 1, max: 120 },
  name: { min: 2, max: 100 },
  subject: { min: 4, max: 160 },
  deviceInfo: { min: 0, max: 160, bugMin: 3 },
  message: { min: 15, max: 4000 },
  adminNote: { min: 0, max: 1000 },
} as const;

export const SUBMISSION_TYPES = ['bug', 'feature', 'feedback'] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const SUBMISSION_STATUSES = ['open', 'in_review', 'resolved', 'closed'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];
