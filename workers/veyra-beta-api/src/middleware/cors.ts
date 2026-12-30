import type { Env } from '../types';

export function parseAllowedOrigins(env: Env): string[] {
  const raw =
    env.ALLOWED_ORIGINS ||
    'https://veyra.auracommunityact.me,https://auracommunityact.github.io';
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter((o) => o.startsWith('https://') || o.startsWith('http://localhost:'));
}

export function resolveCorsOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  const normalized = origin.trim().replace(/\/+$/, '');
  const allowed = parseAllowedOrigins(env);
  return allowed.includes(normalized) ? normalized : null;
}

export function buildSecurityHeaders(corsOrigin: string | null): Headers {
  const headers = new Headers();
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'no-store');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Vary', 'Origin');

  if (corsOrigin) {
    headers.set('Access-Control-Allow-Origin', corsOrigin);
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    headers.set('Access-Control-Max-Age', '600');
  }
  return headers;
}

export function jsonResponse(
  data: unknown,
  status: number,
  corsOrigin: string | null,
  extraHeaders?: Record<string, string>
): Response {
  const headers = buildSecurityHeaders(corsOrigin);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      headers.set(key, value);
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function csvResponse(
  csv: string,
  filename: string,
  corsOrigin: string | null
): Response {
  const headers = buildSecurityHeaders(corsOrigin);
  headers.set('Content-Type', 'text/csv; charset=utf-8');
  headers.set('Content-Disposition', `attachment; filename="${filename}"`);
  return new Response(csv, { status: 200, headers });
}

export function handleOptions(request: Request, env: Env): Response {
  const origin = request.headers.get('Origin');
  const corsOrigin = resolveCorsOrigin(request, env);
  if (origin && !corsOrigin) {
    return jsonResponse(
      { ok: false, code: 'ORIGIN_NOT_ALLOWED', error: 'Origin is not permitted.' },
      403,
      null
    );
  }
  return new Response(null, {
    status: 204,
    headers: buildSecurityHeaders(corsOrigin),
  });
}
