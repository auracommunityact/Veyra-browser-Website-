import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

interface SearchableCountrySelectProps {
  id: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  hasError?: boolean;
}

function normalizeForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Responsive, accessible, single-select searchable country dropdown.
 * Strictly limits selection to the provided approved whitelist with no free-text fallback.
 */
export const SearchableCountrySelect: React.FC<SearchableCountrySelectProps> = ({
  id,
  options,
  value,
  onChange,
  placeholder = 'Select your country',
  disabled = false,
  hasError = false,
}) => {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const filteredOptions = useMemo(() => {
    const q = normalizeForSearch(query);
    if (!q) return options;
    return options.filter((country) => normalizeForSearch(country).includes(q));
  }, [options, query]);

  // Reset highlight whenever filtered list changes
  useEffect(() => {
    if (!isOpen) return;
    if (query.trim().length > 0) {
      setHighlightedIndex(0);
    } else if (value) {
      const idx = filteredOptions.indexOf(value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
    } else {
      setHighlightedIndex(0);
    }
  }, [isOpen, query, value, filteredOptions]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      window.requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    } else {
      setQuery('');
    }
  }, [isOpen]);

  // Close on outside click or pointer down
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isOpen]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (!isOpen) return;
    const activeEl = optionRefs.current[highlightedIndex];
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, highlightedIndex]);

  const handleSelect = (country: string) => {
    onChange(country);
    setIsOpen(false);
    setQuery('');
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!disabled) setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredOptions[highlightedIndex];
      if (chosen) handleSelect(chosen);
    }
  };

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-invalid={hasError}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`w-full rounded-xl bg-[#080910] border px-4 py-3 text-sm text-left flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-1 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
          hasError
            ? 'border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/40'
            : isOpen
            ? 'border-[#38E8FF]/70 ring-1 ring-[#38E8FF]/50'
            : 'border-white/12 hover:border-white/25 focus:border-[#38E8FF]/70 focus:ring-[#38E8FF]/50'
        }`}
      >
        <span className={`truncate ${value ? 'text-white' : 'text-[#6B718A]'}`}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#A5A9BC] transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#38E8FF]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-30 mt-2 rounded-xl bg-[#0C0F1B] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.65)] overflow-hidden">
          {/* Search input */}
          <div className="p-2 border-b border-white/[0.08] bg-[#090B14]">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 w-3.5 h-3.5 text-[#8B91A8]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                role="searchbox"
                aria-label="Search country"
                aria-controls={listboxId}
                autoComplete="off"
                spellCheck={false}
                placeholder="Search country…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-lg bg-[#080910] border border-white/12 pl-9 pr-8 py-2 text-sm text-white placeholder-[#6B718A] focus:outline-none focus:border-[#38E8FF]/70"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2 p-1 text-[#8B91A8] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Options list */}
          <div
            id={listboxId}
            role="listbox"
            aria-label="Approved countries and territories"
            className="max-h-60 sm:max-h-64 overflow-y-auto overscroll-contain p-1.5"
          >
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-4 text-xs text-center text-[#A5A9BC]">
                No matching country found.
              </p>
            ) : (
              filteredOptions.map((country, idx) => {
                const isSelected = value === country;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={country}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(country)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#38E8FF]/14 text-[#38E8FF] font-medium'
                        : isHighlighted
                        ? 'bg-white/[0.08] text-white'
                        : 'text-[#D6DAE8] hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="truncate">{country}</span>
                    {isSelected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
