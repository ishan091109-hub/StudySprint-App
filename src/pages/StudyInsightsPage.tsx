import { Plus } from 'lucide-react';
import { NavSection, WeeklyMetrics } from '../types/study';
import { InsightsReport } from '../utils/insights';
import { formatDuration, formatHours, formatReadableDate } from '../utils/dateUtils';
import { DailyConsistencyChart } from '../components/DailyConsistencyChart';

interface StudyInsightsPageProps {
  report: InsightsReport;
  metrics: WeeklyMetrics;
  theme: 'light' | 'dark';
  onNavigate: (section: NavSection) => void;
}

export function StudyInsightsPage({
  report,
  metrics,
  theme,
  onNavigate,
}: StudyInsightsPageProps) {
  return (
    <div className="space-y-10">
      {/* Research Report Header */}
      <header className="border-b border-atelier-border pb-7">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-atelier-muted">
          04. Study Insights · Learning Research Journal · Window {report.windowLabel}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-atelier-ink sm:text-5xl">
          Analytical Field Report
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-atelier-muted">
          Every observation below is computed directly from your recorded sessions, confidence
          ratings, and calendar dates. No figures are simulated or estimated.
        </p>
      </header>

      {!report.hasSufficientData ? (
        <section className="border border-dashed border-atelier-border bg-atelier-surface px-6 py-14 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-atelier-accent">
            Insufficient Sample Size
          </p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-atelier-ink">
            More study sessions are needed for comparative insights
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-atelier-muted">
            You currently have {metrics.sessionCount}{' '}
            {metrics.sessionCount === 1 ? 'session' : 'sessions'} recorded in the rolling seven-day
            window. Log at least two sessions to unlock subject distribution analysis, confidence
            comparisons, consistency trends, and study-time recommendations.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('log')}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 bg-atelier-accent px-5 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Log Study Session</span>
          </button>
        </section>
      ) : (
        <>
          {/* Summary Research Abstract Strip */}
          <section
            aria-label="Key research figures"
            className="grid grid-cols-2 border border-atelier-border bg-atelier-surface sm:grid-cols-4"
          >
            <div className="border-r border-b border-atelier-border p-5 sm:border-b-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                7-Day Volume
              </p>
              <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-atelier-ink">
                {formatHours(metrics.totalHours, 1)}h
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-atelier-muted">
                {metrics.sessionCount} sessions
              </p>
            </div>

            <div className="border-b border-atelier-border p-5 sm:border-r sm:border-b-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                Active Days
              </p>
              <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-atelier-ink">
                {metrics.activeDaysCount}/7
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-atelier-muted">
                Peak run {report.longestWindowStreak}d
              </p>
            </div>

            <div className="border-r border-atelier-border p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                Avg Session
              </p>
              <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-atelier-ink">
                {formatDuration(metrics.avgSessionMinutes)}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-atelier-muted">
                Per study block
              </p>
            </div>

            <div className="p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                Lowest Confidence
              </p>
              <p className="mt-2 truncate font-serif text-2xl font-semibold text-atelier-accent sm:text-3xl">
                {metrics.weakestSubject ? metrics.weakestSubject.subject : '—'}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-atelier-muted">
                {metrics.weakestSubject
                  ? `${metrics.weakestSubject.avgConfidence.toFixed(1)} / 5.0 avg`
                  : 'No data'}
              </p>
            </div>
          </section>

          {/* Visualizations: Daily Consistency (7/12) + Confidence Matrix (5/12) */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="border border-atelier-border bg-atelier-surface p-6 sm:p-7 lg:col-span-7">
              <div className="mb-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                  Figure 1 · Daily Study Cadence
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
                  Rolling 7-Day Consistency
                </h2>
                <p className="mt-1 text-xs text-atelier-muted">
                  Hours studied per calendar day ({report.windowLabel}). Peak day and today are
                  highlighted in burnt orange.
                </p>
              </div>
              <DailyConsistencyChart dailySeries={metrics.dailySeries} theme={theme} />
            </div>

            <div className="border border-atelier-border bg-atelier-surface p-6 sm:p-7 lg:col-span-5">
              <div className="mb-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                  Figure 2 · Confidence Comparison
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
                  Confidence by Subject
                </h2>
              </div>

              <div className="space-y-4">
                {[...metrics.subjectStats]
                  .sort((a, b) => a.avgConfidence - b.avgConfidence)
                  .map((stat) => {
                    const widthPct = Math.min(100, (stat.avgConfidence / 5) * 100);
                    const isLowest =
                      metrics.weakestSubject && metrics.weakestSubject.subject === stat.subject;
                    return (
                      <div key={stat.subject}>
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="truncate font-medium text-atelier-ink">
                            {stat.subject}
                            {isLowest && (
                              <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.12em] text-atelier-accent">
                                Lowest
                              </span>
                            )}
                          </span>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-atelier-muted">
                            <strong className="text-atelier-ink">
                              {stat.avgConfidence.toFixed(1)}
                            </strong>
                            /5 · {formatDuration(stat.totalMinutes)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full bg-atelier-bg">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isLowest ? 'bg-atelier-accent' : 'bg-atelier-sage'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </section>

          {/* Numbered Editorial Observations */}
          <section aria-label="Numbered research observations" className="space-y-5">
            <div className="border-b border-atelier-border pb-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                Analytical Synthesis
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-atelier-ink">
                Numbered Findings & Recommendations
              </h2>
            </div>

            <div className="divide-y divide-atelier-border border border-atelier-border bg-atelier-surface">
              {report.observations.map((obs) => (
                <article
                  key={obs.number}
                  className="grid grid-cols-1 gap-4 p-6 sm:p-7 lg:grid-cols-12 lg:gap-8"
                >
                  <div className="lg:col-span-3">
                    <span className="font-serif text-3xl font-semibold tabular-nums text-atelier-accent">
                      {obs.number}.
                    </span>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted">
                      {obs.category}
                    </p>
                    <p className="mt-3 font-mono text-[11px] leading-relaxed tabular-nums text-atelier-muted">
                      {obs.evidence}
                    </p>
                  </div>

                  <div className="max-w-2xl lg:col-span-9">
                    <h3 className="font-serif text-xl font-semibold leading-snug text-atelier-ink sm:text-2xl">
                      {obs.headline}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-atelier-muted sm:text-[15px]">
                      {obs.analysis}
                    </p>
                    {obs.recommendation && (
                      <p className="mt-4 border-t border-atelier-border pt-3 text-sm text-atelier-ink">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-atelier-accent">
                          Recommended Action ·{' '}
                        </span>
                        {obs.recommendation}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Neglected & Unstarted Subject Ledger */}
          {(report.inactiveSubjects.length > 0 || report.neverStudiedCore.length > 0) && (
            <section className="grid grid-cols-1 gap-6 border border-atelier-border bg-atelier-surface p-6 sm:p-7 md:grid-cols-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                  Inactive Subjects (3+ Days)
                </p>
                {report.inactiveSubjects.length === 0 ? (
                  <p className="mt-3 text-sm text-atelier-muted">
                    No previously studied subjects have exceeded the 3-day inactivity mark.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-atelier-border border-t border-atelier-border">
                    {report.inactiveSubjects.map((item) => (
                      <li
                        key={item.subject}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <span className="font-medium text-atelier-ink">{item.subject}</span>
                        <span className="font-mono text-xs tabular-nums text-atelier-accent">
                          {item.daysSince}d ago · {formatReadableDate(item.lastDate)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                  Unstarted Core Subjects
                </p>
                {report.neverStudiedCore.length === 0 ? (
                  <p className="mt-3 text-sm text-atelier-muted">
                    All five core curriculum subjects have recorded study history.
                  </p>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-atelier-muted">
                    The following core subjects have never been logged yet and are tracked
                    separately from inactive subjects:{' '}
                    <strong className="font-medium text-atelier-ink">
                      {report.neverStudiedCore.join(', ')}
                    </strong>
                    .
                  </p>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
