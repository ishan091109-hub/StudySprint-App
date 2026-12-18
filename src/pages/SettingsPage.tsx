import { FormEvent, useEffect, useState } from 'react';
import { Check, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { AppPreferences, ImportExecutionResult, StudySession } from '../types/study';
import { STORAGE_KEYS, STORAGE_SCHEMA_VERSION } from '../utils/storage';
import { validateWeeklyGoalHours } from '../utils/validation';
import { BackupRestorePanel } from '../components/BackupRestorePanel';

interface SettingsPageProps {
  weeklyGoalHours: number;
  preferences: AppPreferences;
  sessions: StudySession[];
  demoCount: number;
  userCount: number;
  onUpdateWeeklyGoal: (hours: number) => void;
  onUpdatePreferences: (next: AppPreferences) => void;
  onImportCommitted: (result: ImportExecutionResult) => void;
  onRequestLoadDemo: () => void;
  onRequestClearDemoOnly: () => void;
  onRequestResetAll: () => void;
}

export function SettingsPage({
  weeklyGoalHours,
  preferences,
  sessions,
  demoCount,
  userCount,
  onUpdateWeeklyGoal,
  onUpdatePreferences,
  onImportCommitted,
  onRequestLoadDemo,
  onRequestClearDemoOnly,
  onRequestResetAll,
}: SettingsPageProps) {
  const [goalInput, setGoalInput] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState<string | null>(null);
  const [goalSaved, setGoalSaved] = useState(false);

  useEffect(() => {
    setGoalInput(String(weeklyGoalHours));
  }, [weeklyGoalHours]);

  const handleSaveGoal = (e: FormEvent) => {
    e.preventDefault();
    setGoalSaved(false);
    const result = validateWeeklyGoalHours(goalInput);
    if (!result.valid || result.value === undefined) {
      setGoalError(result.error ?? 'Invalid weekly goal.');
      return;
    }
    setGoalError(null);
    onUpdateWeeklyGoal(result.value);
    setGoalSaved(true);
  };

  return (
    <div className="space-y-9">
      {/* Header */}
      <header className="border-b border-atelier-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-atelier-muted">
          05. Settings · Configuration & Workspace Data
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-atelier-ink">
          Atelier Preferences
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-atelier-muted">
          Configure your rolling seven-day study target, surface appearance, demonstration records,
          and local workspace storage.
        </p>
      </header>

      {/* Row 1: Core Preferences (7/12) + Colophon (5/12) aligned to equal height */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* Weekly Goal Configuration */}
          <section className="border border-atelier-border bg-atelier-surface p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
              01. Weekly Study Goal
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
              Rolling 7-Day Target Hours
            </h2>
            <p className="mt-2 text-sm text-atelier-muted">
              Set the total hours you aim to study across today and the previous six calendar days.
              Stored separately in LocalStorage.
            </p>

            <form onSubmit={handleSaveGoal} noValidate className="mt-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label
                    htmlFor="settings-weekly-goal"
                    className="block font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted"
                  >
                    Weekly Target (Hours)
                  </label>
                  <input
                    id="settings-weekly-goal"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="112"
                    value={goalInput}
                    onChange={(e) => {
                      setGoalInput(e.target.value);
                      setGoalError(null);
                      setGoalSaved(false);
                    }}
                    aria-invalid={Boolean(goalError)}
                    className={`mt-1.5 min-h-[44px] w-full border bg-atelier-bg px-3.5 py-2 font-mono text-sm tabular-nums text-atelier-ink focus:border-atelier-accent focus:outline-none ${
                      goalError ? 'border-[#B33F26]' : 'border-atelier-border'
                    }`}
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] bg-atelier-accent px-5 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover whitespace-nowrap shrink-0"
                >
                  Update Goal
                </button>
              </div>

              {goalError && (
                <p role="alert" className="text-xs font-medium text-[#B33F26]">
                  {goalError}
                </p>
              )}

              {goalSaved && (
                <p
                  role="status"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-atelier-sage"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Weekly target updated to {weeklyGoalHours.toFixed(1)} hours.</span>
                </p>
              )}
            </form>
          </section>

          {/* Appearance & Visualization Preferences */}
          <section className="flex-1 border border-atelier-border bg-atelier-surface p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
              02. Appearance & Reading Surface
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
              Theme & Default Chart Style
            </h2>

            <div className="mt-5 space-y-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted">
                  Color Surface
                </p>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onUpdatePreferences({ ...preferences, theme: 'light' })}
                    aria-pressed={preferences.theme === 'light'}
                    className={`flex min-h-[48px] items-center justify-between border px-4 py-3 text-left text-sm transition-colors ${
                      preferences.theme === 'light'
                        ? 'border-atelier-accent bg-atelier-bg font-medium text-atelier-ink'
                        : 'border-atelier-border bg-transparent text-atelier-muted hover:text-atelier-ink'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Sun className="h-4 w-4 shrink-0 text-atelier-accent" aria-hidden="true" />
                      <span>Warm Archival (Default)</span>
                    </span>
                    {preferences.theme === 'light' && (
                      <Check className="h-4 w-4 shrink-0 text-atelier-accent" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdatePreferences({ ...preferences, theme: 'dark' })}
                    aria-pressed={preferences.theme === 'dark'}
                    className={`flex min-h-[48px] items-center justify-between border px-4 py-3 text-left text-sm transition-colors ${
                      preferences.theme === 'dark'
                        ? 'border-atelier-accent bg-atelier-bg font-medium text-atelier-ink'
                        : 'border-atelier-border bg-transparent text-atelier-muted hover:text-atelier-ink'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Moon className="h-4 w-4 shrink-0 text-atelier-accent" aria-hidden="true" />
                      <span>Dark Atelier</span>
                    </span>
                    {preferences.theme === 'dark' && (
                      <Check className="h-4 w-4 shrink-0 text-atelier-accent" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted">
                  Preferred Subject Chart
                </p>
                <div className="mt-2 inline-flex max-w-full flex-wrap border border-atelier-border bg-atelier-bg p-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdatePreferences({ ...preferences, chartView: 'bar' })}
                    aria-pressed={preferences.chartView === 'bar'}
                    className={`min-h-[38px] px-4 py-1.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors whitespace-nowrap ${
                      preferences.chartView === 'bar'
                        ? 'bg-atelier-dark text-[#F4F1E9]'
                        : 'text-atelier-muted hover:text-atelier-ink'
                    }`}
                  >
                    Horizontal Bar
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdatePreferences({ ...preferences, chartView: 'donut' })}
                    aria-pressed={preferences.chartView === 'donut'}
                    className={`min-h-[38px] px-4 py-1.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors whitespace-nowrap ${
                      preferences.chartView === 'donut'
                        ? 'bg-atelier-dark text-[#F4F1E9]'
                        : 'text-atelier-muted hover:text-atelier-ink'
                    }`}
                  >
                    Donut Breakdown
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Application Information Column (5/12) */}
        <aside className="flex flex-col lg:col-span-5">
          <div className="flex h-full flex-col justify-between border border-atelier-border bg-atelier-surface p-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                Colophon · Application Info
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
                StudySprint — The Study Atelier
              </h2>
              <p className="mt-2 font-serif text-base italic text-atelier-muted">
                “Learning is a practice. Make every hour count.”
              </p>

              <dl className="mt-6 divide-y divide-atelier-border border-t border-atelier-border text-sm">
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-atelier-muted">
                    Edition
                  </dt>
                  <dd className="font-mono text-xs text-atelier-ink">IAIB 2026 Submission</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-atelier-muted">
                    Storage Engine
                  </dt>
                  <dd className="font-mono text-xs text-atelier-ink">
                    Browser LocalStorage (v{STORAGE_SCHEMA_VERSION})
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-atelier-muted">
                    Privacy Model
                  </dt>
                  <dd className="font-mono text-xs text-atelier-ink">100% Local · No Accounts</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-atelier-muted">
                    Rolling Window
                  </dt>
                  <dd className="font-mono text-xs text-atelier-ink">Today + Previous 6 Days</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 border-t border-atelier-border pt-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                LocalStorage Keys
              </p>
              <ul className="mt-2 space-y-1 font-mono text-[11px] break-all text-atelier-muted">
                <li>{STORAGE_KEYS.SESSIONS}</li>
                <li>{STORAGE_KEYS.GOAL}</li>
                <li>{STORAGE_KEYS.PREFERENCES}</li>
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* Row 2: Full-width Export, Import & Restore */}
      <BackupRestorePanel
        sessions={sessions}
        weeklyGoalHours={weeklyGoalHours}
        preferences={preferences}
        onImportCommitted={onImportCommitted}
      />

      {/* Row 3: Full-width Demonstration Data & Workspace Reset */}
      <section className="border border-atelier-border bg-atelier-surface p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
              04. Demonstration Data & Workspace Reset
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
              Manage Study Records
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-atelier-muted">
              Demonstration records use fictional subjects and relative local dates, and are always
              labeled <strong className="font-mono text-xs text-atelier-accent">DEMO DATA</strong>{' '}
              so they remain distinguishable from your own entries.
            </p>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-b border-atelier-border py-3 font-mono text-xs tabular-nums text-atelier-muted">
              <span>
                Your entries: <strong className="text-atelier-ink">{userCount}</strong>
              </span>
              <span>
                Demo records: <strong className="text-atelier-accent">{demoCount}</strong>
              </span>
              <span>
                Total stored: <strong className="text-atelier-ink">{sessions.length}</strong>
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onRequestLoadDemo}
                className="inline-flex min-h-[42px] items-center gap-2 border border-atelier-border bg-atelier-bg px-4 py-2 text-sm font-medium text-atelier-ink transition-colors hover:border-atelier-ink whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Load Fresh Demo Data</span>
              </button>

              {demoCount > 0 && (
                <button
                  type="button"
                  onClick={onRequestClearDemoOnly}
                  className="inline-flex min-h-[42px] items-center gap-2 border border-atelier-border bg-transparent px-4 py-2 text-sm font-medium text-atelier-ink transition-colors hover:border-atelier-accent hover:text-atelier-accent whitespace-nowrap shrink-0"
                >
                  <span>Remove Demo Data Only</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between border-t border-atelier-border pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B33F26]">
                Empty Workspace Reset
              </p>
              <p className="mt-2 text-sm leading-relaxed text-atelier-muted">
                Permanently remove all study sessions (both demo and personal records) and begin
                with an empty ledger.
              </p>
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={onRequestResetAll}
                className="inline-flex min-h-[42px] items-center gap-2 border border-[#B33F26] bg-transparent px-4 py-2 text-sm font-medium text-[#B33F26] transition-colors hover:bg-[#B33F26] hover:text-[#F4F1E9] whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Reset Workspace to Empty</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
