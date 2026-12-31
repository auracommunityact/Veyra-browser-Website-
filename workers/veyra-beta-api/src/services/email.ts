import type {
  AdminEmailStatus,
  ApplicantEmailStatus,
  BetaApplicationDto,
  BetaStatus,
  Env,
  NotificationStatus,
} from '../types';
import { STATUS_LABELS } from '../types';
import { escapeHtml } from '../utils/crypto';

export const RESEND_API_URL = 'https://api.resend.com/emails';
export const DEFAULT_ADMIN_EMAIL = 'auracommunityact@gmail.com';
export const DEFAULT_DASHBOARD_URL = 'https://veyra.auracommunityact.me/admin/beta-testers/';

export type EmailNotificationEvent =
  | 'beta_registration_admin'
  | 'beta_status_change_admin'
  | 'admin_test_email'
  | 'applicant_confirmation'
  | 'custom_admin_email';

export interface EmailSendResult {
  status: NotificationStatus;
  error: string;
  httpStatus: number | null;
  resendMessageId: string | null;
}

export interface EmailConfigDiagnostics {
  configured: boolean;
  hasResendApiKey: boolean;
  hasEmailFrom: boolean;
  emailFromValid: boolean;
  hasAdminNotificationEmail: boolean;
  adminNotificationEmailValid: boolean;
  applicantConfirmationEnabled: boolean;
  missing: string[];
  fromEmail: string | null;
  notificationRecipient: string | null;
}

/**
 * Redacts API keys, Bearer tokens, and email addresses from diagnostic logs
 * and error strings so secrets and personal data are never exposed.
 */
export function redactDiagnosticText(raw: string, options?: { redactEmails?: boolean }): string {
  let cleaned = (raw || '')
    .replace(/re_[A-Za-z0-9_]{6,}/g, '[redacted-key]')
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]+/gi, 'Bearer [redacted]')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (options?.redactEmails) {
    cleaned = cleaned.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]');
  }

  return cleaned.slice(0, 320);
}

export function extractSenderEmailAddress(emailFrom: string | undefined): string {
  const raw = (emailFrom || '').trim();
  if (!raw) return '';
  const angled = raw.match(/<([^<>]+)>/);
  const candidate = (angled ? angled[1] : raw).trim();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(candidate) ? candidate : '';
}

function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(trimmed);
}

export function resolveCustomSenderAddress(
  senderName: string,
  emailFrom: string | undefined
): string {
  const fromEmail = extractSenderEmailAddress(emailFrom);
  if (!fromEmail) return '';
  const safeName = senderName
    .replace(/[\r\n\0-\x1F\x7F<>"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  const displayName = safeName || 'VEYRA';
  return `${displayName} <${fromEmail}>`;
}

/**
 * Resolves the sender header for automated admin/applicant emails.
 * Preserves an existing display name if `EMAIL_FROM` is already formatted as `Name <email>`.
 */
export function resolveNotificationSender(env: Env): string {
  const rawFrom = (env.EMAIL_FROM || '').trim();
  if (!rawFrom) return '';
  if (/<[^<>]+>/.test(rawFrom)) {
    const emailOnly = extractSenderEmailAddress(rawFrom);
    if (!emailOnly) return '';
    const rawName = rawFrom.slice(0, rawFrom.indexOf('<')).trim();
    return resolveCustomSenderAddress(rawName || 'VEYRA', emailOnly);
  }
  return resolveCustomSenderAddress('VEYRA', rawFrom);
}

export function resolveAdminNotificationRecipient(env: Env): string {
  const primary = (env.ADMIN_NOTIFICATION_EMAIL || '').trim();
  if (primary) return primary;
  const fallback = (env.ADMIN_EMAIL || '').trim();
  if (fallback) return fallback;
  return DEFAULT_ADMIN_EMAIL;
}

/**
 * Inspects Worker `env` email bindings and returns strictly non-secret diagnostics.
 * Note: `SEND_APPLICANT_CONFIRMATION` only controls applicant emails and never disables
 * admin notifications.
 */
export function inspectEmailConfig(env: Env): EmailConfigDiagnostics {
  const hasResendApiKey = Boolean((env.RESEND_API_KEY || '').trim());
  const rawFrom = (env.EMAIL_FROM || '').trim();
  const hasEmailFrom = rawFrom.length > 0;
  const fromEmail = extractSenderEmailAddress(rawFrom) || null;
  const emailFromValid = fromEmail !== null;

  const rawRecipient = (env.ADMIN_NOTIFICATION_EMAIL || env.ADMIN_EMAIL || '').trim();
  const hasAdminNotificationEmail = rawRecipient.length > 0;
  const resolvedRecipient = resolveAdminNotificationRecipient(env);
  const adminNotificationEmailValid = isValidEmailAddress(resolvedRecipient);

  const missing: string[] = [];
  if (!hasResendApiKey) missing.push('RESEND_API_KEY');
  if (!hasEmailFrom) missing.push('EMAIL_FROM');
  else if (!emailFromValid) missing.push('EMAIL_FROM (invalid email format)');
  if (!hasAdminNotificationEmail) missing.push('ADMIN_NOTIFICATION_EMAIL');
  else if (!adminNotificationEmailValid) missing.push('ADMIN_NOTIFICATION_EMAIL (invalid email format)');

  return {
    configured: hasResendApiKey && emailFromValid && adminNotificationEmailValid,
    hasResendApiKey,
    hasEmailFrom,
    emailFromValid,
    hasAdminNotificationEmail,
    adminNotificationEmailValid,
    applicantConfirmationEnabled: (env.SEND_APPLICANT_CONFIRMATION || '').trim() === 'true',
    missing,
    fromEmail,
    notificationRecipient: adminNotificationEmailValid ? resolvedRecipient : null,
  };
}

function logEmailDiagnostic(
  level: 'info' | 'warn' | 'error',
  event: EmailNotificationEvent,
  config: EmailConfigDiagnostics,
  details: {
    status: NotificationStatus | ApplicantEmailStatus | AdminEmailStatus;
    httpStatus: number | null;
    resendMessageId?: string | null;
    error?: string;
    referenceCode?: string;
  }
): void {
  const entry = {
    scope: 'veyra-email',
    event,
    status: details.status,
    configPresent: {
      hasResendApiKey: config.hasResendApiKey,
      hasEmailFrom: config.hasEmailFrom,
      emailFromValid: config.emailFromValid,
      hasAdminNotificationEmail: config.hasAdminNotificationEmail,
      adminNotificationEmailValid: config.adminNotificationEmailValid,
    },
    httpStatus: details.httpStatus,
    resendMessageId: details.resendMessageId || null,
    referenceCode: details.referenceCode || null,
    error: details.error ? redactDiagnosticText(details.error, { redactEmails: true }) : null,
    timestamp: new Date().toISOString(),
  };

  if (level === 'error') {
    console.error(JSON.stringify(entry));
  } else if (level === 'warn') {
    console.warn(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }
}

interface ResendPostResult {
  status: 'sent' | 'failed';
  httpStatus: number | null;
  resendMessageId: string | null;
  error: string;
}

async function postResendEmail(
  apiKey: string,
  payload: {
    from: string;
    to: string[];
    subject: string;
    html: string;
    text?: string;
  }
): Promise<ResendPostResult> {
  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const rawText = await res.text().catch(() => '');
    let parsed: { id?: unknown; message?: unknown; name?: unknown } | null = null;
    if (rawText) {
      try {
        const maybeObj = JSON.parse(rawText);
        if (maybeObj && typeof maybeObj === 'object' && !Array.isArray(maybeObj)) {
          parsed = maybeObj as { id?: unknown; message?: unknown; name?: unknown };
        }
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const msg =
        (parsed && typeof parsed.message === 'string' && parsed.message.trim()) ||
        (parsed && typeof parsed.name === 'string' && parsed.name.trim()) ||
        rawText.slice(0, 240);
      const sanitizedDetail = redactDiagnosticText(msg);
      return {
        status: 'failed',
        httpStatus: res.status,
        resendMessageId: null,
        error: sanitizedDetail
          ? `Resend API returned HTTP ${res.status}: ${sanitizedDetail}`
          : `Resend API returned HTTP ${res.status}.`,
      };
    }

    const resendMessageId =
      parsed && typeof parsed.id === 'string' && parsed.id.trim().length > 0
        ? parsed.id.trim().slice(0, 120)
        : null;

    if (!resendMessageId) {
      return {
        status: 'failed',
        httpStatus: res.status,
        resendMessageId: null,
        error: `Resend API returned HTTP ${res.status} without a message ID.`,
      };
    }

    return {
      status: 'sent',
      httpStatus: res.status,
      resendMessageId,
      error: '',
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Network error calling Resend API.';
    return {
      status: 'failed',
      httpStatus: null,
      resendMessageId: null,
      error: redactDiagnosticText(rawMsg) || 'Network error calling Resend API.',
    };
  }
}

export async function sendAdminRegistrationEmail(
  env: Env,
  application: BetaApplicationDto
): Promise<EmailSendResult> {
  const config = inspectEmailConfig(env);
  const apiKey = (env.RESEND_API_KEY || '').trim();
  const sender = resolveNotificationSender(env);
  const recipient = config.notificationRecipient;

  if (!config.configured || !apiKey || !sender || !recipient) {
    const missingLabel = config.missing.join(', ') || 'RESEND_API_KEY, EMAIL_FROM';
    const error = `Email configuration missing or invalid on Worker: ${missingLabel}.`;
    logEmailDiagnostic('warn', 'beta_registration_admin', config, {
      status: 'not_configured',
      httpStatus: null,
      error,
      referenceCode: application.referenceCode,
    });
    return {
      status: 'not_configured',
      error,
      httpStatus: null,
      resendMessageId: null,
    };
  }

  const dashboardUrl = (env.ADMIN_DASHBOARD_URL || DEFAULT_DASHBOARD_URL).trim();

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; max-width: 600px;">
      <h2 style="margin-bottom: 12px;">New VEYRA Closed Beta Tester Registration</h2>
      <p style="color: #4B5563;">A new application has been saved to Cloudflare D1 (<code>veyra-beta-db</code>).</p>
      <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
        <tr><td style="padding: 6px 0; color: #6B7280;">Reference</td><td style="padding: 6px 0;"><strong>${escapeHtml(application.referenceCode)}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Full Name</td><td style="padding: 6px 0;">${escapeHtml(application.fullName)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Gmail</td><td style="padding: 6px 0;">${escapeHtml(application.email)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Country</td><td style="padding: 6px 0;">${escapeHtml(application.country)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Device</td><td style="padding: 6px 0;">${escapeHtml(`${application.deviceManufacturer} ${application.deviceModel}`.trim())}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Android</td><td style="padding: 6px 0;">${escapeHtml(application.androidVersion)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Submitted (UTC)</td><td style="padding: 6px 0;">${escapeHtml(application.createdAt)}</td></tr>
      </table>
      ${
        application.additionalFeedback
          ? `<p style="margin-top: 12px;"><strong>Feedback:</strong><br/>${escapeHtml(application.additionalFeedback).replace(/\n/g, '<br/>')}</p>`
          : ''
      }
      <p style="margin-top: 20px;">
        <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:10px 16px;background:#0077E6;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;">Open Beta Admin Dashboard</a>
      </p>
    </div>
  `.trim();

  const text = [
    'New VEYRA Closed Beta Tester Registration',
    `Reference: ${application.referenceCode}`,
    `Full Name: ${application.fullName}`,
    `Gmail: ${application.email}`,
    `Country: ${application.country}`,
    `Device: ${application.deviceManufacturer} ${application.deviceModel}`.trim(),
    `Android: ${application.androidVersion}`,
    `Submitted (UTC): ${application.createdAt}`,
    `Dashboard: ${dashboardUrl}`,
  ].join('\n');

  const result = await postResendEmail(apiKey, {
    from: sender,
    to: [recipient],
    subject: 'New VEYRA Closed Beta Tester Registration',
    html,
    text,
  });

  logEmailDiagnostic(
    result.status === 'sent' ? 'info' : 'error',
    'beta_registration_admin',
    config,
    {
      status: result.status,
      httpStatus: result.httpStatus,
      resendMessageId: result.resendMessageId,
      error: result.error,
      referenceCode: application.referenceCode,
    }
  );

  return result;
}

export async function sendAdminStatusChangeEmail(
  env: Env,
  params: {
    application: BetaApplicationDto;
    previousStatus: BetaStatus;
    nextStatus: BetaStatus;
    actorEmail: string;
  }
): Promise<EmailSendResult> {
  const config = inspectEmailConfig(env);
  const apiKey = (env.RESEND_API_KEY || '').trim();
  const sender = resolveNotificationSender(env);
  const recipient = config.notificationRecipient;

  if (!config.configured || !apiKey || !sender || !recipient) {
    const missingLabel = config.missing.join(', ') || 'RESEND_API_KEY, EMAIL_FROM';
    const error = `Email configuration missing or invalid on Worker: ${missingLabel}.`;
    logEmailDiagnostic('warn', 'beta_status_change_admin', config, {
      status: 'not_configured',
      httpStatus: null,
      error,
      referenceCode: params.application.referenceCode,
    });
    return {
      status: 'not_configured',
      error,
      httpStatus: null,
      resendMessageId: null,
    };
  }

  const dashboardUrl = (env.ADMIN_DASHBOARD_URL || DEFAULT_DASHBOARD_URL).trim();
  const prevLabel = STATUS_LABELS[params.previousStatus] || params.previousStatus;
  const nextLabel = STATUS_LABELS[params.nextStatus] || params.nextStatus;
  const updatedAt = new Date().toISOString();

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; max-width: 600px;">
      <h2 style="margin-bottom: 12px;">VEYRA Beta Tester Status Updated</h2>
      <p style="color: #4B5563;">An administrator updated a Closed Beta application status.</p>
      <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
        <tr><td style="padding: 6px 0; color: #6B7280;">Reference</td><td style="padding: 6px 0;"><strong>${escapeHtml(params.application.referenceCode)}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Applicant</td><td style="padding: 6px 0;">${escapeHtml(params.application.fullName)} (${escapeHtml(params.application.email)})</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Previous Status</td><td style="padding: 6px 0;">${escapeHtml(prevLabel)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">New Status</td><td style="padding: 6px 0;"><strong>${escapeHtml(nextLabel)}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Updated By</td><td style="padding: 6px 0;">${escapeHtml(params.actorEmail)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Updated (UTC)</td><td style="padding: 6px 0;">${escapeHtml(updatedAt)}</td></tr>
      </table>
      <p style="margin-top: 20px;">
        <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:10px 16px;background:#0077E6;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;">Open Beta Admin Dashboard</a>
      </p>
    </div>
  `.trim();

  const text = [
    'VEYRA Beta Tester Status Updated',
    `Reference: ${params.application.referenceCode}`,
    `Applicant: ${params.application.fullName} (${params.application.email})`,
    `Status: ${prevLabel} -> ${nextLabel}`,
    `Updated By: ${params.actorEmail}`,
    `Updated (UTC): ${updatedAt}`,
    `Dashboard: ${dashboardUrl}`,
  ].join('\n');

  const result = await postResendEmail(apiKey, {
    from: sender,
    to: [recipient],
    subject: `VEYRA Beta Status Updated: ${params.application.referenceCode} (${params.nextStatus})`,
    html,
    text,
  });

  logEmailDiagnostic(
    result.status === 'sent' ? 'info' : 'error',
    'beta_status_change_admin',
    config,
    {
      status: result.status,
      httpStatus: result.httpStatus,
      resendMessageId: result.resendMessageId,
      error: result.error,
      referenceCode: params.application.referenceCode,
    }
  );

  return result;
}

export interface AdminTestEmailResult extends EmailSendResult {
  sender: string;
  recipient: string | null;
  missing: string[];
}

export async function sendAdminTestEmail(
  env: Env,
  params: { actorEmail: string }
): Promise<AdminTestEmailResult> {
  const config = inspectEmailConfig(env);
  const apiKey = (env.RESEND_API_KEY || '').trim();
  const sender = resolveNotificationSender(env);
  const recipient = config.notificationRecipient;

  if (!config.configured || !apiKey || !sender || !recipient) {
    const missingLabel = config.missing.join(', ') || 'RESEND_API_KEY, EMAIL_FROM';
    const error = `Email configuration missing or invalid on Worker: ${missingLabel}.`;
    logEmailDiagnostic('warn', 'admin_test_email', config, {
      status: 'not_configured',
      httpStatus: null,
      error,
    });
    return {
      status: 'not_configured',
      error,
      httpStatus: null,
      resendMessageId: null,
      sender: sender || 'VEYRA <not-configured>',
      recipient,
      missing: config.missing,
    };
  }

  const dashboardUrl = (env.ADMIN_DASHBOARD_URL || DEFAULT_DASHBOARD_URL).trim();
  const sentAt = new Date().toISOString();

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; max-width: 600px;">
      <h2 style="margin-bottom: 12px;">VEYRA Beta Admin Email Test Successful</h2>
      <p style="color: #4B5563;">This test confirms that your Cloudflare Worker can deliver admin notification emails through the Resend API.</p>
      <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
        <tr><td style="padding: 6px 0; color: #6B7280;">Triggered By</td><td style="padding: 6px 0;">${escapeHtml(params.actorEmail)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Sender</td><td style="padding: 6px 0;">${escapeHtml(sender)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Recipient</td><td style="padding: 6px 0;">${escapeHtml(recipient)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Applicant Confirmation</td><td style="padding: 6px 0;">${config.applicantConfirmationEnabled ? 'Enabled' : 'Disabled (admin alerts unaffected)'}</td></tr>
        <tr><td style="padding: 6px 0; color: #6B7280;">Timestamp (UTC)</td><td style="padding: 6px 0;">${escapeHtml(sentAt)}</td></tr>
      </table>
      <p style="margin-top: 20px;">
        <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:10px 16px;background:#0077E6;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;">Open Beta Admin Dashboard</a>
      </p>
    </div>
  `.trim();

  const text = [
    'VEYRA Beta Admin Email Test Successful',
    `Triggered By: ${params.actorEmail}`,
    `Sender: ${sender}`,
    `Recipient: ${recipient}`,
    `Applicant Confirmation: ${config.applicantConfirmationEnabled ? 'Enabled' : 'Disabled (admin alerts unaffected)'}`,
    `Timestamp (UTC): ${sentAt}`,
    `Dashboard: ${dashboardUrl}`,
  ].join('\n');

  const result = await postResendEmail(apiKey, {
    from: sender,
    to: [recipient],
    subject: '[TEST] VEYRA Beta Admin Email Notification Check',
    html,
    text,
  });

  logEmailDiagnostic(
    result.status === 'sent' ? 'info' : 'error',
    'admin_test_email',
    config,
    {
      status: result.status,
      httpStatus: result.httpStatus,
      resendMessageId: result.resendMessageId,
      error: result.error,
    }
  );

  return {
    ...result,
    sender,
    recipient,
    missing: [],
  };
}

export async function sendApplicantConfirmationEmail(
  env: Env,
  application: BetaApplicationDto
): Promise<ApplicantEmailStatus> {
  const config = inspectEmailConfig(env);
  if (!config.applicantConfirmationEnabled) {
    return 'skipped';
  }
  const apiKey = (env.RESEND_API_KEY || '').trim();
  const sender = resolveNotificationSender(env);
  if (!apiKey || !sender) {
    logEmailDiagnostic('warn', 'applicant_confirmation', config, {
      status: 'not_configured',
      httpStatus: null,
      error: 'Applicant confirmation skipped because RESEND_API_KEY or EMAIL_FROM is missing.',
      referenceCode: application.referenceCode,
    });
    return 'not_configured';
  }

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; max-width: 600px;">
      <h2>Your VEYRA Closed Beta Application Has Been Received</h2>
      <p>Hi ${escapeHtml(application.fullName)},</p>
      <p>Thank you for applying to the VEYRA Browser Closed Beta program. Your reference code is <strong>${escapeHtml(application.referenceCode)}</strong>.</p>
      <p>Please note that submitting an application does not automatically grant Google Play testing access. Our team reviews applications manually and will contact selected testers with Google Play invitation instructions.</p>
    </div>
  `.trim();

  const result = await postResendEmail(apiKey, {
    from: sender,
    to: [application.email],
    subject: 'Your VEYRA Closed Beta Application Has Been Received',
    html,
  });

  logEmailDiagnostic(
    result.status === 'sent' ? 'info' : 'error',
    'applicant_confirmation',
    config,
    {
      status: result.status,
      httpStatus: result.httpStatus,
      resendMessageId: result.resendMessageId,
      error: result.error,
      referenceCode: application.referenceCode,
    }
  );

  return result.status;
}

export interface CustomAdminEmailResult {
  status: AdminEmailStatus;
  sender: string;
  resendMessageId: string | null;
  error: string;
  httpStatus: number | null;
}

export async function sendCustomAdminEmail(
  env: Env,
  params: {
    to: string;
    subject: string;
    senderName: string;
    html: string;
    text?: string;
  }
): Promise<CustomAdminEmailResult> {
  const config = inspectEmailConfig(env);
  const apiKey = (env.RESEND_API_KEY || '').trim();
  const rawFrom = (env.EMAIL_FROM || '').trim();
  const sender = resolveCustomSenderAddress(params.senderName, rawFrom);

  if (!apiKey || !rawFrom || !sender) {
    const error = `Email configuration missing or invalid on Worker: ${
      config.missing.filter((m) => !m.startsWith('ADMIN_NOTIFICATION_EMAIL')).join(', ') ||
      'RESEND_API_KEY, EMAIL_FROM'
    }.`;
    logEmailDiagnostic('warn', 'custom_admin_email', config, {
      status: 'not_configured',
      httpStatus: null,
      error,
    });
    return {
      status: 'not_configured',
      sender: `${(params.senderName || 'VEYRA').trim().slice(0, 80)} <not-configured>`,
      resendMessageId: null,
      error,
      httpStatus: null,
    };
  }

  const payload: {
    from: string;
    to: string[];
    subject: string;
    html: string;
    text?: string;
  } = {
    from: sender,
    to: [params.to],
    subject: params.subject,
    html: params.html,
  };

  if (params.text && params.text.trim().length > 0) {
    payload.text = params.text;
  }

  const result = await postResendEmail(apiKey, payload);

  logEmailDiagnostic(
    result.status === 'sent' ? 'info' : 'error',
    'custom_admin_email',
    config,
    {
      status: result.status,
      httpStatus: result.httpStatus,
      resendMessageId: result.resendMessageId,
      error: result.error,
    }
  );

  return {
    status: result.status,
    sender,
    resendMessageId: result.resendMessageId,
    error: result.error,
    httpStatus: result.httpStatus,
  };
}
