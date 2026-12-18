import { CORE_SUBJECTS, SmartAlert, StudySession, WeeklyMetrics } from '../types/study';
import { getSubjectLastStudiedMap } from './calculations';
import {
  formatHours,
  formatReadableDate,
  formatShortDateLabel,
  getDaysBetweenLocalDates,
  getTodayLocalISO,
} from './dateUtils';

export const INACTIVITY_THRESHOLD_DAYS = 3;

/**
 * Generates dynamic, data-driven alerts from actual study sessions and weekly goal state.
 * Mandatory Alert 1: Subject inactivity (>= 3 calendar days since last recorded session, with exact dates).
 * Mandatory Alert 2: Weekly target reminder (remaining hours or achieved message for rolling 7-day window).
 * Never-studied subjects are handled separately and never treated as previously studied.
 */
export function generateSmartAlerts(
  sessions: StudySession[],
  metrics: WeeklyMetrics,
  todayISO = getTodayLocalISO()
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const windowLabel = `${formatShortDateLabel(metrics.windowStart)} – ${formatShortDateLabel(metrics.windowEnd)}`;

  // --- ALERT 2 (Mandatory): Weekly Target Reminder ---
  if (metrics.remainingMinutes > 0) {
    const remainingStr = formatHours(metrics.remainingHours, 1);
    const completedStr = formatHours(metrics.totalHours, 1);
    const goalStr = formatHours(metrics.goalHours, 1);
    const severity = metrics.rawProgressPercent < 40 ? 'urgent' : 'notice';

    alerts.push({
      id: 'weekly-goal-reminder',
      category: 'goal',
      severity,
      title: 'Weekly Target Pacing',
      message: `You're ${remainingStr} hours short of this week's ${goalStr}-hour target.`,
      meta: `${completedStr}h logged of ${goalStr}h · Rolling window ${windowLabel}`,
    });
  } else {
    const completedStr = formatHours(metrics.totalHours, 1);
    const goalStr = formatHours(metrics.goalHours, 1);
    const surplusStr =
      metrics.surplusHours >= 0.05 ? ` (+${formatHours(metrics.surplusHours, 1)}h ahead)` : '';

    alerts.push({
      id: 'weekly-goal-achieved',
      category: 'goal',
      severity: 'positive',
      title: 'Weekly Target Achieved',
      message: `You've met this week's ${goalStr}-hour target with ${completedStr} hours recorded${surplusStr}.`,
      meta: `Rolling window ${windowLabel} · ${metrics.sessionCount} ${metrics.sessionCount === 1 ? 'session' : 'sessions'}`,
    });
  }

  // --- ALERT 1 (Mandatory): Subject Inactivity (Explicitly uses real dates) ---
  const lastStudiedMap = getSubjectLastStudiedMap(sessions);
  const inactiveSubjects: Array<{ subject: string; lastDate: string; daysSince: number }> = [];

  for (const [subject, lastDate] of lastStudiedMap.entries()) {
    const daysSince = getDaysBetweenLocalDates(lastDate, todayISO);
    if (daysSince >= INACTIVITY_THRESHOLD_DAYS) {
      inactiveSubjects.push({ subject, lastDate, daysSince });
    }
  }

  inactiveSubjects.sort((a, b) => {
    if (b.daysSince !== a.daysSince) return b.daysSince - a.daysSince;
    return a.subject.localeCompare(b.subject);
  });

  for (const item of inactiveSubjects) {
    const dayWord = item.daysSince === 1 ? 'day' : 'days';
    alerts.push({
      id: `inactivity-${item.subject.toLowerCase().replace(/\s+/g, '-')}`,
      category: 'inactivity',
      severity: item.daysSince >= 5 ? 'urgent' : 'notice',
      title: `${item.subject} Inactivity`,
      message: `You haven't studied ${item.subject} for ${item.daysSince} ${dayWord}. Time to revise!`,
      meta: `Last recorded session: ${formatReadableDate(item.lastDate)}`,
      subject: item.subject,
    });
  }

  // --- Dynamic Confidence Alert (Only when a 7-day subject averages <= 2.5/5) ---
  if (metrics.weakestSubject && metrics.weakestSubject.avgConfidence <= 2.5) {
    alerts.push({
      id: `low-confidence-${metrics.weakestSubject.subject.toLowerCase().replace(/\s+/g, '-')}`,
      category: 'confidence',
      severity: 'notice',
      title: 'Low Confidence Signal',
      message: `${metrics.weakestSubject.subject} carries your lowest confidence this week (${metrics.weakestSubject.avgConfidence.toFixed(1)}/5). Schedule focused active recall.`,
      meta: `Based on ${metrics.weakestSubject.sessionCount} ${metrics.weakestSubject.sessionCount === 1 ? 'session' : 'sessions'} in ${windowLabel}`,
      subject: metrics.weakestSubject.subject,
    });
  }

  // --- Handle Core Subjects Never Studied Separately (Never pretending they were studied before) ---
  const coreTracked = CORE_SUBJECTS.filter((s) => s !== 'Other');
  const neverStudied = coreTracked.filter((subj) => !lastStudiedMap.has(subj));

  if (sessions.length > 0 && neverStudied.length > 0 && neverStudied.length < coreTracked.length) {
    const listText =
      neverStudied.length === 1
        ? neverStudied[0]
        : `${neverStudied.slice(0, -1).join(', ')} and ${neverStudied[neverStudied.length - 1]}`;
    alerts.push({
      id: 'unstarted-subjects',
      category: 'unstarted',
      severity: 'notice',
      title: 'Unstarted Core Subjects',
      message: `No sessions recorded yet for ${listText}. Add a baseline session whenever these are part of your current plan.`,
      meta: 'Tracked separately from inactive subjects',
    });
  }

  return alerts;
}

/**
 * Contextual editorial subtitle for the Overview header, derived dynamically from real metrics.
 */
export function getContextualMotivation(metrics: WeeklyMetrics): string {
  if (metrics.allTimeSessionCount === 0) {
    return 'Your study ledger is ready. Log your first focused session to establish a seven-day rhythm.';
  }
  if (metrics.sessionCount === 0) {
    return 'No sessions logged in the last seven days. A single 30-minute block today restarts your momentum.';
  }
  if (metrics.remainingMinutes === 0) {
    return `Target surpassed for the rolling week with ${formatHours(metrics.totalHours, 1)} hours invested across ${metrics.activeDaysCount} active days. Protect consistency without burning out.`;
  }
  if (metrics.rawProgressPercent >= 70) {
    return `Strong cadence: ${Math.round(metrics.rawProgressPercent)}% of your weekly goal is complete, with ${formatHours(metrics.remainingHours, 1)} hours remaining.`;
  }
  if (metrics.weakestSubject) {
    return `${formatHours(metrics.totalHours, 1)} hours logged this week. Prioritizing ${metrics.weakestSubject.subject} next will yield the highest confidence gain.`;
  }
  return `${formatHours(metrics.totalHours, 1)} hours logged across the rolling seven-day window. Steady daily sessions compound fastest.`;
}
