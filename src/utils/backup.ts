import {
  AppPreferences,
  BackupPreview,
  BackupSettingsConflict,
  ConfidenceRating,
  CORE_SUBJECTS,
  ImportExecutionResult,
  ImportMode,
  RejectedRecordInfo,
  SettingsConflictResolution,
  StudySession,
  StudySprintBackupPayload,
} from '../types/study';
import { sortSessionsNewestFirst } from './calculations';
import { getTodayLocalISO, isFutureLocalDate, isValidLocalDateString } from './dateUtils';
import {
  commitWorkspaceAtomically,
  STORAGE_SCHEMA_VERSION,
  StorageLike,
} from './storage';
import { MAX_MINUTES_PER_SESSION, validateWeeklyGoalHours } from './validation';

export const BACKUP_APPLICATION_NAME = 'StudySprint — The Study Atelier';
export const SUPPORTED_BACKUP_VERSIONS: readonly number[] = [1];
export const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

const CORE_SUBJECT_SET = new Set<string>(CORE_SUBJECTS);
const SAFE_CUSTOM_SUBJECT_PATTERN = /^[A-Za-z][A-Za-z0-9 &+\-.'()/]{0,47}$/;
const SAFE_ID_PATTERN = /^[A-Za-z0-9._:@\-]+$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function createBackupPayload(
  sessions: StudySession[],
  weeklyGoalHours: number,
  preferences: AppPreferences
): StudySprintBackupPayload {
  return {
    application: BACKUP_APPLICATION_NAME,
    schemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    weeklyGoalHours,
    preferences: {
      theme: preferences.theme,
      chartView: preferences.chartView,
    },
    sessions: sortSessionsNewestFirst(sessions),
  };
}

/**
 * Validates subject values against StudySprint's supported core subjects
 * and safe custom subjects (matching F1 custom-subject constraints).
 */
export function validateBackupSubject(rawSubject: unknown): {
  valid: boolean;
  subject?: string;
  isCustom?: boolean;
  reason?: string;
} {
  if (typeof rawSubject !== 'string') {
    return { valid: false, reason: 'Subject must be a non-empty text value.' };
  }
  const trimmed = rawSubject.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Subject cannot be blank.' };
  }
  if (trimmed.length > 48) {
    return { valid: false, reason: 'Subject exceeds maximum length (48 characters).' };
  }
  if (FORBIDDEN_KEYS.has(trimmed)) {
    return { valid: false, reason: 'Subject contains a disallowed identifier.' };
  }
  if (CORE_SUBJECT_SET.has(trimmed)) {
    return { valid: true, subject: trimmed, isCustom: false };
  }
  if (!SAFE_CUSTOM_SUBJECT_PATTERN.test(trimmed)) {
    return {
      valid: false,
      reason: `Unsupported or malformed subject "${trimmed.slice(0, 24)}".`,
    };
  }
  return { valid: true, subject: trimmed, isCustom: true };
}

function validateBackupSessionRecord(
  raw: unknown,
  todayISO: string
): { valid: true; session: StudySession; isCustomSubject: boolean } | { valid: false; id?: string; reason: string } {
  if (!isPlainRecord(raw)) {
    return { valid: false, reason: 'Record is not a valid JSON object.' };
  }

  // 1. Validate ID (required)
  const rawId = raw.id;
  if (typeof rawId !== 'string' || !rawId.trim()) {
    return { valid: false, reason: 'Missing required field: id.' };
  }
  const id = rawId.trim();
  if (id.length > 128 || FORBIDDEN_KEYS.has(id) || !SAFE_ID_PATTERN.test(id)) {
    return { valid: false, id: id.slice(0, 32), reason: 'Invalid session id format.' };
  }

  // 2. Validate Date (required, strict local calendar date, not in future)
  const rawDate = raw.date;
  if (typeof rawDate !== 'string' || !rawDate.trim()) {
    return { valid: false, id, reason: 'Missing required field: date.' };
  }
  const date = rawDate.trim();
  if (!isValidLocalDateString(date)) {
    return { valid: false, id, reason: `Invalid calendar date "${date}".` };
  }
  if (isFutureLocalDate(date, todayISO)) {
    return { valid: false, id, reason: `Future date "${date}" is not allowed.` };
  }

  // 3. Validate Subject (required, supported core or safe custom subject)
  const subjectCheck = validateBackupSubject(raw.subject);
  if (!subjectCheck.valid || !subjectCheck.subject) {
    return { valid: false, id, reason: subjectCheck.reason ?? 'Invalid subject.' };
  }

  // 4. Validate Minutes (required, strict positive integer within bounds)
  const rawMinutes = raw.minutes;
  if (typeof rawMinutes !== 'number' || !Number.isFinite(rawMinutes)) {
    return { valid: false, id, reason: 'Missing or non-numeric field: minutes.' };
  }
  if (!Number.isInteger(rawMinutes) || rawMinutes <= 0 || rawMinutes > MAX_MINUTES_PER_SESSION) {
    return {
      valid: false,
      id,
      reason: `Duration must be a whole number between 1 and ${MAX_MINUTES_PER_SESSION} minutes.`,
    };
  }

  // 5. Validate Confidence (required, strict integer 1..5)
  const rawConfidence = raw.confidence;
  if (typeof rawConfidence !== 'number' || !Number.isInteger(rawConfidence)) {
    return { valid: false, id, reason: 'Missing or non-integer field: confidence.' };
  }
  if (rawConfidence < 1 || rawConfidence > 5) {
    return { valid: false, id, reason: 'Confidence rating must be an integer between 1 and 5.' };
  }

  // 6. Validate Timestamps (optional fallback if omitted, rejected if malformed)
  const nowISO = new Date().toISOString();
  let createdAt = nowISO;
  if (raw.createdAt !== undefined) {
    if (typeof raw.createdAt !== 'string' || Number.isNaN(Date.parse(raw.createdAt))) {
      return { valid: false, id, reason: 'Malformed createdAt timestamp.' };
    }
    createdAt = raw.createdAt;
  }

  let updatedAt = createdAt;
  if (raw.updatedAt !== undefined) {
    if (typeof raw.updatedAt !== 'string' || Number.isNaN(Date.parse(raw.updatedAt))) {
      return { valid: false, id, reason: 'Malformed updatedAt timestamp.' };
    }
    updatedAt = raw.updatedAt;
  }

  if (raw.isDemo !== undefined && typeof raw.isDemo !== 'boolean') {
    return { valid: false, id, reason: 'Field isDemo must be a boolean if provided.' };
  }

  return {
    valid: true,
    isCustomSubject: Boolean(subjectCheck.isCustom),
    session: {
      id,
      date,
      subject: subjectCheck.subject,
      minutes: rawMinutes,
      confidence: rawConfidence as ConfidenceRating,
      createdAt,
      updatedAt,
      isDemo: raw.isDemo === true,
    },
  };
}

/**
 * Parses and validates raw JSON backup text purely in memory without modifying
 * LocalStorage or application state. Safe against malformed JSON and untrusted fields.
 */
export function analyzeBackupText(
  rawText: string,
  fileName: string,
  fileSizeBytes = rawText.length,
  todayISO = getTodayLocalISO()
): BackupPreview {
  const baseFailure = (error: string, schemaVersion?: number): BackupPreview => ({
    fileName,
    fileSizeBytes,
    supported: false,
    error,
    schemaVersion,
    totalRawSessions: 0,
    validSessions: [],
    rejectedRecords: [],
    internalDuplicateCount: 0,
    subjects: [],
    customSubjects: [],
    invalidSettingsNotes: [],
    isEmptyBackup: false,
  });

  if (fileSizeBytes > MAX_BACKUP_FILE_BYTES) {
    return baseFailure('Backup file exceeds the 5 MB safety limit.');
  }

  if (!rawText || !rawText.trim()) {
    return baseFailure('The selected file is empty and does not contain valid JSON.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return baseFailure('Invalid JSON syntax. Please select an unmodified StudySprint JSON backup file.');
  }

  if (!isPlainRecord(parsed)) {
    return baseFailure('Unsupported backup format: expected a StudySprint JSON object at the root.');
  }

  // Validate application identifier if present
  if (parsed.application !== undefined) {
    if (
      typeof parsed.application !== 'string' ||
      !parsed.application.trim().toLowerCase().startsWith('studysprint')
    ) {
      return baseFailure(
        'Unsupported backup file: this JSON file was not exported by StudySprint.'
      );
    }
  }

  // Validate schemaVersion strictly
  if (typeof parsed.schemaVersion !== 'number' || !Number.isInteger(parsed.schemaVersion)) {
    return baseFailure(
      'Missing or invalid backup schemaVersion. Expected StudySprint backup schema v1.'
    );
  }
  if (!SUPPORTED_BACKUP_VERSIONS.includes(parsed.schemaVersion)) {
    return baseFailure(
      `Unsupported backup version (v${parsed.schemaVersion}). This version of StudySprint supports schema v${SUPPORTED_BACKUP_VERSIONS.join(', v')}.`,
      parsed.schemaVersion
    );
  }

  // Validate sessions array presence
  if (!Array.isArray(parsed.sessions)) {
    return baseFailure(
      'Malformed backup schema: missing required "sessions" array.',
      parsed.schemaVersion
    );
  }

  const exportedAt =
    typeof parsed.exportedAt === 'string' && !Number.isNaN(Date.parse(parsed.exportedAt))
      ? parsed.exportedAt
      : undefined;

  // Validate individual session records
  const validSessions: StudySession[] = [];
  const rejectedRecords: RejectedRecordInfo[] = [];
  const seenIds = new Set<string>();
  const subjectSet = new Set<string>();
  const customSubjectSet = new Set<string>();
  let internalDuplicateCount = 0;

  parsed.sessions.forEach((entry, index) => {
    const check = validateBackupSessionRecord(entry, todayISO);
    if (!check.valid) {
      rejectedRecords.push({
        index,
        id: check.id,
        reason: check.reason,
      });
      return;
    }

    if (seenIds.has(check.session.id)) {
      internalDuplicateCount += 1;
      return;
    }

    seenIds.add(check.session.id);
    validSessions.push(check.session);
    subjectSet.add(check.session.subject);
    if (check.isCustomSubject) {
      customSubjectSet.add(check.session.subject);
    }
  });

  // Validate optional backup settings
  const invalidSettingsNotes: string[] = [];
  let includedGoalHours: number | undefined;

  if (parsed.weeklyGoalHours !== undefined) {
    if (typeof parsed.weeklyGoalHours === 'number') {
      const goalValidation = validateWeeklyGoalHours(parsed.weeklyGoalHours);
      if (goalValidation.valid && goalValidation.value !== undefined) {
        includedGoalHours = goalValidation.value;
      } else {
        invalidSettingsNotes.push(
          `Ignored invalid weeklyGoalHours (${goalValidation.error ?? 'out of range'}).`
        );
      }
    } else {
      invalidSettingsNotes.push('Ignored non-numeric weeklyGoalHours value.');
    }
  }

  let includedPreferences: Partial<AppPreferences> | undefined;
  if (parsed.preferences !== undefined) {
    if (isPlainRecord(parsed.preferences)) {
      const cleanPrefs: Partial<AppPreferences> = {};
      if (parsed.preferences.theme !== undefined) {
        if (parsed.preferences.theme === 'light' || parsed.preferences.theme === 'dark') {
          cleanPrefs.theme = parsed.preferences.theme;
        } else {
          invalidSettingsNotes.push('Ignored unsupported theme preference value.');
        }
      }
      if (parsed.preferences.chartView !== undefined) {
        if (parsed.preferences.chartView === 'bar' || parsed.preferences.chartView === 'donut') {
          cleanPrefs.chartView = parsed.preferences.chartView;
        } else {
          invalidSettingsNotes.push('Ignored unsupported chartView preference value.');
        }
      }
      if (Object.keys(cleanPrefs).length > 0) {
        includedPreferences = cleanPrefs;
      }
    } else {
      invalidSettingsNotes.push('Ignored malformed preferences object.');
    }
  }

  const totalRawSessions = parsed.sessions.length;
  const isEmptyBackup = totalRawSessions === 0;

  // Reject backups where records were present but every single one was malformed
  if (totalRawSessions > 0 && validSessions.length === 0) {
    return {
      fileName,
      fileSizeBytes,
      supported: false,
      error: `All ${totalRawSessions} session ${totalRawSessions === 1 ? 'record' : 'records'} in this backup failed validation. Existing data will not be modified.`,
      schemaVersion: parsed.schemaVersion,
      exportedAt,
      totalRawSessions,
      validSessions: [],
      rejectedRecords,
      internalDuplicateCount,
      subjects: [],
      customSubjects: [],
      includedGoalHours,
      includedPreferences,
      invalidSettingsNotes,
      isEmptyBackup: false,
    };
  }

  return {
    fileName,
    fileSizeBytes,
    supported: true,
    schemaVersion: parsed.schemaVersion,
    exportedAt,
    totalRawSessions,
    validSessions: sortSessionsNewestFirst(validSessions),
    rejectedRecords,
    internalDuplicateCount,
    subjects: Array.from(subjectSet).sort((a, b) => a.localeCompare(b)),
    customSubjects: Array.from(customSubjectSet).sort((a, b) => a.localeCompare(b)),
    includedGoalHours,
    includedPreferences,
    invalidSettingsNotes,
    isEmptyBackup,
  };
}

function formatThemeLabel(theme: 'light' | 'dark'): string {
  return theme === 'dark' ? 'Dark Atelier' : 'Warm Archival';
}

function formatChartLabel(chartView: 'bar' | 'donut'): string {
  return chartView === 'donut' ? 'Donut Breakdown' : 'Horizontal Bar';
}

export function detectSettingsConflicts(
  preview: BackupPreview,
  currentGoalHours: number,
  currentPreferences: AppPreferences
): BackupSettingsConflict[] {
  const conflicts: BackupSettingsConflict[] = [];

  if (
    preview.includedGoalHours !== undefined &&
    Math.abs(preview.includedGoalHours - currentGoalHours) > 0.001
  ) {
    conflicts.push({
      key: 'weeklyGoalHours',
      label: 'Weekly Study Goal',
      currentDisplay: `${currentGoalHours.toFixed(1)}h`,
      backupDisplay: `${preview.includedGoalHours.toFixed(1)}h`,
    });
  }

  if (
    preview.includedPreferences?.theme !== undefined &&
    preview.includedPreferences.theme !== currentPreferences.theme
  ) {
    conflicts.push({
      key: 'theme',
      label: 'Color Surface',
      currentDisplay: formatThemeLabel(currentPreferences.theme),
      backupDisplay: formatThemeLabel(preview.includedPreferences.theme),
    });
  }

  if (
    preview.includedPreferences?.chartView !== undefined &&
    preview.includedPreferences.chartView !== currentPreferences.chartView
  ) {
    conflicts.push({
      key: 'chartView',
      label: 'Preferred Subject Chart',
      currentDisplay: formatChartLabel(currentPreferences.chartView),
      backupDisplay: formatChartLabel(preview.includedPreferences.chartView),
    });
  }

  return conflicts;
}

export function countMergeDuplicates(
  preview: BackupPreview,
  existingSessions: StudySession[]
): { newSessionsCount: number; duplicateAgainstExisting: number; totalDuplicates: number } {
  const existingIds = new Set(existingSessions.map((s) => s.id));
  let duplicateAgainstExisting = 0;
  let newSessionsCount = 0;

  for (const session of preview.validSessions) {
    if (existingIds.has(session.id)) {
      duplicateAgainstExisting += 1;
    } else {
      newSessionsCount += 1;
    }
  }

  return {
    newSessionsCount,
    duplicateAgainstExisting,
    totalDuplicates: duplicateAgainstExisting + preview.internalDuplicateCount,
  };
}

export interface ExecuteImportParams {
  preview: BackupPreview;
  mode: ImportMode;
  settingsResolution: SettingsConflictResolution;
  currentSessions: StudySession[];
  currentGoalHours: number;
  currentPreferences: AppPreferences;
  storage?: StorageLike;
}

/**
 * Executes either Merge or Replace import atomically using LocalStorage rollback protection.
 * Returns the exact next workspace state only when storage persistence succeeds.
 */
export function executeWorkspaceImport(params: ExecuteImportParams): ImportExecutionResult {
  const {
    preview,
    mode,
    settingsResolution,
    currentSessions,
    currentGoalHours,
    currentPreferences,
    storage,
  } = params;

  if (!preview.supported) {
    return {
      ok: false,
      mode,
      importedCount: 0,
      skippedDuplicateCount: 0,
      rejectedCount: preview.rejectedRecords.length,
      restoredCount: 0,
      settingsRestored: false,
      restoredSettingsSummary: [],
      error: preview.error ?? 'Backup file is unsupported or invalid.',
    };
  }

  const conflicts = detectSettingsConflicts(preview, currentGoalHours, currentPreferences);
  const shouldApplyBackupSettings =
    mode === 'replace' || (mode === 'merge' && settingsResolution === 'use_backup');

  let nextGoalHours = currentGoalHours;
  const nextPreferences: AppPreferences = { ...currentPreferences };
  const restoredSettingsSummary: string[] = [];

  if (shouldApplyBackupSettings) {
    if (preview.includedGoalHours !== undefined) {
      if (mode === 'replace' || conflicts.some((c) => c.key === 'weeklyGoalHours')) {
        nextGoalHours = preview.includedGoalHours;
        restoredSettingsSummary.push(`Weekly Goal: ${nextGoalHours.toFixed(1)}h`);
      }
    }
    if (preview.includedPreferences?.theme !== undefined) {
      if (mode === 'replace' || conflicts.some((c) => c.key === 'theme')) {
        nextPreferences.theme = preview.includedPreferences.theme;
        restoredSettingsSummary.push(`Theme: ${formatThemeLabel(nextPreferences.theme)}`);
      }
    }
    if (preview.includedPreferences?.chartView !== undefined) {
      if (mode === 'replace' || conflicts.some((c) => c.key === 'chartView')) {
        nextPreferences.chartView = preview.includedPreferences.chartView;
        restoredSettingsSummary.push(`Chart: ${formatChartLabel(nextPreferences.chartView)}`);
      }
    }
  }

  let nextSessions: StudySession[];
  let importedCount = 0;
  let skippedDuplicateCount = 0;
  let restoredCount = 0;

  if (mode === 'merge') {
    const existingIds = new Set(currentSessions.map((s) => s.id));
    const sessionsToAdd: StudySession[] = [];

    for (const candidate of preview.validSessions) {
      if (existingIds.has(candidate.id)) {
        skippedDuplicateCount += 1;
      } else {
        existingIds.add(candidate.id);
        sessionsToAdd.push(candidate);
      }
    }

    skippedDuplicateCount += preview.internalDuplicateCount;
    importedCount = sessionsToAdd.length;
    nextSessions = sortSessionsNewestFirst([...sessionsToAdd, ...currentSessions]);
  } else {
    nextSessions = sortSessionsNewestFirst([...preview.validSessions]);
    restoredCount = nextSessions.length;
    skippedDuplicateCount = preview.internalDuplicateCount;
  }

  const commit = commitWorkspaceAtomically(
    {
      sessions: nextSessions,
      weeklyGoalHours: nextGoalHours,
      preferences: nextPreferences,
    },
    {
      createTempBackup: true,
      storage,
    }
  );

  if (!commit.ok) {
    return {
      ok: false,
      mode,
      importedCount: 0,
      skippedDuplicateCount: 0,
      rejectedCount: preview.rejectedRecords.length,
      restoredCount: 0,
      settingsRestored: false,
      restoredSettingsSummary: [],
      error: commit.error ?? 'Failed to persist imported data.',
      rolledBack: commit.rolledBack,
    };
  }

  return {
    ok: true,
    mode,
    importedCount,
    skippedDuplicateCount,
    rejectedCount: preview.rejectedRecords.length,
    restoredCount,
    settingsRestored: restoredSettingsSummary.length > 0,
    restoredSettingsSummary,
    nextSessions,
    nextGoalHours,
    nextPreferences,
    rolledBack: false,
  };
}
