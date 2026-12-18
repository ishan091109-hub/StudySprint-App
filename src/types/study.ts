export const CORE_SUBJECTS = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'English',
  'Physical Education',
  'Other',
] as const;

export type CoreSubject = (typeof CORE_SUBJECTS)[number];

export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  /** Local ISO date string YYYY-MM-DD */
  date: string;
  /** Subject name (one of CORE_SUBJECTS or custom subject string) */
  subject: string;
  /** Positive study duration in minutes */
  minutes: number;
  /** Confidence level from 1 (lowest) to 5 (highest) */
  confidence: ConfidenceRating;
  /** ISO timestamp of creation */
  createdAt: string;
  /** ISO timestamp of last update */
  updatedAt: string;
  /** Explicit flag distinguishing demonstration records from user-entered records */
  isDemo?: boolean;
}

export interface SessionInput {
  date: string;
  subject: string;
  customSubject?: string;
  minutes: string | number;
  confidence: number;
}

export interface AppPreferences {
  theme: 'light' | 'dark';
  chartView: 'bar' | 'donut';
}

export interface WeeklyGoalStore {
  version: number;
  weeklyGoalHours: number;
  updatedAt: string;
}

export interface SessionsStore {
  version: number;
  initialized: boolean;
  sessions: StudySession[];
}

export interface PreferencesStore {
  version: number;
  preferences: AppPreferences;
}

export interface SubjectStat {
  subject: string;
  totalMinutes: number;
  totalHours: number;
  sessionCount: number;
  avgConfidence: number;
  sharePercent: number;
}

export interface DailyStudyPoint {
  date: string;
  dayShort: string;
  dateShort: string;
  totalMinutes: number;
  totalHours: number;
  sessionCount: number;
}

export interface WeeklyMetrics {
  windowStart: string;
  windowEnd: string;
  totalMinutes: number;
  totalHours: number;
  goalHours: number;
  goalMinutes: number;
  remainingMinutes: number;
  remainingHours: number;
  surplusHours: number;
  rawProgressPercent: number;
  cappedProgressPercent: number;
  sessionCount: number;
  allTimeSessionCount: number;
  subjectStats: SubjectStat[];
  weakestSubject: SubjectStat | null;
  strongestSubject: SubjectStat | null;
  dailySeries: DailyStudyPoint[];
  activeDaysCount: number;
  avgSessionMinutes: number;
}

export type AlertSeverity = 'urgent' | 'notice' | 'positive';

export interface SmartAlert {
  id: string;
  category: 'inactivity' | 'goal' | 'confidence' | 'unstarted';
  severity: AlertSeverity;
  title: string;
  message: string;
  meta: string;
  subject?: string;
}

export interface StudyInsightItem {
  number: string;
  category: string;
  headline: string;
  analysis: string;
  evidence: string;
  recommendation?: string;
}

export interface HistoryFilters {
  subject: string;
  startDate: string;
  endDate: string;
  search: string;
}

export type NavSection = 'overview' | 'log' | 'history' | 'insights' | 'settings';

export interface StudyStreakDay {
  date: string;
  dayShort: string;
  dateShort: string;
  isToday: boolean;
  active: boolean;
  totalMinutes: number;
  sessionCount: number;
}

export interface StudyStreakSummary {
  currentStreak: number;
  longestStreak: number;
  activeDaysLast7: number;
  hasAnyHistory: boolean;
  studiedToday: boolean;
  lastActiveDate: string | null;
  lastSevenDays: StudyStreakDay[];
}

export interface ValidationErrors {
  date?: string;
  subject?: string;
  customSubject?: string;
  minutes?: string;
  confidence?: string;
}

export interface StudySprintBackupPayload {
  application: string;
  schemaVersion: number;
  exportedAt: string;
  weeklyGoalHours?: number;
  preferences?: Partial<AppPreferences>;
  sessions: StudySession[];
}

export type ImportMode = 'merge' | 'replace';

export type SettingsConflictResolution = 'keep_existing' | 'use_backup';

export interface BackupSettingsConflict {
  key: 'weeklyGoalHours' | 'theme' | 'chartView';
  label: string;
  currentDisplay: string;
  backupDisplay: string;
}

export interface RejectedRecordInfo {
  index: number;
  id?: string;
  reason: string;
}

export interface BackupPreview {
  fileName: string;
  fileSizeBytes: number;
  supported: boolean;
  error?: string;
  schemaVersion?: number;
  exportedAt?: string;
  totalRawSessions: number;
  validSessions: StudySession[];
  rejectedRecords: RejectedRecordInfo[];
  internalDuplicateCount: number;
  subjects: string[];
  customSubjects: string[];
  includedGoalHours?: number;
  includedPreferences?: Partial<AppPreferences>;
  invalidSettingsNotes: string[];
  isEmptyBackup: boolean;
}

export interface ImportExecutionResult {
  ok: boolean;
  mode: ImportMode;
  importedCount: number;
  skippedDuplicateCount: number;
  rejectedCount: number;
  restoredCount: number;
  settingsRestored: boolean;
  restoredSettingsSummary: string[];
  nextSessions?: StudySession[];
  nextGoalHours?: number;
  nextPreferences?: AppPreferences;
  error?: string;
  rolledBack?: boolean;
}

