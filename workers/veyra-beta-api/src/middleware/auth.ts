import type { Env, VerifiedIdentity } from '../types';
import { base64UrlDecode, canonicalizeGmail, sha256Hex } from '../utils/crypto';

const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const GOOGLE_OAUTH_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

interface JwkKey {
  kid: string;
  kty: string;
  alg?: string;
  use?: string;
  n: string;
  e: string;
}

interface JwksCacheEntry {
  keys: JwkKey[];
  expiresAt: number;
}

const jwksCache = new Map<string, JwksCacheEntry>();

function parseMaxAgeMs(cacheControl: string | null): number {
  if (!cacheControl) return 60 * 60 * 1000;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 60 * 60 * 1000;
  const seconds = Number(match[1]);
  return Number.isFinite(seconds) && seconds > 60 ? Math.min(seconds * 1000, 6 * 60 * 60 * 1000) : 60 * 60 * 1000;
}

async function fetchJwks(url: string): Promise<JwkKey[]> {
  const now = Date.now();
  const cached = jwksCache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.keys;
  }

  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) {
    throw new Error('Unable to fetch signing certificates for token verification.');
  }
  const data = (await res.json()) as { keys?: JwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache.set(url, {
    keys,
    expiresAt: now + parseMaxAgeMs(res.headers.get('cache-control')),
  });
  return keys;
}

function decodeJwtPart<T>(part: string): T {
  const bytes = base64UrlDecode(part);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

async function verifyRs256Signature(
  headerPart: string,
  payloadPart: string,
  signaturePart: string,
  jwk: JwkKey
): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'jwk',
    {
      kty: jwk.kty,
      n: jwk.n,
      e: jwk.e,
      alg: 'RS256',
      ext: true,
    },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signedData = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
  const signature = base64UrlDecode(signaturePart);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signedData);
}

interface JwtHeader {
  alg?: string;
  kid?: string;
  typ?: string;
}

interface JwtPayload {
  iss?: string;
  aud?: string | string[];
  sub?: string;
  exp?: number;
  iat?: number;
  email?: string;
  email_verified?: boolean;
}

function audMatches(aud: string | string[] | undefined, expected: string): boolean {
  if (!expected) return false;
  if (typeof aud === 'string') return aud === expected;
  if (Array.isArray(aud)) return aud.includes(expected);
  return false;
}

export async function verifyGoogleOrFirebaseIdToken(
  token: string,
  env: Env
): Promise<VerifiedIdentity | null> {
  const segments = token.split('.');
  if (segments.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = segments;
  let header: JwtHeader;
  let payload: JwtPayload;
  try {
    header = decodeJwtPart<JwtHeader>(headerPart);
    payload = decodeJwtPart<JwtPayload>(payloadPart);
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec - 30) {
    return null;
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    return null;
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    return null;
  }

  const firebaseProjectId = (env.FIREBASE_PROJECT_ID || '').trim();
  const googleClientId = (env.GOOGLE_OAUTH_CLIENT_ID || '').trim();

  const isFirebaseIssuer =
    firebaseProjectId.length > 0 &&
    payload.iss === `https://securetoken.google.com/${firebaseProjectId}` &&
    audMatches(payload.aud, firebaseProjectId);

  const isGoogleOAuthIssuer =
    googleClientId.length > 0 &&
    (payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com') &&
    audMatches(payload.aud, googleClientId);

  if (!isFirebaseIssuer && !isGoogleOAuthIssuer) {
    return null;
  }

  const jwksUrl = isFirebaseIssuer ? FIREBASE_JWKS_URL : GOOGLE_OAUTH_JWKS_URL;
  const keys = await fetchJwks(jwksUrl);
  const matchingKey = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!matchingKey) {
    return null;
  }

  const validSig = await verifyRs256Signature(headerPart, payloadPart, signaturePart, matchingKey);
  if (!validSig) {
    return null;
  }

  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    return null;
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  return {
    email: normalizedEmail,
    emailCanonical: canonicalizeGmail(normalizedEmail),
    emailVerified: true,
    subjectId: payload.sub,
    provider: isFirebaseIssuer ? 'firebase' : 'google-oauth',
  };
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length >= 20 ? token : null;
}

export function isAuthorizedAdminEmail(email: string, env: Env): boolean {
  const configured = (env.ADMIN_EMAIL || 'auracommunityact@gmail.com').trim().toLowerCase();
  return email.trim().toLowerCase() === configured;
}

interface AdminSessionRow {
  id: string;
  admin_email: string;
  provider: 'firebase' | 'google-oauth';
  subject_id: string;
  expires_at: string;
  revoked_at: string | null;
}

export async function authenticateAdminRequest(
  request: Request,
  env: Env
): Promise<{ identity?: VerifiedIdentity; status?: number; error?: string; code?: string }> {
  const bearer = extractBearerToken(request);
  if (!bearer) {
    return {
      status: 401,
      code: 'AUTH_REQUIRED',
      error: 'Administrator authentication token is required.',
    };
  }

  // 1) Check if this Bearer token matches an active server-side session in beta_admin_sessions
  const tokenHash = await sha256Hex(bearer);
  try {
    const session = await env.BETA_DB.prepare(
      `SELECT id, admin_email, provider, subject_id, expires_at, revoked_at
       FROM beta_admin_sessions
       WHERE token_hash = ?
       LIMIT 1`
    )
      .bind(tokenHash)
      .first<AdminSessionRow>();

    if (session) {
      if (session.revoked_at) {
        return {
          status: 401,
          code: 'SESSION_REVOKED',
          error: 'Administrator session has been signed out. Please sign in again.',
        };
      }
      if (Date.parse(session.expires_at) <= Date.now()) {
        return {
          status: 401,
          code: 'SESSION_EXPIRED',
          error: 'Administrator session has expired. Please sign in again.',
        };
      }
      if (!isAuthorizedAdminEmail(session.admin_email, env)) {
        return {
          status: 403,
          code: 'ADMIN_FORBIDDEN',
          error: 'This account is not authorized to access VEYRA Closed Beta administration.',
        };
      }
      await env.BETA_DB.prepare(
        `UPDATE beta_admin_sessions SET last_seen_at = ? WHERE id = ?`
      )
        .bind(new Date().toISOString(), session.id)
        .run();

      return {
        identity: {
          email: session.admin_email,
          emailCanonical: canonicalizeGmail(session.admin_email),
          emailVerified: true,
          subjectId: session.subject_id,
          provider: session.provider,
          sessionId: session.id,
        },
      };
    }
  } catch {
    return {
      status: 503,
      code: 'DATABASE_UNAVAILABLE',
      error: 'Beta database is unavailable or migrations have not been applied yet.',
    };
  }

  // 2) Otherwise verify a Google OAuth or Firebase RS256 ID token directly
  let identity: VerifiedIdentity | null = null;
  try {
    identity = await verifyGoogleOrFirebaseIdToken(bearer, env);
  } catch {
    return {
      status: 503,
      code: 'AUTH_PROVIDER_UNAVAILABLE',
      error: 'Unable to verify authentication token right now. Please retry.',
    };
  }

  if (!identity) {
    return {
      status: 401,
      code: 'INVALID_TOKEN',
      error: 'Invalid or expired Google/Firebase authentication token.',
    };
  }

  if (!isAuthorizedAdminEmail(identity.email, env)) {
    return {
      status: 403,
      code: 'ADMIN_FORBIDDEN',
      error: 'Access denied. Only the authorized VEYRA administrator may access this resource.',
    };
  }

  return { identity };
}
