# veyra-account-deletion-api (Cloudflare Worker)

Standalone **Cloudflare Workers Free-compatible** account-deletion API for **VEYRA Browser**, targeting the existing Firebase project **`gen-lang-client-0843144820`** and Firestore database **`ai-studio-veyrabrowserinte-16d2ab71-41a0-4775-ad75-effff339f89d`**.

- Uses **Web Crypto (`crypto.subtle`)** and standard `fetch` only (zero Node.js polyfills, zero `firebase-admin`, zero runtime npm dependencies).
- Completely isolated from existing Webmaster, Payments, and Admin Workers.
- Never modifies `/admins` or other users' data.

## 1. Security & Deletion Guarantees

1. **Strict CORS allowlist:** Permits only `ALLOWED_ORIGINS` (default `https://veyra.auracommunityact.me`). Rejects disallowed browser `Origin` headers with `403`. Never uses wildcard `*`.
2. **Cryptographic Firebase ID Token Verification:** Fetches Google's public JWKs (`securetoken@system.gserviceaccount.com`), verifies RS256 signature, `aud`, `iss`, `exp`, `iat`, `sub`, and `auth_time`, and checks revocation via Identity Toolkit `accounts:lookup` (`validSince`).
3. **Never trusts a client UID:** Derives `uid` strictly from `decoded.sub` inside the verified ID token.
4. **Recent Authentication Check:** Rejects tokens whose `auth_time` is older than `MAX_AUTH_AGE_SECONDS` (default `300` = 5 minutes) with HTTP `401` and `{ "code": "REQUIRES_RECENT_LOGIN" }`.
5. **Explicit Confirmation Required:** Rejects requests unless JSON body includes `{ "confirmPermanentDeletion": true }`.
6. **Cleanup-First, Retry-Safe Order:**
   1. Queries and batch-deletes `/supportSubmissions` documents where `ownerId == uid` (double-checks `ownerId` before every delete).
   2. Deletes `/users/{uid}` and any nested subcollections recursively.
   3. Re-verifies zero matching `supportSubmissions` and HTTP `404` on `/users/{uid}`.
   4. Calls Identity Toolkit `accounts:delete` for `uid` (treats `USER_NOT_FOUND` as idempotent success on retries).
   5. Returns `{ "deleted": true }` **only** after every step succeeds.

## 2. Create Least-Privilege Service Account Key (Server Secret Only)

In Google Cloud IAM for project **`gen-lang-client-0843144820`**:

1. Create a dedicated service account (e.g., `veyra-deletion-worker@gen-lang-client-0843144820.iam.gserviceaccount.com`).
2. Grant **only** these two IAM roles (never Owner or Editor):
   - `roles/datastore.user` (query and delete user-owned Firestore documents)
   - `roles/firebaseauth.admin` (check token revocation and delete Firebase Auth user)
3. Generate a JSON key **locally**, store it outside git, upload only the two required fields as **Cloudflare Worker secrets**, then delete the local JSON key file securely.

## 3. Configure Secrets & Deploy

Run inside `workers/veyra-account-deletion-api/`:

```bash
npm install
npm run lint

# Login to your Cloudflare account (once)
npx wrangler login

# Set encrypted Worker secrets (never commit these values!)
npx wrangler secret put FIREBASE_CLIENT_EMAIL
# Paste the service account's "client_email" value

npx wrangler secret put FIREBASE_PRIVATE_KEY
# Paste the service account's full "private_key" value (PKCS#8 PEM block, including BEGIN/END lines)

# Deploy the standalone Worker
npx wrangler deploy
```

> **Endpoint URL format after deployment:**
> - Health check: `GET https://veyra-account-deletion-api.<your-subdomain>.workers.dev/health`
> - Deletion API: `POST https://veyra-account-deletion-api.<your-subdomain>.workers.dev/api/delete-account`

*(Keep `VITE_ACCOUNT_DELETION_ENDPOINT` unset on the website until deployment and disposable-account testing succeed.)*

## 4. Safe Testing Checklist (Disposable Test Account Only)

Do **not** test deletion with real user accounts.

1. **Health check**
   ```bash
   curl -i https://veyra-account-deletion-api.<your-subdomain>.workers.dev/health
   ```
   Expect HTTP `200` with `{"ok":true,"service":"veyra-account-deletion-api",...}`.

2. **Missing token**
   ```bash
   curl -i -X POST https://veyra-account-deletion-api.<your-subdomain>.workers.dev/api/delete-account \
     -H "Content-Type: application/json" \
     -d '{"confirmPermanentDeletion":true}'
   ```
   Expect HTTP `401` (`MISSING_TOKEN`).

3. **Disallowed CORS origin**
   ```bash
   curl -i -X POST https://veyra-account-deletion-api.<your-subdomain>.workers.dev/api/delete-account \
     -H "Origin: https://evil.example.com"
   ```
   Expect HTTP `403`.

4. **Missing confirmation (with a valid fresh ID token from a disposable test account)**
   ```bash
   curl -i -X POST https://veyra-account-deletion-api.<your-subdomain>.workers.dev/api/delete-account \
     -H "Authorization: Bearer <TEST_ID_TOKEN>" \
     -H "Content-Type: application/json" \
     -d '{"confirmPermanentDeletion":false}'
   ```
   Expect HTTP `400` (`CONFIRMATION_REQUIRED`).

5. **Disposable account full end-to-end test**
   - Sign into VEYRA with a **disposable test Google account**.
   - Submit one test report on `/support/` (creates `/users/{testUid}` and a `/supportSubmissions` doc owned by `testUid`).
   - Confirm a second user's submission and `/admins` are untouched.
   - Call `POST /api/delete-account` with the fresh test ID token and `{"confirmPermanentDeletion":true}`.
   - Expect HTTP `200` with `{"deleted":true,"cleanup":{"supportSubmissionsDeleted":1,"userProfileDeleted":true,"authAccountDeleted":true}}`.
   - Confirm `/users/{testUid}`, the test submission, and the Auth user are all removed in Firebase Console.

6. **Enable the frontend button only after tests pass**
   - Set `VITE_ACCOUNT_DELETION_ENDPOINT` to `https://veyra-account-deletion-api.<your-subdomain>.workers.dev/api/delete-account` in your GitHub Pages build environment and redeploy.

## 5. GitHub Actions Automated Deployment

The workflow `.github/workflows/deploy-account-deletion-api.yml` automatically typechecks, deploys, and verifies `veyra-account-deletion-api` on:
- Every push to `main` touching `workers/veyra-account-deletion-api/**` or the workflow file itself.
- Manual runs from **Actions → Deploy VEYRA Account Deletion API → Run workflow** (`workflow_dispatch`).

### Required GitHub Repository Secrets
Add these under **Repository Settings → Secrets and variables → Actions → Repository secrets**:
- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with **Workers Scripts: Edit** permission for the account.
- `CLOUDFLARE_ACCOUNT_ID` — Your Cloudflare Account ID.

### Required Cloudflare Worker Secrets (NOT GitHub Secrets)
Keep Firebase service-account credentials encrypted inside Cloudflare Workers:
- `FIREBASE_CLIENT_EMAIL` — set via `npx wrangler secret put FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` — set via `npx wrangler secret put FIREBASE_PRIVATE_KEY`

### Automated Verification
After `npx wrangler deploy`, the workflow performs `GET <deployed-worker-url>/health` (with retries for edge propagation) and fails unless it receives HTTP `200` with JSON `"service": "veyra-account-deletion-api"`.

