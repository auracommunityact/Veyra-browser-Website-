# VEYRA Closed Beta API (`veyra-beta-api`) — Cloudflare Workers + D1

Standalone Cloudflare Worker backend for the VEYRA Browser Closed Beta registration system, using **Cloudflare D1** (`veyra-beta-db`, binding `BETA_DB`). Separate from the Account Deletion, Webmaster, Payments, and Super Admin Workers.

## Database Schema (Cloudflare D1)
Files:
- `schema.sql` — complete schema snapshot
- `migrations/0001_initial.sql` — Wrangler migration

Tables:
- `beta_applications` — applicant records, `UNIQUE` `email_canonical`, `UNIQUE` `reference_code`, `UNIQUE` hashed `status_token_hash`, workflow status (`pending`, `approved`, `rejected`, `invited`, `joined`, `completed`), timestamps, notification metadata
- `beta_admin_sessions` — server-tracked administrator session hashes with expiration & revocation
- `beta_audit_logs` — immutable audit trail for admin status changes, notes updates, exports, notification retries, deletions, and session events
- `beta_rate_limits` — hashed client IP rate-limiting buckets

## API Endpoints
Public:
- `GET /health` — D1 connectivity, schema readiness, auth & email feature status
- `POST /v1/beta/register` — validates fields & Gmail format, rate-limits, checks honeypot/Turnstile, prevents duplicate registrations, inserts into D1, triggers optional Resend email, returns `referenceCode` & `statusToken`
- `GET /v1/beta/application-status` — privacy-safe status check requiring either:
  - `?email=<gmail>&reference=<VEYRA-XXXXX-XXXXX>`, OR
  - `?token=<statusToken>`, OR
  - `Authorization: Bearer <Google/Firebase ID token>`
  (Returns only non-PII status fields + manual Google Play notice.)

Admin (requires `Authorization: Bearer <verified Google/Firebase ID token or session>` belonging strictly to `auracommunityact@gmail.com` with `email_verified === true`):
- `POST /v1/beta/admin/session` — exchanges a verified ID token for a server-tracked session token
- `DELETE /v1/beta/admin/session` — revokes the active session
- `GET /v1/beta/admin/applications` — paginated, searchable, filterable list + stats + countries
- `GET /v1/beta/admin/stats` — counts by status + failed notification count
- `PATCH /v1/beta/admin/applications/:id` — updates status and/or private admin notes (records audit log)
- `DELETE /v1/beta/admin/applications/:id` — deletes an application (records audit log)
- `POST /v1/beta/admin/applications/:id/retry-notification` — retries Resend admin notification (records audit log)
- `POST /v1/beta/admin/applications/export` — formula-safe CSV export (records audit log)
- `GET /v1/beta/admin/audit-logs` — recent administrative audit log entries

## Setup & Deployment Instructions

### 1. Create the Cloudflare D1 Database
```bash
cd workers/veyra-beta-api
npm install
npx wrangler login
npx wrangler d1 create veyra-beta-db
```
Copy the printed `database_id` into `workers/veyra-beta-api/wrangler.toml`, replacing `REPLACE_WITH_VEYRA_BETA_DB_ID`.

### 2. Apply the D1 Migration
```bash
# Local testing
npx wrangler d1 migrations apply veyra-beta-db --local

# Production remote D1
npx wrangler d1 migrations apply veyra-beta-db --remote
```

### 3. Configure Worker Secrets (Never Commit These)
```bash
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM            # e.g. "VEYRA Browser <noreply@auracommunityact.me>"
npx wrangler secret put TURNSTILE_SECRET_KEY  # optional Cloudflare Turnstile secret
npx wrangler secret put RATE_LIMIT_SALT       # optional random salt for IP hashing
```

### 4. Google OAuth & Firebase Authentication Configuration
- **Existing website sign-in (works automatically):** The website uses Firebase Google Sign-In on project `gen-lang-client-0843144820`. The Worker verifies RS256 Firebase ID tokens server-side against Google's public JWKS (`securetoken@system.gserviceaccount.com`) and requires `email_verified === true` and `email === "auracommunityact@gmail.com"`.
- **Optional direct Google OAuth / Identity Services ID tokens:** Set `GOOGLE_OAUTH_CLIENT_ID` in `wrangler.toml` `[vars]` to your Web OAuth 2.0 Client ID from Google Cloud Console (authorized origin: `https://veyra.auracommunityact.me`).

### 5. Deploy the Worker
```bash
npm run lint
npx wrangler deploy
```
Or push changes under `workers/veyra-beta-api/**` to `main` to trigger `.github/workflows/deploy-beta-api.yml` (requires GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`).

> **Note on Worker URL:** Wrangler publishes a Worker named `veyra-beta-api` to `https://veyra-beta-api.<subdomain>.workers.dev` (currently `https://veyra-beta-api.auralearning.workers.dev`). If you prefer `https://veyra-beta.auralearning.workers.dev`, either attach a custom route/domain in Cloudflare Dashboard or update `name` in `wrangler.toml` (and keep `VITE_BETA_API_ENDPOINT` matched to the exact live URL).

### 6. Verify Live Endpoints
```bash
# Replace with your deployed Worker URL
BASE_URL="https://veyra-beta-api.auralearning.workers.dev"

# Health check (expect ok: true, storage: "cloudflare-d1", databaseConnected: true, schemaReady: true)
curl -sS "$BASE_URL/health"

# Registration test (use a disposable Gmail address)
curl -sS -X POST "$BASE_URL/v1/beta/register" \
  -H "Content-Type: application/json" \
  -H "Origin: https://veyra.auracommunityact.me" \
  -d '{
    "fullName": "Test Applicant",
    "email": "veyratest123@gmail.com",
    "country": "India",
    "deviceManufacturer": "Google",
    "deviceModel": "Pixel 8",
    "androidVersion": "Android 15",
    "testingAgreement": true,
    "additionalFeedback": "Smoke test"
  }'

# Verify duplicate protection (expect HTTP 409 DUPLICATE_EMAIL)
# Verify status check with returned referenceCode
curl -sS "$BASE_URL/v1/beta/application-status?email=veyratest123@gmail.com&reference=VEYRA-XXXXX-XXXXX"

# Verify unauthorized admin access is rejected (expect HTTP 401 AUTH_REQUIRED)
curl -i -sS "$BASE_URL/v1/beta/admin/applications"
```

### 7. Connect GitHub Pages Website
In GitHub Repository → **Settings → Secrets and variables → Actions → Variables**:
- Set `VITE_BETA_API_ENDPOINT` to your exact deployed Worker origin (no trailing slash), e.g. `https://veyra-beta-api.auralearning.workers.dev` (or `https://veyra-beta.auralearning.workers.dev` once deployed there).
- Optionally set `VITE_TURNSTILE_SITE_KEY` if you enabled Turnstile.
- Re-run `.github/workflows/deploy.yml`.

## Security Notes
- Strict CORS allowlist (`https://veyra.auracommunityact.me`) — no wildcard origins.
- All D1 SQL queries use prepared statements with `.bind(...)`.
- Admin authorization is enforced exclusively on the server using verified RS256 Google/Firebase ID tokens and `beta_admin_sessions`.
- Approval **never** claims automatic Google Play testing access; Google Play Console enrollment remains manual.
