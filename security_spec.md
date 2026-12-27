# Security Specification — VEYRA Browser Firebase Integration

## 1. Data Invariants
1. **Default Deny**: All undefined paths in Firestore are denied read and write access (`match /{document=**}`).
2. **Verified Identity**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Owner Isolation & PII Protection**:
   - `/users/{userId}` contains private email/name PII; only the matching UID (`userId == request.auth.uid`) or a verified admin may read it. No list queries are permitted for non-admins.
   - `/supportSubmissions/{submissionId}` contains submitter email PII; only `resource.data.ownerId == request.auth.uid` or a verified admin may `get` or `list` a submission.
4. **No Self-Assigned Roles**:
   - Client SDKs cannot write to `/admins/{adminId}`.
   - User profiles cannot include `role`, `isAdmin`, or any unapproved shadow field.
   - Only verified admins can modify `status` or `adminNote` on `/supportSubmissions/{submissionId}`.
5. **Immutable & Server-Timestamped Fields**:
   - `ownerId`, `type`, and `createdAt` cannot change on update.
   - `createdAt == request.time` on create; `updatedAt == request.time` on update.
6. **Terminal State Locking**:
   - Once a submission reaches `status == 'closed'`, non-admins cannot modify it (admins retain an explicit override).
7. **Bounds & Path Hardening**:
   - Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
   - Every string field enforces strict min/max lengths matching `firebase-blueprint.json`.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. **Unauthenticated read/write** on `/supportSubmissions/sub1` → `PERMISSION_DENIED`.
2. **Unverified email spoofing admin** (`email: "auracommunityact@gmail.com"`, `email_verified: false`) reading all submissions → `PERMISSION_DENIED`.
3. **Cross-user PII read**: User A calling `getDoc` on `/users/{userB}` → `PERMISSION_DENIED`.
4. **Blanket list scraping**: Non-admin running `collection('supportSubmissions')` without `where('ownerId', '==', uid)` → `PERMISSION_DENIED`.
5. **Identity spoofing on create**: User A creating a submission with `ownerId: userB` → `PERMISSION_DENIED`.
6. **Privilege escalation via `/admins`**: User A creating `/admins/{userA}` → `PERMISSION_DENIED`.
7. **Shadow field injection on profile create**: `/users/{uid}` containing `isAdmin: true` or `role: "admin"` → `PERMISSION_DENIED`.
8. **State shortcutting on create**: User A creating a submission with `status: "resolved"` instead of `"open"` → `PERMISSION_DENIED`.
9. **Unauthorized status change on update**: Non-admin updating `status` or `adminNote` on their own submission → `PERMISSION_DENIED`.
10. **Client-forged timestamp**: Creating a submission with `createdAt` set to a past client date instead of `request.time` → `PERMISSION_DENIED`.
11. **Value poisoning on update**: Updating `subject` to a 5,000-character string or non-string → `PERMISSION_DENIED`.
12. **Terminal state bypass**: Non-admin updating a submission whose `status` is `"closed"` → `PERMISSION_DENIED`.

## 3. Closed Beta Tester Invariants (`/beta_testers` & `/beta_rate_limits`)
1. **Zero Public Access**: Unauthenticated users and non-admin signed-in users cannot `get`, `list`, `create`, `update`, or `delete` documents in `/beta_testers`.
2. **Server-Side Ingestion Only**: `allow create: if false` on `/beta_testers` blocks clients from bypassing Cloudflare Worker rate limiting, Gmail canonicalization, honeypot/Turnstile validation, and email notifications.
3. **Admin-Only Triage**: Verified admins (`email_verified == true` and `email == 'auracommunityact@gmail.com'`, or `/admins/{uid}` exists) may `get`, `list`, `delete`, and `update` only `['status', 'adminNotes', 'invitedAt', 'updatedAt']`.
4. **Immutable Identity & Timestamps**: `id`, `email`, `emailCanonical`, and `createdAt` cannot change on update; `updatedAt == request.time`.
5. **Rate Limit Isolation**: `/beta_rate_limits/{bucketId}` denies all client SDK reads and writes (`allow read, write: if false`).
6. **CSV Formula Neutralization**: Admin CSV exports neutralize leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters to prevent spreadsheet injection.
