import {
  CORE_SUBJECTS,
  DailyStudyPoint,
  HistoryFilters,
  StudySession,
  StudyStreakDay,
  StudyStreakSummary,
  SubjectStat,
  WeeklyMetrics,
} from '../types/study';
import {
  addDaysLocalISO,
  formatReadableDate,
  formatShortDateLabel,
  getDaysBetweenLocalDates,
  getRollingSevenDayDates,
  getShortWeekday,
  getTodayLocalISO,
  isDateInRollingSevenDays,
  isFutureLocalDate,
  isValidLocalDateString,
} from './dateUtils';

/**
 * Sorts study sessions newest-first by study date, breaking ties by createdAt timestamp desc.
 */
export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

/**
 * Returns all sessions occurring within the rolling 7-day window
 * (today and the 6 calendar days immediately before today).
 */
export function getRollingSevenDaySessions(
  sessions: StudySession[],
  todayISO = getTodayLocalISO()
): StudySession[] {
  return sessions.filter((s) => isDateInRollingSevenDays(s.date, todayISO));
}

/**
 * Computes all rolling 7-day dashboard statistics strictly from actual stored records.
 * Guards against NaN, Infinity, and empty-set division by zero.
 */
export function calculateWeeklyMetrics(
  sessions: StudySession[],
  weeklyGoalHours: number,
  todayISO = getTodayLocalISO()
): WeeklyMetrics {
  const safeGoalHours =
    Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0 ? weeklyGoalHours : 10;
  const goalMinutes = safeGoalHours * 60;

  const rollingDates = getRollingSevenDayDates(todayISO);
  const windowStart = rollingDates[0];
  const windowEnd = rollingDates[rollingDates.length - 1];

  const weeklySessions = getRollingSevenDaySessions(sessions, todayISO);

  let totalMinutes = 0;
  const subjectMap = new Map<
    string,
    { totalMinutes: number; sessionCount: number; confidenceSum: number }
  >();
  const dayMap = new Map<string, { totalMinutes: number; sessionCount: number }>();

  for (const dateISO of rollingDates) {
    dayMap.set(dateISO, { totalMinutes: 0, sessionCount: 0 });
  }

  for (const session of weeklySessions) {
    const mins = Number.isFinite(session.minutes) && session.minutes > 0 ? session.minutes : 0;
    const conf =
      Number.isFinite(session.confidence) && session.confidence >= 1 && session.confidence <= 5
        ? session.confidence
        : 3;

    totalMinutes += mins;

    const existingSubj = subjectMap.get(session.subject) ?? {
      totalMinutes: 0,
      sessionCount: 0,
      confidenceSum: 0,
    };
    existingSubj.totalMinutes += mins;
    existingSubj.sessionCount += 1;
    existingSubj.confidenceSum += conf;
    subjectMap.set(session.subject, existingSubj);

    const existingDay = dayMap.get(session.date);
    if (existingDay) {
      existingDay.totalMinutes += mins;
      existingDay.sessionCount += 1;
    }
  }

  const totalHours = totalMinutes / 60;
  const remainingMinutes = Math.max(0, goalMinutes - totalMinutes);
  const remainingHours = remainingMinutes / 60;
  const surplusHours = Math.max(0, (totalMinutes - goalMinutes) / 60);
  const rawProgressPercent = goalMinutes > 0 ? (totalMinutes / goalMinutes) * 100 : 0;
  const cappedProgressPercent = Math.min(100, Math.max(0, rawProgressPercent));

  const subjectStats: SubjectStat[] = Array.from(subjectMap.entries())
    .map(([subject, agg]) => ({
      subject,
      totalMinutes: agg.totalMinutes,
      totalHours: agg.totalMinutes / 60,
      sessionCount: agg.sessionCount,
      avgConfidence: agg.sessionCount > 0 ? agg.confidenceSum / agg.sessionCount : 0,
      sharePercent: totalMinutes > 0 ? (agg.totalMinutes / totalMinutes) * 100 : 0,
    }))
    .sort((a, b) => {
      if (b.totalMinutes !== a.totalMinutes) return b.totalMinutes - a.totalMinutes;
      return a.subject.localeCompare(b.subject);
    });

  // Weakest subject: lowest average recorded confidence in the rolling 7 days.
  // Never fabricated if there are no sessions in the window.
  let weakestSubject: SubjectStat | null = null;
  let strongestSubject: SubjectStat | null = null;

  if (subjectStats.length > 0) {
    const byConfidenceAsc = [...subjectStats].sort((a, b) => {
      if (Math.abs(a.avgConfidence - b.avgConfidence) > 0.001) {
        return a.avgConfidence - b.avgConfidence;
      }
      if (a.totalMinutes !== b.totalMinutes) {
        return a.totalMinutes - b.totalMinutes;
      }
      return a.subject.localeCompare(b.subject);
    });
    weakestSubject = byConfidenceAsc[0];
    strongestSubject = byConfidenceAsc[byConfidenceAsc.length - 1];
  }

  const dailySeries: DailyStudyPoint[] = rollingDates.map((dateISO) => {
    const entry = dayMap.get(dateISO) ?? { totalMinutes: 0, sessionCount: 0 };
    return {
      date: dateISO,
      dayShort: getShortWeekday(dateISO),
      dateShort: formatShortDateLabel(dateISO),
      totalMinutes: entry.totalMinutes,
      totalHours: Math.round((entry.totalMinutes / 60) * 100) / 100,
      sessionCount: entry.sessionCount,
    };
  });

  const activeDaysCount = dailySeries.filter((d) => d.totalMinutes > 0).length;
  const avgSessionMinutes =
    weeklySessions.length > 0 ? Math.round(totalMinutes / weeklySessions.length) : 0;

  return {
    windowStart,
    windowEnd,
    totalMinutes,
    totalHours,
    goalHours: safeGoalHours,
    goalMinutes,
    remainingMinutes,
    remainingHours,
    surplusHours,
    rawProgressPercent,
    cappedProgressPercent,
    sessionCount: weeklySessions.length,
    allTimeSessionCount: sessions.length,
    subjectStats,
    weakestSubject,
    strongestSubject,
    dailySeries,
    activeDaysCount,
    avgSessionMinutes,
  };
}

/**
 * Returns all unique subjects appearing in CORE_SUBJECTS plus any custom subjects
 * stored in sessions, ordered cleanly for dropdowns and filters.
 */
export function getAllAvailableSubjects(sessions: StudySession[]): string[] {
  const presetWithoutOther = CORE_SUBJECTS.filter((s) => s !== 'Other');
  const customSet = new Set<string>();
  let hasLiteralOther = false;

  for (const session of sessions) {
    if (session.subject === 'Other') {
      hasLiteralOther = true;
    } else if (!presetWithoutOther.includes(session.subject as (typeof presetWithoutOther)[number])) {
      customSet.add(session.subject);
    }
  }

  const customSorted = Array.from(customSet).sort((a, b) => a.localeCompare(b));
  return [
    ...presetWithoutOther,
    ...customSorted,
    ...(hasLiteralOther ? ['Other'] : []),
  ];
}

/**
 * Applies all Study History filters simultaneously (subject, inclusive start/end dates, text search).
 * Does not mutate the original sessions array or affect overall dashboard statistics.
 */
export function filterHistorySessions(
  sessions: StudySession[],
  filters: HistoryFilters
): StudySession[] {
  const sorted = sortSessionsNewestFirst(sessions);
  const query = filters.search.trim().toLowerCase();
  const hasStart = isValidLocalDateString(filters.startDate);
  const hasEnd = isValidLocalDateString(filters.endDate);

  return sorted.filter((session) => {
    if (filters.subject && filters.subject !== 'ALL' && session.subject !== filters.subject) {
      return false;
    }

    if (hasStart && getDaysBetweenLocalDates(filters.startDate, session.date) < 0) {
      return false;
    }

    if (hasEnd && getDaysBetweenLocalDates(session.date, filters.endDate) < 0) {
      return false;
    }

    if (query) {
      const readableDate = formatReadableDate(session.date).toLowerCase();
      const haystack = `${session.subject.toLowerCase()} ${session.date} ${readableDate} ${session.minutes}m confidence ${session.confidence} ${session.isDemo ? 'demo data' : ''}`;
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Computes the last recorded study date for each subject across all saved history.
 */
export function getSubjectLastStudiedMap(sessions: StudySession[]): Map<string, string> {
  const lastMap = new Map<string, string>();
  for (const session of sessions) {
    const prev = lastMap.get(session.subject);
    if (!prev || session.date.localeCompare(prev) > 0) {
      lastMap.set(session.subject, session.date);
    }
  }
  return lastMap;
}

/**
 * Dynamically computes study streaks across the complete available study history
 * using strict local calendar dates. Future dates are excluded, and multiple sessions
 * on the same local calendar date count as one active study day.
 */
export function calculateStudyStreaks(
  sessions: StudySession[],
  todayISO = getTodayLocalISO()
): StudyStreakSummary {
  const dayTotals = new Map<string, { totalMinutes: number; sessionCount: number }>();

  for (const session of sessions) {
    if (!isValidLocalDateString(session.date)) continue;
    if (isFutureLocalDate(session.date, todayISO)) continue;
    if (!Number.isFinite(session.minutes) || session.minutes <= 0) continue;

    const existing = dayTotals.get(session.date) ?? { totalMinutes: 0, sessionCount: 0 };
    existing.totalMinutes += session.minutes;
    existing.sessionCount += 1;
    dayTotals.set(session.date, existing);
  }

  const sortedActiveDates = Array.from(dayTotals.keys()).sort((a, b) => a.localeCompare(b));
  const hasAnyHistory = sortedActiveDates.length > 0;
  const lastActiveDate = hasAnyHistory ? sortedActiveDates[sortedActiveDates.length - 1] : null;
  const studiedToday = dayTotals.has(todayISO);

  // Current streak: consecutive calendar days ending today with >= 1 valid session.
  let currentStreak = 0;
  if (studiedToday) {
    let offset = 0;
    while (dayTotals.has(addDaysLocalISO(todayISO, -offset))) {
      currentStreak += 1;
      offset += 1;
    }
  }

  // Longest streak: highest consecutive run across complete non-future study history.
  let longestStreak = 0;
  let runningStreak = 0;
  for (let i = 0; i < sortedActiveDates.length; i += 1) {
    if (i === 0) {
      runningStreak = 1;
    } else {
      const gap = getDaysBetweenLocalDates(sortedActiveDates[i - 1], sortedActiveDates[i]);
      runningStreak = gap === 1 ? runningStreak + 1 : 1;
    }
    if (runningStreak > longestStreak) {
      longestStreak = runningStreak;
    }
  }

  const rollingDates = getRollingSevenDayDates(todayISO);
  const lastSevenDays: StudyStreakDay[] = rollingDates.map((dateISO) => {
    const entry = dayTotals.get(dateISO);
    const totalMinutes = entry?.totalMinutes ?? 0;
    const sessionCount = entry?.sessionCount ?? 0;
    return {
      date: dateISO,
      dayShort: getShortWeekday(dateISO),
      dateShort: formatShortDateLabel(dateISO),
      isToday: dateISO === todayISO,
      active: sessionCount > 0,
      totalMinutes,
      sessionCount,
    };
  });

  const activeDaysLast7 = lastSevenDays.filter((d) => d.active).length;

  return {
    currentStreak,
    longestStreak,
    activeDaysLast7,
    hasAnyHistory,
    studiedToday,
    lastActiveDate,
    lastSevenDays,
  };
}
