import {
  mapApplicationRow,
  STATUS_LABELS,
  type BetaApplicationRow,
  type Env,
} from '../types';
import {
  canonicalizeGmail,
  constantTimeEqual,
  generateReferenceCode,
  randomHex,
  sha256Hex,
} from '../utils/crypto';
import { isValidGmail, validateRegistrationPayload } from '../utils/validation';
import { extractBearerToken, verifyGoogleOrFirebaseIdToken } from '../middleware/auth';
import { jsonResponse } from '../middleware/cors';
import { checkRegistrationRateLimit, checkStatusLookupRateLimit } from '../services/rateLimit';
import { sendAdminRegistrationEmail, sendApplicantConfirmationEmail } from '../services/email';

const SUCCESS_MESSAGE =
  'Your VEYRA Closed Beta application has been submitted successfully. Our team will review your application and contact you if selected.';

const MANUAL_PLAY_NOTICE =
  'Approval does not automatically grant Google Play testing access. Google Play Console enrollment is completed manually by an administrator.';

async function verifyTurnstileToken(
  token: string,
  secret: string,
  ip: string | null
): Promise<boolean> {
  if (!token) return false;
  try {
    const formData = new FormData();
    formData.append('secret', secret);
    formData.append('response', token);
    if (ip) formData.append('remoteip', ip);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) return false;
    const result = (await res.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

function isUniqueConstraintError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.toLowerCase().includes('unique constraint') || msg.toLowerCase().includes('sqlite_constraint');
}

export async function handleHealth(env: Env, corsOrigin: string | null): Promise<Response> {
  let databaseConnected = false;
  let schemaReady = false;

  try {
    if (env.BETA_DB) {
      await env.BETA_DB.prepare('SELECT 1 AS ok').first();
      databaseConnected = true;
      const tbl = await env.BETA_DB.prepare(
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'beta_applications' LIMIT 1`
      ).first<{ name: string }>();
      schemaReady = Boolean(tbl?.name);
    }
  } catch {
    databaseConnected = false;
    schemaReady = false;
  }

  return jsonResponse(
    {
      ok: databaseConnected && schemaReady,
      service: 'veyra-beta-api',
      storage: 'cloudflare-d1',
      databaseBinding: 'BETA_DB',
      databaseConnected,
      schemaReady,
      emailConfigured: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
      turnstileEnabled: Boolean(env.TURNSTILE_SECRET_KEY),
      googleOAuthConfigured: Boolean((env.GOOGLE_OAUTH_CLIENT_ID || '').trim()),
      firebaseAuthConfigured: Boolean((env.FIREBASE_PROJECT_ID || '').trim()),
      timestamp: new Date().toISOString(),
    },
    databaseConnected ? 200 : 503,
    corsOrigin
  );
}

export async function handleRegister(
  request: Request,
  env: Env,
  corsOrigin: string | null
): Promise<Response> {
  if (!env.BETA_DB) {
    return jsonResponse(
      {
        ok: false,
        code: 'DATABASE_NOT_BOUND',
        error: 'The BETA_DB Cloudflare D1 database binding is not configured yet.',
      },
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

  // Rate limit by hashed client IP
  try {
    const rate = await checkRegistrationRateLimit(request, env);
    if (!rate.allowed) {
      return jsonResponse(
        {
          ok: false,
          code: 'RATE_LIMITED',
          error: `Too many registration attempts. Please wait ${rate.retryAfterSeconds || 60} seconds and try again.`,
        },
        429,
        corsOrigin
      );
    }
  } catch {
    return jsonResponse(
      {
        ok: false,
        code: 'DATABASE_UNAVAILABLE',
        error: 'Registration service is temporarily unavailable. Please try again later.',
      },
      503,
      corsOrigin
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      { ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON.' },
      400,
      corsOrigin
    );
  }

  const validation = validateRegistrationPayload(body);
  if (!validation.data) {
    return jsonResponse(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Please check the highlighted fields and try again.',
        fieldErrors: validation.fieldErrors,
      },
      400,
      corsOrigin
    );
  }

  const payload = validation.data;

  // Honeypot spam check: silently reject without inserting into D1
  if (payload.website.length > 0) {
    return jsonResponse(
      {
        ok: false,
        code: 'SUBMISSION_REJECTED',
        error: 'Unable to process this submission.',
      },
      400,
      corsOrigin
    );
  }

  // Optional Cloudflare Turnstile verification
  if (env.TURNSTILE_SECRET_KEY) {
    const validHuman = await verifyTurnstileToken(
      payload.turnstileToken,
      env.TURNSTILE_SECRET_KEY,
      request.headers.get('CF-Connecting-IP')
    );
    if (!validHuman) {
      return jsonResponse(
        {
          ok: false,
          code: 'TURNSTILE_FAILED',
          error: 'Human verification failed. Please complete the challenge and try again.',
          fieldErrors: { turnstileToken: 'Please complete the human verification challenge.' },
        },
        400,
        corsOrigin
      );
    }
  }

  // Deterministic ID derived from canonical Gmail for duplicate protection
  const id = await sha256Hex(payload.emailCanonical);
  const referenceCode = generateReferenceCode();
  const statusToken = randomHex(24);
  const statusTokenHash = await sha256Hex(statusToken);
  const nowIso = new Date().toISOString();

  // Check duplicate first for clear 409 response
  try {
    const existing = await env.BETA_DB.prepare(
      `SELECT id FROM beta_applications WHERE id = ? OR email_canonical = ? LIMIT 1`
    )
      .bind(id, payload.emailCanonical)
      .first<{ id: string }>();

    if (existing) {
      return jsonResponse(
        {
          ok: false,
          code: 'DUPLICATE_EMAIL',
          error:
            'An application with this Gmail address has already been submitted. Each Google Account may only register once.',
          fieldErrors: {
            email: 'This Gmail address is already registered for the VEYRA Closed Beta.',
          },
        },
        409,
        corsOrigin
      );
    }

    await env.BETA_DB.prepare(
      `INSERT INTO beta_applications (
         id, reference_code, status_token_hash, full_name, email, email_canonical,
         country, device_manufacturer, device_model, android_version,
         testing_agreement, additional_feedback, status, admin_notes,
         notification_status, notification_error, notification_attempts,
         applicant_email_status, source, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', 'pending', '', 0, 'pending', 'worker', ?, ?)`
    )
      .bind(
        id,
        referenceCode,
        statusTokenHash,
        payload.fullName,
        payload.email,
        payload.emailCanonical,
        payload.country,
        payload.deviceManufacturer,
        payload.deviceModel,
        payload.androidVersion,
        payload.testingAgreement ? 1 : 0,
        payload.additionalFeedback,
        nowIso,
        nowIso
      )
      .run();
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return jsonResponse(
        {
          ok: false,
          code: 'DUPLICATE_EMAIL',
          error:
            'An application with this Gmail address has already been submitted. Each Google Account may only register once.',
          fieldErrors: {
            email: 'This Gmail address is already registered for the VEYRA Closed Beta.',
          },
        },
        409,
        corsOrigin
      );
    }
    return jsonResponse(
      {
        ok: false,
        code: 'DATABASE_ERROR',
        error: 'Unable to save your application right now. Please try again shortly.',
      },
      500,
      corsOrigin
    );
  }

  // Retrieve inserted row so email helper gets exact DTO
  const insertedRow = await env.BETA_DB.prepare(
    `SELECT * FROM beta_applications WHERE id = ? LIMIT 1`
  )
    .bind(id)
    .first<BetaApplicationRow>();

  let notificationStatus: 'pending' | 'sent' | 'failed' | 'not_configured' = 'not_configured';
  if (insertedRow) {
    const dto = mapApplicationRow(insertedRow);
    const adminEmailResult = await sendAdminRegistrationEmail(env, dto);
    const applicantStatus = await sendApplicantConfirmationEmail(env, dto);
    notificationStatus = adminEmailResult.status;

    const attempts = adminEmailResult.status === 'not_configured' ? 0 : 1;
    const lastAttemptAt = attempts > 0 ? new Date().toISOString() : null;

    await env.BETA_DB.prepare(
      `UPDATE beta_applications
       SET notification_status = ?,
           notification_error = ?,
           notification_attempts = ?,
           last_notification_at = ?,
           applicant_email_status = ?,
           updated_at = ?
       WHERE id = ?`
    )
      .bind(
        adminEmailResult.status,
        adminEmailResult.error.slice(0, 500),
        attempts,
        lastAttemptAt,
        applicantStatus,
        new Date().toISOString(),
        id
      )
      .run()
      .catch(() => {
        // Non-blocking: registration record is already safely committed in D1
      });
  }

  return jsonResponse(
    {
      ok: true,
      message: SUCCESS_MESSAGE,
      referenceCode,
      statusToken,
      status: 'pending',
      statusLabel: STATUS_LABELS.pending,
      notificationStatus,
      manualGooglePlayNotice: MANUAL_PLAY_NOTICE,
    },
    201,
    corsOrigin
  );
}

export async function handleApplicationStatus(
  request: Request,
  env: Env,
  corsOrigin: string | null
): Promise<Response> {
  if (!env.BETA_DB) {
    return jsonResponse(
      { ok: false, code: 'DATABASE_NOT_BOUND', error: 'Beta database is not configured.' },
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

  try {
    const rate = await checkStatusLookupRateLimit(request, env);
    if (!rate.allowed) {
      return jsonResponse(
        {
          ok: false,
          code: 'RATE_LIMITED',
          error: `Too many status checks. Please try again in ${rate.retryAfterSeconds || 60} seconds.`,
        },
        429,
        corsOrigin
      );
    }
  } catch {
    return jsonResponse(
      { ok: false, code: 'DATABASE_UNAVAILABLE', error: 'Status service is temporarily unavailable.' },
      503,
      corsOrigin
    );
  }

  const url = new URL(request.url);
  const bearer = extractBearerToken(request);
  const tokenParam = (url.searchParams.get('token') || '').trim();
  const emailParam = (url.searchParams.get('email') || '').trim().toLowerCase();
  const refParam = (url.searchParams.get('reference') || url.searchParams.get('ref') || '')
    .trim()
    .toUpperCase();

  let row: Pick<
    BetaApplicationRow,
    'reference_code' | 'status' | 'created_at' | 'updated_at' | 'invited_at'
  > | null = null;

  try {
    if (bearer) {
      // Authenticated applicant checking their own verified Gmail address
      const identity = await verifyGoogleOrFirebaseIdToken(bearer, env);
      if (!identity) {
        return jsonResponse(
          { ok: false, code: 'INVALID_TOKEN', error: 'Invalid or expired sign-in token.' },
          401,
          corsOrigin
        );
      }
      row = await env.BETA_DB.prepare(
        `SELECT reference_code, status, created_at, updated_at, invited_at
         FROM beta_applications
         WHERE email_canonical = ?
         LIMIT 1`
      )
        .bind(identity.emailCanonical)
        .first();
    } else if (tokenParam.length >= 24 && tokenParam.length <= 128) {
      // Private random status token issued at registration time (hashed in D1)
      const tokenHash = await sha256Hex(tokenParam);
      row = await env.BETA_DB.prepare(
        `SELECT reference_code, status, created_at, updated_at, invited_at
         FROM beta_applications
         WHERE status_token_hash = ?
         LIMIT 1`
      )
        .bind(tokenHash)
        .first();
    } else if (emailParam && refParam) {
      // Requires BOTH Gmail address and exact reference code to prevent enumeration
      if (!isValidGmail(emailParam) || !/^VEYRA-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(refParam)) {
        return jsonResponse(
          {
            ok: false,
            code: 'INVALID_LOOKUP',
            error: 'Provide a valid Gmail address and reference code (e.g. VEYRA-XXXXX-XXXXX).',
          },
          400,
          corsOrigin
        );
      }
      const emailCanonical = canonicalizeGmail(emailParam);
      const candidate = await env.BETA_DB.prepare(
        `SELECT reference_code, status, created_at, updated_at, invited_at
         FROM beta_applications
         WHERE email_canonical = ?
         LIMIT 1`
      )
        .bind(emailCanonical)
        .first();

      if (candidate && constantTimeEqual(candidate.reference_code.toUpperCase(), refParam)) {
        row = candidate;
      }
    } else {
      return jsonResponse(
        {
          ok: false,
          code: 'LOOKUP_CREDENTIALS_REQUIRED',
          error:
            'For privacy, provide either both your Gmail address and reference code, a status token, or sign in with Google.',
        },
        400,
        corsOrigin
      );
    }
  } catch {
    return jsonResponse(
      { ok: false, code: 'DATABASE_ERROR', error: 'Unable to check application status right now.' },
      500,
      corsOrigin
    );
  }

  if (!row) {
    return jsonResponse(
      {
        ok: true,
        found: false,
        message: 'No matching Closed Beta application was found.',
      },
      404,
      corsOrigin
    );
  }

  // Return strictly non-PII status fields
  return jsonResponse(
    {
      ok: true,
      found: true,
      referenceCode: row.reference_code,
      status: row.status,
      statusLabel: STATUS_LABELS[row.status],
      submittedAt: row.created_at,
      updatedAt: row.updated_at,
      invitedAt: row.invited_at,
      manualGooglePlayNotice: MANUAL_PLAY_NOTICE,
    },
    200,
    corsOrigin
  );
}
