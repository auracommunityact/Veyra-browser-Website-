import type { Env } from '../types';
import { sha256Hex } from '../utils/crypto';

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}

function parseLimit(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 && n <= 1000 ? Math.floor(n) : fallback;
}

async function incrementBucket(
  env: Env,
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresAtMs = nowMs + windowMs;

  const existing = await env.BETA_DB.prepare(
    `SELECT request_count, expires_at_ms FROM beta_rate_limits WHERE bucket_key = ? LIMIT 1`
  )
    .bind(bucketKey)
    .first<{ request_count: number; expires_at_ms: number }>();

  if (!existing || existing.expires_at_ms <= nowMs) {
    await env.BETA_DB.prepare(
      `INSERT INTO beta_rate_limits (bucket_key, request_count, expires_at_ms, updated_at)
       VALUES (?, 1, ?, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET
         request_count = 1,
         expires_at_ms = excluded.expires_at_ms,
         updated_at = excluded.updated_at`
    )
      .bind(bucketKey, expiresAtMs, nowIso)
      .run();
    return { allowed: true };
  }

  if (existing.request_count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.expires_at_ms - nowMs) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  await env.BETA_DB.prepare(
    `UPDATE beta_rate_limits
     SET request_count = request_count + 1, updated_at = ?
     WHERE bucket_key = ?`
  )
    .bind(nowIso, bucketKey)
    .run();

  return { allowed: true };
}

export async function checkRegistrationRateLimit(
  request: Request,
  env: Env
): Promise<RateLimitResult> {
  const ip = getClientIp(request);
  const salt = env.RATE_LIMIT_SALT || 'veyra-beta-rate-limit';
  const ipHash = await sha256Hex(`${salt}:${ip}`);

  const hourBucket = Math.floor(Date.now() / (60 * 60 * 1000));
  const dayBucket = Math.floor(Date.now() / (24 * 60 * 60 * 1000));

  const perHour = parseLimit(env.RATE_LIMIT_PER_HOUR, 5);
  const perDay = parseLimit(env.RATE_LIMIT_PER_DAY, 20);

  const hourRes = await incrementBucket(
    env,
    `reg:h:${hourBucket}:${ipHash}`,
    perHour,
    60 * 60 * 1000
  );
  if (!hourRes.allowed) return hourRes;

  return incrementBucket(env, `reg:d:${dayBucket}:${ipHash}`, perDay, 24 * 60 * 60 * 1000);
}

export async function checkStatusLookupRateLimit(
  request: Request,
  env: Env
): Promise<RateLimitResult> {
  const ip = getClientIp(request);
  const salt = env.RATE_LIMIT_SALT || 'veyra-beta-rate-limit';
  const ipHash = await sha256Hex(`${salt}:${ip}`);
  const hourBucket = Math.floor(Date.now() / (60 * 60 * 1000));
  const perHour = parseLimit(env.STATUS_RATE_LIMIT_PER_HOUR, 30);
  return incrementBucket(env, `sts:h:${hourBucket}:${ipHash}`, perHour, 60 * 60 * 1000);
}

export async function checkAdminEmailRateLimit(
  actorEmail: string,
  env: Env
): Promise<RateLimitResult> {
  const salt = env.RATE_LIMIT_SALT || 'veyra-beta-rate-limit';
  const actorHash = await sha256Hex(`${salt}:admin-email:${actorEmail.trim().toLowerCase()}`);

  const hourBucket = Math.floor(Date.now() / (60 * 60 * 1000));
  const dayBucket = Math.floor(Date.now() / (24 * 60 * 60 * 1000));

  const perHour = parseLimit(env.ADMIN_EMAIL_LIMIT_PER_HOUR, 200);
  const perDay = parseLimit(env.ADMIN_EMAIL_LIMIT_PER_DAY, 500);

  const hourRes = await incrementBucket(
    env,
    `aem:h:${hourBucket}:${actorHash}`,
    perHour,
    60 * 60 * 1000
  );
  if (!hourRes.allowed) return hourRes;

  return incrementBucket(env, `aem:d:${dayBucket}:${actorHash}`, perDay, 24 * 60 * 60 * 1000);
}

