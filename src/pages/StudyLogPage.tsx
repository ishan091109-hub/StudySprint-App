import { ArrowRight } from 'lucide-react';
import { NavSection, StudySession, WeeklyMetrics } from '../types/study';
import { formatDuration, formatHours, formatReadableDate, formatShortDateLabel } from '../utils/dateUtils';
import { ValidatedSessionPayload } from '../utils/validation';
import { SessionForm } from '../components/SessionForm';

interface StudyLogPageProps {
  todayISO: string;
  metrics: WeeklyMetrics;
  recentSessions: StudySession[];
  onAddSession: (payload: ValidatedSessionPayload) => void;
  onNavigate: (section: NavSection) => void;
}

export function StudyLogPage({
  todayISO,
  metrics,
  recentSessions,
  onAddSession,
  onNavigate,
}: StudyLogPageProps) {
  const todaySessions = recentSessions.filter((s) => s.date === todayISO);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.minutes, 0);
  const windowLabel = `${formatShortDateLabel(metrics.windowStart)} – ${formatShortDateLabel(metrics.windowEnd)}`;

  return (
    <div className="space-y-9">
      {/* Page Header */}
      <header className="border-b border-atelier-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-atelier-muted">
          02. Study Log · Entry Form
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-atelier-ink">
          Record a Study Session
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-atelier-muted">
          Every recorded session persists immediately to your browser ledger and recalculates your
          seven-day index, subject charts, weakest subject, and smart alerts.
        </p>
      </header>

      {/* Asymmetric Split: Form (7/12) + Live Standing Rail (5/12) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section
          aria-label="New study session form"
          className="border border-atelier-border bg-atelier-surface p-6 sm:p-8 lg:col-span-7"
        >
          <div className="mb-6 border-b border-atelier-border pb-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
              Session Details
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
              New Ledger Entry
            </h2>
          </div>

          <SessionForm mode="create" onSubmit={onAddSession} />
        </section>

        {/* Live Context Sidebar */}
        <aside className="space-y-6 lg:col-span-5">
          {/* Rolling Week Standing */}
          <div className="border border-atelier-dark bg-atelier-dark p-6 text-[#F4F1E9]">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B6B2A6]">
              Live Weekly Standing · {windowLabel}
            </p>
            <div className="mt-4 flex items-baseline justify-between gap-3">
              <span className="font-serif text-4xl font-semibold tabular-nums">
                {formatHours(metrics.totalHours, 1)}h
              </span>
              <span className="font-mono text-xs tabular-nums text-[#E27A50]">
                {Math.round(metrics.rawProgressPercent)}% of {formatHours(metrics.goalHours, 1)}h
              </span>
            </div>

            <div className="mt-3 h-2 w-full bg-[#3A3E36]">
              <div
                className="h-full bg-[#D66C42] transition-all duration-500 ease-out"
                style={{ width: `${metrics.cappedProgressPercent}%` }}
              />
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[#3E4239] pt-4 font-mono text-xs tabular-nums">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.12em] text-[#B6B2A6]">
                  Logged Today
                </dt>
                <dd className="mt-1 text-base font-medium text-[#F4F1E9]">
                  {formatDuration(todayMinutes)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.12em] text-[#B6B2A6]">
                  Remaining
                </dt>
                <dd className="mt-1 text-base font-medium text-[#F4F1E9]">
                  {metrics.remainingMinutes > 0
                    ? `${formatHours(metrics.remainingHours, 1)}h`
                    : 'Target Met'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Recently Logged Preview */}
          <div className="border border-atelier-border bg-atelier-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
                Recent Entries
              </p>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-atelier-ink hover:text-atelier-accent"
              >
                <span>All History</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            {recentSessions.length === 0 ? (
              <p className="mt-4 text-sm text-atelier-muted">
                No entries yet. Your newly recorded sessions will appear here immediately.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-atelier-border border-t border-atelier-border">
                {recentSessions.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-atelier-ink">
                        {item.subject}
                        {item.isDemo && (
                          <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.12em] text-atelier-accent">
                            DEMO
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-atelier-muted">
                        {formatReadableDate(item.date)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-xs tabular-nums">
                      <p className="font-medium text-atelier-ink">{formatDuration(item.minutes)}</p>
                      <p className="text-[11px] text-atelier-muted">{item.confidence}/5 conf</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
