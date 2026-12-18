/**
 * Local-date-safe utilities.
 * All date strings use YYYY-MM-DD in the user's local calendar to prevent
 * UTC offset bugs across timezones, month boundaries, year boundaries, and DST.
 */

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_LONG = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayLocalISO(): string {
  return toLocalISODate(new Date());
}

/**
 * Strictly parses a YYYY-MM-DD string and rejects impossible calendar dates
 * (e.g., 2026-02-30 or 2026-04-31).
 */
export function parseLocalDateStrict(isoDate: string): Date | null {
  if (typeof isoDate !== 'string') return null;
  const trimmed = isoDate.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 2000 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
}

export function isValidLocalDateString(isoDate: string): boolean {
  return parseLocalDateStrict(isoDate) !== null;
}

/**
 * Exact integer calendar-day difference (end - start), immune to DST.
 */
export function getDaysBetweenLocalDates(startISO: string, endISO: string): number {
  const start = parseLocalDateStrict(startISO);
  const end = parseLocalDateStrict(endISO);
  if (!start || !end) return 0;

  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((utcEnd - utcStart) / 86400000);
}

export function isFutureLocalDate(isoDate: string, todayISO = getTodayLocalISO()): boolean {
  const parsed = parseLocalDateStrict(isoDate);
  if (!parsed) return false;
  return getDaysBetweenLocalDates(todayISO, isoDate) > 0;
}

export function addDaysLocalISO(isoDate: string, deltaDays: number): string {
  const parsed = parseLocalDateStrict(isoDate);
  if (!parsed) return getTodayLocalISO();
  const next = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + deltaDays);
  return toLocalISODate(next);
}

/**
 * Returns the exact 7 calendar dates in the rolling 7-day window:
 * [today - 6 days, ..., today] (oldest to newest).
 */
export function getRollingSevenDayDates(todayISO = getTodayLocalISO()): string[] {
  const dates: string[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    dates.push(addDaysLocalISO(todayISO, offset));
  }
  return dates;
}

export function isDateInRollingSevenDays(
  isoDate: string,
  todayISO = getTodayLocalISO()
): boolean {
  if (!isValidLocalDateString(isoDate)) return false;
  const diffFromStart = getDaysBetweenLocalDates(addDaysLocalISO(todayISO, -6), isoDate);
  const diffToEnd = getDaysBetweenLocalDates(isoDate, todayISO);
  return diffFromStart >= 0 && diffToEnd >= 0;
}

export function formatReadableDate(isoDate: string): string {
  const d = parseLocalDateStrict(isoDate);
  if (!d) return isoDate;
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatShortDateLabel(isoDate: string): string {
  const d = parseLocalDateStrict(isoDate);
  if (!d) return isoDate;
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function formatEditorialToday(todayISO = getTodayLocalISO()): string {
  const d = parseLocalDateStrict(todayISO);
  if (!d) return todayISO;
  return `${WEEKDAY_LONG[d.getDay()]}, ${MONTH_LONG[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function getShortWeekday(isoDate: string): string {
  const d = parseLocalDateStrict(isoDate);
  if (!d) return '';
  return WEEKDAY_SHORT[d.getDay()];
}

export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0m';
  const rounded = Math.round(minutes);
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatHours(hours: number, decimals = 1): string {
  if (!Number.isFinite(hours) || hours < 0) return '0.0';
  return hours.toFixed(decimals);
}
