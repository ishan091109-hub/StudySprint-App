import { CORE_SUBJECTS, StudyInsightItem, StudySession, WeeklyMetrics } from '../types/study';
import { getSubjectLastStudiedMap } from './calculations';
import {
  formatDuration,
  formatHours,
  formatReadableDate,
  formatShortDateLabel,
  getDaysBetweenLocalDates,
  getTodayLocalISO,
} from './dateUtils';
import { INACTIVITY_THRESHOLD_DAYS } from './alerts';

export interface InsightsReport {
  hasSufficientData: boolean;
  windowLabel: string;
  observations: StudyInsightItem[];
  inactiveSubjects: Array<{ subject: string; lastDate: string; daysSince: number }>;
  neverStudiedCore: string[];
  longestWindowStreak: number;
  busiestDay: { date: string; label: string; minutes: number } | null;
}

/**
 * Generates strictly data-grounded editorial research observations for the Study Insights page.
 * Never fabricates statistics; clearly reports when more study sessions are required.
 */
export function generateStudyInsights(
  sessions: StudySession[],
  metrics: WeeklyMetrics,
  todayISO = getTodayLocalISO()
): InsightsReport {
  const windowLabel = `${formatShortDateLabel(metrics.windowStart)} – ${formatShortDateLabel(metrics.windowEnd)}`;

  // Compute consecutive active days streak within the 7-day rolling window
  let longestWindowStreak = 0;
  let currentStreak = 0;
  let busiestDay: { date: string; label: string; minutes: number } | null = null;

  for (const day of metrics.dailySeries) {
    if (day.totalMinutes > 0) {
      currentStreak += 1;
      if (currentStreak > longestWindowStreak) longestWindowStreak = currentStreak;
      if (!busiestDay || day.totalMinutes > busiestDay.minutes) {
        busiestDay = {
          date: day.date,
          label: `${day.dayShort}, ${day.dateShort}`,
          minutes: day.totalMinutes,
        };
      }
    } else {
      currentStreak = 0;
    }
  }

  // Compute neglected (inactive >= 3 days) and never-studied subjects
  const lastStudiedMap = getSubjectLastStudiedMap(sessions);
  const inactiveSubjects: Array<{ subject: string; lastDate: string; daysSince: number }> = [];
  for (const [subject, lastDate] of lastStudiedMap.entries()) {
    const daysSince = getDaysBetweenLocalDates(lastDate, todayISO);
    if (daysSince >= INACTIVITY_THRESHOLD_DAYS) {
      inactiveSubjects.push({ subject, lastDate, daysSince });
    }
  }
  inactiveSubjects.sort((a, b) => b.daysSince - a.daysSince);

  const coreTracked = CORE_SUBJECTS.filter((s) => s !== 'Other');
  const neverStudiedCore = coreTracked.filter((subj) => !lastStudiedMap.has(subj));

  const hasSufficientData = metrics.sessionCount >= 2;
  const observations: StudyInsightItem[] = [];

  if (!hasSufficientData) {
    return {
      hasSufficientData: false,
      windowLabel,
      observations: [],
      inactiveSubjects,
      neverStudiedCore,
      longestWindowStreak,
      busiestDay,
    };
  }

  // 01. Subject Distribution Analysis
  const topSubject = metrics.subjectStats[0];
  const leastSubject = metrics.subjectStats[metrics.subjectStats.length - 1];

  if (metrics.subjectStats.length === 1) {
    observations.push({
      number: '01',
      category: 'Subject Distribution',
      headline: `All ${formatHours(metrics.totalHours, 1)} hours this week concentrated in ${topSubject.subject}.`,
      analysis: `${topSubject.subject} accounts for 100% of your study time across ${topSubject.sessionCount} sessions in the rolling seven-day window. While deep focus builds momentum, interleaving a second subject protects long-term retention across your broader curriculum.`,
      evidence: `${topSubject.subject}: ${formatDuration(topSubject.totalMinutes)} (${topSubject.sessionCount} sessions)`,
      recommendation: 'Introduce a 30–45 minute block in a second subject within the next two days.',
    });
  } else {
    const concentrated = topSubject.sharePercent >= 45;
    observations.push({
      number: '01',
      category: 'Subject Distribution',
      headline: concentrated
        ? `${topSubject.subject} received ${Math.round(topSubject.sharePercent)}% of your study time, while ${leastSubject.subject} received comparatively little attention.`
        : `Balanced time allocation led by ${topSubject.subject} (${Math.round(topSubject.sharePercent)}%) across ${metrics.subjectStats.length} active subjects.`,
      analysis: `Across ${windowLabel}, you dedicated ${formatDuration(topSubject.totalMinutes)} to ${topSubject.subject} compared with ${formatDuration(leastSubject.totalMinutes)} (${Math.round(leastSubject.sharePercent)}%) for ${leastSubject.subject}. ${
        concentrated
          ? 'This skew is productive ahead of a single-subject exam, but risks quiet decay in lower-volume subjects.'
          : 'No single subject dominates more than half of your weekly study budget, supporting steady multi-subject progress.'
      }`,
      evidence: `Top: ${topSubject.subject} (${formatDuration(topSubject.totalMinutes)}) · Lowest active: ${leastSubject.subject} (${formatDuration(leastSubject.totalMinutes)})`,
      recommendation: concentrated
        ? `Shift one upcoming 45-minute block toward ${leastSubject.subject} to rebalance weekly coverage.`
        : 'Maintain this multi-subject cadence while weighting extra time toward lower-confidence areas.',
    });
  }

  // 02. Neglected Subject Identification
  if (inactiveSubjects.length > 0) {
    const mostNeglected = inactiveSubjects[0];
    const othersCount = inactiveSubjects.length - 1;
    observations.push({
      number: '02',
      category: 'Neglected Subject Identification',
      headline: `${mostNeglected.subject} has been untouched for ${mostNeglected.daysSince} days${othersCount > 0 ? `, alongside ${othersCount} other inactive ${othersCount === 1 ? 'subject' : 'subjects'}` : ''}.`,
      analysis: `Your last recorded ${mostNeglected.subject} session was on ${formatReadableDate(mostNeglected.lastDate)}. Research on spaced retrieval indicates recall friction rises sharply after 72 hours without review.${
        neverStudiedCore.length > 0
          ? ` Additionally, ${neverStudiedCore.join(', ')} ${neverStudiedCore.length === 1 ? 'has' : 'have'} no recorded sessions yet.`
          : ''
      }`,
      evidence: inactiveSubjects
        .map((s) => `${s.subject}: ${s.daysSince}d ago (${formatShortDateLabel(s.lastDate)})`)
        .join(' · '),
      recommendation: `Open your next session with a 25-minute retrieval review in ${mostNeglected.subject} before starting new material.`,
    });
  } else {
    observations.push({
      number: '02',
      category: 'Neglected Subject Identification',
      headline: 'Every previously studied subject has been revisited within the past 3 days.',
      analysis: `None of your recorded subjects have crossed the 3-day inactivity threshold as of ${formatReadableDate(todayISO)}.${
        neverStudiedCore.length > 0
          ? ` Note that ${neverStudiedCore.join(', ')} ${neverStudiedCore.length === 1 ? 'remains' : 'remain'} unstarted in your log.`
          : ' All five core curriculum subjects have recent activity.'
      }`,
      evidence: `${lastStudiedMap.size} tracked ${lastStudiedMap.size === 1 ? 'subject' : 'subjects'} · 0 inactive`,
      recommendation: 'Keep rotating subjects every 48–72 hours to sustain retrieval strength.',
    });
  }

  // 03. Confidence Analysis
  const weakest = metrics.weakestSubject;
  const strongest = metrics.strongestSubject;
  if (weakest && strongest) {
    const spread = strongest.avgConfidence - weakest.avgConfidence;
    observations.push({
      number: '03',
      category: 'Confidence Analysis',
      headline:
        metrics.subjectStats.length > 1 && spread >= 0.5
          ? `Your recorded confidence in ${weakest.subject} (${weakest.avgConfidence.toFixed(1)}/5) trails ${strongest.subject} (${strongest.avgConfidence.toFixed(1)}/5).`
          : `Confidence across active subjects sits near ${weakest.avgConfidence.toFixed(1)}/5 this week.`,
      analysis:
        weakest.avgConfidence <= 2.8
          ? `${weakest.subject} averages ${weakest.avgConfidence.toFixed(1)} out of 5 across ${weakest.sessionCount} ${weakest.sessionCount === 1 ? 'session' : 'sessions'} (${formatDuration(weakest.totalMinutes)}). Low confidence paired with ongoing study usually signals conceptual gaps that benefit from worked examples and self-testing rather than passive re-reading.`
          : `Even your lowest-rated subject (${weakest.subject} at ${weakest.avgConfidence.toFixed(1)}/5) reflects solid footing. Continue testing under timed conditions to convert familiarity into durable mastery.`,
      evidence: `Lowest: ${weakest.subject} (${weakest.avgConfidence.toFixed(1)}/5) · Highest: ${strongest.subject} (${strongest.avgConfidence.toFixed(1)}/5)`,
      recommendation: `Dedicate your highest-energy focus slot to ${weakest.subject} problem sets until confidence climbs above 3.5/5.`,
    });
  }

  // 04. Weekly Consistency
  const consistencyLabel =
    metrics.activeDaysCount >= 6
      ? 'High daily regularity'
      : metrics.activeDaysCount >= 4
        ? 'Steady multi-day rhythm'
        : 'Clustered study cadence';

  observations.push({
    number: '04',
    category: 'Weekly Consistency',
    headline: `${consistencyLabel}: active on ${metrics.activeDaysCount} of the last 7 days.`,
    analysis: `You completed ${metrics.sessionCount} sessions averaging ${formatDuration(metrics.avgSessionMinutes)} each, with a peak consecutive run of ${longestWindowStreak} ${longestWindowStreak === 1 ? 'day' : 'days'}.${
      busiestDay
        ? ` Your heaviest study day was ${busiestDay.label} at ${formatDuration(busiestDay.minutes)}.`
        : ''
    } Distributed sessions across 5+ days generally outperform marathon cramming for exam recall.`,
    evidence: `${metrics.activeDaysCount}/7 active days · Avg session ${formatDuration(metrics.avgSessionMinutes)} · Peak streak ${longestWindowStreak}d`,
    recommendation:
      metrics.activeDaysCount < 5
        ? 'Aim for a lighter 30-minute floor on off-days to lift consistency to at least 5 active days per week.'
        : 'Your daily frequency is well calibrated—keep session lengths sustainable.',
  });

  // 05. Study-Time Recommendations
  const targetRemaining = metrics.remainingMinutes;
  if (targetRemaining > 0) {
    const suggestedBlocks = Math.max(1, Math.ceil(targetRemaining / 45));
    const prioritySubject =
      inactiveSubjects[0]?.subject ?? weakest?.subject ?? topSubject.subject;
    const secondarySubject =
      weakest && weakest.subject !== prioritySubject
        ? weakest.subject
        : leastSubject.subject;

    observations.push({
      number: '05',
      category: 'Study-Time Recommendations',
      headline: `Plan ${suggestedBlocks} focused ${suggestedBlocks === 1 ? 'block' : 'blocks'} (~45 min each) to close the remaining ${formatDuration(targetRemaining)}.`,
      analysis: `You have completed ${formatHours(metrics.totalHours, 1)}h of your ${formatHours(metrics.goalHours, 1)}h weekly target (${Math.round(metrics.rawProgressPercent)}%). Splitting the remaining ${formatHours(metrics.remainingHours, 1)} hours into structured 45-minute sessions keeps cognitive fatigue low while reliably reaching 100%.`,
      evidence: `Remaining: ${formatDuration(targetRemaining)} · Priority focus: ${prioritySubject}${secondarySubject !== prioritySubject ? ` & ${secondarySubject}` : ''}`,
      recommendation: `Assign the next block to ${prioritySubject}${
        secondarySubject !== prioritySubject ? `, followed by targeted revision in ${secondarySubject}` : ''
      }.`,
    });
  } else {
    observations.push({
      number: '05',
      category: 'Study-Time Recommendations',
      headline: `Weekly target met (${Math.round(metrics.rawProgressPercent)}%)—shift extra time to low-stress consolidation.`,
      analysis: `With ${formatHours(metrics.totalHours, 1)} hours logged against a ${formatHours(metrics.goalHours, 1)}-hour target, your volume goal is satisfied. Use any remaining sessions this week for light synthesis notes or raising confidence in ${weakest ? weakest.subject : topSubject.subject}.`,
      evidence: `Logged: ${formatHours(metrics.totalHours, 1)}h · Target: ${formatHours(metrics.goalHours, 1)}h · Surplus: +${formatHours(metrics.surplusHours, 1)}h`,
      recommendation:
        metrics.surplusHours >= 2
          ? 'Consider raising your weekly goal slightly in Settings if this pace feels comfortable.'
          : 'Maintain your current target and focus on quality of recall over extra hours.',
    });
  }

  return {
    hasSufficientData: true,
    windowLabel,
    observations,
    inactiveSubjects,
    neverStudiedCore,
    longestWindowStreak,
    busiestDay,
  };
}
