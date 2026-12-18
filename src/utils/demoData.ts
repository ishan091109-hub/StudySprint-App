import { StudySession } from '../types/study';
import { addDaysLocalISO, getTodayLocalISO } from './dateUtils';

export const DEFAULT_DEMO_GOAL_HOURS = 14;

/**
 * Generates fictional, relative-dated demonstration study records for evaluation.
 * Dates are anchored to the user's current local date so the 7-day rolling window,
 * subject charts, weakest-subject calculation, and 3+ day inactivity alerts always
 * showcase live, meaningful behavior.
 */
export function createDemoSessions(todayISO = getTodayLocalISO()): StudySession[] {
  const baseTimestamp = Date.now();

  const entries: Array<{
    id: string;
    daysAgo: number;
    subject: string;
    minutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    orderOffset: number;
  }> = [
    {
      id: 'demo-session-1',
      daysAgo: 0,
      subject: 'Mathematics',
      minutes: 95,
      confidence: 4,
      orderOffset: 9,
    },
    {
      id: 'demo-session-2',
      daysAgo: 0,
      subject: 'Physics',
      minutes: 60,
      confidence: 2,
      orderOffset: 8,
    },
    {
      id: 'demo-session-3',
      daysAgo: 1,
      subject: 'Mathematics',
      minutes: 80,
      confidence: 5,
      orderOffset: 7,
    },
    {
      id: 'demo-session-4',
      daysAgo: 1,
      subject: 'English',
      minutes: 55,
      confidence: 4,
      orderOffset: 6,
    },
    {
      id: 'demo-session-5',
      daysAgo: 2,
      subject: 'Physics',
      minutes: 75,
      confidence: 2,
      orderOffset: 5,
    },
    {
      id: 'demo-session-6',
      daysAgo: 3,
      subject: 'Physical Education',
      minutes: 45,
      confidence: 5,
      orderOffset: 4,
    },
    {
      id: 'demo-session-7',
      daysAgo: 4,
      subject: 'Chemistry',
      minutes: 50,
      confidence: 3,
      orderOffset: 3,
    },
    {
      id: 'demo-session-8',
      daysAgo: 5,
      subject: 'Mathematics',
      minutes: 70,
      confidence: 4,
      orderOffset: 2,
    },
    {
      id: 'demo-session-9',
      daysAgo: 6,
      subject: 'English',
      minutes: 40,
      confidence: 4,
      orderOffset: 1,
    },
    // One earlier historical record outside the 7-day rolling window to verify window accuracy
    {
      id: 'demo-session-10',
      daysAgo: 9,
      subject: 'Chemistry',
      minutes: 65,
      confidence: 3,
      orderOffset: 0,
    },
  ];

  return entries.map((item) => {
    const isoTimestamp = new Date(baseTimestamp - (10 - item.orderOffset) * 3600000).toISOString();
    return {
      id: item.id,
      date: addDaysLocalISO(todayISO, -item.daysAgo),
      subject: item.subject,
      minutes: item.minutes,
      confidence: item.confidence,
      createdAt: isoTimestamp,
      updatedAt: isoTimestamp,
      isDemo: true,
    };
  });
}
