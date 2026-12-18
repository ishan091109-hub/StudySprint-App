import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  NavSection,
  SmartAlert,
  StudySession,
  StudyStreakSummary,
  WeeklyMetrics,
} from '../types/study';
import { getContextualMotivation } from '../utils/alerts';
import {
  formatDuration,
  formatEditorialToday,
  formatHours,
  formatReadableDate,
  formatShortDateLabel,
} from '../utils/dateUtils';
import { validateWeeklyGoalHours } from '../utils/validation';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { StudyStreakCard } from '../components/StudyStreakCard';
import { SubjectChart } from '../components/SubjectChart';

interface OverviewPageProps {
  todayISO: string;
  metrics: WeeklyMetrics;
  studyStreak: StudyStreakSummary;
  alerts: SmartAlert[];
  recentSessions: StudySession[];
  chartView: 'bar' | 'donut';
  theme: 'light' | 'dark';
  onChangeChartView: (view: 'bar' | 'donut') => void;
  onUpdateWeeklyGoal: (hours: number) => void;
  onNavigate: (section: NavSection) => void;
  onEditSession: (session: StudySession) => void;
  onRequestDeleteSession: (session: StudySession) => void;
}

export function OverviewPage({
  todayISO,
  metrics,
  studyStreak,
  alerts,
  recentSessions,
  chartView,
  theme,
  onChangeChartView,
  onUpdateWeeklyGoal,
  onNavigate,
  onEditSession,
  onRequestDeleteSession,
}: OverviewPageProps) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(metrics.goalHours));
  const [goalError, setGoalError] = useState<string | null>(null);

  const windowRangeLabel = `${formatShortDateLabel(metrics.windowStart)} – ${formatShortDateLabel(metrics.windowEnd)}`;
  const motivation = getContextualMotivation(metrics);

  const handleOpenGoalEdit = () => {
    setGoalInput(String(metrics.goalHours));
    setGoalError(null);
    setEditingGoal(true);
  };

  const handleSaveGoal = (e: FormEvent) => {
    e.preventDefault();
    const res = validateWeeklyGoalHours(goalInput);
    if (!res.valid || res.value === undefined) {
      setGoalError(res.error ?? 'Enter a valid weekly goal.');
      return;
    }
    onUpdateWeeklyGoal(res.value);
    setEditingGoal(false);
    setGoalError(null);
  };

  return (
    <div className="space-y-10">
      {/* Editorial Header */}
      <header className="border-b border-atelier-border pb-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-atelier-muted">
              {formatEditorialToday(todayISO)} · Rolling Window {windowRangeLabel}
            </p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-atelier-ink sm:text-5xl">
              Make every hour count.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-atelier-muted">
              {motivation}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="inline-flex min-h-[44px] items-center gap-2 bg-atelier-accent px-5 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Study Session</span>
            </button>
          </div>
        </div>
      </header>

      {/* Section 01: Asymmetric Weekly Index (7/12 Dark Contrast + 5/12 Weakest Subject & Cadence) */}
      <section aria-label="Weekly Study Index" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Dominant Focal Anchor: Dark Contrast Weekly Index Panel */}
        <div className="flex flex-col justify-between border border-atelier-dark bg-atelier-dark p-6 text-[#F4F1E9] sm:p-8 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B6B2A6]">
                01. Weekly Study Index
              </p>
              <p className="font-mono text-[11px] tabular-nums text-[#B6B2A6]">
                Last 7 Days · {windowRangeLabel}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <div className="font-serif text-5xl font-semibold tracking-tight sm:text-6xl">
                <AnimatedNumber value={metrics.totalHours} decimals={1} suffix="h" />
              </div>
              <span className="font-mono text-sm tabular-nums text-[#B6B2A6]">
                of {formatHours(metrics.goalHours, 1)}h weekly target ({formatDuration(metrics.totalMinutes)})
              </span>
            </div>

            {/* Weekly Progress Bar (capped visually at 100%, actual % preserved) */}
            <div className="mt-7">
              <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                <span className="text-[#B6B2A6]">Progress toward weekly goal</span>
                <span className="font-semibold text-[#E27A50]">
                  <AnimatedNumber value={metrics.rawProgressPercent} decimals={0} suffix="%" />
                </span>
              </div>
              <div
                className="mt-2 h-2.5 w-full overflow-hidden bg-[#3A3E36]"
                role="progressbar"
                aria-valuenow={Math.round(metrics.rawProgressPercent)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Weekly study goal completion"
              >
                <div
                  className="h-full bg-[#D66C42] transition-all duration-500 ease-out"
                  style={{ width: `${metrics.cappedProgressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Hairline-divided Secondary Weekly Figures + Inline Goal Control */}
          <div className="mt-8 grid grid-cols-1 gap-5 border-t border-[#3E4239] pt-6 sm:grid-cols-3">
            {/* Weekly Target with inline edit */}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#B6B2A6]">
                Weekly Target
              </p>
              {editingGoal ? (
                <form onSubmit={handleSaveGoal} className="mt-2 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="112"
                      value={goalInput}
                      onChange={(e) => {
                        setGoalInput(e.target.value);
                        setGoalError(null);
                      }}
                      aria-label="Weekly study goal in hours"
                      className="h-9 w-20 border border-[#5B6054] bg-[#1C1E1A] px-2 font-mono text-sm tabular-nums text-[#F4F1E9] focus:border-[#D66C42] focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Save weekly goal"
                      className="flex h-9 w-9 items-center justify-center bg-[#D66C42] text-[#F4F1E9] hover:bg-[#BF5A33]"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoal(false);
                        setGoalError(null);
                      }}
                      aria-label="Cancel editing weekly goal"
                      className="flex h-9 w-9 items-center justify-center border border-[#5B6054] text-[#B6B2A6] hover:text-[#F4F1E9]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {goalError && <p className="text-[11px] text-[#F29A78]">{goalError}</p>}
                </form>
              ) : (
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="font-mono text-xl font-medium tabular-nums text-[#F4F1E9]">
                    {formatHours(metrics.goalHours, 1)}h
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenGoalEdit}
                    className="font-mono text-[11px] text-[#D66C42] underline-offset-2 hover:underline"
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>

            {/* Remaining Time */}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#B6B2A6]">
                {metrics.remainingMinutes > 0 ? 'Remaining Time' : 'Goal Status'}
              </p>
              <p className="mt-1.5 font-mono text-xl font-medium tabular-nums text-[#F4F1E9]">
                {metrics.remainingMinutes > 0
                  ? `${formatHours(metrics.remainingHours, 1)}h`
                  : metrics.surplusHours >= 0.05
                    ? `+${formatHours(metrics.surplusHours, 1)}h`
                    : '0.0h'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#B6B2A6]">
                {metrics.remainingMinutes > 0
                  ? `${formatDuration(metrics.remainingMinutes)} left`
                  : 'Weekly target met'}
              </p>
            </div>

            {/* Recorded Sessions */}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#B6B2A6]">
                Sessions Recorded
              </p>
              <p className="mt-1.5 font-mono text-xl font-medium tabular-nums text-[#F4F1E9]">
                <AnimatedNumber value={metrics.sessionCount} decimals={0} />
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#B6B2A6]">
                {metrics.allTimeSessionCount} total in ledger
              </p>
            </div>
          </div>
        </div>

        {/* Companion Right Column: Weakest Subject Indicator */}
        <div className="flex flex-col lg:col-span-5">
          {/* Weakest Subject Indicator */}
          <div className="flex flex-1 flex-col justify-between border border-atelier-border bg-atelier-surface p-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                Focus Priority · Weakest Subject
              </p>

            {metrics.weakestSubject ? (
              <div className="mt-4">
                <h2 className="font-serif text-3xl font-semibold text-atelier-ink">
                  {metrics.weakestSubject.subject}
                </h2>
                <p className="mt-1.5 font-mono text-xs tabular-nums text-atelier-muted">
                  Lowest 7-day average confidence ·{' '}
                  <span className="font-semibold text-atelier-accent">
                    {metrics.weakestSubject.avgConfidence.toFixed(1)} / 5.0
                  </span>
                </p>

                {/* 5-segment confidence bar */}
                <div className="mt-5 grid grid-cols-5 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((step) => {
                    const filled = step <= Math.round(metrics.weakestSubject!.avgConfidence);
                    return (
                      <div
                        key={step}
                        className={`h-2 ${
                          filled ? 'bg-atelier-accent' : 'bg-atelier-border/60'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-atelier-border pt-4 font-mono text-xs tabular-nums text-atelier-muted">
                  <span>
                    {formatDuration(metrics.weakestSubject.totalMinutes)} across{' '}
                    {metrics.weakestSubject.sessionCount}{' '}
                    {metrics.weakestSubject.sessionCount === 1 ? 'session' : 'sessions'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('insights')}
                    className="inline-flex items-center gap-1 text-atelier-ink underline-offset-4 hover:underline"
                  >
                    <span>Analyze</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <p className="font-serif text-xl text-atelier-ink">Not yet determined</p>
                <p className="mt-2 text-sm leading-relaxed text-atelier-muted">
                  Record at least one study session in the last seven days to calculate your
                  lowest-confidence subject from real ratings.
                </p>
              </div>
            )}
            </div>

            {metrics.weakestSubject && (
              <div className="mt-5 border-t border-atelier-border pt-4 font-mono text-[11px] tabular-nums text-atelier-muted">
                Rolling 7-day lowest-confidence focus · {metrics.activeDaysCount}/7 active days
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Study Streak Section */}
      <StudyStreakCard streak={studyStreak} onNavigate={onNavigate} />

      {/* Section 02 & 03: Subject Chart (7/12) + Smart Alerts (5/12) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="border border-atelier-border bg-atelier-surface p-6 sm:p-7 lg:col-span-7">
          <SubjectChart
            subjectStats={metrics.subjectStats}
            chartView={chartView}
            onChangeChartView={onChangeChartView}
            theme={theme}
          />
        </div>

        <div className="flex flex-col border border-atelier-border bg-atelier-surface p-6 sm:p-7 lg:col-span-5">
          <div className="mb-5 flex items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                03. Smart Alerts
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
                Live Observations
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-atelier-muted">
              {alerts.length} active
            </span>
          </div>

          <div className="divide-y divide-atelier-border border-t border-atelier-border">
            {alerts.map((alert) => (
              <article key={alert.id} className="py-4 first:pt-4 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-atelier-muted">
                    {alert.title}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] ${
                      alert.severity === 'urgent'
                        ? 'text-atelier-accent'
                        : alert.severity === 'positive'
                          ? 'text-atelier-sage'
                          : 'text-atelier-muted'
                    }`}
                  >
                    {alert.severity === 'urgent'
                      ? 'Action Needed'
                      : alert.severity === 'positive'
                        ? 'On Track'
                        : 'Notice'}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-medium leading-snug text-atelier-ink">
                  {alert.message}
                </p>
                <p className="mt-1 font-mono text-[11px] text-atelier-muted">{alert.meta}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 04: Recent Study Ledger */}
      <section className="border border-atelier-border bg-atelier-surface p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
              04. Recent Ledger
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
              Latest Study Sessions
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex min-h-[38px] items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-atelier-ink underline-offset-4 hover:text-atelier-accent hover:underline whitespace-nowrap shrink-0"
          >
            <span>Open Full History</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentSessions.length === 0 ? (
          <div className="border border-dashed border-atelier-border bg-atelier-bg/50 px-6 py-10 text-center">
            <p className="font-serif text-xl text-atelier-ink">Your study ledger is empty</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-atelier-muted">
              Add your first session to begin tracking weekly hours, subject balance, confidence
              trends, and inactivity alerts.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 bg-atelier-accent px-5 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log First Session</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-atelier-border border-t border-atelier-border">
            {recentSessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-serif text-lg font-medium text-atelier-ink">
                      {session.subject}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-atelier-muted">
                      {formatReadableDate(session.date)}
                    </span>
                    {session.isDemo && (
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-atelier-accent">
                        DEMO DATA
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                    <span className="font-medium text-atelier-ink">
                      {formatDuration(session.minutes)}
                    </span>
                    <span className="text-atelier-muted">·</span>
                    <span className="text-atelier-muted">
                      Confidence <strong className="text-atelier-ink">{session.confidence}/5</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditSession(session)}
                      aria-label={`Edit ${session.subject} session on ${session.date}`}
                      className="flex h-9 w-9 items-center justify-center border border-transparent text-atelier-muted transition-colors hover:border-atelier-border hover:text-atelier-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteSession(session)}
                      aria-label={`Delete ${session.subject} session on ${session.date}`}
                      className="flex h-9 w-9 items-center justify-center border border-transparent text-atelier-muted transition-colors hover:border-[#B33F26] hover:text-[#B33F26]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
