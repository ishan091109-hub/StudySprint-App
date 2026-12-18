import { ConfidenceRating, SessionInput, ValidationErrors } from '../types/study';
import { getTodayLocalISO, isFutureLocalDate, isValidLocalDateString } from './dateUtils';

export const MIN_MINUTES = 1;
export const MAX_MINUTES_PER_SESSION = 960; // 16 hours cap per single session
export const MIN_WEEKLY_GOAL_HOURS = 0.5;
export const MAX_WEEKLY_GOAL_HOURS = 112; // 16 hours/day * 7 days

export interface ValidatedSessionPayload {
  date: string;
  subject: string;
  minutes: number;
  confidence: ConfidenceRating;
}

export interface SessionValidationResult {
  valid: boolean;
  errors: ValidationErrors;
  data?: ValidatedSessionPayload;
}

export function validateSessionInput(
  input: SessionInput,
  todayISO = getTodayLocalISO()
): SessionValidationResult {
  const errors: ValidationErrors = {};

  // 1. Validate Date
  const dateTrimmed = typeof input.date === 'string' ? input.date.trim() : '';
  if (!dateTrimmed) {
    errors.date = 'Please select a study date.';
  } else if (!isValidLocalDateString(dateTrimmed)) {
    errors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
  } else if (isFutureLocalDate(dateTrimmed, todayISO)) {
    errors.date = 'Study date cannot be in the future.';
  }

  // 2. Validate Subject (supporting custom subject when "Other" is selected)
  const rawSubject = typeof input.subject === 'string' ? input.subject.trim() : '';
  let resolvedSubject = rawSubject;

  if (!rawSubject) {
    errors.subject = 'Please select a subject.';
  } else if (rawSubject === 'Other') {
    const custom = typeof input.customSubject === 'string' ? input.customSubject.trim() : '';
    if (custom.length > 0) {
      if (custom.length > 48) {
        errors.customSubject = 'Custom subject name must be 48 characters or fewer.';
      } else {
        resolvedSubject = custom;
      }
    } else {
      resolvedSubject = 'Other';
    }
  } else if (rawSubject.length > 48) {
    errors.subject = 'Subject name must be 48 characters or fewer.';
  }

  // 3. Validate Minutes
  const rawMinutesStr =
    typeof input.minutes === 'number' ? String(input.minutes) : String(input.minutes ?? '').trim();
  if (rawMinutesStr === '') {
    errors.minutes = 'Please enter the number of minutes studied.';
  } else {
    const parsedMinutes = Number(rawMinutesStr);
    if (!Number.isFinite(parsedMinutes) || Number.isNaN(parsedMinutes)) {
      errors.minutes = 'Minutes must be a valid number.';
    } else if (parsedMinutes <= 0) {
      errors.minutes = 'Study duration must be greater than zero minutes.';
    } else if (!Number.isInteger(parsedMinutes)) {
      errors.minutes = 'Please enter whole minutes (e.g., 45 or 90).';
    } else if (parsedMinutes > MAX_MINUTES_PER_SESSION) {
      errors.minutes = `Single sessions cannot exceed ${MAX_MINUTES_PER_SESSION} minutes (16 hours).`;
    }
  }

  // 4. Validate Confidence (1 to 5 integer)
  const conf = Number(input.confidence);
  if (!Number.isInteger(conf) || conf < 1 || conf > 5) {
    errors.confidence = 'Please choose a confidence rating between 1 and 5.';
  }

  const valid = Object.keys(errors).length === 0;
  if (!valid) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      date: dateTrimmed,
      subject: resolvedSubject,
      minutes: Math.round(Number(rawMinutesStr)),
      confidence: conf as ConfidenceRating,
    },
  };
}

export function validateWeeklyGoalHours(rawValue: string | number): {
  valid: boolean;
  error?: string;
  value?: number;
} {
  const str = typeof rawValue === 'number' ? String(rawValue) : String(rawValue ?? '').trim();
  if (!str) {
    return { valid: false, error: 'Please enter a weekly study goal in hours.' };
  }

  const parsed = Number(str);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) {
    return { valid: false, error: 'Weekly goal must be a valid number.' };
  }
  if (parsed <= 0) {
    return { valid: false, error: 'Weekly goal must be greater than zero hours.' };
  }
  if (parsed < MIN_WEEKLY_GOAL_HOURS) {
    return { valid: false, error: `Weekly goal must be at least ${MIN_WEEKLY_GOAL_HOURS} hours.` };
  }
  if (parsed > MAX_WEEKLY_GOAL_HOURS) {
    return { valid: false, error: `Weekly goal cannot exceed ${MAX_WEEKLY_GOAL_HOURS} hours.` };
  }

  return {
    valid: true,
    value: Math.round(parsed * 10) / 10,
  };
}
