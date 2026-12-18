import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  FileJson,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import {
  AppPreferences,
  BackupPreview,
  ImportExecutionResult,
  ImportMode,
  SettingsConflictResolution,
  StudySession,
} from '../types/study';
import {
  analyzeBackupText,
  countMergeDuplicates,
  createBackupPayload,
  detectSettingsConflicts,
  executeWorkspaceImport,
} from '../utils/backup';
import { ConfirmDialog } from './ConfirmDialog';

interface BackupRestorePanelProps {
  sessions: StudySession[];
  weeklyGoalHours: number;
  preferences: AppPreferences;
  onImportCommitted: (result: ImportExecutionResult) => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${Math.max(0, bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatExportTimestamp(iso?: string): string {
  if (!iso) return 'Not specified';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Not specified';
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function BackupRestorePanel({
  sessions,
  weeklyGoalHours,
  preferences,
  onImportCommitted,
}: BackupRestorePanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isReadingFile, setIsReadingFile] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [settingsResolution, setSettingsResolution] =
    useState<SettingsConflictResolution>('keep_existing');
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false);
  const [lastResult, setLastResult] = useState<ImportExecutionResult | null>(null);
  const [fileReadError, setFileReadError] = useState<string | null>(null);

  const conflicts = useMemo(() => {
    if (!preview || !preview.supported) return [];
    return detectSettingsConflicts(preview, weeklyGoalHours, preferences);
  }, [preview, weeklyGoalHours, preferences]);

  const mergeEstimate = useMemo(() => {
    if (!preview || !preview.supported) {
      return { newSessionsCount: 0, duplicateAgainstExisting: 0, totalDuplicates: 0 };
    }
    return countMergeDuplicates(preview, sessions);
  }, [preview, sessions]);

  const handleExportJson = () => {
    const payload = createBackupPayload(sessions, weeklyGoalHours, preferences);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studysprint-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input value so re-selecting the same file triggers onChange again
    event.target.value = '';
    if (!file) return;

    setFileReadError(null);
    setLastResult(null);
    setPreview(null);
    setMode('merge');
    setSettingsResolution('keep_existing');
    setIsReadingFile(true);

    try {
      const text = await file.text();
      const analyzed = analyzeBackupText(text, file.name, file.size);
      setPreview(analyzed);
    } catch {
      setFileReadError(
        `Unable to read "${file.name}". Please ensure it is a readable UTF-8 JSON file.`
      );
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleClearSelection = () => {
    setPreview(null);
    setFileReadError(null);
    setMode('merge');
    setSettingsResolution('keep_existing');
    setShowReplaceConfirm(false);
  };

  const runImport = (selectedMode: ImportMode) => {
    if (!preview || !preview.supported) return;
    setIsImporting(true);
    setShowReplaceConfirm(false);

    const result = executeWorkspaceImport({
      preview,
      mode: selectedMode,
      settingsResolution,
      currentSessions: sessions,
      currentGoalHours: weeklyGoalHours,
      currentPreferences: preferences,
    });

    setIsImporting(false);
    setLastResult(result);

    if (result.ok) {
      onImportCommitted(result);
      setPreview(null);
      setMode('merge');
      setSettingsResolution('keep_existing');
    }
  };

  const handlePrimaryImportClick = () => {
    if (!preview || !preview.supported) return;
    if (mode === 'replace') {
      // Never execute Replace automatically — require explicit confirmation dialog
      setShowReplaceConfirm(true);
      return;
    }
    runImport('merge');
  };

  const includedSettingsList = useMemo(() => {
    if (!preview) return [];
    const items: string[] = [];
    if (preview.includedGoalHours !== undefined) {
      items.push(`Weekly Goal: ${preview.includedGoalHours.toFixed(1)}h`);
    }
    if (preview.includedPreferences?.theme) {
      items.push(
        `Surface: ${preview.includedPreferences.theme === 'dark' ? 'Dark Atelier' : 'Warm Archival'}`
      );
    }
    if (preview.includedPreferences?.chartView) {
      items.push(
        `Chart: ${preview.includedPreferences.chartView === 'donut' ? 'Donut Breakdown' : 'Horizontal Bar'}`
      );
    }
    return items;
  }, [preview]);

  return (
    <section className="border border-atelier-border bg-atelier-surface p-6">
      {/* Header + Export / Import Action Bar */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
            03. Export, Import & Restore
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
            JSON Backup & Restoration
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-atelier-muted">
            Export your full StudySprint ledger as a versioned JSON archive, or restore a previously
            exported backup. Selecting a file previews and validates its contents before touching
            your stored data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[44px] items-center gap-2 border border-atelier-border bg-atelier-bg px-4 py-2 text-sm font-medium text-atelier-ink transition-colors hover:border-atelier-ink whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export JSON Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            aria-label="Select StudySprint JSON backup file"
            className="sr-only"
            id="studysprint-backup-file-input"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isReadingFile || isImporting}
            className="inline-flex min-h-[44px] items-center gap-2 bg-atelier-accent px-4 py-2 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isReadingFile ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isReadingFile ? 'Validating File…' : 'Select Backup to Import'}</span>
          </button>
        </div>
      </div>

      {/* File Read Error */}
      {fileReadError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 border border-[#B33F26] bg-atelier-bg p-4 text-sm text-atelier-ink"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B33F26]" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium text-[#B33F26]">Could not read backup file</p>
            <p className="mt-1 text-xs text-atelier-muted">{fileReadError}</p>
          </div>
        </div>
      )}

      {/* Import Result Feedback Banner */}
      {lastResult && (
        <div
          role={lastResult.ok ? 'status' : 'alert'}
          aria-live="polite"
          className={`mt-5 border p-4 text-sm ${
            lastResult.ok
              ? 'border-atelier-sage bg-atelier-bg text-atelier-ink'
              : 'border-[#B33F26] bg-atelier-bg text-atelier-ink'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              {lastResult.ok ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-atelier-sage" aria-hidden="true" />
              ) : (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#B33F26]"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="font-medium">
                  {lastResult.ok
                    ? lastResult.mode === 'merge'
                      ? 'Backup merged into your StudySprint ledger'
                      : 'Workspace restored from backup'
                    : 'Import did not complete'}
                </p>

                {lastResult.ok ? (
                  lastResult.mode === 'merge' ? (
                    <div className="mt-2 space-y-1 font-mono text-xs tabular-nums text-atelier-muted">
                      <p>
                        Sessions imported:{' '}
                        <strong className="text-atelier-ink">{lastResult.importedCount}</strong> ·
                        Duplicate sessions skipped:{' '}
                        <strong className="text-atelier-ink">
                          {lastResult.skippedDuplicateCount}
                        </strong>{' '}
                        · Invalid records rejected:{' '}
                        <strong className="text-atelier-ink">{lastResult.rejectedCount}</strong>
                      </p>
                      <p>
                        Settings:{' '}
                        {lastResult.settingsRestored
                          ? `Updated (${lastResult.restoredSettingsSummary.join(' · ')})`
                          : 'Existing settings preserved'}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-2 space-y-1 font-mono text-xs tabular-nums text-atelier-muted">
                      <p>
                        Sessions restored:{' '}
                        <strong className="text-atelier-ink">{lastResult.restoredCount}</strong>
                        {lastResult.rejectedCount > 0
                          ? ` · Invalid records rejected: ${lastResult.rejectedCount}`
                          : ''}
                      </p>
                      <p>
                        Settings restored:{' '}
                        {lastResult.settingsRestored
                          ? lastResult.restoredSettingsSummary.join(' · ')
                          : 'None included in backup (current settings kept)'}
                      </p>
                    </div>
                  )
                ) : (
                  <p className="mt-1 text-xs text-atelier-muted">{lastResult.error}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLastResult(null)}
              aria-label="Dismiss import summary"
              className="flex h-8 w-8 shrink-0 items-center justify-center text-atelier-muted hover:text-atelier-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Pre-Import Inspection & Preview Panel */}
      {preview && (
        <div className="mt-6 border border-atelier-border bg-atelier-bg p-5 sm:p-6">
          {/* Preview Header */}
          <div className="flex items-start justify-between gap-3 border-b border-atelier-border pb-4">
            <div className="flex min-w-0 items-start gap-2.5">
              <FileJson
                className="mt-0.5 h-4 w-4 shrink-0 text-atelier-accent"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-semibold text-atelier-ink">
                  {preview.fileName}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-atelier-muted">
                  {formatBytes(preview.fileSizeBytes)} ·{' '}
                  <span
                    className={
                      preview.supported
                        ? 'font-semibold text-atelier-sage'
                        : 'font-semibold text-[#B33F26]'
                    }
                  >
                    {preview.supported
                      ? `Supported Format (Schema v${preview.schemaVersion})`
                      : 'Unsupported / Invalid Backup'}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClearSelection}
              aria-label="Clear selected backup file"
              className="flex h-8 w-8 shrink-0 items-center justify-center border border-transparent text-atelier-muted transition-colors hover:border-atelier-border hover:text-atelier-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Unsupported / Corrupted State */}
          {!preview.supported ? (
            <div className="mt-4 space-y-3" role="alert">
              <p className="text-sm font-medium text-[#B33F26]">{preview.error}</p>
              <p className="text-xs text-atelier-muted">
                No existing sessions or settings have been modified.
              </p>

              {preview.rejectedRecords.length > 0 && (
                <div className="border-t border-atelier-border pt-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                    Validation Diagnostics ({preview.rejectedRecords.length} rejected)
                  </p>
                  <ul className="mt-2 space-y-1 font-mono text-[11px] text-atelier-muted">
                    {preview.rejectedRecords.slice(0, 5).map((rec) => (
                      <li key={`${rec.index}-${rec.reason}`}>
                        Row #{rec.index + 1}
                        {rec.id ? ` (${rec.id})` : ''}: {rec.reason}
                      </li>
                    ))}
                    {preview.rejectedRecords.length > 5 && (
                      <li>…and {preview.rejectedRecords.length - 5} more rejected records.</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left Column (6/12): Backup Metadata & Validation Diagnostics */}
              <div className="min-w-0 space-y-4 lg:col-span-6">
                <dl className="divide-y divide-atelier-border border-b border-atelier-border text-xs">
                  <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                      Study Sessions
                    </dt>
                    <dd className="font-mono tabular-nums text-atelier-ink sm:col-span-2">
                      {preview.isEmptyBackup ? (
                        <span>0 sessions (Empty backup archive)</span>
                      ) : (
                        <span>
                          <strong>{preview.validSessions.length}</strong> valid{' '}
                          {preview.validSessions.length === 1 ? 'session' : 'sessions'}
                          {preview.rejectedRecords.length > 0
                            ? ` · ${preview.rejectedRecords.length} invalid rejected`
                            : ''}
                          {preview.internalDuplicateCount > 0
                            ? ` · ${preview.internalDuplicateCount} duplicate IDs inside file`
                            : ''}
                        </span>
                      )}
                    </dd>
                  </div>

                  <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                      Subjects Represented
                    </dt>
                    <dd className="text-atelier-ink sm:col-span-2">
                      {preview.subjects.length === 0 ? (
                        <span className="text-atelier-muted">None</span>
                      ) : (
                        <span>
                          {preview.subjects.join(', ')}
                          {preview.customSubjects.length > 0 && (
                            <span className="ml-1.5 font-mono text-[10px] text-atelier-muted">
                              (includes custom: {preview.customSubjects.join(', ')})
                            </span>
                          )}
                        </span>
                      )}
                    </dd>
                  </div>

                  <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                      Settings Included
                    </dt>
                    <dd className="font-mono text-atelier-ink sm:col-span-2">
                      {includedSettingsList.length > 0
                        ? includedSettingsList.join(' · ')
                        : 'None included in backup'}
                    </dd>
                  </div>

                  <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                      Exported At
                    </dt>
                    <dd className="font-mono tabular-nums text-atelier-muted sm:col-span-2">
                      {formatExportTimestamp(preview.exportedAt)}
                    </dd>
                  </div>
                </dl>

                {/* Partial Rejected Records Warning */}
                {(preview.rejectedRecords.length > 0 ||
                  preview.invalidSettingsNotes.length > 0) && (
                  <div className="border border-atelier-border bg-atelier-surface p-3.5 text-xs">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-atelier-accent">
                      Validation Notice — Malformed Data Will Be Skipped
                    </p>
                    {preview.rejectedRecords.length > 0 && (
                      <ul className="mt-2 space-y-1 font-mono text-[11px] text-atelier-muted">
                        {preview.rejectedRecords.slice(0, 4).map((rec) => (
                          <li key={`${rec.index}-${rec.reason}`}>
                            Row #{rec.index + 1}
                            {rec.id ? ` (${rec.id})` : ''}: {rec.reason}
                          </li>
                        ))}
                        {preview.rejectedRecords.length > 4 && (
                          <li>
                            …and {preview.rejectedRecords.length - 4} additional invalid records
                            excluded.
                          </li>
                        )}
                      </ul>
                    )}
                    {preview.invalidSettingsNotes.length > 0 && (
                      <ul className="mt-2 space-y-1 font-mono text-[11px] text-atelier-muted">
                        {preview.invalidSettingsNotes.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column (6/12): Mode Selector, Conflict Resolution & Execution */}
              <div className="flex min-w-0 flex-col justify-between space-y-4 lg:col-span-6">
                <div className="space-y-4">
                  {/* Import Mode Selector */}
                  <fieldset>
                    <legend className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                      Import Mode
                    </legend>
                    <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setMode('merge')}
                        aria-pressed={mode === 'merge'}
                        className={`border p-3.5 text-left transition-colors ${
                          mode === 'merge'
                            ? 'border-atelier-accent bg-atelier-surface text-atelier-ink'
                            : 'border-atelier-border bg-transparent text-atelier-muted hover:text-atelier-ink'
                        }`}
                      >
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
                          Mode A · Merge (Default)
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-atelier-muted">
                          Keep existing records, add new sessions, and skip duplicate session IDs.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMode('replace')}
                        aria-pressed={mode === 'replace'}
                        className={`border p-3.5 text-left transition-colors ${
                          mode === 'replace'
                            ? 'border-[#B33F26] bg-atelier-surface text-atelier-ink'
                            : 'border-atelier-border bg-transparent text-atelier-muted hover:text-atelier-ink'
                        }`}
                      >
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
                          Mode B · Replace
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-atelier-muted">
                          Replace all existing sessions with this backup and restore compatible
                          settings.
                        </p>
                      </button>
                    </div>
                  </fieldset>

                  {/* Mode-Specific Details */}
                  {mode === 'merge' ? (
                    <div className="space-y-4">
                      <p className="font-mono text-xs tabular-nums text-atelier-muted">
                        Merge preview:{' '}
                        <strong className="text-atelier-ink">
                          {mergeEstimate.newSessionsCount} new
                        </strong>{' '}
                        ·{' '}
                        <strong className="text-atelier-ink">
                          {mergeEstimate.totalDuplicates} duplicate skipped
                        </strong>{' '}
                        ·{' '}
                        <strong className="text-atelier-ink">
                          {preview.rejectedRecords.length} invalid rejected
                        </strong>
                      </p>

                      {/* Settings Conflict Prompt (Merge Mode) */}
                      {conflicts.length > 0 && (
                        <div className="border border-atelier-border bg-atelier-surface p-4">
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-atelier-accent">
                            Settings Conflict Detected
                          </p>
                          <p className="mt-1 text-xs text-atelier-muted">
                            This backup includes settings that differ from your current workspace.
                            Choose which settings to keep:
                          </p>

                          <ul className="mt-3 space-y-1.5 border-t border-b border-atelier-border py-2.5 font-mono text-[11px] tabular-nums">
                            {conflicts.map((conflict) => (
                              <li
                                key={conflict.key}
                                className="flex flex-wrap items-center justify-between gap-2"
                              >
                                <span className="text-atelier-muted">{conflict.label}</span>
                                <span className="text-atelier-ink">
                                  {conflict.currentDisplay}{' '}
                                  <span className="text-atelier-accent">→</span>{' '}
                                  {conflict.backupDisplay}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-3 flex flex-wrap gap-2.5">
                            <button
                              type="button"
                              onClick={() => setSettingsResolution('keep_existing')}
                              aria-pressed={settingsResolution === 'keep_existing'}
                              className={`min-h-[38px] border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                settingsResolution === 'keep_existing'
                                  ? 'border-atelier-dark bg-atelier-dark text-[#F4F1E9]'
                                  : 'border-atelier-border bg-transparent text-atelier-ink hover:border-atelier-ink'
                              }`}
                            >
                              Keep Existing Settings
                            </button>
                            <button
                              type="button"
                              onClick={() => setSettingsResolution('use_backup')}
                              aria-pressed={settingsResolution === 'use_backup'}
                              className={`min-h-[38px] border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                settingsResolution === 'use_backup'
                                  ? 'border-atelier-accent bg-atelier-accent text-[#F4F1E9]'
                                  : 'border-atelier-border bg-transparent text-atelier-ink hover:border-atelier-ink'
                              }`}
                            >
                              Use Backup Settings
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-[#B33F26] bg-atelier-surface p-4 text-xs">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#B33F26]"
                          aria-hidden="true"
                        />
                        <div className="space-y-1">
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#B33F26]">
                            Destructive Replace Warning
                          </p>
                          <p className="leading-relaxed text-atelier-ink">
                            Replacing will overwrite all{' '}
                            <strong className="font-mono tabular-nums">{sessions.length}</strong>{' '}
                            existing study {sessions.length === 1 ? 'session' : 'sessions'} with
                            the{' '}
                            <strong className="font-mono tabular-nums">
                              {preview.validSessions.length}
                            </strong>{' '}
                            valid {preview.validSessions.length === 1 ? 'session' : 'sessions'} in
                            this backup and restore compatible settings.
                          </p>
                          <p className="text-atelier-muted">
                            A temporary safety snapshot of your current workspace is saved
                            automatically before writing and restored if an error occurs.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Execute / Cancel Row */}
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-atelier-border pt-4">
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="min-h-[42px] border border-atelier-border bg-transparent px-4 py-2 text-sm font-medium text-atelier-ink transition-colors hover:bg-atelier-surface whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handlePrimaryImportClick}
                    disabled={isImporting}
                    className={`min-h-[42px] px-5 py-2 text-sm font-semibold text-[#F4F1E9] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 ${
                      mode === 'replace'
                        ? 'bg-[#B33F26] hover:bg-[#96321C]'
                        : 'bg-atelier-accent hover:bg-atelier-accent-hover'
                    }`}
                  >
                    {isImporting
                      ? 'Applying Import…'
                      : mode === 'replace'
                        ? 'Replace Existing Workspace…'
                        : 'Merge Backup into Ledger'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Explicit Confirmation Modal for Replace Mode */}
      <ConfirmDialog
        open={showReplaceConfirm}
        title="Confirm Full Workspace Replacement"
        description={
          preview
            ? `You are about to replace all ${sessions.length} existing study ${sessions.length === 1 ? 'session' : 'sessions'} with ${preview.validSessions.length} ${preview.validSessions.length === 1 ? 'session' : 'sessions'} from "${preview.fileName}"${includedSettingsList.length > 0 ? ` and restore ${includedSettingsList.join(', ')}` : ''}. A temporary rollback backup will protect your data during the write.`
            : ''
        }
        confirmLabel="Confirm Replace & Restore"
        destructive
        onConfirm={() => runImport('replace')}
        onCancel={() => setShowReplaceConfirm(false)}
      />
    </section>
  );
}
