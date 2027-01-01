import {
  mapAdminEmailLogRow,
  type AdminEmailLogDto,
  type AdminEmailLogRow,
  type AdminEmailStatus,
  type Env,
} from '../types';
import { randomHex } from '../utils/crypto';
import { authenticateAdminRequest } from '../middleware/auth';
import { jsonResponse } from '../middleware/cors';
import { writeAuditLog } from '../services/audit';
import { inspectEmailConfig, sendCustomAdminEmail } from '../services/email';
import { checkAdminEmailRateLimit } from '../services/rateLimit';

const MAX_RAW_BODY_BYTES = 204_800; // 200 KB
const MAX_HTML_CHARS = 102_400; // 100 KB
const MAX_TEXT_CHARS = 51_200; // 50 KB
const MAX_SUBJECT_CHARS = 200;
const MAX_SENDER_NAME_CHARS = 80;

const SINGLE_EMAIL_REGEX =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

function stripSingleLineControls(value: string): string {
  return value.replace(/[\r\n\0-\x1F\x7F]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function validateRecipientEmail(raw: unknown): { valid: true; email: string } | { valid: false; error: string } {
  if (typeof raw !== 'string') {
    return { valid: false, error: 'Recipient email must be a single email address string.' };
  }
  if (/[,;\r\n<>]/.test(raw)) {
    return {
      valid: false,
      error: 'Only one recipient email address is allowed per message (no lists or separators).',
    };
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized.length < 5 || normalized.length > 254 || !SINGLE_EMAIL_REGEX.test(normalized)) {
    return { valid: false, error: 'Enter a valid single recipient email address.' };
  }
  return { valid: true, email: normalized };
}

function validateSenderName(raw: unknown): { valid: true; senderName: string } | { valid: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, senderName: 'VEYRA' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, error: 'Sender name must be text.' };
  }
  const cleaned = raw
    .replace(/[\r\n\0-\x1F\x7F<>"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) {
    return { valid: true, senderName: 'VEYRA' };
  }
  if (cleaned.length > MAX_SENDER_NAME_CHARS) {
    return {
      valid: false,
      error: `Sender name must be ${MAX_SENDER_NAME_CHARS} characters or fewer.`,
    };
  }
  return { valid: true, senderName: cleaned };
}

function isMissingTableError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /no such table/i.test(err.message);
}

async function persistEmailLog(
  env: Env,
  params: {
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
): Promise<{ persisted: boolean; migrationRequired: boolean }> {
  try {
    await env.BETA_DB.prepare(
      `INSERT INTO admin_email_logs (
         id, recipient_email, sender, subject, is_test, status,
         resend_message_id, error_message, actor_email, actor_provider, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        params.id,
        params.recipientEmail.slice(0, 254),
        params.sender.slice(0, 200),
        params.subject.slice(0, 220),
        params.isTest ? 1 : 0,
        params.status,
        params.resendMessageId ? params.resendMessageId.slice(0, 120) : null,
        params.errorMessage.slice(0, 500),
        params.actorEmail.slice(0, 254),
        params.actorProvider.slice(0, 40),
        params.createdAt
      )
      .run();
    return { persisted: true, migrationRequired: false };
  } catch (err) {
    return { persisted: false, migrationRequired: isMissingTableError(err) };
  }
}

export async function handleAdminEmailRoutes(
  request: Request,
  env: Env,
  url: URL,
  corsOrigin: string | null
): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (origin && !corsOrigin) {
    return jsonResponse(
      { ok: false, code: 'ORIGIN_NOT_ALLOWED', error: 'Origin is not permitted.' },
      403,
      null
    );
  }

  const pathname = url.pathname;

  if (pathname === '/v1/admin/email/history') {
    if (request.method !== 'GET') {
      return jsonResponse(
        {
          ok: false,
          code: 'METHOD_NOT_ALLOWED',
          error: 'Method not allowed. Use GET for /v1/admin/email/history.',
        },
        405,
        corsOrigin,
        { Allow: 'GET, OPTIONS' }
      );
    }

    const auth = await authenticateAdminRequest(request, env);
    if (!auth.identity) {
      return jsonResponse(
        { ok: false, code: auth.code || 'UNAUTHORIZED', error: auth.error || 'Unauthorized.' },
        auth.status || 401,
        corsOrigin
      );
    }

    const rawLimit = Number(url.searchParams.get('limit') || '50');
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(100, Math.floor(rawLimit)))
      : 50;

    const emailConfig = inspectEmailConfig(env);
    const emailConfigured = emailConfig.hasResendApiKey && emailConfig.emailFromValid;
    const configuredFromEmail = emailConfig.fromEmail;

    try {
      const res = await env.BETA_DB.prepare(
        `SELECT id, recipient_email, sender, subject, is_test, status,
                resend_message_id, error_message, actor_email, actor_provider, created_at
         FROM admin_email_logs
         ORDER BY created_at DESC
         LIMIT ?`
      )
        .bind(limit)
        .all<AdminEmailLogRow>();

      const items = (res.results || []).map(mapAdminEmailLogRow);
      return jsonResponse(
        {
          ok: true,
          items,
          emailConfigured,
          configuredFromEmail,
          migrationRequired: false,
        },
        200,
        corsOrigin
      );
    } catch (err) {
      if (isMissingTableError(err)) {
        return jsonResponse(
          {
            ok: true,
            items: [],
            emailConfigured,
            configuredFromEmail,
            migrationRequired: true,
          },
          200,
          corsOrigin
        );
      }
      return jsonResponse(
        {
          ok: false,
          code: 'DATABASE_ERROR',
          error: 'Unable to load email sending history right now.',
        },
        500,
        corsOrigin
      );
    }
  }

  if (pathname === '/v1/admin/email/send') {
    if (request.method !== 'POST') {
      return jsonResponse(
        {
          ok: false,
          code: 'METHOD_NOT_ALLOWED',
          error: 'Method not allowed. Use POST for /v1/admin/email/send.',
        },
        405,
        corsOrigin,
        { Allow: 'POST, OPTIONS' }
      );
    }

    const auth = await authenticateAdminRequest(request, env);
    if (!auth.identity) {
      return jsonResponse(
        { ok: false, code: auth.code || 'UNAUTHORIZED', error: auth.error || 'Unauthorized.' },
        auth.status || 401,
        corsOrigin
      );
    }
    const actor = auth.identity;

    // Guard against oversized request bodies before parsing JSON
    const contentLengthHeader = request.headers.get('Content-Length');
    if (contentLengthHeader) {
      const parsedLen = Number(contentLengthHeader);
      if (Number.isFinite(parsedLen) && parsedLen > MAX_RAW_BODY_BYTES) {
        return jsonResponse(
          {
            ok: false,
            code: 'PAYLOAD_TOO_LARGE',
            error: 'Email payload exceeds the 200 KB maximum size.',
          },
          413,
          corsOrigin
        );
      }
    }

    let rawBody = '';
    try {
      rawBody = await request.text();
    } catch {
      return jsonResponse(
        { ok: false, code: 'INVALID_BODY', error: 'Unable to read request body.' },
        400,
        corsOrigin
      );
    }

    if (new TextEncoder().encode(rawBody).byteLength > MAX_RAW_BODY_BYTES) {
      return jsonResponse(
        {
          ok: false,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Email payload exceeds the 200 KB maximum size.',
        },
        413,
        corsOrigin
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return jsonResponse(
          { ok: false, code: 'INVALID_JSON', error: 'Request body must be a JSON object.' },
          400,
          corsOrigin
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return jsonResponse(
        { ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON.' },
        400,
        corsOrigin
      );
    }

    const isTest = body.isTest === true;
    const fieldErrors: Record<string, string> = {};

    // Recipient validation (single recipient strictly enforced; test mode defaults to signed-in Super Admin)
    const recipientSource =
      isTest && (body.to === undefined || body.to === null || (typeof body.to === 'string' && !body.to.trim()))
        ? actor.email
        : body.to;
    const recipientCheck = validateRecipientEmail(recipientSource);
    if (!recipientCheck.valid) {
      fieldErrors.to = recipientCheck.error;
    }

    // Subject validation
    let subject = '';
    if (typeof body.subject !== 'string') {
      fieldErrors.subject = 'Email subject is required.';
    } else {
      const rawSubject = stripSingleLineControls(body.subject);
      if (rawSubject.length < 2) {
        fieldErrors.subject = 'Email subject must be at least 2 characters.';
      } else if (rawSubject.length > MAX_SUBJECT_CHARS) {
        fieldErrors.subject = `Email subject must be ${MAX_SUBJECT_CHARS} characters or fewer.`;
      } else {
        subject =
          isTest && !/^\[TEST\]\s+/i.test(rawSubject)
            ? `[TEST] ${rawSubject}`
            : rawSubject;
      }
    }

    // Sender name validation
    const senderCheck = validateSenderName(body.senderName);
    if (!senderCheck.valid) {
      fieldErrors.senderName = senderCheck.error;
    }

    // HTML body validation
    let html = '';
    if (typeof body.html !== 'string' || body.html.trim().length === 0) {
      fieldErrors.html = 'HTML email content is required.';
    } else if (body.html.length > MAX_HTML_CHARS) {
      fieldErrors.html = 'HTML email content must be 100 KB (102,400 characters) or fewer.';
    } else {
      html = body.html;
    }

    // Optional plain text fallback validation
    let text = '';
    if (body.text !== undefined && body.text !== null) {
      if (typeof body.text !== 'string') {
        fieldErrors.text = 'Plain text fallback must be text.';
      } else if (body.text.length > MAX_TEXT_CHARS) {
        fieldErrors.text = 'Plain text fallback must be 50 KB (51,200 characters) or fewer.';
      } else {
        text = body.text.replace(/\0/g, '').trim();
      }
    }

    if (Object.keys(fieldErrors).length > 0 || !recipientCheck.valid || !senderCheck.valid) {
      return jsonResponse(
        {
          ok: false,
          code: 'VALIDATION_ERROR',
          error: 'Please review the highlighted email fields and try again.',
          fieldErrors,
        },
        400,
        corsOrigin
      );
    }

    const allowDuplicate = body.allowDuplicate === true;
    const senderPreview = `${senderCheck.senderName} <${(env.EMAIL_FROM || '').trim().toLowerCase()}>`;

    // Accidental duplicate-send guard (non-test only; skips gracefully if migration pending)
    if (!isTest && !allowDuplicate) {
      try {
        const cutoffIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
        const recent = await env.BETA_DB.prepare(
          `SELECT id, recipient_email, sender, subject, is_test, status,
                  resend_message_id, error_message, actor_email, actor_provider, created_at
           FROM admin_email_logs
           WHERE recipient_email = ?
             AND subject = ?
             AND status = 'sent'
             AND is_test = 0
             AND created_at >= ?
           ORDER BY created_at DESC
           LIMIT 1`
        )
          .bind(recipientCheck.email, subject, cutoffIso)
          .first<AdminEmailLogRow>();

        if (recent) {
          return jsonResponse(
            {
              ok: true,
              skipped: true,
              duplicatePrevented: true,
              status: 'sent',
              sender: recent.sender || senderPreview,
              resendMessageId: recent.resend_message_id,
              item: mapAdminEmailLogRow(recent),
              historyPersisted: true,
              migrationRequired: false,
            },
            200,
            corsOrigin
          );
        }
      } catch {
        // Table not migrated yet or transient read error — continue safely
      }
    }

    // Rate limit per authenticated administrator
    const rate = await checkAdminEmailRateLimit(actor.email, env);
    if (!rate.allowed) {
      return jsonResponse(
        {
          ok: false,
          code: 'RATE_LIMITED',
          error: 'Email sending rate limit reached. Please wait before sending more emails.',
        },
        429,
        corsOrigin,
        rate.retryAfterSeconds ? { 'Retry-After': String(rate.retryAfterSeconds) } : undefined
      );
    }

    const sendResult = await sendCustomAdminEmail(env, {
      to: recipientCheck.email,
      subject,
      senderName: senderCheck.senderName,
      html,
      text: text || undefined,
    });

    const logId = `eml_${randomHex(12)}`;
    const createdAt = new Date().toISOString();

    const logWrite = await persistEmailLog(env, {
      id: logId,
      recipientEmail: recipientCheck.email,
      sender: sendResult.sender,
      subject,
      isTest,
      status: sendResult.status,
      resendMessageId: sendResult.resendMessageId,
      errorMessage: sendResult.error,
      actorEmail: actor.email,
      actorProvider: actor.provider,
      createdAt,
    });

    // Safe audit entry (metadata only — never stores HTML body or secrets)
    try {
      await writeAuditLog(env, {
        actor,
        action: sendResult.status === 'sent' ? 'admin_email_sent' : 'admin_email_failed',
        summary: `${isTest ? 'Test email' : 'Custom email'} to ${recipientCheck.email} (${sendResult.status}): ${subject.slice(0, 120)}`,
        metadata: {
          recipient: recipientCheck.email,
          sender: sendResult.sender,
          subject: subject.slice(0, 120),
          isTest,
          status: sendResult.status,
          resendMessageId: sendResult.resendMessageId,
        },
      });
    } catch {
      // Do not fail response if audit write encounters a transient issue
    }

    const item: AdminEmailLogDto = {
      id: logId,
      recipientEmail: recipientCheck.email,
      sender: sendResult.sender,
      subject,
      isTest,
      status: sendResult.status,
      resendMessageId: sendResult.resendMessageId,
      errorMessage: sendResult.error,
      actorEmail: actor.email,
      actorProvider: actor.provider,
      createdAt,
    };

    if (sendResult.status === 'not_configured') {
      return jsonResponse(
        {
          ok: false,
          code: 'EMAIL_NOT_CONFIGURED',
          status: 'not_configured',
          error: sendResult.error,
          sender: sendResult.sender,
          resendMessageId: null,
          item,
          historyPersisted: logWrite.persisted,
          migrationRequired: logWrite.migrationRequired,
        },
        503,
        corsOrigin
      );
    }

    if (sendResult.status === 'failed') {
      return jsonResponse(
        {
          ok: false,
          code: 'EMAIL_SEND_FAILED',
          status: 'failed',
          error: sendResult.error || 'Email delivery failed.',
          sender: sendResult.sender,
          resendMessageId: null,
          item,
          historyPersisted: logWrite.persisted,
          migrationRequired: logWrite.migrationRequired,
        },
        502,
        corsOrigin
      );
    }

    return jsonResponse(
      {
        ok: true,
        status: 'sent',
        sender: sendResult.sender,
        resendMessageId: sendResult.resendMessageId,
        item,
        historyPersisted: logWrite.persisted,
        migrationRequired: logWrite.migrationRequired,
      },
      200,
      corsOrigin
    );
  }

  return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Endpoint not found.' }, 404, corsOrigin);
}
