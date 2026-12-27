# VEYRA Closed Beta API (`veyra-beta-api`)

Cloudflare Workers Free-compatible backend for the VEYRA Browser Closed Beta Tester Registration System. Reuses the existing Firebase project (`gen-lang-client-0843144820`) and Firestore database (`ai-studio-veyrabrowserinte-16d2ab71-41a0-4775-ad75-effff339f89d`).

## Endpoints
- `GET /health` — Service health & configuration status (no secrets leaked)
- `POST /api/beta/register` — Public registration (validates Gmail, canonical duplicate check via SHA-256 doc ID, rate limiting via `/beta_rate_limits`, optional Turnstile, honeypot check, non-blocking Resend email notification)
- `GET /api/admin/beta-testers` — Admin-only list, filters, search, sorting, pagination, overview KPI stats
- `PATCH /api/admin/beta-testers/:id` — Admin-only status update (`pending`, `approved`, `rejected`, `invited`, `joined`, `completed`) and `adminNotes`
- `POST /api/admin/beta-testers/:id/retry-notification` — Admin-only retry for admin notification email
- `DELETE /api/admin/beta-testers/:id` — Admin-only applicant record deletion (privacy/deletion request)
- `POST /api/admin/beta-testers/export` — Admin-only CSV export with spreadsheet formula-injection neutralization

## Required Cloudflare Worker Secrets
```bash
cd workers/veyra-beta-api
npx wrangler secret put FIREBASE_CLIENT_EMAIL
npx wrangler secret put FIREBASE_PRIVATE_KEY
```

## Optional Secrets (Email Notifications & Bot Protection)
```bash
# Resend email notifications (https://resend.com)
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM            # e.g. "VEYRA Browser <noreply@auracommunityact.me>"

# Optional Cloudflare Turnstile verification
npx wrangler secret put TURNSTILE_SECRET_KEY
```

To enable applicant confirmation emails (in addition to admin notifications), set `SEND_APPLICANT_CONFIRMATION = "true"` in `wrangler.toml` or Worker environment variables.

## Deployment
```bash
cd workers/veyra-beta-api
npm install
npm run lint
npx wrangler deploy
```

Then set `VITE_BETA_API_ENDPOINT` to your deployed Worker origin (e.g. `https://veyra-beta-api.<subdomain>.workers.dev`) in your frontend build environment (GitHub Actions repository variable/secret) and redeploy the website.
