import type { Env, VerifiedIdentity } from '../types';
import { randomHex } from '../utils/crypto';

export async function writeAuditLog(
  env: Env,
  params: {
    actor: VerifiedIdentity;
    action: string;
    targetApplicationId?: string | null;
    previousStatus?: string | null;
    nextStatus?: string | null;
    summary: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const id = `aud_${randomHex(12)}`;
  const nowIso = new Date().toISOString();
  const metadataJson = JSON.stringify(params.metadata || {}).slice(0, 2000);

  await env.BETA_DB.prepare(
    `INSERT INTO beta_audit_logs (
       id, actor_email, actor_provider, action, target_application_id,
       previous_status, next_status, summary, metadata_json, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      params.actor.email,
      params.actor.provider,
      params.action.slice(0, 80),
      params.targetApplicationId || null,
      params.previousStatus || null,
      params.nextStatus || null,
      params.summary.slice(0, 500),
      metadataJson,
      nowIso
    )
    .run();
}
