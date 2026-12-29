-- VEYRA Browser Closed Beta D1 Schema (database: veyra-beta-db, binding: BETA_DB)
-- Mirrors migrations/0001_initial.sql for fresh database initialization.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS beta_applications (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  status_token_hash TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (length(full_name) BETWEEN 2 AND 100),
  email TEXT NOT NULL CHECK (length(email) BETWEEN 10 AND 254),
  email_canonical TEXT NOT NULL UNIQUE CHECK (length(email_canonical) BETWEEN 10 AND 254),
  country TEXT NOT NULL CHECK (length(country) BETWEEN 2 AND 80),
  device_manufacturer TEXT NOT NULL DEFAULT '' CHECK (length(device_manufacturer) <= 80),
  device_model TEXT NOT NULL CHECK (length(device_model) BETWEEN 2 AND 100),
  android_version TEXT NOT NULL CHECK (length(android_version) BETWEEN 1 AND 40),
  testing_agreement INTEGER NOT NULL DEFAULT 1 CHECK (testing_agreement IN (0, 1)),
  additional_feedback TEXT NOT NULL DEFAULT '' CHECK (length(additional_feedback) <= 2000),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'invited', 'joined', 'completed')),
  admin_notes TEXT NOT NULL DEFAULT '' CHECK (length(admin_notes) <= 2000),
  invited_at TEXT,
  notification_status TEXT NOT NULL DEFAULT 'not_configured'
    CHECK (notification_status IN ('pending', 'sent', 'failed', 'not_configured')),
  notification_error TEXT NOT NULL DEFAULT '' CHECK (length(notification_error) <= 500),
  notification_attempts INTEGER NOT NULL DEFAULT 0 CHECK (notification_attempts >= 0),
  last_notification_at TEXT,
  applicant_email_status TEXT NOT NULL DEFAULT 'skipped'
    CHECK (applicant_email_status IN ('pending', 'sent', 'failed', 'not_configured', 'skipped')),
  source TEXT NOT NULL DEFAULT 'worker',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_beta_applications_status_created
  ON beta_applications (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_beta_applications_country_created
  ON beta_applications (country, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_beta_applications_created
  ON beta_applications (created_at DESC);

CREATE TABLE IF NOT EXISTS beta_admin_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  admin_email TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('firebase', 'google-oauth')),
  subject_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_beta_admin_sessions_admin_email
  ON beta_admin_sessions (admin_email, expires_at DESC);

CREATE TABLE IF NOT EXISTS beta_audit_logs (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  actor_provider TEXT NOT NULL,
  action TEXT NOT NULL,
  target_application_id TEXT,
  previous_status TEXT,
  next_status TEXT,
  summary TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_beta_audit_logs_created
  ON beta_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_beta_audit_logs_target
  ON beta_audit_logs (target_application_id, created_at DESC);

CREATE TABLE IF NOT EXISTS beta_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  expires_at_ms INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_beta_rate_limits_expires
  ON beta_rate_limits (expires_at_ms);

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

