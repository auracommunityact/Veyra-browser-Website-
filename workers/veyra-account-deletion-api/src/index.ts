/**
 * VEYRA Browser — Secure Account Deletion Cloudflare Worker
 *
 * Uses ONLY Cloudflare Workers Free-compatible Web Standard APIs (fetch + Web Crypto).
 * No firebase-admin, no Node.js polyfills, no service-account keys in source code.
 *
 * Required Cloudflare Worker secrets (configured via `wrangler secret put`):
 *   - FIREBASE_CLIENT_EMAIL
 *   - FIREBASE_PRIVATE_KEY (PKCS#8 PEM private key)
 */

export interface Env {
  FIREBASE_PROJECT_ID: string;
  FIRESTORE_DATABASE_ID: string;
  ALLOWED_ORIGINS: string;
  MAX_AUTH_AGE_SECONDS: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
}

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
}

interface JwkCache {
  keys: Map<string, CryptoKey>;
  expiresAtMs: number;
}

interface AccessTokenCache {
  token: string;
  expiresAtMs: number;
}

interface DecodedFirebaseToken {
  uid: string;
  authTime: number;
  email?: string;
}

interface FirestoreQueryRow {
  document?: {
    name?: string;
    fields?: Record<string, { stringValue?: string }>;
  };
}

const GOOGLE_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const IDENTITY_TOOLKIT_BASE = 'https://identitytoolkit.googleapis.com/v1/projects';
const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/datastore',
  'https://www.googleapis.com/auth/identitytoolkit',
].join(' ');

const UID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const DELETE_BATCH_SIZE = 200;
const MAX_CLEANUP_LOOPS = 50;
const MAX_SUBCOLLECTION_DEPTH = 4;
const MAX_BODY_BYTES = 4096;

let jwkCache: JwkCache | null = null;
let accessTokenCache: AccessTokenCache | null = null;

function parseAllowedOrigins(raw: string | undefined): Set<string> {
  const source =
    raw && raw.trim().length > 0
      ? raw
      : 'https://veyra.auracommunityact.me,https://auracommunityact.github.io';
  return new Set(
    source
      .split(',')
      .map((item) => item.trim().replace(/\/+$/, ''))
      .filter((item) => item.length > 0)
  );
}

function buildSecurityHeaders(corsOrigin: string | null): Headers {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  });
  if (corsOrigin) {
    headers.set('Access-Control-Allow-Origin', corsOrigin);
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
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
    headers: buildSecurityHeaders(corsOrigin),
  });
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

/**
 * Fetches and caches Google's public JWKs for Firebase ID token signature verification.
 */
async function getGooglePublicKey(kid: string): Promise<CryptoKey | null> {
  const nowMs = Date.now();
  if (jwkCache && nowMs < jwkCache.expiresAtMs) {
    const cachedKey = jwkCache.keys.get(kid);
    if (cachedKey) return cachedKey;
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

  const maxAgeSeconds = parseMaxAgeSeconds(response.headers.get('Cache-Control'));
  jwkCache = {
    keys: keysMap,
    expiresAtMs: nowMs + maxAgeSeconds * 1000,
  };

  return keysMap.get(kid) || null;
}

/**
 * Verifies a Firebase ID token's RS256 signature and all standard Firebase claims.
 */
async function verifyFirebaseIdToken(
  idToken: string,
  projectId: string
): Promise<DecodedFirebaseToken> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(headerB64))) as {
    alg?: string;
    kid?: string;
  };

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || header.kid.length === 0) {
    throw new Error('Invalid JWT header.');
  }

  const publicKey = await getGooglePublicKey(header.kid);
  if (!publicKey) {
    throw new Error('Unknown signing key.');
  }

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signatureBytes = base64UrlToUint8Array(signatureB64);
  const sigBuf = signatureBytes.buffer.slice(
    signatureBytes.byteOffset,
    signatureBytes.byteOffset + signatureBytes.byteLength
  ) as ArrayBuffer;
  const verified = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    publicKey,
    sigBuf,
    signingInput
  );
  if (!verified) {
    throw new Error('Invalid JWT signature.');
  }

  const payload = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(payloadB64))) as {
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    auth_time?: unknown;
    email?: unknown;
  };

  const nowSeconds = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) {
    throw new Error('Invalid token audience.');
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error('Invalid token issuer.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) {
    throw new Error('Token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + 60) {
    throw new Error('Token issued-at time is invalid.');
  }
  if (
    typeof payload.sub !== 'string' ||
    payload.sub.length === 0 ||
    payload.sub.length > 128 ||
    !UID_PATTERN.test(payload.sub)
  ) {
    throw new Error('Invalid token subject UID.');
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSeconds + 60) {
    throw new Error('Invalid token auth_time.');
  }

  return {
    uid: payload.sub,
    authTime: payload.auth_time,
    email: typeof payload.email === 'string' ? payload.email : undefined,
  };
}

/**
 * Mints and caches a short-lived Google OAuth2 access token using service-account Worker secrets.
 */
async function getServiceAccountAccessToken(env: Env): Promise<string> {
  if (!env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    throw new Error('Missing required Worker secrets for service-account authentication.');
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

  const ttlSeconds = Math.max(60, (tokenData.expires_in || 3600) - 60);
  accessTokenCache = {
    token: tokenData.access_token,
    expiresAtMs: nowMs + ttlSeconds * 1000,
  };

  return tokenData.access_token;
}

/**
 * Checks whether the Firebase Auth user still exists, is enabled, and the token is not revoked.
 */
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
  if (!user || user.localId !== decoded.uid) {
    return false;
  }
  if (user.disabled === true) {
    return false;
  }
  if (user.validSince) {
    const validSinceSeconds = Number(user.validSince);
    if (Number.isFinite(validSinceSeconds) && validSinceSeconds > decoded.authTime) {
      return false;
    }
  }
  return true;
}

function getFirestoreDocumentsBaseUrl(env: Env): string {
  const dbId = env.FIRESTORE_DATABASE_ID || '(default)';
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    env.FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(dbId)}/documents`;
}

async function commitDeletes(
  baseUrl: string,
  accessToken: string,
  documentNames: string[]
): Promise<void> {
  if (documentNames.length === 0) return;

  const response = await fetch(`${baseUrl}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      writes: documentNames.map((name) => ({ delete: name })),
    }),
  });

  if (!response.ok) {
    throw new Error(`Firestore batch delete failed (HTTP ${response.status}).`);
  }
}

/**
 * Deletes every document in `/supportSubmissions` owned strictly by `uid`.
 */
async function deleteOwnedSupportSubmissions(
  baseUrl: string,
  accessToken: string,
  uid: string
): Promise<number> {
  let deletedCount = 0;

  for (let loop = 0; loop < MAX_CLEANUP_LOOPS; loop += 1) {
    const queryRes = await fetch(`${baseUrl}:runQuery`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'supportSubmissions' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'ownerId' },
              op: 'EQUAL',
              value: { stringValue: uid },
            },
          },
          select: {
            fields: [{ fieldPath: 'ownerId' }],
          },
          limit: DELETE_BATCH_SIZE,
        },
      }),
    });

    if (!queryRes.ok) {
      throw new Error(`Firestore supportSubmissions query failed (HTTP ${queryRes.status}).`);
    }

    const rows = (await queryRes.json()) as FirestoreQueryRow[];
    const docNames: string[] = [];
    for (const row of rows) {
      const docName = row.document?.name;
      const ownerId = row.document?.fields?.ownerId?.stringValue;
      // Strict ownership guard before deleting
      if (docName && ownerId === uid) {
        docNames.push(docName);
      }
    }

    if (docNames.length === 0) {
      return deletedCount;
    }

    await commitDeletes(baseUrl, accessToken, docNames);
    deletedCount += docNames.length;
  }

  throw new Error('Cleanup exceeded maximum batch loop limit for supportSubmissions.');
}

/**
 * Recursively deletes any nested subcollections strictly inside `/users/{uid}`.
 */
async function deleteSubcollectionsUnderPath(
  baseUrl: string,
  accessToken: string,
  docRelativePath: string,
  depth: number
): Promise<void> {
  if (depth > MAX_SUBCOLLECTION_DEPTH) {
    throw new Error('Maximum nested subcollection depth exceeded under user profile.');
  }

  const listCollectionsRes = await fetch(`${baseUrl}/${docRelativePath}:listCollectionIds`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ pageSize: 100 }),
  });

  if (listCollectionsRes.status === 404) {
    return;
  }
  if (!listCollectionsRes.ok) {
    throw new Error(`Firestore listCollectionIds failed (HTTP ${listCollectionsRes.status}).`);
  }

  const { collectionIds = [] } = (await listCollectionsRes.json()) as {
    collectionIds?: string[];
  };

  for (const collectionId of collectionIds) {
    const safeCol = encodeURIComponent(collectionId);
    let pageToken: string | undefined;

    for (let loop = 0; loop < MAX_CLEANUP_LOOPS; loop += 1) {
      const listUrl = new URL(`${baseUrl}/${docRelativePath}/${safeCol}`);
      listUrl.searchParams.set('pageSize', String(DELETE_BATCH_SIZE));
      if (pageToken) {
        listUrl.searchParams.set('pageToken', pageToken);
      }

      const listDocsRes = await fetch(listUrl.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (listDocsRes.status === 404) {
        break;
      }
      if (!listDocsRes.ok) {
        throw new Error(`Firestore subcollection list failed (HTTP ${listDocsRes.status}).`);
      }

      const docsPayload = (await listDocsRes.json()) as {
        documents?: Array<{ name: string }>;
        nextPageToken?: string;
      };
      const docs = docsPayload.documents || [];
      if (docs.length === 0) {
        break;
      }

      for (const doc of docs) {
        const marker = '/documents/';
        const idx = doc.name.indexOf(marker);
        if (idx >= 0) {
          const nestedPath = doc.name.slice(idx + marker.length);
          await deleteSubcollectionsUnderPath(baseUrl, accessToken, nestedPath, depth + 1);
        }
      }

      await commitDeletes(
        baseUrl,
        accessToken,
        docs.map((doc) => doc.name)
      );

      if (!docsPayload.nextPageToken) {
        break;
      }
      pageToken = docsPayload.nextPageToken;
    }
  }
}

/**
 * Deletes `/users/{uid}` and any nested subcollections strictly owned under that path.
 */
async function deleteUserProfile(
  baseUrl: string,
  accessToken: string,
  uid: string
): Promise<boolean> {
  const relativePath = `users/${encodeURIComponent(uid)}`;
  const getRes = await fetch(`${baseUrl}/${relativePath}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (getRes.status !== 200 && getRes.status !== 404) {
    throw new Error(`Firestore user profile lookup failed (HTTP ${getRes.status}).`);
  }

  const existed = getRes.status === 200;

  await deleteSubcollectionsUnderPath(baseUrl, accessToken, relativePath, 1);

  if (existed) {
    const deleteRes = await fetch(`${baseUrl}/${relativePath}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!deleteRes.ok && deleteRes.status !== 404) {
      throw new Error(`Firestore user profile delete failed (HTTP ${deleteRes.status}).`);
    }
  }

  return existed;
}

/**
 * Re-checks that zero owned supportSubmissions and no `/users/{uid}` doc remain.
 */
async function verifyCleanupComplete(
  baseUrl: string,
  accessToken: string,
  uid: string
): Promise<void> {
  const [queryRes, profileRes] = await Promise.all([
    fetch(`${baseUrl}:runQuery`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'supportSubmissions' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'ownerId' },
              op: 'EQUAL',
              value: { stringValue: uid },
            },
          },
          select: { fields: [{ fieldPath: 'ownerId' }] },
          limit: 1,
        },
      }),
    }),
    fetch(`${baseUrl}/users/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
  ]);

  if (!queryRes.ok) {
    throw new Error(`Post-delete verification query failed (HTTP ${queryRes.status}).`);
  }
  const rows = (await queryRes.json()) as FirestoreQueryRow[];
  const hasRemaining = rows.some(
    (row) => row.document?.name && row.document.fields?.ownerId?.stringValue === uid
  );
  if (hasRemaining) {
    throw new Error('Incomplete cleanup: owned supportSubmissions documents still remain.');
  }

  if (profileRes.status !== 404) {
    throw new Error('Incomplete cleanup: users profile document still exists or could not be verified.');
  }
}

/**
 * Deletes the Firebase Authentication user account using Identity Toolkit REST API.
 * Treats USER_NOT_FOUND as idempotent success on retry.
 */
async function deleteFirebaseAuthUser(
  projectId: string,
  accessToken: string,
  uid: string
): Promise<void> {
  const response = await fetch(`${IDENTITY_TOOLKIT_BASE}/${projectId}/accounts:delete`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ localId: uid }),
  });

  if (response.ok) {
    return;
  }

  let errorMessage = '';
  try {
    const errPayload = (await response.json()) as { error?: { message?: string } };
    errorMessage = errPayload.error?.message || '';
  } catch {
    errorMessage = '';
  }

  if (errorMessage === 'USER_NOT_FOUND') {
    return;
  }

  throw new Error(`Firebase Auth deletion failed (HTTP ${response.status} ${errorMessage}).`);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const originHeader = request.headers.get('Origin');
    const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);

    // Strict CORS enforcement — never emit wildcard '*' on authenticated endpoints
    let corsOrigin: string | null = null;
    if (originHeader) {
      const normalizedOrigin = originHeader.trim().replace(/\/+$/, '');
      if (!allowedOrigins.has(normalizedOrigin)) {
        return jsonResponse(
          { deleted: false, error: 'Origin is not permitted to call this endpoint.' },
          403,
          null
        );
      }
      corsOrigin = normalizedOrigin;
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: buildSecurityHeaders(corsOrigin) });
    }

    // Health endpoint (never exposes secrets or service-account email)
    if (url.pathname === '/health' && request.method === 'GET') {
      return jsonResponse(
        {
          ok: true,
          service: 'veyra-account-deletion-api',
          projectId: env.FIREBASE_PROJECT_ID,
          databaseId: env.FIRESTORE_DATABASE_ID,
        },
        200,
        corsOrigin
      );
    }

    if (url.pathname !== '/api/delete-account') {
      return jsonResponse({ error: 'Not found' }, 404, corsOrigin);
    }

    if (request.method !== 'POST') {
      return jsonResponse(
        { deleted: false, error: 'Method not allowed. Use POST.' },
        405,
        corsOrigin
      );
    }

    // Enforce small body size cap
    const contentLengthHeader = request.headers.get('Content-Length');
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
      return jsonResponse(
        { deleted: false, code: 'PAYLOAD_TOO_LARGE', error: 'Request payload is too large.' },
        413,
        corsOrigin
      );
    }

    // 1. Extract and cryptographically verify Firebase ID token (never trust client-supplied UID)
    const idToken = extractBearerToken(request.headers.get('Authorization'));
    if (!idToken) {
      return jsonResponse(
        {
          deleted: false,
          code: 'MISSING_TOKEN',
          error: 'Authentication is required. Missing Bearer Firebase ID token.',
        },
        401,
        corsOrigin
      );
    }

    let decoded: DecodedFirebaseToken;
    try {
      decoded = await verifyFirebaseIdToken(idToken, env.FIREBASE_PROJECT_ID);
    } catch {
      return jsonResponse(
        {
          deleted: false,
          code: 'INVALID_TOKEN',
          error: 'Your authentication token is invalid or expired. Please sign in again.',
        },
        401,
        corsOrigin
      );
    }

    // 2. Enforce recent authentication (default 5 minutes)
    const maxAuthAge = Number(env.MAX_AUTH_AGE_SECONDS || '300');
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (nowSeconds - decoded.authTime > maxAuthAge) {
      return jsonResponse(
        {
          deleted: false,
          code: 'REQUIRES_RECENT_LOGIN',
          error:
            'Recent authentication is required before deleting your account. Please re-authenticate with Google.',
        },
        401,
        corsOrigin
      );
    }

    // 3. Require explicit permanent-deletion confirmation
    let rawBody = '';
    try {
      rawBody = await request.text();
    } catch {
      return jsonResponse(
        { deleted: false, code: 'INVALID_BODY', error: 'Unable to read request body.' },
        400,
        corsOrigin
      );
    }
    if (rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse(
        { deleted: false, code: 'PAYLOAD_TOO_LARGE', error: 'Request payload is too large.' },
        413,
        corsOrigin
      );
    }

    let body: Record<string, unknown> | null = null;
    try {
      body = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return jsonResponse(
        { deleted: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON.' },
        400,
        corsOrigin
      );
    }

    if (!body || body.confirmPermanentDeletion !== true) {
      return jsonResponse(
        {
          deleted: false,
          code: 'CONFIRMATION_REQUIRED',
          error: 'Explicit confirmation is required to permanently delete your account.',
        },
        400,
        corsOrigin
      );
    }

    // 4. Mint service-account OAuth2 access token from Worker secrets & verify token revocation
    let accessToken: string;
    try {
      accessToken = await getServiceAccountAccessToken(env);
      const tokenActive = await assertTokenNotRevoked(decoded, env.FIREBASE_PROJECT_ID, accessToken);
      if (!tokenActive) {
        return jsonResponse(
          {
            deleted: false,
            code: 'INVALID_TOKEN',
            error: 'Your authentication session has been revoked or is no longer active.',
          },
          401,
          corsOrigin
        );
      }
    } catch (err) {
      console.error('[veyra-account-deletion-api] Auth verification error:', {
        message: err instanceof Error ? err.message : String(err),
      });
      return jsonResponse(
        {
          deleted: false,
          code: 'AUTH_VERIFICATION_FAILED',
          error: 'Unable to verify your account status right now. Please try again later.',
        },
        500,
        corsOrigin
      );
    }

    // 5. Delete verified user-owned Firestore data FIRST (never /admins or shared/other users' data)
    const uid = decoded.uid;
    const firestoreBaseUrl = getFirestoreDocumentsBaseUrl(env);
    let supportSubmissionsDeleted = 0;
    let userProfileDeleted = false;

    try {
      supportSubmissionsDeleted = await deleteOwnedSupportSubmissions(
        firestoreBaseUrl,
        accessToken,
        uid
      );
      userProfileDeleted = await deleteUserProfile(firestoreBaseUrl, accessToken, uid);

      // TODO (Android App Verification Required):
      // Before enabling deletion for Android users with extra cloud data, confirm the exact
      // Firestore collections and Firebase Storage prefixes used by VEYRA-Browser-Android
      // and add explicit UID-scoped REST cleanup here. Do NOT invent names.

      await verifyCleanupComplete(firestoreBaseUrl, accessToken, uid);
    } catch (err) {
      console.error('[veyra-account-deletion-api] Firestore cleanup failed:', {
        uid,
        message: err instanceof Error ? err.message : String(err),
      });
      return jsonResponse(
        {
          deleted: false,
          code: 'DATA_CLEANUP_FAILED',
          error:
            'Unable to finish deleting associated personal data. Your authentication account was not deleted. This operation is safe to retry.',
        },
        500,
        corsOrigin
      );
    }

    // 6. Delete Firebase Authentication account ONLY after all Firestore cleanup succeeds
    try {
      await deleteFirebaseAuthUser(env.FIREBASE_PROJECT_ID, accessToken, uid);
    } catch (err) {
      console.error('[veyra-account-deletion-api] Firebase Auth delete failed:', {
        uid,
        message: err instanceof Error ? err.message : String(err),
      });
      return jsonResponse(
        {
          deleted: false,
          code: 'AUTH_DELETE_FAILED',
          error:
            'Personal data cleanup finished, but removing your authentication account failed. Please retry safely.',
        },
        500,
        corsOrigin
      );
    }

    return jsonResponse(
      {
        deleted: true,
        cleanup: {
          supportSubmissionsDeleted,
          userProfileDeleted,
          authAccountDeleted: true,
        },
      },
      200,
      corsOrigin
    );
  },
};
