import type { User } from 'firebase/auth';
import { CLOSED_BETA_CONFIG } from '../config/veyraConfig';

export type AdminEmailStatus = 'sent' | 'failed' | 'not_configured';

export interface AdminEmailLogRecord {
  id: string;
  recipientEmail: string;
  sender: string;
  subject: string;
  isTest: boolean;
  status: AdminEmailStatus;
  resendMessageId: string | null;
  errorMessage: string;
  actorEmail: string;
  actorProvider: string;
  createdAt: string;
}

export interface AdminSendEmailPayload {
  to: string;
  subject: string;
  senderName: string;
  html: string;
  text?: string;
  isTest?: boolean;
}

export interface AdminSendEmailResult {
  ok: boolean;
  status: AdminEmailStatus;
  sender: string;
  resendMessageId: string | null;
  item?: AdminEmailLogRecord;
  error?: string;
  code?: string;
  fieldErrors?: Record<string, string>;
  historyPersisted?: boolean;
  migrationRequired?: boolean;
}

export interface AdminEmailHistoryResult {
  items: AdminEmailLogRecord[];
  emailConfigured: boolean;
  configuredFromEmail: string | null;
  migrationRequired: boolean;
}

export interface EmailHtmlValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  byteLength: number;
}

export const EMAIL_LIMITS = {
  maxHtmlChars: 102_400,
  maxTextChars: 51_200,
  maxSubjectChars: 200,
  maxSenderNameChars: 80,
} as const;

export const DEFAULT_EMAIL_SENDER_NAME = 'VEYRA';

export const STARTER_EMAIL_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>VEYRA Browser Update</title>
</head>
<body style="margin:0;padding:0;background-color:#07080f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e5e7eb;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#07080f;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="600" style="max-width:600px;width:100%;background-color:#0e1220;border:1px solid #1f2937;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid #1f2937;background:linear-gradient(135deg,#0d1b2a 0%,#111827 100%);">
              <p style="margin:0;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#38e8ff;font-weight:700;">VEYRA Browser</p>
              <h1 style="margin:8px 0 0;font-size:24px;line-height:1.3;color:#ffffff;font-weight:700;">Your update heading goes here</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.65;color:#d1d5db;">
              <p style="margin:0 0 16px;">Hello,</p>
              <p style="margin:0 0 20px;">Write your custom announcement or message for VEYRA Browser users right here. Inline CSS and HTML tables are fully supported for consistent rendering across email clients.</p>
              <p style="margin:24px 0;">
                <a href="https://veyra.auracommunityact.me/" style="display:inline-block;padding:12px 24px;background-color:#0077e6;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">Visit VEYRA Browser</a>
              </p>
              <p style="margin:20px 0 0;font-size:13px;color:#9ca3af;">Warm regards,<br />AURA COMMUNITY ACT Team</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#090c16;border-top:1px solid #1f2937;font-size:12px;color:#6b7280;text-align:center;">
              VEYRA Browser · A product by AURA COMMUNITY ACT<br />
              <a href="https://veyra.auracommunityact.me/privacy-policy/" style="color:#38e8ff;text-decoration:none;">Privacy Policy</a>
              &nbsp;·&nbsp;
              <a href="https://veyra.auracommunityact.me/support/" style="color:#38e8ff;text-decoration:none;">Support</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const SINGLE_EMAIL_REGEX =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

export function validateSingleRecipientEmail(
  raw: string
): { valid: true; normalized: string } | { valid: false; error: string } {
  if (/[,;\r\n<>]/.test(raw)) {
    return {
      valid: false,
      error: 'Enter only one recipient email address (no commas, semicolons, or lists).',
    };
  }
  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    return { valid: false, error: 'Recipient email address is required.' };
  }
  if (normalized.length > 254 || !SINGLE_EMAIL_REGEX.test(normalized)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  return { valid: true, normalized };
}

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const CHECKED_PAIRED_TAGS = new Set([
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'td',
  'th',
  'div',
  'span',
  'p',
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'style',
]);

function checkTagBalance(html: string): string[] {
  const warnings: string[] = [];
  // Strip comments and style/script contents so CSS selectors/comments don't trigger false positives
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  const stack: string[] = [];
  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let match: RegExpExecArray | null;
  let mismatched = 0;

  while ((match = tagRegex.exec(cleaned)) !== null) {
    const full = match[0];
    const tag = match[1].toLowerCase();
    if (VOID_TAGS.has(tag) || full.endsWith('/>') || !CHECKED_PAIRED_TAGS.has(tag)) {
      continue;
    }
    if (full.startsWith('</')) {
      const idx = stack.lastIndexOf(tag);
      if (idx === -1) {
        mismatched += 1;
        if (mismatched <= 2) {
          warnings.push(`Unexpected closing tag </${tag}> found.`);
        }
      } else {
        stack.splice(idx);
      }
    } else {
      stack.push(tag);
    }
  }

  if (stack.length > 0) {
    const uniqueUnclosed = Array.from(new Set(stack)).slice(0, 4);
    warnings.push(
      `Possibly unclosed HTML tag(s): ${uniqueUnclosed.map((t) => `<${t}>`).join(', ')}.`
    );
  }
  return warnings;
}

export function validateEmailHtml(html: string): EmailHtmlValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const byteLength = new TextEncoder().encode(html).byteLength;

  if (!html.trim()) {
    errors.push('HTML email content is required.');
    return { isValid: false, errors, warnings, byteLength };
  }

  if (html.length > EMAIL_LIMITS.maxHtmlChars) {
    errors.push(
      `HTML exceeds the ${Math.round(EMAIL_LIMITS.maxHtmlChars / 1024)} KB maximum (${html.length.toLocaleString()} characters).`
    );
  }

  if (/<script\b/i.test(html)) {
    warnings.push('<script> tags are stripped in preview and blocked by email clients.');
  }
  if (/<(iframe|object|embed|applet|form)\b/i.test(html)) {
    warnings.push(
      'Active/embedded tags (<iframe>, <object>, <embed>, <form>) are blocked in email clients and stripped in preview.'
    );
  }
  if (/\son[a-z]+\s*=/i.test(html)) {
    warnings.push('Inline event handlers (on*) are stripped in preview and unsupported in email clients.');
  }
  if (/\b(?:javascript|vbscript)\s*:/i.test(html)) {
    warnings.push('javascript:/vbscript: links are unsafe and stripped in preview.');
  }
  if (/<link\b[^>]*rel=["']?stylesheet/i.test(html)) {
    warnings.push('External stylesheets (<link rel="stylesheet">) are ignored by most email clients. Use inline CSS instead.');
  }
  if (byteLength > 95_000) {
    warnings.push('Gmail may clip messages larger than ~102 KB.');
  }

  const balanceWarnings = checkTagBalance(html);
  warnings.push(...balanceWarnings);

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    byteLength,
  };
}

const FORBIDDEN_PREVIEW_TAGS = [
  'script',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'select',
  'textarea',
  'base',
  'link',
  'noscript',
];

const URL_ATTRIBUTES = ['href', 'src', 'action', 'formaction', 'background', 'poster', 'xlink:href'];

function isSafePreviewUrl(attr: string, rawValue: string): boolean {
  const value = rawValue.replace(/[\s\0-\x1F\x7F]+/g, '').toLowerCase();
  if (!value) return true;
  if (value.startsWith('#')) return true;
  if (value.startsWith('https://') || value.startsWith('http://')) return true;
  if (attr === 'href' && value.startsWith('mailto:')) return true;
  if (attr === 'src' && /^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(value)) return true;
  return false;
}

const PREVIEW_CSP =
  "default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline'; font-src https: data:;";

/**
 * Sanitizes untrusted email HTML for rendering strictly inside `<iframe sandbox="" srcDoc={...}>`.
 * Never executes arbitrary scripts or external active resources.
 */
export function sanitizeEmailHtmlForPreview(rawHtml: string): string {
  const trimmed = rawHtml.trim();
  if (!trimmed) {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}"></head><body style="margin:0;padding:40px 24px;background:#090b12;color:#8b91a8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;text-align:center;font-size:13px;">Paste or write HTML in the editor to see your live preview.</body></html>`;
  }

  // Fallback for non-DOM environments (e.g., Node test runner)
  if (typeof DOMParser === 'undefined') {
    let safe = trimmed;
    for (const tag of FORBIDDEN_PREVIEW_TAGS) {
      safe = safe.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), '');
      safe = safe.replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi'), '');
    }
    safe = safe.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    safe = safe.replace(
      /\s+(href|src|action|formaction|background|poster|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"']*\2/gi,
      ''
    );
    safe = safe.replace(
      /\s+(href|src|action|formaction|background|poster|xlink:href)\s*=\s*(?:javascript|vbscript):[^\s>]*/gi,
      ''
    );
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}"></head><body>${safe}</body></html>`;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'text/html');

  // Remove dangerous elements
  for (const tag of FORBIDDEN_PREVIEW_TAGS) {
    doc.querySelectorAll(tag).forEach((el) => el.remove());
  }

  // Strip meta refresh / http-equiv directives
  doc.querySelectorAll('meta[http-equiv]').forEach((el) => el.remove());

  // Strip inline event handlers, srcdoc, and unsafe URL schemes across all elements
  doc.querySelectorAll('*').forEach((el) => {
    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc' || name === 'ping') {
        el.removeAttribute(attr.name);
        continue;
      }
      if (URL_ATTRIBUTES.includes(name) && !isSafePreviewUrl(name, attr.value)) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (name === 'style' && /(?:expression\s*\(|javascript\s*:|vbscript\s*:|@import)/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName.toLowerCase() === 'a') {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });

  // Neutralize @import or javascript:/expression() inside <style> blocks
  doc.querySelectorAll('style').forEach((styleEl) => {
    const css = styleEl.textContent || '';
    styleEl.textContent = css
      .replace(/@import[^;]*;?/gi, '')
      .replace(/expression\s*\([^)]*\)/gi, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/vbscript\s*:/gi, '');
  });

  // Enforce strict preview CSP in head
  let head = doc.head;
  if (!head) {
    head = doc.createElement('head');
    doc.documentElement.prepend(head);
  }
  const charsetMeta = doc.createElement('meta');
  charsetMeta.setAttribute('charset', 'utf-8');
  head.prepend(charsetMeta);

  const cspMeta = doc.createElement('meta');
  cspMeta.setAttribute('http-equiv', 'Content-Security-Policy');
  cspMeta.setAttribute('content', PREVIEW_CSP);
  head.prepend(cspMeta);

  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

function apiUrl(path: string): string {
  return `${CLOSED_BETA_CONFIG.apiEndpoint}${path}`;
}

async function getBearerHeaders(user: User): Promise<Record<string, string>> {
  const token = await user.getIdToken(false);
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

function assertConfigured(): void {
  if (!CLOSED_BETA_CONFIG.isConfigured) {
    throw new Error('The backend API endpoint is not currently configured for this build.');
  }
}

export async function adminFetchEmailHistory(
  user: User,
  limit = 50
): Promise<AdminEmailHistoryResult> {
  assertConfigured();
  const url = new URL(apiUrl('/v1/admin/email/history'));
  url.searchParams.set('limit', String(limit));

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: await getBearerHeaders(user),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    items?: AdminEmailLogRecord[];
    emailConfigured?: boolean;
    configuredFromEmail?: string | null;
    migrationRequired?: boolean;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Failed to load email history (HTTP ${res.status}).`);
  }
  return {
    items: data.items || [],
    emailConfigured: Boolean(data.emailConfigured),
    configuredFromEmail: data.configuredFromEmail || null,
    migrationRequired: Boolean(data.migrationRequired),
  };
}

export async function adminSendCustomEmail(
  user: User,
  payload: AdminSendEmailPayload
): Promise<AdminSendEmailResult> {
  assertConfigured();
  const res = await fetch(apiUrl('/v1/admin/email/send'), {
    method: 'POST',
    headers: await getBearerHeaders(user),
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminSendEmailResult>;
  if (!res.ok || !data.ok) {
    return {
      ok: false,
      status: data.status || 'failed',
      sender: data.sender || '',
      resendMessageId: null,
      item: data.item,
      error: data.error || `Email request failed (HTTP ${res.status}).`,
      code: data.code || `HTTP_${res.status}`,
      fieldErrors: data.fieldErrors,
      historyPersisted: data.historyPersisted,
      migrationRequired: data.migrationRequired,
    };
  }
  return {
    ok: true,
    status: data.status || 'sent',
    sender: data.sender || '',
    resendMessageId: data.resendMessageId ?? null,
    item: data.item,
    historyPersisted: data.historyPersisted,
    migrationRequired: data.migrationRequired,
  };
}
