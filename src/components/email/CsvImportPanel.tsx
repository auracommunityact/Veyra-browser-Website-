import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CSV_IMPORT_LIMITS,
  extractCsvRecipients,
  parseCsvDocument,
  type CsvImportSummary,
  type ParsedCsvTable,
} from '../../services/adminEmail';

interface CsvImportPanelProps {
  existingEmails: ReadonlySet<string>;
  csvRecipientCount: number;
  disabled?: boolean;
  onImportRecipients: (
    recipients: Array<{ email: string; name?: string; referenceCode?: string }>
  ) => { added: number; duplicates: number };
  onRemoveAllCsv: () => void;
}

export const CsvImportPanel: React.FC<CsvImportPanelProps> = ({
  existingEmails,
  csvRecipientCount,
  disabled = false,
  onImportRecipients,
  onRemoveAllCsv,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parsedTable, setParsedTable] = useState<ParsedCsvTable | null>(null);
  const [selectedEmailCol, setSelectedEmailCol] = useState<number>(-1);
  const [selectedNameCol, setSelectedNameCol] = useState<number>(-1);
  const [lastSummary, setLastSummary] = useState<CsvImportSummary | null>(null);
  const [showInvalidSamples, setShowInvalidSamples] = useState(false);

  const columnSamples = useMemo(() => {
    if (!parsedTable) return [];
    return parsedTable.headers.map((header, idx) => {
      const sampleRow = parsedTable.rows.find((r) => (r[idx] || '').trim().length > 0);
      const sample = sampleRow ? (sampleRow[idx] || '').trim().slice(0, 40) : '';
      return { idx, header, sample };
    });
  }, [parsedTable]);

  const applyImport = (table: ParsedCsvTable, emailCol: number, nameCol: number) => {
    const summary = extractCsvRecipients(table, emailCol, {
      nameColIndex: nameCol,
      refColIndex: table.detectedRefColumn,
      existingEmails,
    });
    if (summary.recipients.length > 0) {
      const merged = onImportRecipients(summary.recipients);
      setLastSummary({
        ...summary,
        validCount: merged.added,
        duplicateCount: summary.duplicateCount + merged.duplicates,
      });
    } else {
      setLastSummary(summary);
    }
    setShowInvalidSamples(false);
  };

  const processFile = async (file: File) => {
    setError(null);
    setLastSummary(null);
    setParsedTable(null);

    if (file.size === 0) {
      setError('The selected CSV file is empty.');
      return;
    }
    if (file.size > CSV_IMPORT_LIMITS.maxFileBytes) {
      setError('CSV file exceeds the 25 MB limit. Split it into smaller files and try again.');
      return;
    }

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.csv') && file.type && !file.type.includes('csv') && !file.type.includes('text')) {
      setError('Please upload a valid .csv file.');
      return;
    }

    setIsParsing(true);
    setFileName(file.name);
    try {
      const text = await file.text();
      // Yield once so the spinner paints smoothly on large CSV files
      await new Promise((resolve) => window.setTimeout(resolve, 0));

      const table = parseCsvDocument(text, CSV_IMPORT_LIMITS.maxRows);
      if (table.rows.length === 0 || table.headers.length === 0) {
        setError('No data rows were found in this CSV file.');
        return;
      }

      setParsedTable(table);
      setSelectedEmailCol(table.detectedEmailColumn);
      setSelectedNameCol(table.detectedNameColumn);

      if (table.detectedEmailColumn >= 0) {
        applyImport(table, table.detectedEmailColumn, table.detectedNameColumn);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read CSV file.');
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled || isParsing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleReset = () => {
    setFileName(null);
    setParsedTable(null);
    setSelectedEmailCol(-1);
    setSelectedNameCol(-1);
    setLastSummary(null);
    setError(null);
    setShowInvalidSamples(false);
  };

  return (
    <div className="rounded-xl bg-[#0B0D16] border border-white/[0.08] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[#D6DAE8]">
          <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
          <span>CSV Recipient Import</span>
        </div>
        <div className="flex items-center gap-2">
          {csvRecipientCount > 0 && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                onRemoveAllCsv();
                setLastSummary(null);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-rose-200 bg-rose-500/10 border border-rose-400/25 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove Imported ({csvRecipientCount})</span>
            </button>
          )}
          {(parsedTable || lastSummary || error) && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset CSV panel"
              className="p-1 rounded-lg text-[#8B91A8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !isParsing) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border border-dashed px-4 py-3.5 text-center transition-colors ${
          isDragging
            ? 'border-[#38E8FF] bg-[#38E8FF]/10'
            : 'border-white/15 bg-[#080910] hover:border-white/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          disabled={disabled || isParsing}
          onChange={handleFileChange}
          className="sr-only"
          id="csv-recipient-file-input"
        />
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 text-xs">
          {isParsing ? (
            <>
              <Loader2 className="w-4 h-4 text-[#38E8FF] animate-spin" />
              <span className="text-[#D6DAE8]">Parsing {fileName}…</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 text-[#8B91A8] shrink-0" />
              <span className="text-[#A5A9BC]">
                Drag &amp; drop a CSV file here, or
              </span>
              <label
                htmlFor="csv-recipient-file-input"
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white bg-white/10 border border-white/15 hover:bg-white/15 ${
                  disabled ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
                }`}
              >
                Upload CSV
              </label>
            </>
          )}
        </div>
        <p className="text-[11px] text-[#6B718A] mt-1.5">
          Auto-detects <span className="font-mono">email</span>,{' '}
          <span className="font-mono">email_address</span>,{' '}
          <span className="font-mono">recipient</span>, and{' '}
          <span className="font-mono">gmail</span> columns. Supports up to 50,000 rows (25 MB).
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-[#240F14] border border-rose-400/35 px-3 py-2 flex items-start gap-2 text-[11px] text-rose-200"
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Manual Column Picker (shown when auto-detect fails or user wants to change column) */}
      {parsedTable && selectedEmailCol === -1 && (
        <div className="rounded-lg bg-[#1A160B] border border-amber-400/35 p-3 space-y-2.5 text-xs">
          <p className="text-amber-100 font-medium">
            Could not auto-detect the email column in{' '}
            <span className="font-mono">{fileName}</span>. Select which column contains emails:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              aria-label="Select CSV email column"
              value={selectedEmailCol}
              onChange={(e) => setSelectedEmailCol(Number(e.target.value))}
              className="rounded-lg bg-[#080910] border border-white/15 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#38E8FF]/60"
            >
              <option value={-1}>Choose email column…</option>
              {columnSamples.map((col) => (
                <option key={col.idx} value={col.idx}>
                  {col.header} {col.sample ? `(e.g. ${col.sample})` : ''}
                </option>
              ))}
            </select>

            <select
              aria-label="Select optional CSV name column"
              value={selectedNameCol}
              onChange={(e) => setSelectedNameCol(Number(e.target.value))}
              className="rounded-lg bg-[#080910] border border-white/15 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#38E8FF]/60"
            >
              <option value={-1}>Optional: Name column</option>
              {columnSamples.map((col) => (
                <option key={col.idx} value={col.idx}>
                  {col.header} {col.sample ? `(e.g. ${col.sample})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {parsedTable && selectedEmailCol >= 0 && !lastSummary && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#A5A9BC]">
            Ready to import from <span className="font-mono text-white">{parsedTable.headers[selectedEmailCol]}</span>
          </span>
          <button
            type="button"
            onClick={() => applyImport(parsedTable, selectedEmailCol, selectedNameCol)}
            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer"
          >
            Import Column
          </button>
        </div>
      )}

      {/* Import Summary */}
      {lastSummary && (
        <div className="rounded-lg bg-[#080910] border border-white/10 p-3 space-y-2 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-white">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Imported from {fileName}</span>
            </span>
            {parsedTable && parsedTable.headers.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setLastSummary(null);
                  setSelectedEmailCol(-1);
                }}
                className="text-[#38E8FF] hover:text-white cursor-pointer"
              >
                Change column
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
            <div className="rounded-md bg-white/[0.04] px-2.5 py-1.5">
              <span className="block text-[10px] text-[#8B91A8]">Total Rows</span>
              <span className="text-white font-semibold">{lastSummary.totalRows.toLocaleString()}</span>
            </div>
            <div className="rounded-md bg-emerald-500/10 px-2.5 py-1.5">
              <span className="block text-[10px] text-emerald-300/80">Valid Added</span>
              <span className="text-emerald-300 font-semibold">{lastSummary.validCount.toLocaleString()}</span>
            </div>
            <div className="rounded-md bg-rose-500/10 px-2.5 py-1.5">
              <span className="block text-[10px] text-rose-300/80">Invalid</span>
              <span className="text-rose-300 font-semibold">{lastSummary.invalidCount.toLocaleString()}</span>
            </div>
            <div className="rounded-md bg-amber-500/10 px-2.5 py-1.5">
              <span className="block text-[10px] text-amber-300/80">Duplicates</span>
              <span className="text-amber-300 font-semibold">{lastSummary.duplicateCount.toLocaleString()}</span>
            </div>
          </div>

          {parsedTable?.truncated && (
            <p className="text-amber-200">
              Note: CSV exceeded {CSV_IMPORT_LIMITS.maxRows.toLocaleString()} rows; only the first{' '}
              {CSV_IMPORT_LIMITS.maxRows.toLocaleString()} rows were processed.
            </p>
          )}

          {lastSummary.invalidSamples.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowInvalidSamples((v) => !v)}
                className="text-rose-300 hover:text-rose-200 underline underline-offset-2 cursor-pointer"
              >
                {showInvalidSamples ? 'Hide invalid entries' : 'View sample invalid entries'}
              </button>
              {showInvalidSamples && (
                <p className="mt-1 font-mono text-rose-200/90 break-words">
                  {lastSummary.invalidSamples.join(', ')}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
