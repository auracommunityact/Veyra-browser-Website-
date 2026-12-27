/**
 * VEYRA Browser — Closed Beta Tester Registration, Email Notification & Admin API
 *
 * Cloudflare Workers Free-compatible (Web Standards only: fetch + Web Crypto).
 * Reuses the existing Firebase project (`gen-lang-client-0843144820`) and Firestore
 * database (`ai-studio-veyrabrowserinte-16d2ab71-41a0-4775-ad75-effff339f89d`).
 *
 * Required Cloudflare Worker secrets:
 *   - FIREBASE_CLIENT_EMAIL
 *   - FIREBASE_PRIVATE_KEY
 *
 * Optional Cloudflare Worker secrets:
 *   - RESEND_API_KEY         (enables Resend email notifications)
 *   - EMAIL_FROM             (verified sender address, e.g. "VEYRA Browser <noreply@auracommunityact.me>")
 *   - TURNSTILE_SECRET_KEY   (enables server-side Cloudflare Turnstile verification)
 */

export interface Env {
  FIREBASE_PROJECT_ID: string;
  FIRESTORE_DATABASE_ID: string;
  ALLOWED_ORIGINS: string;
  ADMIN_DASHBOARD_URL?: string;
  ADMIN_EMAIL?: string;
  ADMIN_NOTIFICATION_EMAIL?: string;
  SEND_APPLICANT_CONFIRMATION?: string;
  RATE_LIMIT_PER_HOUR?: string;
  RATE_LIMIT_PER_DAY?: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
}

type BetaStatus = 'pending' | 'approved' | 'rejected' | 'invited' | 'joined' | 'completed';
type NotificationStatus = 'pending' | 'sent' | 'failed' | 'not_configured';
type ApplicantEmailStatus = 'pending' | 'sent' | 'failed' | 'not_configured' | 'skipped';

interface FirestoreValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  timestampValue?: string;
  nullValue?: null;
}

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

interface BetaTesterRecord {
  id: string;
  fullName: string;
  email: string;
  emailCanonical: string;
  country: string;
  deviceManufacturer: string;
  deviceModel: string;
  androidVersion: string;
  testingAgreement: boolean;
  additionalFeedback: string;
  status: BetaStatus;
  createdAt: string;
  updatedAt: string;
  adminNotes: string;
  invitedAt: string | null;
  notificationStatus: NotificationStatus;
  notificationError: string;
  notificationAttempts: number;
  lastNotificationAt: string | null;
  applicantEmailStatus: ApplicantEmailStatus;
  source: 'worker' | 'web';
}

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
}

interface DecodedFirebaseToken {
  uid: string;
  authTime: number;
  email?: string;
  emailVerified: boolean;
}

const GOOGLE_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const IDENTITY_TOOLKIT_BASE = 'https://identitytoolkit.googleapis.com/v1/projects';
const RESEND_API_URL = 'https://api.resend.com/emails';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/datastore',
  'https://www.googleapis.com/auth/identitytoolkit',
].join(' ');

const DEFAULT_ADMIN_EMAIL = 'auracommunityact@gmail.com';
const DEFAULT_DASHBOARD_URL = 'https://veyra.auracommunityact.me/admin/beta-testers/';
const ALLOWED_STATUSES: ReadonlySet<BetaStatus> = new Set([
  'pending',
  'approved',
  'rejected',
  'invited',
  'joined',
  'completed',
]);
const TESTER_ID_PATTERN = /^[a-zA-Z0-9_\-]{16,128}$/;
const UID_PATTERN = /^[a-zA-Z0-9_\-]{1,128}$/;
const GMAIL_PATTERN = /^[a-zA-Z0-9._%+\-]+@(gmail|googlemail)\.com$/;
const MAX_REGISTER_BODY_BYTES = 16384;
const MAX_ADMIN_BODY_BYTES = 8192;
const MAX_FETCH_PAGES = 10;
const PAGE_SIZE = 200;

let jwkCache: { keys: Map<string, CryptoKey>; expiresAtMs: number } | null = null;
let accessTokenCache: { token: string; expiresAtMs: number } | null = null;

// ---------------------------------------------------------------------------
// Security & HTTP Helpers
// ---------------------------------------------------------------------------

function parseAllowedOrigins(raw: string | undefined): Set<string> {
  const source = raw && raw.trim().length > 0 ? raw : 'https://veyra.auracommunityact.me';
  return new Set(
    source
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  );
}

function buildHeaders(
  corsOrigin: string | null,
  contentType = 'application/json; charset=utf-8'
): Headers {
  const headers = new Headers({
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (corsOrigin) {
    headers.set('Access-Control-Allow-Origin', corsOrigin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    headers.set('Access-Control-Max-Age', '600');
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsOrigin: string | null
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: buildHeaders(corsOrigin),
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeErrorMessage(err: unknown, maxLen = 500): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/re_[A-Za-z0-9_]+/g, '[redacted]')
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [redacted]')
    .slice(0, maxLen);
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(hashBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function stringToBase64Url(input: string): string {
  return uint8ArrayToBase64Url(new TextEncoder().encode(input));
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, '\n');
  const base64Body = normalized
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  if (!base64Body) {
    throw new Error('Service-account private key secret is empty or malformed.');
  }
  const bytes = base64UrlToUint8Array(base64Body.replace(/\+/g, '-').replace(/\//g, '_'));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  return match ? Math.max(60, Number(match[1])) : 3600;
}

function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+([^\s]+)$/);
  return match ? match[1] : null;
}

async function readJsonBody(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader && Number(contentLengthHeader) > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }
  let raw = '';
  try {
    raw = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }
  if (raw.length > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Request body must be a JSON object.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Request body must be valid JSON.' };
  }
}

// ---------------------------------------------------------------------------
// Gmail Normalization & Validation
// ---------------------------------------------------------------------------

function normalizeAndValidateGmail(
  rawEmail: string
): { valid: true; normalized: string; canonical: string } | { valid: false; error: string } {
  const trimmed = rawEmail.trim().toLowerCase();
  if (trimmed.length < 10 || trimmed.length > 254 || !GMAIL_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: 'Please enter a valid Google Account Gmail address (@gmail.com).',
    };
  }

  const atIndex = trimmed.indexOf('@');
  const localPart = trimmed.slice(0, atIndex);
  if (
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    localPart.length < 1
  ) {
    return { valid: false, error: 'Please enter a valid Gmail address format.' };
  }

  // Canonicalize Gmail for duplicate checking (ignore dots, +tags, googlemail alias)
  const withoutTag = localPart.split('+')[0];
  const canonicalLocal = withoutTag.replace(/\./g, '');
  if (canonicalLocal.length < 1) {
    return { valid: false, error: 'Please enter a valid Gmail address.' };
  }

  return {
    valid: true,
    normalized: trimmed,
    canonical: `${canonicalLocal}@gmail.com`,
  };
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanMultilineText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

// ---------------------------------------------------------------------------
// CSV Export (Formula-Injection Protected)
// ---------------------------------------------------------------------------

function neutralizeCsvFormula(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

function escapeCsvCell(raw: string): string {
  const safe = neutralizeCsvFormula(raw);
  return `"${safe.replace(/"/g, '""')}"`;
}

function buildCsv(records: BetaTesterRecord[]): string {
  const headers = [
    'ID',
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
  const rows = records.map((r) =>
    [
      r.id,
      r.fullName,
      r.email,
      r.country,
      r.deviceManufacturer,
      r.deviceModel,
      r.androidVersion,
      r.status,
      r.createdAt,
      r.updatedAt,
      r.invitedAt || '',
      r.notificationStatus,
      r.applicantEmailStatus,
      r.additionalFeedback,
      r.adminNotes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

// ---------------------------------------------------------------------------
// Firebase Auth & Service-Account OAuth2
// ---------------------------------------------------------------------------

async function getGooglePublicKey(kid: string): Promise<CryptoKey | null> {
  const nowMs = Date.now();
  if (jwkCache && nowMs < jwkCache.expiresAtMs) {
    const cached = jwkCache.keys.get(kid);
    if (cached) return cached;
  }

  const response = await fetch(GOOGLE_JWK_URL, {
    cf: { cacheTtl: 3600, cacheEverything: true },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch Google JWKs (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as { keys?: JwkKey[] };
  const keysMap = new Map<string, CryptoKey>();
  for (const jwk of data.keys || []) {
    if (jwk.kid && jwk.kty === 'RSA' && jwk.n && jwk.e) {
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      keysMap.set(jwk.kid, cryptoKey);
    }
  }

  jwkCache = {
    keys: keysMap,
    expiresAtMs: nowMs + parseMaxAgeSeconds(response.headers.get('Cache-Control')) * 1000,
  };
  return keysMap.get(kid) || null;
}

async function verifyFirebaseIdToken(
  idToken: string,
  projectId: string
): Promise<DecodedFirebaseToken> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT.');

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(headerB64))) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Invalid JWT header.');
  }

  const publicKey = await getGooglePublicKey(header.kid);
  if (!publicKey) throw new Error('Unknown signing key.');

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const sigBytes = base64UrlToUint8Array(signatureB64);
  const sigBuf = sigBytes.buffer.slice(
    sigBytes.byteOffset,
    sigBytes.byteOffset + sigBytes.byteLength
  ) as ArrayBuffer;
  const verified = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    publicKey,
    sigBuf,
    signingInput
  );
  if (!verified) throw new Error('Invalid JWT signature.');

  const payload = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(payloadB64))) as {
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    auth_time?: unknown;
    email?: unknown;
    email_verified?: unknown;
  };

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) throw new Error('Invalid token audience.');
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Invalid token issuer.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) {
    throw new Error('Token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + 60) {
    throw new Error('Invalid token issued-at time.');
  }
  if (typeof payload.sub !== 'string' || !UID_PATTERN.test(payload.sub)) {
    throw new Error('Invalid token subject UID.');
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSeconds + 60) {
    throw new Error('Invalid token auth_time.');
  }

  return {
    uid: payload.sub,
    authTime: payload.auth_time,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: payload.email_verified === true,
  };
}

async function getServiceAccountAccessToken(env: Env): Promise<string> {
  if (!env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    throw new Error('Missing Firebase service-account Worker secrets.');
  }

  const nowMs = Date.now();
  if (accessTokenCache && nowMs < accessTokenCache.expiresAtMs) {
    return accessTokenCache.token;
  }

  const nowSeconds = Math.floor(nowMs / 1000);
  const header = stringToBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = stringToBase64Url(
    JSON.stringify({
      iss: env.FIREBASE_CLIENT_EMAIL,
      sub: env.FIREBASE_CLIENT_EMAIL,
      aud: GOOGLE_TOKEN_URL,
      scope: OAUTH_SCOPES,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    })
  );

  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(env.FIREBASE_PRIVATE_KEY),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signingInput = new TextEncoder().encode(`${header}.${claimSet}`);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, signingInput);
  const assertion = `${header}.${claimSet}.${uint8ArrayToBase64Url(new Uint8Array(signature))}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Service-account OAuth2 exchange failed (HTTP ${tokenRes.status}).`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!tokenData.access_token) {
    throw new Error('OAuth2 response did not include an access token.');
  }

  accessTokenCache = {
    token: tokenData.access_token,
    expiresAtMs: nowMs + Math.max(60, (tokenData.expires_in || 3600) - 60) * 1000,
  };
  return tokenData.access_token;
}

async function assertTokenNotRevoked(
  decoded: DecodedFirebaseToken,
  projectId: string,
  accessToken: string
): Promise<boolean> {
  const response = await fetch(`${IDENTITY_TOOLKIT_BASE}/${projectId}/accounts:lookup`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ localId: [decoded.uid] }),
  });
  if (!response.ok) {
    throw new Error(`Identity Toolkit lookup failed (HTTP ${response.status}).`);
  }
  const data = (await response.json()) as {
    users?: Array<{ localId?: string; disabled?: boolean; validSince?: string }>;
  };
  const user = data.users?.[0];
  if (!user || user.localId !== decoded.uid || user.disabled === true) {
    return false;
  }
  if (user.validSince) {
    const validSince = Number(user.validSince);
    if (Number.isFinite(validSince) && validSince > decoded.authTime) {
      return false;
    }
  }
  return true;
}

function getFirestoreBaseUrl(env: Env): string {
  const dbId = env.FIRESTORE_DATABASE_ID || '(default)';
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    env.FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(dbId)}/documents`;
}

async function verifyAdminRequest(
  request: Request,
  env: Env
): Promise<
  | { ok: true; decoded: DecodedFirebaseToken; accessToken: string }
  | { ok: false; status: number; code: string; error: string }
> {
  const idToken = extractBearerToken(request.headers.get('Authorization'));
  if (!idToken) {
    return {
      ok: false,
      status: 401,
      code: 'MISSING_TOKEN',
      error: 'Administrator sign-in is required.',
    };
  }

  let decoded: DecodedFirebaseToken;
  try {
    decoded = await verifyFirebaseIdToken(idToken, env.FIREBASE_PROJECT_ID);
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
      error: 'Authentication token is invalid or expired. Please sign in again.',
    };
  }

  if (!decoded.emailVerified || !decoded.email) {
    return {
      ok: false,
      status: 403,
      code: 'EMAIL_NOT_VERIFIED',
      error: 'A verified Google account email is required for admin access.',
    };
  }

  let accessToken: string;
  try {
    accessToken = await getServiceAccountAccessToken(env);
    const active = await assertTokenNotRevoked(decoded, env.FIREBASE_PROJECT_ID, accessToken);
    if (!active) {
      return {
        ok: false,
        status: 401,
        code: 'TOKEN_REVOKED',
        error: 'Session is no longer active. Please sign in again.',
      };
    }
  } catch (err) {
    console.error('[veyra-beta-api] Admin auth verification error:', sanitizeErrorMessage(err));
    return {
      ok: false,
      status: 500,
      code: 'AUTH_CHECK_FAILED',
      error: 'Unable to verify administrator credentials right now.',
    };
  }

  const authorizedEmail = (env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  if (decoded.email.toLowerCase() === authorizedEmail) {
    return { ok: true, decoded, accessToken };
  }

  // Secondary check: server-managed `/admins/{uid}` allowlist doc
  const adminDocRes = await fetch(
    `${getFirestoreBaseUrl(env)}/admins/${encodeURIComponent(decoded.uid)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (adminDocRes.status === 200) {
    return { ok: true, decoded, accessToken };
  }

  return {
    ok: false,
    status: 403,
    code: 'FORBIDDEN',
    error: 'You do not have administrator permission to access beta tester records.',
  };
}

// ---------------------------------------------------------------------------
// Firestore Mapping & Helpers
// ---------------------------------------------------------------------------

function docToBetaTester(doc: FirestoreDocument): BetaTesterRecord | null {
  const f = doc.fields;
  if (!f) return null;
  const pathId = doc.name ? doc.name.split('/').pop() || '' : '';
  const id = f.id?.stringValue || pathId;
  if (!id) return null;

  const rawStatus = f.status?.stringValue as BetaStatus | undefined;
  const status: BetaStatus = rawStatus && ALLOWED_STATUSES.has(rawStatus) ? rawStatus : 'pending';
  const rawNotif = f.notificationStatus?.stringValue as NotificationStatus | undefined;
  const notificationStatus: NotificationStatus =
    rawNotif === 'sent' || rawNotif === 'failed' || rawNotif === 'not_configured'
      ? rawNotif
      : 'pending';
  const rawAppEmail = f.applicantEmailStatus?.stringValue as ApplicantEmailStatus | undefined;
  const applicantEmailStatus: ApplicantEmailStatus =
    rawAppEmail === 'sent' ||
    rawAppEmail === 'failed' ||
    rawAppEmail === 'not_configured' ||
    rawAppEmail === 'skipped'
      ? rawAppEmail
      : 'pending';

  return {
    id,
    fullName: f.fullName?.stringValue || '',
    email: f.email?.stringValue || '',
    emailCanonical: f.emailCanonical?.stringValue || '',
    country: f.country?.stringValue || '',
    deviceManufacturer: f.deviceManufacturer?.stringValue || '',
    deviceModel: f.deviceModel?.stringValue || '',
    androidVersion: f.androidVersion?.stringValue || '',
    testingAgreement: f.testingAgreement?.booleanValue === true,
    additionalFeedback: f.additionalFeedback?.stringValue || '',
    status,
    createdAt: f.createdAt?.timestampValue || doc.createTime || new Date().toISOString(),
    updatedAt: f.updatedAt?.timestampValue || doc.updateTime || new Date().toISOString(),
    adminNotes: f.adminNotes?.stringValue || '',
    invitedAt: f.invitedAt?.timestampValue || null,
    notificationStatus,
    notificationError: f.notificationError?.stringValue || '',
    notificationAttempts: Number(f.notificationAttempts?.integerValue || '0'),
    lastNotificationAt: f.lastNotificationAt?.timestampValue || null,
    applicantEmailStatus,
    source: f.source?.stringValue === 'web' ? 'web' : 'worker',
  };
}

function recordToFirestoreFields(record: BetaTesterRecord): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {
    id: { stringValue: record.id },
    fullName: { stringValue: record.fullName },
    email: { stringValue: record.email },
    emailCanonical: { stringValue: record.emailCanonical },
    country: { stringValue: record.country },
    deviceManufacturer: { stringValue: record.deviceManufacturer },
    deviceModel: { stringValue: record.deviceModel },
    androidVersion: { stringValue: record.androidVersion },
    testingAgreement: { booleanValue: record.testingAgreement },
    additionalFeedback: { stringValue: record.additionalFeedback },
    status: { stringValue: record.status },
    createdAt: { timestampValue: record.createdAt },
    updatedAt: { timestampValue: record.updatedAt },
    adminNotes: { stringValue: record.adminNotes },
    notificationStatus: { stringValue: record.notificationStatus },
    notificationError: { stringValue: record.notificationError },
    notificationAttempts: { integerValue: String(record.notificationAttempts) },
    applicantEmailStatus: { stringValue: record.applicantEmailStatus },
    source: { stringValue: record.source },
  };
  if (record.invitedAt) {
    fields.invitedAt = { timestampValue: record.invitedAt };
  }
  if (record.lastNotificationAt) {
    fields.lastNotificationAt = { timestampValue: record.lastNotificationAt };
  }
  return fields;
}

async function listAllBetaTesters(
  baseUrl: string,
  accessToken: string
): Promise<BetaTesterRecord[]> {
  const items: BetaTesterRecord[] = [];
  let pageToken: string | undefined;

  for (let i = 0; i < MAX_FETCH_PAGES; i += 1) {
    const url = new URL(`${baseUrl}/beta_testers`);
    url.searchParams.set('pageSize', String(PAGE_SIZE));
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Firestore list beta_testers failed (HTTP ${res.status}).`);
    }

    const payload = (await res.json()) as {
      documents?: FirestoreDocument[];
      nextPageToken?: string;
    };
    for (const doc of payload.documents || []) {
      const parsed = docToBetaTester(doc);
      if (parsed) items.push(parsed);
    }

    if (!payload.nextPageToken) break;
    pageToken = payload.nextPageToken;
  }

  return items;
}

function computeStats(records: BetaTesterRecord[]): Record<string, number> {
  const stats = {
    total: records.length,
    pending: 0,
    approved: 0,
    rejected: 0,
    invited: 0,
    joined: 0,
    completed: 0,
    notificationFailed: 0,
  };
  for (const r of records) {
    stats[r.status] += 1;
    if (r.notificationStatus === 'failed') stats.notificationFailed += 1;
  }
  return stats;
}

function filterAndSort(
  records: BetaTesterRecord[],
  params: { status?: string; country?: string; search?: string; sort?: string }
): BetaTesterRecord[] {
  const statusFilter = (params.status || '').trim().toLowerCase();
  const countryFilter = (params.country || '').trim().toLowerCase();
  const search = (params.search || '').trim().toLowerCase();
  const sortOrder = params.sort === 'oldest' ? 'oldest' : 'newest';

  const filtered = records.filter((r) => {
    if (statusFilter && statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (countryFilter && countryFilter !== 'all' && r.country.toLowerCase() !== countryFilter) {
      return false;
    }
    if (search) {
      const matchName = r.fullName.toLowerCase().includes(search);
      const matchEmail = r.email.toLowerCase().includes(search);
      const matchDevice = `${r.deviceManufacturer} ${r.deviceModel}`.toLowerCase().includes(search);
      if (!matchName && !matchEmail && !matchDevice) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
    return sortOrder === 'oldest' ? -diff : diff;
  });

  return filtered;
}

async function patchBetaTesterFields(
  baseUrl: string,
  accessToken: string,
  testerId: string,
  fields: Record<string, FirestoreValue>,
  fieldPaths: string[]
): Promise<BetaTesterRecord> {
  const url = new URL(`${baseUrl}/beta_testers/${encodeURIComponent(testerId)}`);
  for (const path of fieldPaths) {
    url.searchParams.append('updateMask.fieldPaths', path);
  }
  const res = await fetch(url.toString(), {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Firestore patch failed (HTTP ${res.status}).`);
  }
  const updatedDoc = (await res.json()) as FirestoreDocument;
  const parsed = docToBetaTester(updatedDoc);
  if (!parsed) throw new Error('Unable to parse updated beta tester record.');
  return parsed;
}

// ---------------------------------------------------------------------------
// Rate Limiting & Turnstile Abuse Protection
// ---------------------------------------------------------------------------

async function checkAndIncrementRateLimit(
  baseUrl: string,
  accessToken: string,
  bucketKey: string,
  windowStartSeconds: number,
  ttlSeconds: number,
  maxAllowed: number
): Promise<boolean> {
  const docUrl = `${baseUrl}/beta_rate_limits/${encodeURIComponent(bucketKey)}`;
  const getRes = await fetch(docUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  let currentCount = 0;
  if (getRes.status === 200) {
    const doc = (await getRes.json()) as FirestoreDocument;
    const storedWindow = Number(doc.fields?.windowStart?.integerValue || '0');
    if (storedWindow === windowStartSeconds) {
      currentCount = Number(doc.fields?.count?.integerValue || '0');
    }
  } else if (getRes.status !== 404) {
    throw new Error(`Rate limit read failed (HTTP ${getRes.status}).`);
  }

  if (currentCount >= maxAllowed) {
    return false;
  }

  const expiresAtIso = new Date((windowStartSeconds + ttlSeconds) * 1000).toISOString();
  const patchRes = await fetch(docUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        count: { integerValue: String(currentCount + 1) },
        windowStart: { integerValue: String(windowStartSeconds) },
        expiresAt: { timestampValue: expiresAtIso },
      },
    }),
  });
  if (!patchRes.ok) {
    throw new Error(`Rate limit write failed (HTTP ${patchRes.status}).`);
  }

  return true;
}

async function verifyTurnstileToken(
  token: string,
  secretKey: string,
  remoteIp: string | null
): Promise<boolean> {
  const formData = new URLSearchParams({
    secret: secretKey,
    response: token,
  });
  if (remoteIp) formData.set('remoteip', remoteIp);

  const res = await fetch(TURNSTILE_VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData,
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

// ---------------------------------------------------------------------------
// Server-Side Email Notifications (Resend REST API)
// ---------------------------------------------------------------------------

async function sendResendEmail(
  env: Env,
  payload: { to: string; subject: string; text: string; html: string }
): Promise<{ status: 'sent' | 'failed' | 'not_configured'; error: string }> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return {
      status: 'not_configured',
      error: 'Email provider secrets (RESEND_API_KEY / EMAIL_FROM) are not configured.',
    };
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [payload.to],
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      }),
    });

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errBody = (await res.json()) as { message?: string; name?: string };
        if (errBody.message) detail = `${detail}: ${errBody.message}`;
      } catch {
        // Keep HTTP status only
      }
      return { status: 'failed', error: sanitizeErrorMessage(detail) };
    }

    return { status: 'sent', error: '' };
  } catch (err) {
    return { status: 'failed', error: sanitizeErrorMessage(err) };
  }
}

async function sendAdminNotificationEmail(
  env: Env,
  record: BetaTesterRecord
): Promise<{ status: NotificationStatus; error: string }> {
  const recipient = (env.ADMIN_NOTIFICATION_EMAIL || env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim();
  const dashboardUrl = (env.ADMIN_DASHBOARD_URL || DEFAULT_DASHBOARD_URL).trim();

  const text = [
    'New VEYRA Beta Tester Registration',
    '',
    `Applicant Name: ${record.fullName}`,
    `Gmail Address: ${record.email}`,
    `Country: ${record.country}`,
    `Android Device: ${record.deviceManufacturer} ${record.deviceModel}`,
    `Android Version: ${record.androidVersion}`,
    `Registration Timestamp (UTC): ${record.createdAt}`,
    record.additionalFeedback ? `Additional Feedback: ${record.additionalFeedback}` : '',
    '',
    `Review in Admin Dashboard: ${dashboardUrl}`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#080910; color:#f1f5f9; padding:24px; border-radius:12px;">
      <h2 style="margin:0 0 12px; color:#38E8FF;">New VEYRA Beta Tester Registration</h2>
      <p style="margin:0 0 16px; color:#cbd5e1; font-size:14px;">A new tester has applied for the VEYRA Browser Closed Beta program.</p>
      <table style="width:100%; border-collapse:collapse; font-size:14px; color:#e2e8f0;">
        <tr><td style="padding:8px 0; color:#94a3b8; width:190px;">Applicant Name</td><td style="padding:8px 0;"><strong>${escapeHtml(record.fullName)}</strong></td></tr>
        <tr><td style="padding:8px 0; color:#94a3b8;">Gmail Address</td><td style="padding:8px 0;">${escapeHtml(record.email)}</td></tr>
        <tr><td style="padding:8px 0; color:#94a3b8;">Country</td><td style="padding:8px 0;">${escapeHtml(record.country)}</td></tr>
        <tr><td style="padding:8px 0; color:#94a3b8;">Android Device Model</td><td style="padding:8px 0;">${escapeHtml(record.deviceManufacturer)} ${escapeHtml(record.deviceModel)}</td></tr>
        <tr><td style="padding:8px 0; color:#94a3b8;">Android Version</td><td style="padding:8px 0;">${escapeHtml(record.androidVersion)}</td></tr>
        <tr><td style="padding:8px 0; color:#94a3b8;">Registration Timestamp</td><td style="padding:8px 0;">${escapeHtml(record.createdAt)}</td></tr>
      </table>
      ${
        record.additionalFeedback
          ? `<div style="margin-top:16px; padding:12px; background:#10121d; border-radius:8px; font-size:13px; color:#cbd5e1;"><strong style="color:#ffffff;">Additional Feedback:</strong><br/>${escapeHtml(record.additionalFeedback).replace(/\n/g, '<br/>')}</div>`
          : ''
      }
      <p style="margin:24px 0 0;">
        <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block; background:#0077E6; color:#ffffff; text-decoration:none; padding:10px 18px; border-radius:8px; font-weight:600; font-size:14px;">Open Admin Dashboard</a>
      </p>
    </div>
  `;

  return sendResendEmail(env, {
    to: recipient,
    subject: 'New VEYRA Closed Beta Tester Registration',
    text,
    html,
  });
}

async function sendApplicantConfirmationEmail(
  env: Env,
  record: BetaTesterRecord
): Promise<{ status: ApplicantEmailStatus; error: string }> {
  if (env.SEND_APPLICANT_CONFIRMATION !== 'true') {
    return { status: 'skipped', error: '' };
  }

  const text = [
    `Hello ${record.fullName},`,
    '',
    'Your VEYRA Closed Beta application has been received.',
    '',
    'Please note that submitting this application confirms registration only and does not guarantee immediate acceptance into the Closed Beta program.',
    'If selected, our team will contact you with instructions to join VEYRA Browser testing through Google Play.',
    '',
    `Registered Gmail: ${record.email}`,
    `Device: ${record.deviceManufacturer} ${record.deviceModel} (${record.androidVersion})`,
    `Submitted At (UTC): ${record.createdAt}`,
    '',
    'Thank you for your interest in VEYRA Browser,',
    'Aura Community ACT',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#080910; color:#f1f5f9; padding:24px; border-radius:12px;">
      <h2 style="margin:0 0 12px; color:#38E8FF;">Your VEYRA Closed Beta Application Has Been Received</h2>
      <p style="margin:0 0 12px; color:#e2e8f0; font-size:14px;">Hello ${escapeHtml(record.fullName)},</p>
      <p style="margin:0 0 12px; color:#cbd5e1; font-size:14px;">Thank you for applying to the VEYRA Browser Closed Beta program. This email confirms we have received your application.</p>
      <p style="margin:0 0 16px; color:#cbd5e1; font-size:14px;"><strong>Please note:</strong> Submitting an application does not guarantee immediate acceptance. If selected, our team will contact you with instructions to join testing through Google Play.</p>
      <div style="padding:12px; background:#10121d; border-radius:8px; font-size:13px; color:#cbd5e1;">
        <div><strong style="color:#fff;">Gmail:</strong> ${escapeHtml(record.email)}</div>
        <div><strong style="color:#fff;">Device:</strong> ${escapeHtml(record.deviceManufacturer)} ${escapeHtml(record.deviceModel)} (${escapeHtml(record.androidVersion)})</div>
        <div><strong style="color:#fff;">Submitted (UTC):</strong> ${escapeHtml(record.createdAt)}</div>
      </div>
      <p style="margin:20px 0 0; color:#94a3b8; font-size:12px;">Aura Community ACT · VEYRA Browser</p>
    </div>
  `;

  return sendResendEmail(env, {
    to: record.email,
    subject: 'Your VEYRA Closed Beta Application Has Been Received',
    text,
    html,
  });
}

// ---------------------------------------------------------------------------
// Main Worker Router
// ---------------------------------------------------------------------------

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const originHeader = request.headers.get('Origin');
    const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);

    // Strict CORS — never emit wildcard '*' on API endpoints
    let corsOrigin: string | null = null;
    if (originHeader) {
      if (!allowedOrigins.has(originHeader)) {
        return jsonResponse(
          { ok: false, error: 'Origin is not permitted to access this API.' },
          403,
          null
        );
      }
      corsOrigin = originHeader;
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: buildHeaders(corsOrigin) });
    }

    // 1. Health endpoint (never exposes secrets or admin email)
    if (url.pathname === '/health' && request.method === 'GET') {
      return jsonResponse(
        {
          ok: true,
          service: 'veyra-beta-api',
          projectId: env.FIREBASE_PROJECT_ID,
          databaseId: env.FIRESTORE_DATABASE_ID,
          emailConfigured: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
          turnstileEnabled: Boolean(env.TURNSTILE_SECRET_KEY),
        },
        200,
        corsOrigin
      );
    }

    // 2. Public Closed Beta Registration endpoint
    if (url.pathname === '/api/beta/register') {
      if (request.method !== 'POST') {
        return jsonResponse({ ok: false, error: 'Method not allowed. Use POST.' }, 405, corsOrigin);
      }

      const bodyResult = await readJsonBody(request, MAX_REGISTER_BODY_BYTES);
      if (!bodyResult.ok) {
        return jsonResponse(
          { ok: false, code: 'INVALID_REQUEST', error: bodyResult.error },
          bodyResult.status,
          corsOrigin
        );
      }
      const input = bodyResult.data;

      // Honeypot check — reject automated bots silently
      if (typeof input.website === 'string' && input.website.trim().length > 0) {
        return jsonResponse(
          { ok: false, code: 'INVALID_SUBMISSION', error: 'Unable to process this submission.' },
          400,
          corsOrigin
        );
      }

      // Optional Cloudflare Turnstile verification
      const clientIp = request.headers.get('CF-Connecting-IP');
      if (env.TURNSTILE_SECRET_KEY) {
        const turnstileToken =
          typeof input.turnstileToken === 'string' ? input.turnstileToken.trim() : '';
        if (!turnstileToken) {
          return jsonResponse(
            {
              ok: false,
              code: 'CAPTCHA_REQUIRED',
              error: 'Please complete the human verification challenge.',
            },
            400,
            corsOrigin
          );
        }
        const captchaOk = await verifyTurnstileToken(
          turnstileToken,
          env.TURNSTILE_SECRET_KEY,
          clientIp
        );
        if (!captchaOk) {
          return jsonResponse(
            {
              ok: false,
              code: 'CAPTCHA_FAILED',
              error: 'Human verification failed. Please retry and submit again.',
            },
            403,
            corsOrigin
          );
        }
      }

      // Server-side field validation (never trust frontend status/role/notes)
      const fullName = cleanText(input.fullName, 100);
      const emailCheck = normalizeAndValidateGmail(
        typeof input.email === 'string' ? input.email : ''
      );
      const country = cleanText(input.country, 80);
      const deviceManufacturer = cleanText(input.deviceManufacturer, 80);
      const deviceModel = cleanText(input.deviceModel, 100);
      const androidVersion = cleanText(input.androidVersion, 40);
      const additionalFeedback = cleanMultilineText(input.additionalFeedback, 2000);
      const testingAgreement = input.testingAgreement === true;

      const fieldErrors: Record<string, string> = {};
      if (fullName.length < 2) fieldErrors.fullName = 'Please enter your full name.';
      if (!emailCheck.valid) fieldErrors.email = emailCheck.error;
      if (country.length < 2) fieldErrors.country = 'Please select or enter your country.';
      if (deviceManufacturer.length < 2) {
        fieldErrors.deviceManufacturer = 'Please select or enter your Android device manufacturer.';
      }
      if (deviceModel.length < 2) fieldErrors.deviceModel = 'Please enter your Android device model.';
      if (androidVersion.length < 1) {
        fieldErrors.androidVersion = 'Please select your Android version.';
      }
      if (!testingAgreement) {
        fieldErrors.testingAgreement =
          'You must agree to participate in Closed Beta testing and provide feedback.';
      }

      if (Object.keys(fieldErrors).length > 0 || !emailCheck.valid) {
        return jsonResponse(
          {
            ok: false,
            code: 'VALIDATION_ERROR',
            error: 'Please review the highlighted fields and try again.',
            fieldErrors,
          },
          400,
          corsOrigin
        );
      }

      let accessToken: string;
      try {
        accessToken = await getServiceAccountAccessToken(env);
      } catch (err) {
        console.error('[veyra-beta-api] Service account token error:', sanitizeErrorMessage(err));
        return jsonResponse(
          {
            ok: false,
            code: 'SERVER_CONFIG_ERROR',
            error: 'The registration service is temporarily unavailable. Please try again later.',
          },
          500,
          corsOrigin
        );
      }

      const firestoreBaseUrl = getFirestoreBaseUrl(env);

      // Server-side rate limiting using salted SHA-256 hash of client IP (no raw IP stored)
      try {
        const nowSec = Math.floor(Date.now() / 1000);
        const hourBucket = Math.floor(nowSec / 3600);
        const dayBucket = Math.floor(nowSec / 86400);
        const ipSource = clientIp || 'unknown';
        const ipHash = (await sha256Hex(`${env.FIREBASE_PROJECT_ID}:beta-rl:${ipSource}`)).slice(
          0,
          32
        );
        const maxPerHour = Math.max(1, Number(env.RATE_LIMIT_PER_HOUR || '5'));
        const maxPerDay = Math.max(maxPerHour, Number(env.RATE_LIMIT_PER_DAY || '20'));

        const hourAllowed = await checkAndIncrementRateLimit(
          firestoreBaseUrl,
          accessToken,
          `h_${hourBucket}_${ipHash}`,
          hourBucket * 3600,
          7200,
          maxPerHour
        );
        const dayAllowed = hourAllowed
          ? await checkAndIncrementRateLimit(
              firestoreBaseUrl,
              accessToken,
              `d_${dayBucket}_${ipHash}`,
              dayBucket * 86400,
              172800,
              maxPerDay
            )
          : false;

        if (!hourAllowed || !dayAllowed) {
          return jsonResponse(
            {
              ok: false,
              code: 'RATE_LIMITED',
              error: 'Too many registration attempts from your network. Please try again later.',
            },
            429,
            corsOrigin
          );
        }
      } catch (err) {
        console.error('[veyra-beta-api] Rate limit check error:', sanitizeErrorMessage(err));
      }

      // Atomic duplicate check using deterministic SHA-256 doc ID of canonicalized Gmail
      const testerId = await sha256Hex(emailCheck.canonical);
      const nowIso = new Date().toISOString();

      const newRecord: BetaTesterRecord = {
        id: testerId,
        fullName,
        email: emailCheck.normalized,
        emailCanonical: emailCheck.canonical,
        country,
        deviceManufacturer,
        deviceModel,
        androidVersion,
        testingAgreement: true,
        additionalFeedback,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
        adminNotes: '',
        invitedAt: null,
        notificationStatus: 'pending',
        notificationError: '',
        notificationAttempts: 0,
        lastNotificationAt: null,
        applicantEmailStatus: env.SEND_APPLICANT_CONFIRMATION === 'true' ? 'pending' : 'skipped',
        source: 'worker',
      };

      const createUrl = `${firestoreBaseUrl}/beta_testers?documentId=${encodeURIComponent(testerId)}`;
      const createRes = await fetch(createUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fields: recordToFirestoreFields(newRecord) }),
      });

      if (createRes.status === 409) {
        return jsonResponse(
          {
            ok: false,
            code: 'DUPLICATE_EMAIL',
            error:
              'This Gmail address is already registered for the VEYRA Closed Beta program.',
          },
          409,
          corsOrigin
        );
      }

      if (!createRes.ok) {
        console.error(
          '[veyra-beta-api] Firestore createDocument failed:',
          createRes.status
        );
        return jsonResponse(
          {
            ok: false,
            code: 'STORAGE_ERROR',
            error: 'Could not save your application right now. Please try again later.',
          },
          500,
          corsOrigin
        );
      }

      // Send email notifications WITHOUT ever failing registration if email fails or is unconfigured
      const adminEmailResult = await sendAdminNotificationEmail(env, newRecord);
      const applicantEmailResult = await sendApplicantConfirmationEmail(env, newRecord);
      const attemptTimeIso = new Date().toISOString();

      try {
        await patchBetaTesterFields(
          firestoreBaseUrl,
          accessToken,
          testerId,
          {
            notificationStatus: { stringValue: adminEmailResult.status },
            notificationError: { stringValue: adminEmailResult.error.slice(0, 500) },
            notificationAttempts: { integerValue: '1' },
            lastNotificationAt: { timestampValue: attemptTimeIso },
            applicantEmailStatus: { stringValue: applicantEmailResult.status },
            updatedAt: { timestampValue: attemptTimeIso },
          },
          [
            'notificationStatus',
            'notificationError',
            'notificationAttempts',
            'lastNotificationAt',
            'applicantEmailStatus',
            'updatedAt',
          ]
        );
      } catch (err) {
        console.error('[veyra-beta-api] Failed to persist notification status:', sanitizeErrorMessage(err));
      }

      return jsonResponse(
        {
          ok: true,
          message:
            'Your VEYRA Closed Beta application has been submitted successfully. Our team will review your application and contact you if selected.',
          status: 'pending',
          notificationStatus: adminEmailResult.status,
        },
        201,
        corsOrigin
      );
    }

    // 3. Protected Admin Routes (`/api/admin/beta-testers...`)
    if (url.pathname.startsWith('/api/admin/beta-testers')) {
      const authResult = await verifyAdminRequest(request, env);
      if (!authResult.ok) {
        return jsonResponse(
          { ok: false, code: authResult.code, error: authResult.error },
          authResult.status,
          corsOrigin
        );
      }

      const { accessToken } = authResult;
      const firestoreBaseUrl = getFirestoreBaseUrl(env);

      // GET /api/admin/beta-testers — list, filter, search, sort, paginate, stats
      if (url.pathname === '/api/admin/beta-testers' && request.method === 'GET') {
        try {
          const allRecords = await listAllBetaTesters(firestoreBaseUrl, accessToken);
          const stats = computeStats(allRecords);
          const countries = Array.from(new Set(allRecords.map((r) => r.country).filter(Boolean))).sort();

          const filtered = filterAndSort(allRecords, {
            status: url.searchParams.get('status') || undefined,
            country: url.searchParams.get('country') || undefined,
            search: url.searchParams.get('search') || undefined,
            sort: url.searchParams.get('sort') || undefined,
          });

          const page = Math.max(1, Number(url.searchParams.get('page') || '1') || 1);
          const pageSize = Math.min(
            200,
            Math.max(1, Number(url.searchParams.get('pageSize') || '25') || 25)
          );
          const start = (page - 1) * pageSize;
          const items = filtered.slice(start, start + pageSize);

          return jsonResponse(
            {
              ok: true,
              items,
              totalFiltered: filtered.length,
              page,
              pageSize,
              stats,
              countries,
              emailConfigured: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
            },
            200,
            corsOrigin
          );
        } catch (err) {
          console.error('[veyra-beta-api] Admin list error:', sanitizeErrorMessage(err));
          return jsonResponse(
            { ok: false, error: 'Failed to load beta tester registrations.' },
            500,
            corsOrigin
          );
        }
      }

      // POST /api/admin/beta-testers/export — CSV export (selected or filtered)
      if (url.pathname === '/api/admin/beta-testers/export' && request.method === 'POST') {
        const bodyResult = await readJsonBody(request, MAX_ADMIN_BODY_BYTES);
        if (!bodyResult.ok) {
          return jsonResponse({ ok: false, error: bodyResult.error }, bodyResult.status, corsOrigin);
        }
        try {
          const allRecords = await listAllBetaTesters(firestoreBaseUrl, accessToken);
          const ids = Array.isArray(bodyResult.data.ids)
            ? new Set(bodyResult.data.ids.filter((x): x is string => typeof x === 'string'))
            : null;
          let target = filterAndSort(allRecords, {
            status: typeof bodyResult.data.status === 'string' ? bodyResult.data.status : undefined,
            country:
              typeof bodyResult.data.country === 'string' ? bodyResult.data.country : undefined,
            search: typeof bodyResult.data.search === 'string' ? bodyResult.data.search : undefined,
            sort: typeof bodyResult.data.sort === 'string' ? bodyResult.data.sort : undefined,
          });
          if (ids && ids.size > 0) {
            target = allRecords.filter((r) => ids.has(r.id));
          }
          const csv = buildCsv(target);
          const headers = buildHeaders(corsOrigin, 'text/csv; charset=utf-8');
          headers.set(
            'Content-Disposition',
            `attachment; filename="veyra-beta-testers-${new Date().toISOString().slice(0, 10)}.csv"`
          );
          return new Response(csv, { status: 200, headers });
        } catch (err) {
          console.error('[veyra-beta-api] CSV export error:', sanitizeErrorMessage(err));
          return jsonResponse({ ok: false, error: 'Failed to export CSV.' }, 500, corsOrigin);
        }
      }

      // POST /api/admin/beta-testers/:id/retry-notification
      const retryMatch = url.pathname.match(/^\/api\/admin\/beta-testers\/([^/]+)\/retry-notification$/);
      if (retryMatch && request.method === 'POST') {
        const testerId = decodeURIComponent(retryMatch[1]);
        if (!TESTER_ID_PATTERN.test(testerId)) {
          return jsonResponse({ ok: false, error: 'Invalid tester ID.' }, 400, corsOrigin);
        }
        try {
          const getRes = await fetch(
            `${firestoreBaseUrl}/beta_testers/${encodeURIComponent(testerId)}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (getRes.status === 404) {
            return jsonResponse({ ok: false, error: 'Tester record not found.' }, 404, corsOrigin);
          }
          if (!getRes.ok) {
            throw new Error(`Firestore get failed (HTTP ${getRes.status}).`);
          }
          const record = docToBetaTester((await getRes.json()) as FirestoreDocument);
          if (!record) {
            return jsonResponse({ ok: false, error: 'Invalid tester record.' }, 500, corsOrigin);
          }

          const adminResult = await sendAdminNotificationEmail(env, record);
          const nowIso = new Date().toISOString();
          const updated = await patchBetaTesterFields(
            firestoreBaseUrl,
            accessToken,
            testerId,
            {
              notificationStatus: { stringValue: adminResult.status },
              notificationError: { stringValue: adminResult.error.slice(0, 500) },
              notificationAttempts: { integerValue: String(record.notificationAttempts + 1) },
              lastNotificationAt: { timestampValue: nowIso },
              updatedAt: { timestampValue: nowIso },
            },
            [
              'notificationStatus',
              'notificationError',
              'notificationAttempts',
              'lastNotificationAt',
              'updatedAt',
            ]
          );

          return jsonResponse({ ok: true, item: updated, emailResult: adminResult }, 200, corsOrigin);
        } catch (err) {
          console.error('[veyra-beta-api] Retry notification error:', sanitizeErrorMessage(err));
          return jsonResponse(
            { ok: false, error: 'Failed to retry email notification.' },
            500,
            corsOrigin
          );
        }
      }

      // Single-record routes: PATCH / DELETE /api/admin/beta-testers/:id
      const idMatch = url.pathname.match(/^\/api\/admin\/beta-testers\/([^/]+)$/);
      if (idMatch) {
        const testerId = decodeURIComponent(idMatch[1]);
        if (!TESTER_ID_PATTERN.test(testerId)) {
          return jsonResponse({ ok: false, error: 'Invalid tester ID.' }, 400, corsOrigin);
        }

        if (request.method === 'PATCH') {
          const bodyResult = await readJsonBody(request, MAX_ADMIN_BODY_BYTES);
          if (!bodyResult.ok) {
            return jsonResponse({ ok: false, error: bodyResult.error }, bodyResult.status, corsOrigin);
          }

          const allowedKeys = new Set(['status', 'adminNotes']);
          for (const key of Object.keys(bodyResult.data)) {
            if (!allowedKeys.has(key)) {
              return jsonResponse(
                { ok: false, error: `Field "${key}" cannot be updated.` },
                400,
                corsOrigin
              );
            }
          }

          const fieldsToUpdate: Record<string, FirestoreValue> = {};
          const fieldPaths: string[] = [];
          const nowIso = new Date().toISOString();

          if ('status' in bodyResult.data) {
            const nextStatus = bodyResult.data.status;
            if (typeof nextStatus !== 'string' || !ALLOWED_STATUSES.has(nextStatus as BetaStatus)) {
              return jsonResponse({ ok: false, error: 'Invalid status value.' }, 400, corsOrigin);
            }
            fieldsToUpdate.status = { stringValue: nextStatus };
            fieldPaths.push('status');

            // Record invitedAt when admin manually marks Invited (does NOT imply Joined)
            if (nextStatus === 'invited') {
              fieldsToUpdate.invitedAt = { timestampValue: nowIso };
              fieldPaths.push('invitedAt');
            }
          }

          if ('adminNotes' in bodyResult.data) {
            if (typeof bodyResult.data.adminNotes !== 'string') {
              return jsonResponse(
                { ok: false, error: 'adminNotes must be a string.' },
                400,
                corsOrigin
              );
            }
            fieldsToUpdate.adminNotes = {
              stringValue: cleanMultilineText(bodyResult.data.adminNotes, 2000),
            };
            fieldPaths.push('adminNotes');
          }

          if (fieldPaths.length === 0) {
            return jsonResponse({ ok: false, error: 'No valid update fields provided.' }, 400, corsOrigin);
          }

          fieldsToUpdate.updatedAt = { timestampValue: nowIso };
          fieldPaths.push('updatedAt');

          try {
            const updated = await patchBetaTesterFields(
              firestoreBaseUrl,
              accessToken,
              testerId,
              fieldsToUpdate,
              fieldPaths
            );
            return jsonResponse({ ok: true, item: updated }, 200, corsOrigin);
          } catch (err) {
            console.error('[veyra-beta-api] Admin patch error:', sanitizeErrorMessage(err));
            return jsonResponse({ ok: false, error: 'Failed to update tester record.' }, 500, corsOrigin);
          }
        }

        if (request.method === 'DELETE') {
          try {
            const delRes = await fetch(
              `${firestoreBaseUrl}/beta_testers/${encodeURIComponent(testerId)}`,
              {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${accessToken}` },
              }
            );
            if (!delRes.ok && delRes.status !== 404) {
              throw new Error(`Firestore delete failed (HTTP ${delRes.status}).`);
            }
            return jsonResponse({ ok: true, deleted: true, id: testerId }, 200, corsOrigin);
          } catch (err) {
            console.error('[veyra-beta-api] Admin delete error:', sanitizeErrorMessage(err));
            return jsonResponse({ ok: false, error: 'Failed to delete tester record.' }, 500, corsOrigin);
          }
        }

        return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, corsOrigin);
      }

      return jsonResponse({ ok: false, error: 'Not found.' }, 404, corsOrigin);
    }

    return jsonResponse({ ok: false, error: 'Not found.' }, 404, corsOrigin);
  },
};
