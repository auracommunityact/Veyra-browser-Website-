-- VEYRA Admin Custom Email Logs (database: veyra-beta-db, binding: BETA_DB)
-- Stores safe delivery metadata ONLY (never stores API keys or full HTML/text bodies).

CREATE TABLE IF NOT EXISTS admin_email_logs (
  id TEXT PRIMARY KEY,
  recipient_email TEXT NOT NULL CHECK (length(recipient_email) BETWEEN 5 AND 254),
  sender TEXT NOT NULL CHECK (length(sender) BETWEEN 3 AND 200),
  subject TEXT NOT NULL CHECK (length(subject) BETWEEN 1 AND 220),
  is_test INTEGER NOT NULL DEFAULT 0 CHECK (is_test IN (0, 1)),
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'not_configured')),
  resend_message_id TEXT,
  error_message TEXT NOT NULL DEFAULT '' CHECK (length(error_message) <= 500),
  actor_email TEXT NOT NULL,
  actor_provider TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_email_logs_created
  ON admin_email_logs (created_at DESC);
