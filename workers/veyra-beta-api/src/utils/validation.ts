import { normalizeApprovedCountry } from '../config/approvedCountries';
import { BETA_STATUSES, type BetaStatus } from '../types';
import { canonicalizeGmail } from './crypto';

const GMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@(gmail|googlemail)\.com$/;
const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export interface SanitizedRegistration {
  fullName: string;
  email: string;
  emailCanonical: string;
  country: string;
  deviceManufacturer: string;
  deviceModel: string;
  androidVersion: string;
  testingAgreement: boolean;
  additionalFeedback: string;
  website: string;
}

export function sanitizeSingleLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS_REGEX, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function sanitizeMultiline(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS_REGEX, '').replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

export function isValidGmail(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  if (normalized.length < 10 || normalized.length > 254) return false;
  if (!GMAIL_REGEX.test(normalized)) return false;
  const local = normalized.slice(0, normalized.indexOf('@'));
  if (!local || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return false;
  }
  return true;
}

export function isValidBetaStatus(value: unknown): value is BetaStatus {
  return typeof value === 'string' && (BETA_STATUSES as readonly string[]).includes(value);
}

export function validateRegistrationPayload(body: unknown): {
  data?: SanitizedRegistration;
  fieldErrors?: Record<string, string>;
} {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { fieldErrors: { _form: 'Invalid JSON request body.' } };
  }

  const record = body as Record<string, unknown>;
  const fullName = sanitizeSingleLine(record.fullName, 100);
  const email = sanitizeSingleLine(record.email, 254).toLowerCase();
  const rawCountry = sanitizeSingleLine(record.country, 80);
  const canonicalCountry = normalizeApprovedCountry(record.country);
  const deviceManufacturer = sanitizeSingleLine(record.deviceManufacturer, 80);
  const deviceModel = sanitizeSingleLine(record.deviceModel, 100);
  const androidVersion = sanitizeSingleLine(record.androidVersion, 40);
  const additionalFeedback = sanitizeMultiline(record.additionalFeedback, 2000);
  const testingAgreement = record.testingAgreement === true;
  const website = typeof record.website === 'string' ? record.website.trim().slice(0, 200) : '';

  const fieldErrors: Record<string, string> = {};

  if (fullName.length < 2) {
    fieldErrors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidGmail(email)) {
    fieldErrors.email = 'Please enter a valid Google Account Gmail address (@gmail.com).';
  }
  if (rawCountry.length === 0) {
    fieldErrors.country = 'Please select your country.';
  } else if (!canonicalCountry) {
    fieldErrors.country = 'Please select a valid country or territory from the approved list.';
  }
  if (deviceManufacturer.length < 2) {
    fieldErrors.deviceManufacturer = 'Please select your Android device manufacturer.';
  }
  if (deviceModel.length < 2) {
    fieldErrors.deviceModel = 'Please enter your Android device model.';
  }
  if (androidVersion.length < 1) {
    fieldErrors.androidVersion = 'Please select your Android version.';
  }
  if (!testingAgreement) {
    fieldErrors.testingAgreement =
      'You must agree to participate in VEYRA Browser Closed Beta testing and provide feedback.';
  }

  if (Object.keys(fieldErrors).length > 0 || !canonicalCountry) {
    return { fieldErrors };
  }

  return {
    data: {
      fullName,
      email,
      emailCanonical: canonicalizeGmail(email),
      country: canonicalCountry,
      deviceManufacturer,
      deviceModel,
      androidVersion,
      testingAgreement,
      additionalFeedback,
      website,
    },
  };
}

export function isValidApplicationId(id: string): boolean {
  return /^[a-f0-9]{16,64}$/.test(id) || /^[a-zA-Z0-9_-]{12,128}$/.test(id);
}
