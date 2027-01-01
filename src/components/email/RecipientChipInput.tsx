import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Trash2, X } from 'lucide-react';
import {
  parseRecipientTokens,
  type AdminRecipient,
} from '../../services/adminEmail';

interface RecipientChipInputProps {
  recipients: AdminRecipient[];
  onAddRecipients: (items: Array<{ email: string; name?: string }>, source: 'manual') => {
    added: number;
    duplicates: number;
  };
  onRemoveRecipient: (email: string) => void;
  onClearCsv: () => void;
  onClearAll: () => void;
  error?: string;
  disabled?: boolean;
}

const MAX_VISIBLE_CHIPS_COLLAPSED = 60;

export const RecipientChipInput: React.FC<RecipientChipInputProps> = ({
  recipients,
  onAddRecipients,
  onRemoveRecipient,
  onClearCsv,
  onClearAll,
  error,
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState('');
  const [invalidTokens, setInvalidTokens] = useState<string[]>([]);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);
  const [showAllChips, setShowAllChips] = useState(false);

  const existingEmailSet = useMemo(
    () => new Set(recipients.map((r) => r.email)),
    [recipients]
  );

  const sourceCounts = useMemo(() => {
    let manual = 0;
    let csv = 0;
    let database = 0;
    for (const r of recipients) {
      if (r.sources.includes('manual')) manual += 1;
      if (r.sources.includes('csv')) csv += 1;
      if (r.sources.includes('database')) database += 1;
    }
    return { manual, csv, database };
  }, [recipients]);

  const commitRawText = (raw: string, keepInvalidInInput: boolean) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setDraft('');
      return;
    }

    const parsed = parseRecipientTokens(trimmed, existingEmailSet);

    if (parsed.valid.length > 0) {
      const merged = onAddRecipients(parsed.valid, 'manual');
      const totalDupes = parsed.duplicates + merged.duplicates;
      if (totalDupes > 0) {
        setDuplicateNotice(`Skipped ${totalDupes} duplicate address(es).`);
      } else {
        setDuplicateNotice(null);
      }
    } else if (parsed.duplicates > 0) {
      setDuplicateNotice(`Skipped ${parsed.duplicates} duplicate address(es).`);
    } else {
      setDuplicateNotice(null);
    }

    if (parsed.invalid.length > 0) {
      setInvalidTokens((prev) => {
        const merged = Array.from(new Set([...prev, ...parsed.invalid]));
        return merged.slice(0, 30);
      });
      setDraft(keepInvalidInInput ? parsed.invalid.join(', ') : '');
    } else {
      setDraft('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === 'Enter' || e.key === ',' || e.key === ';' || e.key === 'Tab') {
      if (draft.trim().length > 0) {
        e.preventDefault();
        commitRawText(draft, false);
      }
      return;
    }

    if (e.key === 'Backspace' && draft.length === 0 && recipients.length > 0) {
      e.preventDefault();
      onRemoveRecipient(recipients[recipients.length - 1].email);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    // Automatically convert when user types a comma or semicolon
    if (/[,;]/.test(next)) {
      commitRawText(next, false);
      return;
    }
    setDraft(next);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    // Intercept whenever pasted text contains separators or looks like a full address
    if (/[\s,;<>]/.test(pasted) || pasted.includes('@')) {
      e.preventDefault();
      const combined = draft ? `${draft} ${pasted}` : pasted;
      commitRawText(combined, false);
    }
  };

  const handleBlur = () => {
    if (draft.trim().length > 0) {
      commitRawText(draft, false);
    }
  };

  const visibleRecipients =
    showAllChips || recipients.length <= MAX_VISIBLE_CHIPS_COLLAPSED
      ? recipients
      : recipients.slice(0, MAX_VISIBLE_CHIPS_COLLAPSED);
  const hiddenCount = recipients.length - visibleRecipients.length;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <label
            htmlFor="email-recipient-chip-input"
            className="text-xs font-medium text-[#D6DAE8]"
          >
            Recipients (To) <span className="text-rose-300">*</span>
          </label>
          <span className="text-[11px] font-mono text-[#38E8FF] tabular-nums">
            {recipients.length} total
          </span>
          {recipients.length > 0 && (
            <span className="text-[11px] text-[#8B91A8]">
              {[
                sourceCounts.manual > 0 ? `${sourceCounts.manual} manual` : null,
                sourceCounts.csv > 0 ? `${sourceCounts.csv} CSV` : null,
                sourceCounts.database > 0 ? `${sourceCounts.database} DB` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {sourceCounts.csv > 0 && (
            <button
              type="button"
              disabled={disabled}
              onClick={onClearCsv}
              className="text-[11px] text-amber-200 hover:text-amber-100 disabled:opacity-50 cursor-pointer"
            >
              Remove CSV ({sourceCounts.csv})
            </button>
          )}
          {recipients.length > 0 && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setInvalidTokens([]);
                setDuplicateNotice(null);
                onClearAll();
              }}
              className="inline-flex items-center gap-1 text-[11px] text-[#A5A9BC] hover:text-rose-300 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {/* Gmail-style compact horizontal wrapping chip bar */}
      <div
        onClick={() => inputRef.current?.focus()}
        className={`w-full min-h-[46px] max-h-[190px] overflow-y-auto rounded-xl bg-[#080910] border px-2.5 py-2 flex flex-wrap items-center gap-1.5 transition-colors cursor-text ${
          error || invalidTokens.length > 0
            ? 'border-rose-400/60 focus-within:border-rose-400'
            : 'border-white/12 focus-within:border-[#38E8FF]/60'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <span className="text-xs font-mono text-[#6B718A] pl-1 pr-0.5 select-none shrink-0">
          To:
        </span>

        {visibleRecipients.map((recipient) => {
          const sourceLabel = recipient.sources
            .map((s) => (s === 'csv' ? 'CSV' : s === 'database' ? 'DB' : 'Manual'))
            .join(', ');
          const dotClass = recipient.sources.includes('database')
            ? 'bg-[#38E8FF]'
            : recipient.sources.includes('csv')
              ? 'bg-amber-300'
              : 'bg-emerald-400';

          return (
            <span
              key={recipient.email}
              title={`${recipient.name ? `${recipient.name} — ` : ''}${recipient.email} (${sourceLabel})`}
              className="inline-flex items-center gap-1.5 max-w-full rounded-md bg-[#121728] border border-white/15 pl-2 pr-1 py-0.5 text-xs text-[#E8ECF8]"
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
              <span className="font-mono truncate max-w-[200px] sm:max-w-[240px]">
                {recipient.email}
              </span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${recipient.email}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveRecipient(recipient.email);
                }}
                className="p-0.5 rounded text-[#8B91A8] hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer disabled:opacity-40"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          );
        })}

        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowAllChips(true);
            }}
            className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/12 text-[11px] font-medium text-[#38E8FF] hover:bg-white/10 cursor-pointer"
          >
            +{hiddenCount} more
          </button>
        )}

        {showAllChips && recipients.length > MAX_VISIBLE_CHIPS_COLLAPSED && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowAllChips(false);
            }}
            className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/12 text-[11px] font-medium text-[#A5A9BC] hover:text-white cursor-pointer"
          >
            Show fewer
          </button>
        )}

        <input
          ref={inputRef}
          id="email-recipient-chip-input"
          type="text"
          inputMode="email"
          enterKeyHint="done"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          value={draft}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={handleBlur}
          placeholder={recipients.length === 0 ? 'Add recipient email…' : 'Add more…'}
          className="flex-1 min-w-[140px] bg-transparent py-1 px-1 text-xs sm:text-sm text-white placeholder-[#6B718A] focus:outline-none"
        />
      </div>

      {/* Invalid addresses feedback */}
      {invalidTokens.length > 0 && (
        <div
          role="alert"
          className="rounded-xl bg-[#240F14] border border-rose-400/35 px-3 py-2 flex items-start justify-between gap-2 text-[11px] text-rose-200"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
            <p className="break-words leading-relaxed">
              <strong className="text-rose-100">Invalid email(s) skipped:</strong>{' '}
              <span className="font-mono">{invalidTokens.slice(0, 8).join(', ')}</span>
              {invalidTokens.length > 8 ? ` (+${invalidTokens.length - 8} more)` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInvalidTokens([])}
            aria-label="Dismiss invalid email warning"
            className="text-rose-300 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {duplicateNotice && (
        <p className="text-[11px] text-amber-200/90">{duplicateNotice}</p>
      )}

      {error ? (
        <p role="alert" className="text-xs text-rose-300">{error}</p>
      ) : (
        <p className="text-[11px] text-[#8B91A8]">
          Press Enter or comma to create chips. Paste lists separated by commas, spaces, semicolons,
          or new lines. Each recipient receives an individual private email.
        </p>
      )}
    </div>
  );
};
