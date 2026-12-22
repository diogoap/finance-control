import { intlLocale } from '../i18n';

// Calendar-day fields (expense/income `dueDate`, transfer `date`, loan
// `transactionDate`/`dueDate`) have no time zone: "1 December" is the same day
// wherever the user is. The API stores them as midnight UTC, so always convert
// through these helpers instead of reading them in the browser's time zone.
// Otherwise a record saved in one time zone shows up on a different day, or in
// a different month, in another one.

/** Date-picker value (any time on the chosen local day) → API value `YYYY-MM-DDT00:00:00.000Z`. */
export function toApiDate(day: Date): string {
  return new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate())).toISOString();
}

/** API value → local Date at midnight of the same calendar day (for date pickers and comparisons). */
export function fromApiDate(value: string | Date): Date {
  const d = typeof value === 'string' ? new Date(value) : value;
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Query string for the days `begin`..`end` (both included): from midnight UTC on
 * `begin` up to, but not including, midnight UTC on the day after `end`.
 */
export function buildDateRangeQuery(begin: Date, end: Date): string {
  const dayAfterEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
  return `dateBegin=${toApiDate(begin)}&dateEnd=${toApiDate(dayAfterEnd)}`;
}

export interface DateRange {
  begin: Date;
  end: Date;
}

export function getActualMonth(): DateRange {
  const date = new Date();
  const y = date.getFullYear();
  const m = date.getMonth();
  return { begin: new Date(y, m, 1), end: new Date(y, m + 1, 0) };
}

export function getPreviousMonth(actualDate: Date | null | undefined): DateRange {
  const base = actualDate && !isNaN(actualDate.getTime()) ? actualDate : new Date();
  const y = base.getFullYear();
  const m = base.getMonth();
  return { begin: new Date(y, m - 1, 1), end: new Date(y, m, 0) };
}

export function getNextMonth(actualDate: Date | null | undefined): DateRange {
  const base = actualDate && !isNaN(actualDate.getTime()) ? actualDate : new Date();
  const y = base.getFullYear();
  const m = base.getMonth();
  return { begin: new Date(y, m + 1, 1), end: new Date(y, m + 2, 0) };
}

export function getBeginOfYear(actualDate: Date | null | undefined): DateRange {
  const base = actualDate && !isNaN(actualDate.getTime()) ? actualDate : new Date();
  let y = base.getFullYear();
  const m = base.getMonth();
  if (m === 0) y--;
  return { begin: new Date(y, 0, 1), end: new Date(y, 1, 0) };
}

export function getEndOfYear(actualDate: Date | null | undefined): DateRange {
  const base = actualDate && !isNaN(actualDate.getTime()) ? actualDate : new Date();
  let y = base.getFullYear();
  const m = base.getMonth();
  if (m === 11) y++;
  return { begin: new Date(y, 11, 1), end: new Date(y, 12, 0) };
}

/**
 * Due date `offset` months after `firstMonth` on the given day, or on the last day of shorter months.
 * Same rule as the server's generator (api/services/generatorService.js).
 */
export function monthlyDueDate(firstMonth: Date, offset: number, day: number): Date {
  const y = firstMonth.getFullYear();
  const m = firstMonth.getMonth() + offset;
  return new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
}

/** Monthly entries start the month after `from` and fill the rest of that year (all 12 months from January). */
export function defaultMonthlySchedule(from: Date): { firstMonth: Date; count: number } {
  const firstMonth = new Date(from.getFullYear(), from.getMonth() + 1, 1);
  return { firstMonth, count: 12 - firstMonth.getMonth() };
}

export function isLatePayment(isOpen: boolean, dueDate: string | Date): boolean {
  if (!isOpen) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return fromApiDate(dueDate).getTime() < today.getTime();
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function getDateFormatter(): Intl.DateTimeFormat {
  const locale = intlLocale();
  let f = dateFormatters.get(locale);
  if (f) return f;
  f = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
  dateFormatters.set(locale, f);
  return f;
}

/** Formats an API calendar-day value (see `fromApiDate`) using the user's format locale. */
export function formatShortDate(value: string | Date | null | undefined): string {
  if (!value) return '';
  const d = fromApiDate(value);
  if (isNaN(d.getTime())) return '';
  return getDateFormatter().format(d);
}

/** "Dec 2026" (`short`) or "December 2026" (`long`) for a local date, in the user's format locale. */
export function formatMonthYear(date: Date, style: 'short' | 'long' = 'long'): string {
  return new Intl.DateTimeFormat(intlLocale(), { month: style, year: 'numeric' }).format(date);
}

/** "Jan – Dec 2027", or just "Jan 2027" when both are in the same month, in the user's format locale. */
export function formatMonthRange(from: Date, to: Date): string {
  return new Intl.DateTimeFormat(intlLocale(), { month: 'short', year: 'numeric' }).formatRange(from, to);
}

const numberFormatters = new Map<string, Intl.NumberFormat>();

function getNumberFormatter(): Intl.NumberFormat {
  const locale = intlLocale();
  let f = numberFormatters.get(locale);
  if (f) return f;
  f = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  numberFormatters.set(locale, f);
  return f;
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null || isNaN(value)) return '';
  return getNumberFormatter().format(value);
}

const currencyFormatters = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(code: string): Intl.NumberFormat | null {
  const locale = intlLocale();
  const key = `${locale}|${code}`;
  let f = currencyFormatters.get(key);
  if (f) return f;
  try {
    f = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(key, f);
    return f;
  } catch {
    return null;
  }
}

export function formatCurrency(
  value: number | null | undefined,
  code: string | null | undefined,
): string {
  if (value == null || isNaN(value)) return '';
  if (!code) return formatNumber(value);
  if (code.includes(' - ')) return `${code} ${formatNumber(value)}`;
  const f = getCurrencyFormatter(code);
  return f ? f.format(value) : `${code} ${formatNumber(value)}`;
}
