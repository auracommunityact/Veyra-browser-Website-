import {
  mapApplicationRow,
  mapAuditLogRow,
  type BetaApplicationRow,
  type BetaAuditLogRow,
  type BetaStats,
  type Env,
  type VerifiedIdentity,
} from '../types';
import { escapeCsvCell, randomHex, sha256Hex } from '../utils/crypto';
import { isValidApplicationId, isValidBetaStatus, sanitizeMultiline } from '../utils/validation';
import {
  authenticateAdminRequest,
  extractBearerToken,
  isAuthorizedAdminEmail,
  verifyGoogleOrFirebaseIdToken,
} from '../middleware/auth';
import { csvResponse, jsonResponse } from '../middleware/cors';
import { writeAuditLog } from '../services/audit';
import {
  inspectEmailConfig,
  redactDiagnosticText,
  sendAdminRegistrationEmail,
  sendAdminStatusChangeEmail,
  sendAdminTestEmail,
} from '../services/email';
import { checkAdminEmailRateLimit } from '../services/rateLimit';

type EmailHealthStatus =
  | 'configured_working'
  | 'configuration_missing'
  | 'delivery_failed'
  | 'not_yet_tested';

async function buildEmailHealthReport(env: Env): Promise<{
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
}> {
  const config = inspectEmailConfig(env);

  let lastAttemptAt: string | null = null;
  let lastAttemptStatus: 'sent' | 'failed' | 'not_configured' | null = null;
  let lastAttemptSource: string | null = null;
  let lastError: string | null = null;
  let failedNotificationCount = 0;

  try {
    const failedRow = await env.BETA_DB.prepare(
      `SELECT COUNT(*) AS cnt FROM beta_applications WHERE notification_status = 'failed'`
    ).first<{ cnt: number }>();
    failedNotificationCount = Number(failedRow?.cnt || 0);

    const lastAppRow = await env.BETA_DB.prepare(
      `SELECT notification_status, notification_error, last_notification_at
       FROM beta_applications
       WHERE last_notification_at IS NOT NULL AND notification_status IN ('sent', 'failed')
       ORDER BY last_notification_at DESC
       LIMIT 1`
    ).first<{
      notification_status: 'sent' | 'failed';
      notification_error: string;
      last_notification_at: string;
    }>();

    if (lastAppRow && lastAppRow.last_notification_at) {
      lastAttemptAt = lastAppRow.last_notification_at;
      lastAttemptStatus = lastAppRow.notification_status;
      lastAttemptSource = 'registration_notification';
      lastError =
        lastAppRow.notification_status === 'failed' && lastAppRow.notification_error
          ? redactDiagnosticText(lastAppRow.notification_error, { redactEmails: true })
          : null;
    }

    const lastAuditRow = await env.BETA_DB.prepare(
      `SELECT action, metadata_json, created_at
       FROM beta_audit_logs
       WHERE action IN (
         'admin_test_email_sent',
         'admin_test_email_failed',
         'status_notification_sent',
         'status_notification_failed',
         'notification_retried'
       )
       ORDER BY created_at DESC
       LIMIT 1`
    ).first<{ action: string; metadata_json: string; created_at: string }>();

    if (lastAuditRow && (!lastAttemptAt || lastAuditRow.created_at >= lastAttemptAt)) {
      let parsedMeta: Record<string, unknown> = {};
      try {
        const raw = JSON.parse(lastAuditRow.metadata_json || '{}');
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          parsedMeta = raw as Record<string, unknown>;
        }
      } catch {
        parsedMeta = {};
      }

      const metaStatus =
        typeof parsedMeta.notificationStatus === 'string'
          ? parsedMeta.notificationStatus
          : lastAuditRow.action.endsWith('_sent')
            ? 'sent'
            : lastAuditRow.action.endsWith('_failed')
              ? 'failed'
              : null;

      if (metaStatus === 'sent' || metaStatus === 'failed') {
        lastAttemptAt = lastAuditRow.created_at;
        lastAttemptStatus = metaStatus;
        lastAttemptSource = lastAuditRow.action;
        lastError =
          metaStatus === 'failed' && typeof parsedMeta.error === 'string' && parsedMeta.error.trim()
            ? redactDiagnosticText(parsedMeta.error, { redactEmails: true })
            : null;
      }
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        scope: 'veyra-email',
        event: 'email_health_query_error',
        error: redactDiagnosticText(err instanceof Error ? err.message : 'D1 query failed'),
        timestamp: new Date().toISOString(),
      })
    );
  }

  let healthStatus: EmailHealthStatus;
  if (!config.configured) {
    healthStatus = 'configuration_missing';
  } else if (lastAttemptStatus === 'failed') {
    healthStatus = 'delivery_failed';
  } else if (lastAttemptStatus === 'sent') {
    healthStatus = 'configured_working';
  } else {
    healthStatus = 'not_yet_tested';
  }

  return {
    healthStatus,
    emailConfigured: config.configured,
    hasResendApiKey: config.hasResendApiKey,
    hasEmailFrom: config.hasEmailFrom,
    emailFromValid: config.emailFromValid,
    hasAdminNotificationEmail: config.hasAdminNotificationEmail,
    adminNotificationEmailValid: config.adminNotificationEmailValid,
    applicantConfirmationEnabled: config.applicantConfirmationEnabled,
    missing: config.missing,
    fromEmail: config.fromEmail,
    notificationRecipient: config.notificationRecipient,
    lastAttemptAt,
    lastAttemptStatus,
    lastAttemptSource,
    lastError,
    failedNotificationCount,
  };
}

async function computeStats(env: Env): Promise<BetaStats> {
  const rows = await env.BETA_DB.prepare(
    `SELECT status, COUNT(*) AS cnt FROM beta_applications GROUP BY status`
  ).all<{ status: string; cnt: number }>();

  const failedRow = await env.BETA_DB.prepare(
    `SELECT COUNT(*) AS cnt FROM beta_applications WHERE notification_status = 'failed'`
  ).first<{ cnt: number }>();

  const stats: BetaStats = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    invited: 0,
    joined: 0,
    completed: 0,
    notificationFailed: Number(failedRow?.cnt || 0),
  };

  for (const r of rows.results || []) {
    const count = Number(r.cnt || 0);
    stats.total += count;
    if (isValidBetaStatus(r.status)) {
      stats[r.status] = count;
    }
  }
  return stats;
}

async function listDistinctCountries(env: Env): Promise<string[]> {
  const rows = await env.BETA_DB.prepare(
    `SELECT DISTINCT country FROM beta_applications WHERE country != '' ORDER BY country ASC`
  ).all<{ country: string }>();
  return (rows.results || []).map((r) => r.country);
}

function buildCsv(rows: BetaApplicationRow[]): string {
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

  const lines = rows.map((r) =>
    [
      r.id,
      r.reference_code,
      r.full_name,
      r.email,
      r.country,
      r.device_manufacturer,
      r.device_model,
      r.android_version,
      r.status,
      r.created_at,
      r.updated_at,
      r.invited_at || '',
      r.notification_status,
      r.applicant_email_status,
      r.additional_feedback,
      r.admin_notes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.map(escapeCsvCell).join(','), ...lines].join('\r\n');
}

function buildApplicationFilterQuery(params: {
  status?: string | null;
  country?: string | null;
  search?: string | null;
}): { whereSql: string; bindings: unknown[] } {
  const clauses: string[] = [];
  const bindings: unknown[] = [];

  if (params.status && params.status !== 'all' && isValidBetaStatus(params.status)) {
    clauses.push('status = ?');
    bindings.push(params.status);
  }
  if (params.country && params.country !== 'all') {
    clauses.push('LOWER(country) = LOWER(?)');
    bindings.push(params.country.trim().slice(0, 80));
  }
  if (params.search && params.search.trim().length > 0) {
    const q = `%${params.search.trim().toLowerCase().slice(0, 100)}%`;
    clauses.push(
      '(LOWER(full_name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(device_manufacturer) LIKE ? OR LOWER(device_model) LIKE ? OR LOWER(reference_code) LIKE ?)'
    );
    bindings.push(q, q, q, q, q);
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    bindings,
  };
}

export async function handleAdminRoutes(
  request: Request,
  env: Env,
  url: URL,
  corsOrigin: string | null
): Promise<Response> {
  if (!env.BETA_DB) {
    return jsonResponse(
      { ok: false, code: 'DATABASE_NOT_BOUND', error: 'Beta database binding BETA_DB is missing.' },
      503,
      corsOrigin
    );
  }

  const origin = request.headers.get('Origin');
  if (origin && !corsOrigin) {
    return jsonResponse(
      { ok: false, code: 'ORIGIN_NOT_ALLOWED', error: 'Origin is not permitted.' },
      403,
      null
    );
  }

  const path = url.pathname;

  // Exchange a verified Google/Firebase ID token for a server-tracked admin session
  if (path === '/v1/beta/admin/session' && request.method === 'POST') {
    const bearer = extractBearerToken(request);
    if (!bearer) {
      return jsonResponse(
        { ok: false, code: 'AUTH_REQUIRED', error: 'Google or Firebase ID token is required.' },
        401,
        corsOrigin
      );
    }

    let identity: VerifiedIdentity | null = null;
    try {
      identity = await verifyGoogleOrFirebaseIdToken(bearer, env);
    } catch {
      return jsonResponse(
        { ok: false, code: 'AUTH_PROVIDER_UNAVAILABLE', error: 'Token verification unavailable.' },
        503,
        corsOrigin
      );
    }

    if (!identity) {
      return jsonResponse(
        { ok: false, code: 'INVALID_TOKEN', error: 'Invalid or expired authentication token.' },
        401,
        corsOrigin
      );
    }

    if (!isAuthorizedAdminEmail(identity.email, env)) {
      return jsonResponse(
        {
          ok: false,
          code: 'ADMIN_FORBIDDEN',
          error: 'Only the authorized VEYRA administrator may create a session.',
        },
        403,
        corsOrigin
      );
    }

    const sessionId = `ses_${randomHex(12)}`;
    const sessionToken = randomHex(32);
    const tokenHash = await sha256Hex(sessionToken);
    const ttlHoursRaw = Number(env.ADMIN_SESSION_TTL_HOURS || '12');
    const ttlHours =
      Number.isFinite(ttlHoursRaw) && ttlHoursRaw >= 1 && ttlHoursRaw <= 72 ? ttlHoursRaw : 12;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ttlHours * 60 * 60 * 1000).toISOString();

    try {
      await env.BETA_DB.prepare(
        `INSERT INTO beta_admin_sessions (
           id, token_hash, admin_email, provider, subject_id, created_at, last_seen_at, expires_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          sessionId,
          tokenHash,
          identity.email,
          identity.provider,
          identity.subjectId,
          nowIso,
          nowIso,
          expiresAt
        )
        .run();

      await writeAuditLog(env, {
        actor: identity,
        action: 'admin_session_created',
        summary: `Administrator signed in via ${identity.provider}.`,
        metadata: { sessionId, expiresAt },
      });
    } catch {
      return jsonResponse(
        { ok: false, code: 'DATABASE_ERROR', error: 'Unable to create admin session.' },
        500,
        corsOrigin
      );
    }

    return jsonResponse(
      {
        ok: true,
        sessionToken,
        expiresAt,
        adminEmail: identity.email,
        provider: identity.provider,
      },
      200,
      corsOrigin
    );
  }

  // All remaining admin routes require verified admin authentication
  const authResult = await authenticateAdminRequest(request, env);
  if (!authResult.identity) {
    return jsonResponse(
      {
        ok: false,
        code: authResult.code || 'UNAUTHORIZED',
        error: authResult.error || 'Unauthorized.',
      },
      authResult.status || 401,
      corsOrigin
    );
  }
  const actor = authResult.identity;

  // Revoke active session
  if (path === '/v1/beta/admin/session' && request.method === 'DELETE') {
    if (actor.sessionId) {
      await env.BETA_DB.prepare(
        `UPDATE beta_admin_sessions SET revoked_at = ? WHERE id = ?`
      )
        .bind(new Date().toISOString(), actor.sessionId)
        .run();
      await writeAuditLog(env, {
        actor,
        action: 'admin_session_revoked',
        summary: 'Administrator signed out and revoked active session.',
        metadata: { sessionId: actor.sessionId },
      });
    }
    return jsonResponse({ ok: true }, 200, corsOrigin);
  }

  // GET /v1/beta/admin/email/health — safe non-secret email diagnostic report
  if (path === '/v1/beta/admin/email/health' && request.method === 'GET') {
    const report = await buildEmailHealthReport(env);
    return jsonResponse({ ok: true, ...report }, 200, corsOrigin);
  }

  // POST /v1/beta/admin/email/test — sends a test notification to ADMIN_NOTIFICATION_EMAIL
  if (path === '/v1/beta/admin/email/test' && request.method === 'POST') {
    const rate = await checkAdminEmailRateLimit(actor.email, env);
    if (!rate.allowed) {
      return jsonResponse(
        {
          ok: false,
          code: 'RATE_LIMITED',
          error: 'Email test rate limit reached. Please wait before trying again.',
        },
        429,
        corsOrigin,
        rate.retryAfterSeconds ? { 'Retry-After': String(rate.retryAfterSeconds) } : undefined
      );
    }

    const testResult = await sendAdminTestEmail(env, { actorEmail: actor.email });
    const nowIso = new Date().toISOString();

    if (testResult.status !== 'not_configured') {
      await writeAuditLog(env, {
        actor,
        action: testResult.status === 'sent' ? 'admin_test_email_sent' : 'admin_test_email_failed',
        summary: `Admin email health test (${testResult.status})${
          testResult.httpStatus ? ` [HTTP ${testResult.httpStatus}]` : ''
        }.`,
        metadata: {
          notificationStatus: testResult.status,
          httpStatus: testResult.httpStatus,
          resendMessageId: testResult.resendMessageId,
          error: testResult.error
            ? redactDiagnosticText(testResult.error, { redactEmails: true })
            : undefined,
        },
      }).catch(() => {
        // Non-blocking audit log write
      });

      // Best-effort record in admin_email_logs when table migration is applied
      if (testResult.recipient) {
        await env.BETA_DB.prepare(
          `INSERT INTO admin_email_logs (
             id, recipient_email, sender, subject, is_test, status,
             resend_message_id, error_message, actor_email, actor_provider, created_at
           ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            `eml_${randomHex(12)}`,
            testResult.recipient.slice(0, 254),
            testResult.sender.slice(0, 200),
            '[TEST] VEYRA Beta Admin Email Notification Check',
            testResult.status,
            testResult.resendMessageId ? testResult.resendMessageId.slice(0, 120) : null,
            testResult.error.slice(0, 500),
            actor.email.slice(0, 254),
            actor.provider.slice(0, 40),
            nowIso
          )
          .run()
          .catch(() => {
            // Optional table may not be migrated yet
          });
      }
    }

    const health = await buildEmailHealthReport(env);

    if (testResult.status === 'not_configured') {
      return jsonResponse(
        {
          ok: false,
          code: 'EMAIL_NOT_CONFIGURED',
          status: 'not_configured',
          error: testResult.error,
          missing: testResult.missing,
          httpStatus: null,
          resendMessageId: null,
          sender: testResult.sender,
          recipient: testResult.recipient,
          health,
        },
        503,
        corsOrigin
      );
    }

    if (testResult.status === 'failed') {
      return jsonResponse(
        {
          ok: false,
          code: 'EMAIL_SEND_FAILED',
          status: 'failed',
          error: testResult.error || 'Test email delivery failed.',
          missing: [],
          httpStatus: testResult.httpStatus,
          resendMessageId: null,
          sender: testResult.sender,
          recipient: testResult.recipient,
          health,
        },
        502,
        corsOrigin
      );
    }

    return jsonResponse(
      {
        ok: true,
        status: 'sent',
        error: '',
        missing: [],
        httpStatus: testResult.httpStatus,
        resendMessageId: testResult.resendMessageId,
        sender: testResult.sender,
        recipient: testResult.recipient,
        health,
      },
      200,
      corsOrigin
    );
  }

  // GET /v1/beta/admin/stats
  if (path === '/v1/beta/admin/stats' && request.method === 'GET') {
    try {
      const stats = await computeStats(env);
      const emailConfig = inspectEmailConfig(env);
      return jsonResponse(
        {
          ok: true,
          stats,
          emailConfigured: emailConfig.configured,
        },
        200,
        corsOrigin
      );
    } catch {
      return jsonResponse(
        { ok: false, code: 'DATABASE_ERROR', error: 'Unable to compute statistics.' },
        500,
        corsOrigin
      );
    }
  }

  // GET /v1/beta/admin/applications
  if (path === '/v1/beta/admin/applications' && request.method === 'GET') {
    const status = url.searchParams.get('status');
    const country = url.searchParams.get('country');
    const search = url.searchParams.get('search');
    const sortDir = url.searchParams.get('sort') === 'oldest' ? 'ASC' : 'DESC';
    const pageRaw = Number(url.searchParams.get('page') || '1');
    const sizeRaw = Number(url.searchParams.get('pageSize') || '25');
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
    const pageSize =
      Number.isFinite(sizeRaw) && sizeRaw >= 1 && sizeRaw <= 100 ? Math.floor(sizeRaw) : 25;
    const offset = (page - 1) * pageSize;

    const { whereSql, bindings } = buildApplicationFilterQuery({ status, country, search });

    try {
      const countRow = await env.BETA_DB.prepare(
        `SELECT COUNT(*) AS cnt FROM beta_applications ${whereSql}`
      )
        .bind(...bindings)
        .first<{ cnt: number }>();

      const listRes = await env.BETA_DB.prepare(
        `SELECT * FROM beta_applications ${whereSql} ORDER BY created_at ${sortDir} LIMIT ? OFFSET ?`
      )
        .bind(...bindings, pageSize, offset)
        .all<BetaApplicationRow>();

      const [stats, countries] = await Promise.all([
        computeStats(env),
        listDistinctCountries(env),
      ]);

      const emailConfig = inspectEmailConfig(env);
      return jsonResponse(
        {
          ok: true,
          items: (listRes.results || []).map(mapApplicationRow),
          totalFiltered: Number(countRow?.cnt || 0),
          page,
          pageSize,
          stats,
          countries,
          emailConfigured: emailConfig.configured,
        },
        200,
        corsOrigin
      );
    } catch {
      return jsonResponse(
        { ok: false, code: 'DATABASE_ERROR', error: 'Unable to fetch applications.' },
        500,
        corsOrigin
      );
    }
  }

  // POST /v1/beta/admin/applications/export
  if (path === '/v1/beta/admin/applications/export' && request.method === 'POST') {
    let body: {
      ids?: unknown;
      status?: string;
      country?: string;
      search?: string;
      sort?: string;
    } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      body = {};
    }

    const sortDir = body.sort === 'oldest' ? 'ASC' : 'DESC';
    const rawIds = Array.isArray(body.ids)
      ? body.ids.filter((x): x is string => typeof x === 'string' && isValidApplicationId(x)).slice(0, 500)
      : [];

    try {
      let rows: BetaApplicationRow[] = [];
      if (rawIds.length > 0) {
        const placeholders = rawIds.map(() => '?').join(', ');
        const res = await env.BETA_DB.prepare(
          `SELECT * FROM beta_applications WHERE id IN (${placeholders}) ORDER BY created_at ${sortDir}`
        )
          .bind(...rawIds)
          .all<BetaApplicationRow>();
        rows = res.results || [];
      } else {
        const { whereSql, bindings } = buildApplicationFilterQuery({
          status: body.status,
          country: body.country,
          search: body.search,
        });
        const res = await env.BETA_DB.prepare(
          `SELECT * FROM beta_applications ${whereSql} ORDER BY created_at ${sortDir} LIMIT 2000`
        )
          .bind(...bindings)
          .all<BetaApplicationRow>();
        rows = res.results || [];
      }

      await writeAuditLog(env, {
        actor,
        action: 'applications_exported',
        summary: `Exported ${rows.length} beta application record(s) to CSV.`,
        metadata: { count: rows.length, filteredByIds: rawIds.length > 0 },
      });

      const filename = `veyra-beta-testers-${new Date().toISOString().slice(0, 10)}.csv`;
      return csvResponse(buildCsv(rows), filename, corsOrigin);
    } catch {
      return jsonResponse(
        { ok: false, code: 'DATABASE_ERROR', error: 'Unable to export applications.' },
        500,
        corsOrigin
      );
    }
  }

  // GET /v1/beta/admin/audit-logs
  if (path === '/v1/beta/admin/audit-logs' && request.method === 'GET') {
    const limitRaw = Number(url.searchParams.get('limit') || '50');
    const rowLimit =
      Number.isFinite(limitRaw) && limitRaw >= 1 && limitRaw <= 200 ? Math.floor(limitRaw) : 50;

    try {
      const res = await env.BETA_DB.prepare(
        `SELECT * FROM beta_audit_logs ORDER BY created_at DESC LIMIT ?`
      )
        .bind(rowLimit)
        .all<BetaAuditLogRow>();

      return jsonResponse(
        {
          ok: true,
          items: (res.results || []).map(mapAuditLogRow),
        },
        200,
        corsOrigin
      );
    } catch {
      return jsonResponse(
        { ok: false, code: 'DATABASE_ERROR', error: 'Unable to load audit logs.' },
        500,
        corsOrigin
      );
    }
  }

  // POST /v1/beta/admin/applications/:id/retry-notification
  const retryMatch = path.match(/^\/v1\/beta\/admin\/applications\/([^/]+)\/retry-notification$/);
  if (retryMatch && request.method === 'POST') {
    const id = decodeURIComponent(retryMatch[1]);
    if (!isValidApplicationId(id)) {
      return jsonResponse({ ok: false, code: 'INVALID_ID', error: 'Invalid application ID.' }, 400, corsOrigin);
    }

    const row = await env.BETA_DB.prepare(
      `SELECT * FROM beta_applications WHERE id = ? LIMIT 1`
    )
      .bind(id)
      .first<BetaApplicationRow>();

    if (!row) {
      return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Application not found.' }, 404, corsOrigin);
    }

    const dto = mapApplicationRow(row);
    const emailResult = await sendAdminRegistrationEmail(env, dto);
    const nowIso = new Date().toISOString();
    const nextAttempts = row.notification_attempts + 1;

    await env.BETA_DB.prepare(
      `UPDATE beta_applications
       SET notification_status = ?,
           notification_error = ?,
           notification_attempts = ?,
           last_notification_at = ?,
           updated_at = ?
       WHERE id = ?`
    )
      .bind(emailResult.status, emailResult.error.slice(0, 500), nextAttempts, nowIso, nowIso, id)
      .run();

    await writeAuditLog(env, {
      actor,
      action: 'notification_retried',
      targetApplicationId: id,
      summary: `Retried admin notification for ${row.reference_code} (${emailResult.status}).`,
      metadata: {
        notificationStatus: emailResult.status,
        httpStatus: emailResult.httpStatus,
        resendMessageId: emailResult.resendMessageId,
        error: emailResult.error
          ? redactDiagnosticText(emailResult.error, { redactEmails: true })
          : undefined,
      },
    });

    const updated = await env.BETA_DB.prepare(
      `SELECT * FROM beta_applications WHERE id = ? LIMIT 1`
    )
      .bind(id)
      .first<BetaApplicationRow>();

    return jsonResponse(
      {
        ok: true,
        item: updated ? mapApplicationRow(updated) : dto,
        emailResult,
      },
      200,
      corsOrigin
    );
  }

  // PATCH or DELETE /v1/beta/admin/applications/:id
  const itemMatch = path.match(/^\/v1\/beta\/admin\/applications\/([^/]+)$/);
  if (itemMatch) {
    const id = decodeURIComponent(itemMatch[1]);
    if (!isValidApplicationId(id)) {
      return jsonResponse({ ok: false, code: 'INVALID_ID', error: 'Invalid application ID.' }, 400, corsOrigin);
    }

    if (request.method === 'PATCH') {
      let body: { status?: unknown; adminNotes?: unknown };
      try {
        body = (await request.json()) as { status?: unknown; adminNotes?: unknown };
      } catch {
        return jsonResponse({ ok: false, code: 'INVALID_JSON', error: 'Invalid JSON body.' }, 400, corsOrigin);
      }

      const existing = await env.BETA_DB.prepare(
        `SELECT * FROM beta_applications WHERE id = ? LIMIT 1`
      )
        .bind(id)
        .first<BetaApplicationRow>();

      if (!existing) {
        return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Application not found.' }, 404, corsOrigin);
      }

      const updates: string[] = [];
      const values: unknown[] = [];
      let nextStatus = existing.status;
      let statusChanged = false;
      let notesChanged = false;

      if (body.status !== undefined) {
        if (!isValidBetaStatus(body.status)) {
          return jsonResponse({ ok: false, code: 'INVALID_STATUS', error: 'Invalid status value.' }, 400, corsOrigin);
        }
        nextStatus = body.status;
        statusChanged = nextStatus !== existing.status;
        if (statusChanged) {
          updates.push('status = ?');
          values.push(nextStatus);
          if (nextStatus === 'invited' && !existing.invited_at) {
            updates.push('invited_at = ?');
            values.push(new Date().toISOString());
          }
        }
      }

      if (body.adminNotes !== undefined) {
        if (typeof body.adminNotes !== 'string') {
          return jsonResponse({ ok: false, code: 'INVALID_NOTES', error: 'adminNotes must be a string.' }, 400, corsOrigin);
        }
        const cleanedNotes = sanitizeMultiline(body.adminNotes, 2000);
        notesChanged = cleanedNotes !== existing.admin_notes;
        if (notesChanged) {
          updates.push('admin_notes = ?');
          values.push(cleanedNotes);
        }
      }

      if (updates.length === 0) {
        return jsonResponse(
          {
            ok: true,
            skipped: true,
            alreadyInvited: body.status === 'invited' && existing.status === 'invited',
            item: mapApplicationRow(existing),
          },
          200,
          corsOrigin
        );
      }

      const nowIso = new Date().toISOString();
      updates.push('updated_at = ?');
      values.push(nowIso, id);

      await env.BETA_DB.prepare(
        `UPDATE beta_applications SET ${updates.join(', ')} WHERE id = ?`
      )
        .bind(...values)
        .run();

      const updated = await env.BETA_DB.prepare(
        `SELECT * FROM beta_applications WHERE id = ? LIMIT 1`
      )
        .bind(id)
        .first<BetaApplicationRow>();

      if (statusChanged || notesChanged) {
        await writeAuditLog(env, {
          actor,
          action: statusChanged ? 'application_status_updated' : 'application_notes_updated',
          targetApplicationId: id,
          previousStatus: existing.status,
          nextStatus,
          summary: statusChanged
            ? `Updated ${existing.reference_code} status from ${existing.status} to ${nextStatus}.`
            : `Updated private admin notes for ${existing.reference_code}.`,
          metadata: { notesChanged, referenceCode: existing.reference_code },
        });
      }

      const updatedDto = updated ? mapApplicationRow(updated) : mapApplicationRow(existing);

      // Non-blocking admin notification email on tester status changes
      let statusNotificationStatus: string | undefined;
      if (statusChanged) {
        const statusEmailResult = await sendAdminStatusChangeEmail(env, {
          application: updatedDto,
          previousStatus: existing.status,
          nextStatus,
          actorEmail: actor.email,
        });
        statusNotificationStatus = statusEmailResult.status;

        if (statusEmailResult.status !== 'not_configured') {
          await writeAuditLog(env, {
            actor,
            action:
              statusEmailResult.status === 'sent'
                ? 'status_notification_sent'
                : 'status_notification_failed',
            targetApplicationId: id,
            previousStatus: existing.status,
            nextStatus,
            summary: `Status-change admin email for ${existing.reference_code} (${statusEmailResult.status}).`,
            metadata: {
              notificationStatus: statusEmailResult.status,
              httpStatus: statusEmailResult.httpStatus,
              resendMessageId: statusEmailResult.resendMessageId,
              error: statusEmailResult.error
                ? redactDiagnosticText(statusEmailResult.error, { redactEmails: true })
                : undefined,
            },
          }).catch(() => {
            // Non-blocking audit write
          });
        }
      }

      return jsonResponse(
        {
          ok: true,
          item: updatedDto,
          ...(statusNotificationStatus ? { statusNotificationStatus } : {}),
        },
        200,
        corsOrigin
      );
    }

    if (request.method === 'DELETE') {
      const existing = await env.BETA_DB.prepare(
        `SELECT id, reference_code, email, status FROM beta_applications WHERE id = ? LIMIT 1`
      )
        .bind(id)
        .first<{ id: string; reference_code: string; email: string; status: string }>();

      if (!existing) {
        return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Application not found.' }, 404, corsOrigin);
      }

      await env.BETA_DB.prepare(`DELETE FROM beta_applications WHERE id = ?`).bind(id).run();

      await writeAuditLog(env, {
        actor,
        action: 'application_deleted',
        targetApplicationId: id,
        previousStatus: existing.status,
        summary: `Deleted application ${existing.reference_code} (${existing.email}).`,
      });

      return jsonResponse({ ok: true, deletedId: id }, 200, corsOrigin);
    }
  }

  return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Endpoint not found.' }, 404, corsOrigin);
}
