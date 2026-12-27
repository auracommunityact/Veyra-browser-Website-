import type { Env } from './types';
import { handleOptions, jsonResponse, resolveCorsOrigin } from './middleware/cors';
import { handleApplicationStatus, handleHealth, handleRegister } from './routes/public';
import { handleAdminRoutes } from './routes/admin';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const corsOrigin = resolveCorsOrigin(request, env);

    if (request.method === 'OPTIONS') {
      return handleOptions(request, env);
    }

    // Public health check (no auth, cookies, or API keys required)
    if ((url.pathname === '/health' || url.pathname === '/health/') && request.method === 'GET') {
      return handleHealth(corsOrigin);
    }

    // Public Closed Beta endpoints
    if (url.pathname === '/v1/beta/register' && request.method === 'POST') {
      return handleRegister(request, env, corsOrigin);
    }
    if (url.pathname === '/v1/beta/application-status' && request.method === 'GET') {
      return handleApplicationStatus(request, env, corsOrigin);
    }

    // Protected Admin endpoints (server-side verified Google/Firebase ID token or session)
    if (url.pathname.startsWith('/v1/beta/admin')) {
      return handleAdminRoutes(request, env, url, corsOrigin);
    }

    return jsonResponse(
      { ok: false, code: 'NOT_FOUND', error: 'Endpoint not found.' },
      404,
      corsOrigin
    );
  },
};
