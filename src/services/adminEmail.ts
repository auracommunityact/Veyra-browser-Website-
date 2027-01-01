import type { User } from 'firebase/auth';
import { CLOSED_BETA_CONFIG } from '../config/veyraConfig';

import type { BetaTesterStatus } from '../config/firebaseSchema';

export type AdminEmailStatus = 'sent' | 'failed' | 'not_configured';
export type RecipientSource = 'manual' | 'csv' | 'database';

export interface AdminRecipient {
  email: string;
  name?: string;
  referenceCode?: string;
  status?: BetaTesterStatus;
  sources: RecipientSource[];
}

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
  allowDuplicate?: boolean;
}

export interface AdminSendEmailResult {
  ok: boolean;
  status: AdminEmailStatus;
  sender: string;
  resendMessageId: string | null;
  item?: AdminEmailLogRecord;
  error?: string;
  code?: string;
  skipped?: boolean;
  duplicatePrevented?: boolean;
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

export const CLOSED_BETA_INVITE_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to VEYRA Closed Beta</title>
</head>
<body style="margin:0;padding:0;background-color:#07080f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e5e7eb;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#07080f;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="600" style="max-width:600px;width:100%;background-color:#0e1220;border:1px solid #1f2937;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid #1f2937;background:linear-gradient(135deg,#0d1b2a 0%,#111827 100%);">
              <p style="margin:0;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#38e8ff;font-weight:700;">VEYRA Closed Beta</p>
              <h1 style="margin:8px 0 0;font-size:24px;line-height:1.3;color:#ffffff;font-weight:700;">You're Invited to Test VEYRA</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.65;color:#d1d5db;">
              <p style="margin:0 0 16px;">Hi {{name}},</p>
              <p style="margin:0 0 18px;">Great news! You have been selected for the <strong style="color:#ffffff;">VEYRA Browser Closed Beta</strong> program on Google Play.</p>
              <p style="margin:0 0 22px;">Open the link below using your registered Google account (<strong style="color:#38e8ff;">{{email}}</strong>) to opt in and install VEYRA from Google Play:</p>
              <p style="margin:24px 0;">
                <a href="{{playStoreUrl}}" style="display:inline-block;padding:12px 24px;background-color:#0077e6;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">Join on Google Play</a>
              </p>
              <p style="margin:0 0 16px;font-size:12px;color:#9ca3af;word-break:break-all;">Direct link: <a href="{{playStoreUrl}}" style="color:#38e8ff;text-decoration:none;">{{playStoreUrl}}</a></p>
              <p style="margin:20px 0 0;font-size:13px;color:#9ca3af;">Thank you for helping us shape VEYRA Browser.<br />AURA COMMUNITY ACT Team</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#090c16;border-top:1px solid #1f2937;font-size:12px;color:#6b7280;text-align:center;">
              VEYRA &mdash; A Product by AURA COMMUNITY ACT<br />
              <a href="https://veyra.auracommunityact.me/" style="color:#38e8ff;text-decoration:none;">Official Website</a>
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

export const EMAIL_PERSONALIZATION_TOKENS = [
  { token: '{{name}}', label: 'Name', fallback: 'Tester' },
  { token: '{{email}}', label: 'Email', fallback: '' },
  { token: '{{referenceCode}}', label: 'Ref Code', fallback: '' },
  { token: '{{playStoreUrl}}', label: 'Play Link', fallback: CLOSED_BETA_CONFIG.googlePlayInviteUrl },
] as const;

export function hasPersonalizationTokens(...values: string[]): boolean {
  return values.some((v) => /\{\{\s*(?:name|email|referenceCode|playStoreUrl)\s*\}\}/i.test(v));
}

function escapeHtmlValue(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function applyEmailPersonalization(
  template: string,
  recipient: { email: string; name?: string; referenceCode?: string },
  mode: 'html' | 'text'
): string {
  const nameVal = (recipient.name || '').trim() || 'Tester';
  const emailVal = recipient.email.trim().toLowerCase();
  const refVal = (recipient.referenceCode || '').trim();
  const playVal = CLOSED_BETA_CONFIG.googlePlayInviteUrl;
  const fmt = (val: string) => (mode === 'html' ? escapeHtmlValue(val) : val);

  return template
    .replace(/\{\{\s*name\s*\}\}/gi, () => fmt(nameVal))
    .replace(/\{\{\s*email\s*\}\}/gi, () => fmt(emailVal))
    .replace(/\{\{\s*referenceCode\s*\}\}/gi, () => fmt(refVal))
    .replace(/\{\{\s*playStoreUrl\s*\}\}/gi, () => fmt(playVal));
}

export const CSV_IMPORT_LIMITS = {
  maxFileBytes: 25 * 1024 * 1024, // 25 MB
  maxRows: 50_000,
} as const;

export interface ParsedRecipientTokensResult {
  valid: Array<{ email: string; name?: string }>;
  invalid: string[];
  duplicates: number;
}

/**
 * Splits pasted or typed recipient strings separated by commas, semicolons, whitespace, or newlines.
 * Supports both bare addresses (`user@gmail.com`) and display-name angle format (`Alice <user@gmail.com>`).
 */
export function parseRecipientTokens(
  raw: string,
  existingEmails?: ReadonlySet<string>
): ParsedRecipientTokensResult {
  const valid: Array<{ email: string; name?: string }> = [];
  const invalid: string[] = [];
  let duplicates = 0;
  const seen = new Set<string>(existingEmails ? Array.from(existingEmails) : []);

  const input = raw.trim();
  if (!input) return { valid, invalid, duplicates };

  // Extract `"Optional Name" <email@domain>` patterns first so names with spaces stay intact
  const anglePattern = /(?:"?([^"<,;\r\n]{0,80})"?\s*)?<([^>\s,;\r\n]+)>/g;
  const leftovers = input.replace(anglePattern, (_match, rawName: string, rawAddr: string) => {
    const check = validateSingleRecipientEmail(rawAddr);
    if (!check.valid) {
      invalid.push(rawAddr.trim());
    } else if (seen.has(check.normalized)) {
      duplicates += 1;
    } else {
      seen.add(check.normalized);
      const cleanName = (rawName || '').trim().replace(/^["']|["']$/g, '');
      valid.push({ email: check.normalized, name: cleanName || undefined });
    }
    return ' ';
  });

  // Split remaining tokens by comma, semicolon, whitespace, or newline
  const parts = leftovers.split(/[\s,;]+/);
  for (const part of parts) {
    const token = part.trim().replace(/^['"]+|['"]+$/g, '');
    if (!token) continue;
    const check = validateSingleRecipientEmail(token);
    if (!check.valid) {
      invalid.push(token);
    } else if (seen.has(check.normalized)) {
      duplicates += 1;
    } else {
      seen.add(check.normalized);
      valid.push({ email: check.normalized });
    }
  }

  return { valid, invalid, duplicates };
}

export interface ParsedCsvTable {
  headers: string[];
  rows: string[][];
  hasHeaderRow: boolean;
  truncated: boolean;
  totalRowsRead: number;
  detectedEmailColumn: number; // -1 if auto-detection failed
  detectedNameColumn: number; // -1 if not found
  detectedRefColumn: number; // -1 if not found
}

export interface CsvImportSummary {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  invalidSamples: string[];
  recipients: Array<{ email: string; name?: string; referenceCode?: string }>;
}

const EMAIL_HEADER_ALIASES = new Set([
  'email',
  'emailaddress',
  'recipient',
  'recipients',
  'recipientemail',
  'gmail',
  'gmailaddress',
  'testeremail',
  'useremail',
  'mail',
  'emailid',
  'e-mail',
  'to',
]);

const NAME_HEADER_ALIASES = new Set([
  'name',
  'fullname',
  'testername',
  'applicant',
  'applicantname',
  'username',
  'firstname',
]);

const REF_HEADER_ALIASES = new Set([
  'referencecode',
  'refcode',
  'reference',
  'ref',
]);

function normalizeHeaderKey(header: string): string {
  return header.trim().toLowerCase().replace(/[\s_-]+/g, '');
}

/**
 * Safe iterative RFC 4180 CSV parser (no catastrophic regex backtracking).
 * Handles UTF-8 BOM, quoted fields, escaped quotes (""), embedded commas/newlines, and CRLF/LF/CR.
 */
export function parseCsvDocument(rawText: string, maxRows = CSV_IMPORT_LIMITS.maxRows): ParsedCsvTable {
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  const parsedRows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let truncated = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      cell = '';
      if (row.some((c) => c.trim().length > 0)) {
        parsedRows.push(row);
        if (parsedRows.length >= maxRows + 1) {
          truncated = true;
          row = [];
          break;
        }
      }
      row = [];
    } else {
      cell += ch;
    }
  }

  if (!truncated && (cell.length > 0 || row.length > 0)) {
    row.push(cell);
    if (row.some((c) => c.trim().length > 0)) {
      parsedRows.push(row);
    }
  }

  if (parsedRows.length === 0) {
    return {
      headers: [],
      rows: [],
      hasHeaderRow: false,
      truncated: false,
      totalRowsRead: 0,
      detectedEmailColumn: -1,
      detectedNameColumn: -1,
      detectedRefColumn: -1,
    };
  }

  const maxCols = parsedRows.reduce((m, r) => Math.max(m, r.length), 0);
  const firstRow = parsedRows[0];

  // Detect whether row 0 is a header row (no cell in row 0 looks like a valid email address)
  const firstRowContainsEmail = firstRow.some((c) => validateSingleRecipientEmail(c).valid);
  const hasHeaderRow = !firstRowContainsEmail && maxCols > 0;

  const headers = Array.from({ length: maxCols }, (_, idx) => {
    const rawH = hasHeaderRow ? (firstRow[idx] || '').trim() : '';
    return rawH || `Column ${idx + 1}`;
  });
  const dataRows = hasHeaderRow ? parsedRows.slice(1) : parsedRows;

  let detectedEmailColumn = -1;
  let detectedNameColumn = -1;
  let detectedRefColumn = -1;

  if (hasHeaderRow) {
    headers.forEach((h, idx) => {
      const key = normalizeHeaderKey(h);
      if (detectedEmailColumn === -1 && (EMAIL_HEADER_ALIASES.has(key) || key === 'email' || h.trim().toLowerCase() === 'e-mail')) {
        detectedEmailColumn = idx;
      }
      if (detectedNameColumn === -1 && NAME_HEADER_ALIASES.has(key)) {
        detectedNameColumn = idx;
      }
      if (detectedRefColumn === -1 && REF_HEADER_ALIASES.has(key)) {
        detectedRefColumn = idx;
      }
    });
  }

  // Fallback heuristic: only auto-pick if single-column CSV where rows are clearly emails,
  // OR if a column has >= 60% valid emails in sample rows. Otherwise return -1 so admin selects manually.
  if (detectedEmailColumn === -1 && maxCols === 1 && dataRows.length > 0) {
    const sample = dataRows.slice(0, 25);
    const validInSample = sample.filter((r) => validateSingleRecipientEmail(r[0] || '').valid).length;
    if (validInSample > 0 && validInSample / sample.length >= 0.5) {
      detectedEmailColumn = 0;
    }
  }

  return {
    headers,
    rows: dataRows,
    hasHeaderRow,
    truncated,
    totalRowsRead: dataRows.length,
    detectedEmailColumn,
    detectedNameColumn,
    detectedRefColumn,
  };
}

export function extractCsvRecipients(
  table: ParsedCsvTable,
  emailColIndex: number,
  options?: {
    nameColIndex?: number;
    refColIndex?: number;
    existingEmails?: ReadonlySet<string>;
  }
): CsvImportSummary {
  const seen = new Set<string>(options?.existingEmails ? Array.from(options.existingEmails) : []);
  const recipients: Array<{ email: string; name?: string; referenceCode?: string }> = [];
  const invalidSamples: string[] = [];
  let invalidCount = 0;
  let duplicateCount = 0;

  if (emailColIndex < 0) {
    return {
      totalRows: table.rows.length,
      validCount: 0,
      invalidCount: 0,
      duplicateCount: 0,
      invalidSamples: [],
      recipients: [],
    };
  }

  const nameCol = options?.nameColIndex ?? -1;
  const refCol = options?.refColIndex ?? -1;

  for (const r of table.rows) {
    const rawEmail = (r[emailColIndex] || '').trim();
    if (!rawEmail) {
      invalidCount += 1;
      if (invalidSamples.length < 25) invalidSamples.push('(empty)');
      continue;
    }
    const check = validateSingleRecipientEmail(rawEmail);
    if (!check.valid) {
      invalidCount += 1;
      if (invalidSamples.length < 25) invalidSamples.push(rawEmail.slice(0, 80));
      continue;
    }
    if (seen.has(check.normalized)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(check.normalized);
    const name = nameCol >= 0 ? (r[nameCol] || '').trim() : '';
    const ref = refCol >= 0 ? (r[refCol] || '').trim() : '';
    recipients.push({
      email: check.normalized,
      name: name || undefined,
      referenceCode: ref || undefined,
    });
  }

  return {
    totalRows: table.rows.length,
    validCount: recipients.length,
    invalidCount,
    duplicateCount,
    invalidSamples,
    recipients,
  };
}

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
    skipped: Boolean(data.skipped),
    duplicatePrevented: Boolean(data.duplicatePrevented),
    item: data.item,
    historyPersisted: data.historyPersisted,
    migrationRequired: data.migrationRequired,
  };
}
