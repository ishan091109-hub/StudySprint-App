import { useMemo, useState } from 'react';
import { Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { HistoryFilters, NavSection, StudySession, WeeklyMetrics } from '../types/study';
import { filterHistorySessions, getAllAvailableSubjects } from '../utils/calculations';
import { formatDuration, formatHours, formatReadableDate } from '../utils/dateUtils';

interface StudyHistoryPageProps {
  sessions: StudySession[];
  metrics: WeeklyMetrics;
  onEditSession: (session: StudySession) => void;
  onRequestDeleteSession: (session: StudySession) => void;
  onNavigate: (section: NavSection) => void;
}

const EMPTY_FILTERS: HistoryFilters = {
  subject: 'ALL',
  startDate: '',
  endDate: '',
  search: '',
};

const CONFIDENCE_LABELS: Record<number, string> = {
  1: 'Struggling',
  2: 'Tentative',
  3: 'Steady',
  4: 'Confident',
  5: 'Mastered',
};

export function StudyHistoryPage({
  sessions,
  metrics,
  onEditSession,
  onRequestDeleteSession,
  onNavigate,
}: StudyHistoryPageProps) {
  const [filters, setFilters] = useState<HistoryFilters>(EMPTY_FILTERS);

  const availableSubjects = useMemo(() => getAllAvailableSubjects(sessions), [sessions]);

  const filteredSessions = useMemo(
    () => filterHistorySessions(sessions, filters),
    [sessions, filters]
  );

  const hasActiveFilters =
    filters.subject !== 'ALL' ||
    filters.startDate.trim() !== '' ||
    filters.endDate.trim() !== '' ||
    filters.search.trim() !== '';

  const dateRangeInverted =
    filters.startDate !== '' &&
    filters.endDate !== '' &&
    filters.startDate.localeCompare(filters.endDate) > 0;

  const filteredMinutes = useMemo(
    () => filteredSessions.reduce((sum, s) => sum + s.minutes, 0),
    [filteredSessions]
  );

  const handleClearFilters = () => {
    setFilters(EMPTY_FILTERS);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-atelier-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-atelier-muted">
            03. Study History · Complete Ledger
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-atelier-ink">
            Saved Sessions
          </h1>
          <p className="mt-2 text-sm text-atelier-muted">
            Ordered newest first. Filter by subject, inclusive date range, or keyword without
            altering your overall dashboard figures.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('log')}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-atelier-accent px-5 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Session</span>
        </button>
      </header>

      {/* Filter Bar */}
      <section
        aria-label="Filter study history"
        className="border border-atelier-border bg-atelier-surface p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {/* Search Input */}
          <div className="lg:col-span-4">
            <label
              htmlFor="history-search"
              className="block font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted"
            >
              Search Ledger
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-atelier-muted"
                aria-hidden="true"
              />
              <input
                id="history-search"
                type="search"
                placeholder="Subject, date (e.g. Dec 8), or demo…"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="min-h-[42px] w-full border border-atelier-border bg-atelier-bg py-2 pr-3 pl-9 text-sm text-atelier-ink placeholder:text-atelier-muted/70 focus:border-atelier-accent focus:outline-none"
              />
            </div>
          </div>

          {/* Subject Filter */}
          <div className="lg:col-span-3">
            <label
              htmlFor="history-subject-filter"
              className="block font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted"
            >
              Subject
            </label>
            <select
              id="history-subject-filter"
              value={filters.subject}
              onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
              className="mt-1.5 min-h-[42px] w-full border border-atelier-border bg-atelier-bg px-3 py-2 text-sm text-atelier-ink focus:border-atelier-accent focus:outline-none"
            >
              <option value="ALL">All Subjects</option>
              {availableSubjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date (Inclusive) */}
          <div className="lg:col-span-2">
            <label
              htmlFor="history-start-date"
              className="block font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted"
            >
              From Date
            </label>
            <input
              id="history-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="mt-1.5 min-h-[42px] w-full border border-atelier-border bg-atelier-bg px-2.5 py-2 font-mono text-xs tabular-nums text-atelier-ink focus:border-atelier-accent focus:outline-none"
            />
          </div>

          {/* End Date (Inclusive) */}
          <div className="lg:col-span-2">
            <label
              htmlFor="history-end-date"
              className="block font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted"
            >
              To Date
            </label>
            <input
              id="history-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              className="mt-1.5 min-h-[42px] w-full border border-atelier-border bg-atelier-bg px-2.5 py-2 font-mono text-xs tabular-nums text-atelier-ink focus:border-atelier-accent focus:outline-none"
            />
          </div>

          {/* Clear Filters */}
          <div className="flex items-end lg:col-span-1">
            <button
              type="button"
              onClick={handleClearFilters}
              disabled={!hasActiveFilters}
              title="Clear all active filters"
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 border border-atelier-border bg-transparent px-3 py-2 font-mono text-xs text-atelier-ink transition-colors hover:bg-atelier-bg disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="lg:sr-only">Clear Filters</span>
            </button>
          </div>
        </div>

        {dateRangeInverted && (
          <p role="alert" className="mt-3 text-xs font-medium text-[#B33F26]">
            Start date is later than end date. Swap or clear the date range to see matching entries.
          </p>
        )}

        {/* Explicit Separation between Filtered Totals and Overall 7-Day Dashboard Totals */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-atelier-border pt-4 font-mono text-xs tabular-nums">
          <div className="text-atelier-ink">
            {hasActiveFilters ? (
              <span>
                Filtered view: <strong>{filteredSessions.length}</strong> of {sessions.length}{' '}
                {sessions.length === 1 ? 'session' : 'sessions'} · Filtered duration:{' '}
                <strong>{formatDuration(filteredMinutes)}</strong> (
                {formatHours(filteredMinutes / 60, 1)}h)
              </span>
            ) : (
              <span>
                Showing all <strong>{sessions.length}</strong>{' '}
                {sessions.length === 1 ? 'session' : 'sessions'} · All-time total:{' '}
                <strong>{formatDuration(filteredMinutes)}</strong> (
                {formatHours(filteredMinutes / 60, 1)}h)
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-atelier-muted">
            <span>
              Overall 7-day dashboard total:{' '}
              <strong className="text-atelier-ink">{formatHours(metrics.totalHours, 1)}h</strong>{' '}
              (unaffected by history filters)
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-atelier-accent underline underline-offset-2 hover:text-atelier-accent-hover whitespace-nowrap shrink-0"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* States: Empty Ledger vs No Filter Results vs Populated Ledger */}
      {sessions.length === 0 ? (
        <div className="border border-dashed border-atelier-border bg-atelier-surface px-6 py-14 text-center">
          <p className="font-serif text-2xl text-atelier-ink">No study sessions recorded yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-atelier-muted">
            Once you record sessions in Study Log, they will appear here in newest-first order and
            persist across browser refreshes and restarts.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('log')}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 bg-atelier-accent px-5 py-2.5 text-sm font-semibold text-[#F4F1E9] transition-colors hover:bg-atelier-accent-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Record Your First Session</span>
          </button>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="border border-dashed border-atelier-border bg-atelier-surface px-6 py-12 text-center">
          <p className="font-serif text-2xl text-atelier-ink">No matching study sessions</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-atelier-muted">
            None of your {sessions.length} saved sessions match the active subject, date range, or
            search query.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 border border-atelier-border bg-atelier-bg px-4 py-2 text-sm font-medium text-atelier-ink transition-colors hover:border-atelier-ink"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Clear All Filters</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Editorial Ledger Table */}
          <div className="hidden overflow-x-auto border border-atelier-border bg-atelier-surface md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-atelier-border bg-atelier-surface-alt font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted">
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Date
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Subject
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right font-medium">
                    Duration
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right font-medium">
                    Confidence
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-atelier-border text-sm">
                {filteredSessions.map((session) => (
                  <tr
                    key={session.id}
                    className="transition-colors hover:bg-atelier-bg/60"
                  >
                    <td className="px-5 py-4 font-mono text-xs tabular-nums text-atelier-muted whitespace-nowrap">
                      {formatReadableDate(session.date)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-serif text-base font-medium text-atelier-ink">
                          {session.subject}
                        </span>
                        {session.isDemo && (
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-atelier-accent">
                            DEMO DATA
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span className="font-medium text-atelier-ink">
                        {formatDuration(session.minutes)}
                      </span>
                      <span className="ml-2 text-atelier-muted">({session.minutes}m)</span>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-atelier-ink">{session.confidence}/5</span>
                      <span className="ml-2 text-atelier-muted">
                        · {CONFIDENCE_LABELS[session.confidence]}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditSession(session)}
                          aria-label={`Edit ${session.subject} session on ${session.date}`}
                          className="inline-flex min-h-[36px] items-center gap-1.5 border border-transparent px-2.5 py-1.5 font-mono text-xs text-atelier-muted transition-colors hover:border-atelier-border hover:text-atelier-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteSession(session)}
                          aria-label={`Delete ${session.subject} session on ${session.date}`}
                          className="inline-flex min-h-[36px] items-center gap-1.5 border border-transparent px-2.5 py-1.5 font-mono text-xs text-atelier-muted transition-colors hover:border-[#B33F26] hover:text-[#B33F26]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Session Cards */}
          <div className="space-y-3 md:hidden">
            {filteredSessions.map((session) => (
              <article
                key={session.id}
                className="border border-atelier-border bg-atelier-surface p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] tabular-nums text-atelier-muted">
                      {formatReadableDate(session.date)}
                      {session.isDemo && (
                        <span className="ml-2 font-semibold uppercase tracking-[0.12em] text-atelier-accent">
                          · DEMO DATA
                        </span>
                      )}
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-medium text-atelier-ink">
                      {session.subject}
                    </h3>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <p className="text-sm font-semibold text-atelier-ink">
                      {formatDuration(session.minutes)}
                    </p>
                    <p className="text-[11px] text-atelier-muted">{session.minutes} min</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-atelier-border pt-3">
                  <span className="font-mono text-xs tabular-nums text-atelier-muted">
                    Confidence:{' '}
                    <strong className="text-atelier-ink">
                      {session.confidence}/5 ({CONFIDENCE_LABELS[session.confidence]})
                    </strong>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditSession(session)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 border border-atelier-border px-3 py-1.5 font-mono text-xs text-atelier-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteSession(session)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 border border-atelier-border px-3 py-1.5 font-mono text-xs text-[#B33F26]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
