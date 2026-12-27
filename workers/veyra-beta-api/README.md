# VEYRA Closed Beta API (`veyra-beta-api`) — Cloudflare Workers + D1

Standalone Cloudflare Worker backend for the VEYRA Browser Closed Beta registration system, using **Cloudflare D1** (`veyra-beta-db`, binding `BETA_DB`). Separate from the Account Deletion, Webmaster, Payments, and Super Admin Workers.

## Database Schema (Cloudflare D1)
Files:
- `schema.sql` — complete schema snapshot
- `migrations/0001_initial.sql` — Wrangler migration

Tables:
- `beta_applications` — applicant records, `UNIQUE` `email_canonical`, `UNIQUE` `reference_code`, `UNIQUE` hashed `status_token_hash`, workflow status (`pending`, `approved`, `rejected`, `invited`, `joined`, `completed`), timestamps, notification metadata
- `beta_admin_sessions` — server-tracked administrator session hashes with expiration & revocation
- `beta_audit_logs` — audit trail for admin status changes, notes updates, exports, notification retries, deletions, and session events
- `beta_rate_limits` — hashed client IP rate-limiting buckets

## API Endpoints
Public:
- `GET /health` — D1 connectivity, schema readiness, auth & email feature status
- `POST /v1/beta/register` — validates fields & Gmail format, rate-limits, checks honeypot, prevents duplicate registrations, inserts into D1, triggers optional Resend email, returns `referenceCode` & `statusToken`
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

## GitHub Actions Repository Secrets & Variables (CI/CD)
Go to GitHub Repository → **Settings → Secrets and variables → Actions**:

**Secrets** (under the **Secrets** tab):
| Secret Name | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Scoped Cloudflare API token used by Wrangler in CI |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare Account ID (found in Cloudflare Dashboard → Workers & Pages overview) |

**Variables** (under the **Variables** tab):
| Variable Name | Purpose |
| --- | --- |
| `BETA_DB_ID` | Existing Cloudflare D1 database ID (UUID) for `veyra-beta-db` (injected into a temporary `wrangler.ci.toml` during deployment — never hardcoded in git) |

Never commit credentials to the repository or expose them in logs.

### Creating a Least-Privilege Cloudflare API Token
1. Open Cloudflare Dashboard → **My Profile → API Tokens → Create Token**.
2. Choose **Create Custom Token**.
3. Give it a clear name such as `veyra-beta-api-github-deploy`.
4. Add only these **Permissions** scoped to your Cloudflare **Account**:
   - **Account → Workers Scripts → Edit** *(deploy `veyra-beta-api`)*
   - **Account → D1 → Edit** *(list and apply `veyra-beta-db` migrations)*
   - **Account → Account Settings → Read** *(required by Wrangler account checks)*
5. Under **Account Resources**, select **Include → Specific account →** your account.
6. Set an optional TTL/expiration and create the token.
7. Copy the token immediately into GitHub secret `CLOUDFLARE_API_TOKEN`.

## D1 Setup & Migrations (Local vs Remote)
1. **Locate your existing `veyra-beta-db` database ID:**
   - Open Cloudflare Dashboard → **Storage & Databases → D1 SQL Database → `veyra-beta-db`** and copy its **Database ID** (UUID format `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
   - Add it to GitHub Repository → **Settings → Secrets and variables → Actions → Variables** as **`BETA_DB_ID`**.
   - Do **not** hardcode `database_id` in `wrangler.toml`, invent an ID, or recreate/delete the production database.

2. **Local vs Remote migrations:**
   - **Local (`--local`)**: Applies SQLite migrations only to Wrangler's local `.wrangler/state` preview database on your computer. Safe for testing changes before touching production.
     ```bash
     npm run db:migrate:local
     ```
   - **Remote (`--remote`)**: Applies migrations to the real production Cloudflare D1 database (`veyra-beta-db`).
     ```bash
     npm run db:migrate:remote
     ```
   - In GitHub Actions (`.github/workflows/deploy-beta-api.yml`), normal pushes to `main` run a **read-only** `wrangler d1 migrations list` check. Remote migrations are only applied when you manually run the workflow via **Actions → Deploy VEYRA Beta API → Run workflow** and explicitly check **`apply_d1_migrations`**.

## Worker Runtime Secrets (Never Commit These)
Configure optional secrets strictly in Cloudflare:
```bash
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM            # e.g. "VEYRA Browser <noreply@auracommunityact.me>"
npx wrangler secret put RATE_LIMIT_SALT       # optional random salt for hashing client IPs
```

## Google OAuth & Firebase Authentication Configuration
- **Existing website sign-in:** The website uses Firebase Google Sign-In on project `gen-lang-client-0843144820`. The Worker verifies RS256 Firebase ID tokens server-side against Google's public JWKS and requires `email_verified === true` and `email === "auracommunityact@gmail.com"`.
- **Optional direct Google OAuth / Identity Services ID tokens:** Set `GOOGLE_OAUTH_CLIENT_ID` in `wrangler.toml` `[vars]` to your Web OAuth 2.0 Client ID from Google Cloud Console (authorized origin: `https://veyra.auracommunityact.me`).

## Automated & Manual Deployment
- **Automatic:** Pushes to `main` touching `workers/veyra-beta-api/**` or `.github/workflows/deploy-beta-api.yml` trigger deployment automatically. Pull requests never deploy.
- **Manual (GitHub Actions):** Open **Actions → Deploy VEYRA Beta API → Run workflow** on `main` (leave `apply_d1_migrations` unchecked unless you have pending migrations to apply).
- **Manual (CLI):**
  ```bash
  cd workers/veyra-beta-api
  npm install
  npm run lint
  npx wrangler deploy --config wrangler.toml --dry-run
  npx wrangler deploy --config wrangler.toml
  ```

> **Endpoint Routing Note:** The workflow health check targets `https://veyra-beta.auralearning.workers.dev/health`. Because `wrangler.toml` has `name = "veyra-beta-api"`, Wrangler publishes to `https://veyra-beta-api.auralearning.workers.dev` by default unless you map `veyra-beta.auralearning.workers.dev` in Cloudflare Dashboard (or align the Worker name with your existing `veyra-beta` Worker). The health check will fail loudly if `https://veyra-beta.auralearning.workers.dev/health` returns `"Hello World!"`, wrong service identity, or D1 isn't ready.

## Connecting the GitHub Pages Frontend
In GitHub Repository → **Settings → Secrets and variables → Actions → Variables**:
- Set `VITE_BETA_API_ENDPOINT` to your live Worker origin (no trailing slash), e.g. `https://veyra-beta.auralearning.workers.dev`.
- Re-run `.github/workflows/deploy.yml` (preserved intact and separate from Worker deployments).

## Security Notes
- Strict CORS allowlist (`https://veyra.auracommunityact.me`) — no wildcard origins.
- All D1 SQL queries use prepared statements with `.bind(...)`.
- Admin authorization is enforced exclusively on the server using verified RS256 Google/Firebase ID tokens and `beta_admin_sessions`.
- Approval **never** claims automatic Google Play testing access; Google Play Console enrollment remains manual.
