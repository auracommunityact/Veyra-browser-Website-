import type {
  ApplicantEmailStatus,
  BetaApplicationDto,
  Env,
  NotificationStatus,
} from '../types';
import { escapeHtml } from '../utils/crypto';

export interface EmailSendResult {
  status: NotificationStatus;
  error: string;
}

export async function sendAdminRegistrationEmail(
  env: Env,
  application: BetaApplicationDto
): Promise<EmailSendResult> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return {
      status: 'not_configured',
      error: 'Email secrets (RESEND_API_KEY / EMAIL_FROM) are not configured on this Worker.',
    };
  }

  const recipient = (env.ADMIN_NOTIFICATION_EMAIL || env.ADMIN_EMAIL || 'auracommunityact@gmail.com').trim();
  const dashboardUrl = (
    env.ADMIN_DASHBOARD_URL || 'https://veyra.auracommunityact.me/admin/beta-testers/'
  ).trim();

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

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [recipient],
        subject: 'New VEYRA Closed Beta Tester Registration',
        html,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      return {
        status: 'failed',
        error: `Email provider returned HTTP ${res.status}: ${errBody.slice(0, 200)}`,
      };
    }

    return { status: 'sent', error: '' };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message.slice(0, 240) : 'Email delivery failed.',
    };
  }
}

export async function sendApplicantConfirmationEmail(
  env: Env,
  application: BetaApplicationDto
): Promise<ApplicantEmailStatus> {
  if (env.SEND_APPLICANT_CONFIRMATION !== 'true') {
    return 'skipped';
  }
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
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

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [application.email],
        subject: 'Your VEYRA Closed Beta Application Has Been Received',
        html,
      }),
    });
    return res.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}
