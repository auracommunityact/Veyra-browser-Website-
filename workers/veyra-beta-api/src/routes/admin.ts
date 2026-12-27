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
import { sendAdminRegistrationEmail } from '../services/email';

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

  // GET /v1/beta/admin/stats
  if (path === '/v1/beta/admin/stats' && request.method === 'GET') {
    try {
      const stats = await computeStats(env);
      return jsonResponse(
        {
          ok: true,
          stats,
          emailConfigured: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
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

      return jsonResponse(
        {
          ok: true,
          items: (listRes.results || []).map(mapApplicationRow),
          totalFiltered: Number(countRow?.cnt || 0),
          page,
          pageSize,
          stats,
          countries,
          emailConfigured: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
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
      metadata: { notificationStatus: emailResult.status },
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
        updates.push('status = ?');
        values.push(nextStatus);
        if (nextStatus === 'invited' && !existing.invited_at) {
          updates.push('invited_at = ?');
          values.push(new Date().toISOString());
        }
      }

      if (body.adminNotes !== undefined) {
        if (typeof body.adminNotes !== 'string') {
          return jsonResponse({ ok: false, code: 'INVALID_NOTES', error: 'adminNotes must be a string.' }, 400, corsOrigin);
        }
        const cleanedNotes = sanitizeMultiline(body.adminNotes, 2000);
        notesChanged = cleanedNotes !== existing.admin_notes;
        updates.push('admin_notes = ?');
        values.push(cleanedNotes);
      }

      if (updates.length === 0) {
        return jsonResponse({ ok: true, item: mapApplicationRow(existing) }, 200, corsOrigin);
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

      return jsonResponse(
        { ok: true, item: updated ? mapApplicationRow(updated) : mapApplicationRow(existing) },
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
