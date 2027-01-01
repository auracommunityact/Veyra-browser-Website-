import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Loader2,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { BETA_STATUSES, type BetaTesterStatus } from '../../config/firebaseSchema';
import {
  adminFetchAllBetaTesters,
  type BetaTesterRecord,
} from '../../services/betaTesters';

interface AccountSelectorModalProps {
  open: boolean;
  user: User;
  existingEmails: ReadonlySet<string>;
  onClose: () => void;
  onConfirmAdd: (accounts: BetaTesterRecord[]) => void;
}

const STATUS_LABELS: Record<BetaTesterStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'text-amber-300' },
  approved: { label: 'Approved', className: 'text-emerald-300' },
  rejected: { label: 'Rejected', className: 'text-rose-300' },
  invited: { label: 'Invited', className: 'text-sky-300' },
  joined: { label: 'Joined', className: 'text-[#38E8FF]' },
  completed: { label: 'Completed', className: 'text-violet-300' },
};

export const AccountSelectorModal: React.FC<AccountSelectorModalProps> = ({
  open,
  user,
  existingEmails,
  onClose,
  onConfirmAdd,
}) => {
  const [accounts, setAccounts] = useState<BetaTesterRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | BetaTesterStatus>('approved');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminFetchAllBetaTesters(user, { status: 'all' });
      setAccounts(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load beta tester accounts.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (open) {
      setSelectedIds(new Set());
      void loadAccounts();
    }
  }, [open, loadAccounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.email.toLowerCase().includes(q) ||
        a.fullName.toLowerCase().includes(q) ||
        a.referenceCode.toLowerCase().includes(q)
      );
    });
  }, [accounts, statusFilter, search]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: accounts.length };
    for (const s of BETA_STATUSES) counts[s] = 0;
    for (const a of accounts) counts[a.status] = (counts[a.status] || 0) + 1;
    return counts;
  }, [accounts]);

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const a of filtered) next.add(a.id);
      return next;
    });
  };

  const handleDeselectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const a of filtered) next.delete(a.id);
      return next;
    });
  };

  const handleAddSelected = () => {
    const chosen = accounts.filter((a) => selectedIds.has(a.id));
    onConfirmAdd(chosen);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-selector-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0D101B] border border-white/15 flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Users className="w-5 h-5 text-[#38E8FF] shrink-0 mt-0.5" />
            <div>
              <h3
                id="account-selector-title"
                className="font-display text-lg font-bold text-white"
              >
                Select Beta Tester Accounts
              </h3>
              <p className="text-xs text-[#A5A9BC] mt-0.5">
                Pick multiple accounts from the beta tester database. Duplicates are automatically
                skipped when merged with manual or CSV recipients.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account selector"
            className="p-1.5 rounded-lg text-[#A5A9BC] hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="px-5 py-3 border-b border-white/[0.08] bg-[#090B12] space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-7 relative">
              <Search className="w-3.5 h-3.5 text-[#6B718A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, Gmail, or reference code…"
                className="w-full rounded-xl bg-[#080910] border border-white/12 pl-9 pr-3 py-2 text-xs text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/60"
              />
            </div>

            <select
              aria-label="Filter accounts by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BetaTesterStatus)}
              className="sm:col-span-5 rounded-xl bg-[#080910] border border-white/12 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#38E8FF]/60"
            >
              <option value="all">All statuses ({statusCounts.all || 0})</option>
              {BETA_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s].label} ({statusCounts[s] || 0})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#A5A9BC] tabular-nums">
              {filtered.length} shown · <strong className="text-white">{selectedIds.size}</strong> selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={filtered.length === 0 || loading}
                onClick={handleSelectAllFiltered}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#38E8FF] bg-[#38E8FF]/10 border border-[#38E8FF]/25 hover:bg-[#38E8FF]/18 disabled:opacity-40 cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                disabled={selectedIds.size === 0 || loading}
                onClick={handleDeselectAllFiltered}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#D6DAE8] bg-white/[0.05] border border-white/12 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
              >
                Deselect All
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadAccounts()}
                aria-label="Refresh accounts"
                className="p-1.5 rounded-lg text-[#A5A9BC] hover:text-white bg-white/[0.04] border border-white/10 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Account List */}
        <div className="flex-1 overflow-y-auto min-h-[220px]">
          {error ? (
            <div className="p-8 text-center space-y-2 text-xs text-rose-200">
              <AlertCircle className="w-5 h-5 text-rose-300 mx-auto" />
              <p>{error}</p>
            </div>
          ) : loading && accounts.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-xs text-[#A5A9BC]">
              <Loader2 className="w-5 h-5 text-[#38E8FF] animate-spin mx-auto" />
              <p>Loading beta tester accounts…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#A5A9BC]">
              No accounts match this filter.
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {filtered.map((acc) => {
                const isSelected = selectedIds.has(acc.id);
                const alreadyAdded = existingEmails.has(acc.email.trim().toLowerCase());
                const meta = STATUS_LABELS[acc.status];
                return (
                  <li key={acc.id}>
                    <label
                      className={`flex items-center justify-between gap-3 px-5 py-2.5 text-xs cursor-pointer transition-colors hover:bg-white/[0.03] ${
                        isSelected ? 'bg-[#38E8FF]/[0.06]' : ''
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(acc.id)}
                          className="w-4 h-4 accent-[#38E8FF] shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium text-white truncate">
                            {acc.fullName}
                            {alreadyAdded && (
                              <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] font-mono text-emerald-300">
                                <Check className="w-3 h-3" /> Added
                              </span>
                            )}
                          </span>
                          <span className="block font-mono text-[11px] text-[#A5A9BC] truncate">
                            {acc.email}
                          </span>
                        </span>
                      </span>
                      <span className={`text-[11px] font-mono shrink-0 ${meta.className}`}>
                        {meta.label}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#090B12] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#A5A9BC] hover:text-white bg-[#080910] border border-white/12 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedIds.size === 0}
            onClick={handleAddSelected}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#0077E6] to-[#00B4FF] hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Add {selectedIds.size} Account(s)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
