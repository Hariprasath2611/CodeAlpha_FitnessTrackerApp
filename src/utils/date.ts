const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Validates that a string is a real calendar date in YYYY-MM-DD format.
 */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (match === null) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates that a string is a parseable ISO-8601 timestamp.
 */
export function isValidIsoTimestamp(value: string): boolean {
  if (value.trim().length === 0) {
    return false;
  }
  const timestamp = Date.parse(value);
  return !Number.isNaN(timestamp);
}

/**
 * Returns the current UTC timestamp in ISO-8601 format.
 */
export function getCurrentIsoTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Formats a Date object as YYYY-MM-DD using local calendar components.
 */
export function formatLocalIsoDate(date: Date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateToUtcMs(date: string): number {
  if (!isValidIsoDate(date)) {
    throw new Error(`Invalid ISO calendar date: "${date}".`);
  }
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/**
 * Shifts a valid YYYY-MM-DD date by the given integer number of calendar days.
 */
export function shiftIsoDate(date: string, deltaDays: number): string {
  if (!Number.isInteger(deltaDays)) {
    throw new Error(`deltaDays must be an integer. Received: ${String(deltaDays)}.`);
  }
  const shifted = new Date(parseIsoDateToUtcMs(date) + deltaDays * MS_PER_DAY);
  const year = String(shifted.getUTCFullYear()).padStart(4, '0');
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns the inclusive number of calendar days between startDate and endDate.
 */
export function countInclusiveDays(startDate: string, endDate: string): number {
  const startMs = parseIsoDateToUtcMs(startDate);
  const endMs = parseIsoDateToUtcMs(endDate);
  if (endMs < startMs) {
    throw new Error(`endDate (${endDate}) must not be earlier than startDate (${startDate}).`);
  }
  return Math.round((endMs - startMs) / MS_PER_DAY) + 1;
}

/**
 * Enumerates every calendar date (inclusive) from startDate to endDate in ascending order.
 */
export function enumerateIsoDates(startDate: string, endDate: string): string[] {
  const totalDays = countInclusiveDays(startDate, endDate);
  const dates: string[] = [];
  for (let offset = 0; offset < totalDays; offset += 1) {
    dates.push(shiftIsoDate(startDate, offset));
  }
  return dates;
}

/**
 * Short display label (MM-DD) for compact chart axes.
 */
export function formatShortDateLabel(isoDate: string): string {
  return isValidIsoDate(isoDate) ? isoDate.slice(5) : isoDate;
}
