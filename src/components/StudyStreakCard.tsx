import { Check, Flame, Plus, Trophy } from 'lucide-react';
import { NavSection, StudyStreakSummary } from '../types/study';
import { formatDuration, formatReadableDate } from '../utils/dateUtils';
import { AnimatedNumber } from './AnimatedNumber';

interface StudyStreakCardProps {
  streak: StudyStreakSummary;
  onNavigate: (section: NavSection) => void;
}

export function StudyStreakCard({ streak, onNavigate }: StudyStreakCardProps) {
  const statusCopy = !streak.hasAnyHistory
    ? 'Log your first study session today to start tracking your daily streak.'
    : streak.currentStreak > 0
      ? `Active through today · ${streak.currentStreak} consecutive ${
          streak.currentStreak === 1 ? 'day' : 'days'
        } logged.`
      : streak.lastActiveDate
        ? `No session logged today yet · Last studied ${formatReadableDate(streak.lastActiveDate)}.`
        : 'No session logged today yet.';

  return (
    <section
      aria-label="Study Streak"
      className="border border-atelier-border bg-atelier-surface p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-atelier-border pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-atelier-muted">
            Consistency · Daily Cadence
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-atelier-ink">
            Study Streak
          </h2>
        </div>

        <p className="font-mono text-xs tabular-nums text-atelier-muted">
          {streak.activeDaysLast7} / 7 active days in last 7 days
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
        {/* Current & Longest Streak Metrics */}
        <div className="grid grid-cols-2 divide-x divide-atelier-border border border-atelier-border bg-atelier-bg/50 lg:col-span-5">
          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                Current Streak
              </span>
              <Flame
                className={`h-4 w-4 shrink-0 ${
                  streak.currentStreak > 0 ? 'text-atelier-accent' : 'text-atelier-muted'
                }`}
                aria-hidden="true"
              />
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span
                className={`font-serif text-4xl font-semibold leading-none tabular-nums ${
                  streak.currentStreak > 0 ? 'text-atelier-accent' : 'text-atelier-ink'
                }`}
              >
                <AnimatedNumber value={streak.currentStreak} decimals={0} />
              </span>
              <span className="font-mono text-xs text-atelier-muted">
                {streak.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>

            <p className="mt-2 font-mono text-[11px] text-atelier-muted">
              {streak.studiedToday ? 'Today logged' : 'Ending today'}
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-atelier-muted">
                Longest Streak
              </span>
              <Trophy
                className={`h-4 w-4 shrink-0 ${
                  streak.longestStreak > 0 ? 'text-atelier-ink' : 'text-atelier-muted'
                }`}
                aria-hidden="true"
              />
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span className="font-serif text-4xl font-semibold leading-none tabular-nums text-atelier-ink">
                <AnimatedNumber value={streak.longestStreak} decimals={0} />
              </span>
              <span className="font-mono text-xs text-atelier-muted">
                {streak.longestStreak === 1 ? 'day' : 'days'}
              </span>
            </div>

            <p className="mt-2 font-mono text-[11px] text-atelier-muted">
              All-time record
            </p>
          </div>
        </div>

        {/* Last 7 Days Activity Indicator */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-atelier-muted">
              Last 7 Calendar Days
            </span>
            <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.12em] text-atelier-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 bg-atelier-accent" aria-hidden="true" />
                <span>Active</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 border border-atelier-border bg-atelier-bg"
                  aria-hidden="true"
                />
                <span>Missed / Open</span>
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2.5">
            {streak.lastSevenDays.map((day) => {
              const titleText = day.active
                ? `${day.dayShort}, ${day.dateShort}: ${day.sessionCount} ${
                    day.sessionCount === 1 ? 'session' : 'sessions'
                  } (${formatDuration(day.totalMinutes)})`
                : `${day.dayShort}, ${day.dateShort}: No sessions recorded`;

              return (
                <div
                  key={day.date}
                  title={titleText}
                  aria-label={titleText}
                  className={`flex flex-col items-center justify-between border px-1 py-2.5 text-center transition-colors sm:px-2 sm:py-3 ${
                    day.active
                      ? day.isToday
                        ? 'border-atelier-accent bg-atelier-accent text-[#F4F1E9]'
                        : 'border-atelier-dark bg-atelier-dark text-[#F4F1E9]'
                      : day.isToday
                        ? 'border-atelier-accent/70 border-dashed bg-atelier-bg text-atelier-ink'
                        : 'border-atelier-border bg-atelier-bg text-atelier-muted'
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.08em] ${
                      day.active ? 'text-[#F4F1E9]/85' : 'text-atelier-muted'
                    }`}
                  >
                    {day.dayShort.slice(0, 3)}
                  </span>

                  <div className="my-2 flex h-5 w-5 items-center justify-center">
                    {day.active ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <span className="font-mono text-xs text-atelier-muted/70">–</span>
                    )}
                  </div>

                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      day.active
                        ? 'text-[#F4F1E9]'
                        : day.isToday
                          ? 'font-semibold text-atelier-accent'
                          : 'text-atelier-muted'
                    }`}
                  >
                    {day.isToday ? 'Today' : day.dateShort}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-atelier-border pt-3.5">
            <p className="text-xs leading-relaxed text-atelier-muted">{statusCopy}</p>
            {!streak.studiedToday && (
              <button
                type="button"
                onClick={() => onNavigate('log')}
                className="inline-flex min-h-[34px] items-center gap-1.5 border border-atelier-border bg-atelier-bg px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-atelier-ink transition-colors hover:border-atelier-accent hover:text-atelier-accent whitespace-nowrap shrink-0"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{streak.hasAnyHistory ? 'Log Today' : 'Log First Session'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
