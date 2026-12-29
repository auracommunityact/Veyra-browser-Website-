import type { Env } from './types';
import { buildSecurityHeaders, handleOptions, jsonResponse, resolveCorsOrigin } from './middleware/cors';
import { handleApplicationStatus, handleHealth, handleRegister } from './routes/public';
import { handleAdminRoutes } from './routes/admin';
import { handleAdminEmailRoutes } from './routes/adminEmail';

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const collapsed = pathname.replace(/\/+$/, '');
  return collapsed.length > 0 ? collapsed : '/';
}

function emptyJsonHeadResponse(corsOrigin: string | null, allowHeader?: string): Response {
  const headers = buildSecurityHeaders(corsOrigin);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  if (allowHeader) {
    headers.set('Allow', allowHeader);
  }
  return new Response(null, { status: 200, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const normalizedPath = normalizePathname(url.pathname);
    const corsOrigin = resolveCorsOrigin(request, env);

    if (request.method === 'OPTIONS') {
      return handleOptions(request, env);
    }

    // Root service info (prevents NOT_FOUND when visiting the Worker base URL directly)
    if (normalizedPath === '/') {
      if (request.method === 'HEAD') {
        return emptyJsonHeadResponse(corsOrigin, 'GET, HEAD, OPTIONS');
      }
      if (request.method === 'GET') {
        return jsonResponse(
          {
            ok: true,
            service: 'veyra-beta-api',
            status: 'healthy',
            endpoints: {
              health: 'GET /health',
              register: 'POST /v1/beta/register',
              applicationStatus: 'GET /v1/beta/application-status',
            },
          },
          200,
          corsOrigin
        );
      }
      return jsonResponse(
        {
          ok: false,
          code: 'METHOD_NOT_ALLOWED',
          error: 'Method not allowed. Use GET for /.',
        },
        405,
        corsOrigin,
        { Allow: 'GET, HEAD, OPTIONS' }
      );
    }

    // Public health check (no auth, cookies, or API keys required)
    if (normalizedPath === '/health') {
      if (request.method === 'HEAD') {
        return emptyJsonHeadResponse(corsOrigin, 'GET, HEAD, OPTIONS');
      }
      if (request.method === 'GET') {
        return handleHealth(corsOrigin);
      }
      return jsonResponse(
        {
          ok: false,
          code: 'METHOD_NOT_ALLOWED',
          error: 'Method not allowed. Use GET for /health.',
        },
        405,
        corsOrigin,
        { Allow: 'GET, HEAD, OPTIONS' }
      );
    }

    // Public Closed Beta endpoints
    if (normalizedPath === '/v1/beta/register') {
      if (request.method === 'POST') {
        return handleRegister(request, env, corsOrigin);
      }
      return jsonResponse(
        {
          ok: false,
          code: 'METHOD_NOT_ALLOWED',
          error: 'Method not allowed. Use POST for /v1/beta/register.',
        },
        405,
        corsOrigin,
        { Allow: 'POST, OPTIONS' }
      );
    }

    if (normalizedPath === '/v1/beta/application-status') {
      if (request.method === 'GET') {
        return handleApplicationStatus(request, env, corsOrigin);
      }
      return jsonResponse(
        {
          ok: false,
          code: 'METHOD_NOT_ALLOWED',
          error: 'Method not allowed. Use GET for /v1/beta/application-status.',
        },
        405,
        corsOrigin,
        { Allow: 'GET, OPTIONS' }
      );
    }

    // Protected Admin endpoints (server-side verified Google/Firebase ID token or session)
    if (normalizedPath === '/v1/beta/admin' || normalizedPath.startsWith('/v1/beta/admin/')) {
      const normalizedUrl = new URL(url.toString());
      normalizedUrl.pathname = normalizedPath;
      return handleAdminRoutes(request, env, normalizedUrl, corsOrigin);
    }

    if (normalizedPath === '/v1/admin/email' || normalizedPath.startsWith('/v1/admin/email/')) {
      const normalizedUrl = new URL(url.toString());
      normalizedUrl.pathname = normalizedPath;
      return handleAdminEmailRoutes(request, env, normalizedUrl, corsOrigin);
    }

    return jsonResponse(
      { ok: false, code: 'NOT_FOUND', error: 'Endpoint not found.' },
      404,
      corsOrigin
    );
  },
};
