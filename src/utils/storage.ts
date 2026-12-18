import {
  AppPreferences,
  ConfidenceRating,
  PreferencesStore,
  SessionsStore,
  StudySession,
  WeeklyGoalStore,
} from '../types/study';
import { createDemoSessions, DEFAULT_DEMO_GOAL_HOURS } from './demoData';
import { getTodayLocalISO, isValidLocalDateString } from './dateUtils';
import { MAX_MINUTES_PER_SESSION, MAX_WEEKLY_GOAL_HOURS, MIN_WEEKLY_GOAL_HOURS } from './validation';

export const STORAGE_SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  SESSIONS: 'studysprint:v1:sessions',
  GOAL: 'studysprint:v1:goal',
  PREFERENCES: 'studysprint:v1:preferences',
} as const;

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'light',
  chartView: 'bar',
};

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function sanitizeSession(raw: unknown): StudySession | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;

  const id = typeof candidate.id === 'string' && candidate.id.trim() ? candidate.id.trim() : null;
  const date = typeof candidate.date === 'string' && isValidLocalDateString(candidate.date)
    ? candidate.date.trim()
    : null;
  const subject =
    typeof candidate.subject === 'string' && candidate.subject.trim().length > 0
      ? candidate.subject.trim().slice(0, 48)
      : null;

  const minutes = Number(candidate.minutes);
  const validMinutes =
    Number.isFinite(minutes) && minutes > 0 && minutes <= MAX_MINUTES_PER_SESSION
      ? Math.round(minutes)
      : null;

  const confidence = Number(candidate.confidence);
  const validConfidence =
    Number.isInteger(confidence) && confidence >= 1 && confidence <= 5
      ? (confidence as ConfidenceRating)
      : null;

  if (!id || !date || !subject || !validMinutes || !validConfidence) {
    return null;
  }

  const nowISO = new Date().toISOString();
  const createdAt =
    typeof candidate.createdAt === 'string' && !Number.isNaN(Date.parse(candidate.createdAt))
      ? candidate.createdAt
      : nowISO;
  const updatedAt =
    typeof candidate.updatedAt === 'string' && !Number.isNaN(Date.parse(candidate.updatedAt))
      ? candidate.updatedAt
      : createdAt;

  return {
    id,
    date,
    subject,
    minutes: validMinutes,
    confidence: validConfidence,
    createdAt,
    updatedAt,
    isDemo: candidate.isDemo === true,
  };
}

export function loadSessionsStore(): { sessions: StudySession[]; wasCorrupted: boolean } {
  const raw = safeGetItem(STORAGE_KEYS.SESSIONS);
  if (!raw) {
    // First visit: seed clearly-labeled demo data so judges experience all 6 features immediately
    const demoSessions = createDemoSessions(getTodayLocalISO());
    saveSessionsStore(demoSessions);
    return { sessions: demoSessions, wasCorrupted: false };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SessionsStore>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sessions)) {
      const recovered: StudySession[] = [];
      saveSessionsStore(recovered);
      return { sessions: recovered, wasCorrupted: true };
    }

    const sanitized: StudySession[] = [];
    const seenIds = new Set<string>();
    for (const item of parsed.sessions) {
      const clean = sanitizeSession(item);
      if (clean && !seenIds.has(clean.id)) {
        seenIds.add(clean.id);
        sanitized.push(clean);
      }
    }

    return { sessions: sanitized, wasCorrupted: false };
  } catch {
    const recovered: StudySession[] = [];
    saveSessionsStore(recovered);
    return { sessions: recovered, wasCorrupted: true };
  }
}

export function saveSessionsStore(sessions: StudySession[]): boolean {
  const payload: SessionsStore = {
    version: STORAGE_SCHEMA_VERSION,
    initialized: true,
    sessions,
  };
  return safeSetItem(STORAGE_KEYS.SESSIONS, JSON.stringify(payload));
}

export function loadWeeklyGoal(): number {
  const raw = safeGetItem(STORAGE_KEYS.GOAL);
  if (!raw) {
    saveWeeklyGoal(DEFAULT_DEMO_GOAL_HOURS);
    return DEFAULT_DEMO_GOAL_HOURS;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<WeeklyGoalStore>;
    const hours = Number(parsed?.weeklyGoalHours);
    if (
      Number.isFinite(hours) &&
      hours >= MIN_WEEKLY_GOAL_HOURS &&
      hours <= MAX_WEEKLY_GOAL_HOURS
    ) {
      return Math.round(hours * 10) / 10;
    }
  } catch {
    // Fall through to default recovery
  }

  saveWeeklyGoal(DEFAULT_DEMO_GOAL_HOURS);
  return DEFAULT_DEMO_GOAL_HOURS;
}

export function saveWeeklyGoal(weeklyGoalHours: number): boolean {
  const safeHours =
    Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0
      ? Math.round(weeklyGoalHours * 10) / 10
      : DEFAULT_DEMO_GOAL_HOURS;

  const payload: WeeklyGoalStore = {
    version: STORAGE_SCHEMA_VERSION,
    weeklyGoalHours: safeHours,
    updatedAt: new Date().toISOString(),
  };
  return safeSetItem(STORAGE_KEYS.GOAL, JSON.stringify(payload));
}

export function loadPreferences(): AppPreferences {
  const raw = safeGetItem(STORAGE_KEYS.PREFERENCES);
  if (!raw) {
    savePreferences(DEFAULT_PREFERENCES);
    return DEFAULT_PREFERENCES;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PreferencesStore>;
    const prefs = parsed?.preferences;
    return {
      theme: prefs?.theme === 'dark' ? 'dark' : 'light',
      chartView: prefs?.chartView === 'donut' ? 'donut' : 'bar',
    };
  } catch {
    savePreferences(DEFAULT_PREFERENCES);
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(preferences: AppPreferences): boolean {
  const payload: PreferencesStore = {
    version: STORAGE_SCHEMA_VERSION,
    preferences,
  };
  return safeSetItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(payload));
}

export function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export const TEMP_ROLLBACK_KEY = 'studysprint:v1:temp_rollback_backup';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface WorkspaceSnapshot {
  sessions: StudySession[];
  weeklyGoalHours: number;
  preferences: AppPreferences;
}

export interface AtomicCommitResult {
  ok: boolean;
  rolledBack: boolean;
  error?: string;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Atomically persists sessions, weekly goal, and preferences to LocalStorage.
 * Creates a temporary rollback backup of current values prior to writing so that
 * any mid-write storage failure (e.g., quota error) automatically restores the
 * previous state without partial writes or data loss.
 */
export function commitWorkspaceAtomically(
  next: WorkspaceSnapshot,
  options?: { createTempBackup?: boolean; storage?: StorageLike }
): AtomicCommitResult {
  const storage = options?.storage ?? getDefaultStorage();
  if (!storage) {
    return {
      ok: false,
      rolledBack: false,
      error: 'Browser LocalStorage is unavailable in this environment.',
    };
  }

  let prevSessionsRaw: string | null = null;
  let prevGoalRaw: string | null = null;
  let prevPrefsRaw: string | null = null;

  try {
    prevSessionsRaw = storage.getItem(STORAGE_KEYS.SESSIONS);
    prevGoalRaw = storage.getItem(STORAGE_KEYS.GOAL);
    prevPrefsRaw = storage.getItem(STORAGE_KEYS.PREFERENCES);
  } catch {
    return {
      ok: false,
      rolledBack: false,
      error: 'Unable to read current workspace state before import.',
    };
  }

  const shouldTempBackup = options?.createTempBackup !== false;
  if (shouldTempBackup) {
    try {
      const rollbackEnvelope = JSON.stringify({
        createdAt: new Date().toISOString(),
        sessionsRaw: prevSessionsRaw,
        goalRaw: prevGoalRaw,
        preferencesRaw: prevPrefsRaw,
      });
      storage.setItem(TEMP_ROLLBACK_KEY, rollbackEnvelope);
    } catch {
      return {
        ok: false,
        rolledBack: false,
        error:
          'Could not create a safety rollback backup in LocalStorage (storage may be full or restricted). Existing data was not modified.',
      };
    }
  }

  const safeHours =
    Number.isFinite(next.weeklyGoalHours) && next.weeklyGoalHours > 0
      ? Math.round(next.weeklyGoalHours * 10) / 10
      : DEFAULT_DEMO_GOAL_HOURS;

  const nextSessionsPayload: SessionsStore = {
    version: STORAGE_SCHEMA_VERSION,
    initialized: true,
    sessions: next.sessions,
  };
  const nextGoalPayload: WeeklyGoalStore = {
    version: STORAGE_SCHEMA_VERSION,
    weeklyGoalHours: safeHours,
    updatedAt: new Date().toISOString(),
  };
  const nextPrefsPayload: PreferencesStore = {
    version: STORAGE_SCHEMA_VERSION,
    preferences: {
      theme: next.preferences.theme === 'dark' ? 'dark' : 'light',
      chartView: next.preferences.chartView === 'donut' ? 'donut' : 'bar',
    },
  };

  try {
    storage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(nextSessionsPayload));
    storage.setItem(STORAGE_KEYS.GOAL, JSON.stringify(nextGoalPayload));
    storage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(nextPrefsPayload));

    if (shouldTempBackup) {
      try {
        storage.removeItem(TEMP_ROLLBACK_KEY);
      } catch {
        // Ignore cleanup failure after successful commit
      }
    }

    return { ok: true, rolledBack: false };
  } catch (err) {
    // Roll back all three keys to their exact pre-import snapshots
    let rollbackSucceeded = true;
    try {
      if (prevSessionsRaw === null) {
        storage.removeItem(STORAGE_KEYS.SESSIONS);
      } else {
        storage.setItem(STORAGE_KEYS.SESSIONS, prevSessionsRaw);
      }
      if (prevGoalRaw === null) {
        storage.removeItem(STORAGE_KEYS.GOAL);
      } else {
        storage.setItem(STORAGE_KEYS.GOAL, prevGoalRaw);
      }
      if (prevPrefsRaw === null) {
        storage.removeItem(STORAGE_KEYS.PREFERENCES);
      } else {
        storage.setItem(STORAGE_KEYS.PREFERENCES, prevPrefsRaw);
      }
      if (shouldTempBackup) {
        storage.removeItem(TEMP_ROLLBACK_KEY);
      }
    } catch {
      rollbackSucceeded = false;
    }

    const reason =
      err instanceof Error && err.message
        ? err.message
        : 'Storage write failed while committing imported data.';

    return {
      ok: false,
      rolledBack: rollbackSucceeded,
      error: rollbackSucceeded
        ? `Import failed (${reason}). Your previous StudySprint data was automatically restored.`
        : `Import failed (${reason}). Please verify browser storage quota.`,
    };
  }
}

