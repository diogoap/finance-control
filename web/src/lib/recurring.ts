import { fromApiDate, toApiDate } from './dateUtils';
import type {
  MonthRange,
  RecurringEntry,
  RecurringFields,
  RecurringKind,
} from '../composables/useRecurring';
import type { LineValues } from './splitLines';

// Rules shared by the recurring dialogs. The API (api/services/recurringService.js)
// applies the same ones, so what the dialogs preview is what gets saved.

export type RangePreset = 'restOfYear' | 'nextYear' | 'custom';

/** Same limit as the API. */
export const MAX_MONTHS = 120;

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function monthKey(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

/** First and last month of a preset: this month to December, or all of next year. */
export function presetMonths(preset: Exclude<RangePreset, 'custom'>, today = new Date()): { from: Date; to: Date } {
  const y = today.getFullYear();
  if (preset === 'restOfYear') return { from: new Date(y, today.getMonth(), 1), to: new Date(y, 11, 1) };
  return { from: new Date(y + 1, 0, 1), to: new Date(y + 1, 11, 1) };
}

/** Next year once entries already reach December or December has come, otherwise the rest of this one. */
export function defaultPreset(lastDueDate: string | null | undefined, today = new Date()): RangePreset {
  if (lastDueDate && monthKey(fromApiDate(lastDueDate)) >= today.getFullYear() * 12 + 11) return 'nextYear';
  return today.getMonth() === 11 ? 'nextYear' : 'restOfYear';
}

/** The first day of each month from `from` to `to`, both included. */
export function monthsBetween(from: Date, to: Date): Date[] {
  const months: Date[] = [];
  for (let key = monthKey(from); key <= monthKey(to) && months.length <= MAX_MONTHS; key++) {
    months.push(new Date(Math.floor(key / 12), key % 12, 1));
  }
  return months;
}

/** The months from `from` to `to` that don't have an entry yet. */
export function newMonths(from: Date, to: Date, existing?: Set<number>): Date[] {
  return monthsBetween(from, to).filter((m) => !existing?.has(monthKey(m)));
}

export function rangeError(from: Date | null, to: Date | null): 'order' | 'tooLong' | 'missing' | null {
  if (!from || !to) return 'missing';
  if (monthKey(to) < monthKey(from)) return 'order';
  if (monthKey(to) - monthKey(from) + 1 > MAX_MONTHS) return 'tooLong';
  return null;
}

export function toMonthRange(from: Date, to: Date): MonthRange {
  return { from: toApiDate(startOfMonth(from)), to: toApiDate(startOfMonth(to)) };
}

/** Months (see `monthKey`) that already have one of these entries. */
export function entryMonths(entries: Pick<RecurringEntry, 'dueDate'>[]): Set<number> {
  return new Set(entries.map((e) => monthKey(fromApiDate(e.dueDate))));
}

export const SYNCED_FIELDS = [
  'description',
  'amount',
  'day',
  'account_id',
  'category_id',
  'currency_id',
  'scheduledPayment',
  'notes',
  'detail',
] as const;

export type SyncedField = (typeof SYNCED_FIELDS)[number];

/** What a split entry gets from its lines. */
const MONEY_FIELDS: SyncedField[] = ['amount', 'account_id', 'category_id', 'currency_id', 'detail'];

/** The same lines in any order give the same key. */
export function linesKey(lines: LineValues[] | undefined): string {
  return JSON.stringify(
    (lines ?? [])
      .map((l) => JSON.stringify([l.description, l.amount, l.account_id ?? '', l.category_id ?? '', l.currency_id ?? '']))
      .sort(),
  );
}

function comparable(source: Partial<RecurringFields>, field: SyncedField): string | number | boolean {
  if (field === 'notes') return source.notes ?? '';
  if (field === 'scheduledPayment') return !!source.scheduledPayment;
  if (field === 'detail') return linesKey(source.detail);
  return source[field] ?? '';
}

/** Fields that differ between two versions of a recurring item. */
export function changedFields(kind: RecurringKind, before: RecurringFields, after: RecurringFields): SyncedField[] {
  return SYNCED_FIELDS.filter(
    (field) => (field !== 'scheduledPayment' || kind === 'expense') && comparable(before, field) !== comparable(after, field),
  );
}

function entryValue(entry: RecurringEntry, field: SyncedField): string | number | boolean {
  if (field === 'day') return fromApiDate(entry.dueDate).getDate();
  if (field === 'notes') return entry.notes ?? '';
  if (field === 'scheduledPayment') return !!entry.scheduledPayment;
  if (field === 'detail') return linesKey(entry.detail);
  return entry[field] ?? '';
}

/** Shorter months use their last day, as in the generator. */
export function dayInMonth(day: number, year: number, month: number): number {
  return Math.min(day, new Date(year, month + 1, 0).getDate());
}

/** The entry's due date moved to `day`, in the same month. */
export function movedDueDate(entry: Pick<RecurringEntry, 'dueDate'>, day: number): string {
  const due = fromApiDate(entry.dueDate);
  return toApiDate(new Date(due.getFullYear(), due.getMonth(), dayInMonth(day, due.getFullYear(), due.getMonth())));
}

/**
 * Whether the entry differs from `template` in any of `fields`. When the lines
 * change, or only one of the two is split, the entry takes all of the money
 * fields (as the API does), so all of them are compared.
 */
export function differsFrom(entry: RecurringEntry, template: RecurringFields, fields: SyncedField[]): boolean {
  const reshape =
    fields.some((f) => MONEY_FIELDS.includes(f)) &&
    (fields.includes('detail') || hasDetail(entry) !== hasDetail(template));
  const checked = reshape ? [...new Set([...fields, ...MONEY_FIELDS])] : fields;
  return checked.some((field) => {
    if (field === 'day') {
      const due = fromApiDate(entry.dueDate);
      return due.getDate() !== dayInMonth(template.day, due.getFullYear(), due.getMonth());
    }
    return entryValue(entry, field) !== comparable(template, field);
  });
}

export function isDone(kind: RecurringKind, entry: Pick<RecurringEntry, 'status'>): boolean {
  return entry.status === (kind === 'expense' ? 'Pago' : 'Recebido');
}

export function hasDetail(entry: { detail?: unknown[] }): boolean {
  return (entry.detail?.length ?? 0) > 0;
}

/** Whether any line is already paid or received. */
export function hasDoneLine(kind: RecurringKind, entry: Pick<RecurringEntry, 'detail'>): boolean {
  return (entry.detail ?? []).some((line) => isDone(kind, line));
}

/** "Energy [3/12]" → "Energy", as the API matches descriptions. */
export function withoutInstallment(description: string): string {
  return description.replace(/\s*\[\d+\/\d+\]\s*$/, '').trim();
}
