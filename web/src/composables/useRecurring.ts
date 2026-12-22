import api from '../lib/api';
import type { Account, CategoryRef, Currency } from './useReferenceData';

export type RecurringKind = 'expense' | 'income';
export type RecurringType = 'Despesa' | 'Receita';

/** One line of a recurring item split across accounts or categories. */
export interface RecurringLine {
  description: string;
  amount: number;
  account_id: string;
  category_id: string;
  currency_id: string;
  _account?: Account | null;
  _category?: CategoryRef | null;
  _currency?: Currency | null;
}

/**
 * What the user edits on a recurring expense or income. With lines, account,
 * category and currency are set per line and the amount is their total.
 */
export interface RecurringFields {
  description: string;
  day: number;
  amount: number;
  scheduledPayment?: boolean;
  account_id?: string;
  category_id?: string;
  currency_id?: string;
  notes?: string;
  detail?: RecurringLine[];
}

export interface Recurring extends RecurringFields {
  _id: string;
  type: RecurringType;
  _account?: Account | null;
  _category?: CategoryRef | null;
  _currency?: Currency | null;
  /** Its category, or the categories of its lines. */
  _categoryNames?: string;
  /** Due date of the last entry it created, or null if none are left. */
  lastDueDate?: string | null;
}

export interface RecurringEntryLine {
  _id?: string;
  description: string;
  amount: number;
  account_id: string;
  category_id: string;
  currency_id: string;
  status: string;
}

/** An expense or income created by, or linked to, a recurring item. */
export interface RecurringEntry {
  _id: string;
  description: string;
  dueDate: string;
  amount: number;
  status: string;
  amountPaid?: number;
  amountReceived?: number;
  scheduledPayment?: boolean;
  account_id?: string | null;
  category_id?: string | null;
  currency_id?: string | null;
  notes?: string;
  recurring_id?: string | null;
  detail?: RecurringEntryLine[];
}

/** First and last month to create entries for (API dates on the 1st of each month). */
export interface MonthRange {
  from: string;
  to: string;
}

/** Entries created (or, in a preview, to create) for every recurring item of one kind. */
export interface AllEntriesResult {
  /** How many recurring items there are. */
  items: number;
  created: number;
  /** Months that already had an entry, added up over all the items. */
  skipped: number;
}

export function recurringType(kind: RecurringKind): RecurringType {
  return kind === 'expense' ? 'Despesa' : 'Receita';
}

export function useRecurring(kind: RecurringKind) {
  const type = recurringType(kind);

  async function list(): Promise<Recurring[]> {
    const { data } = await api.get<Recurring[]>(`/recurring?type=${type}`);
    return data;
  }

  async function getById(id: string): Promise<Recurring> {
    const { data } = await api.get<Recurring>(`/recurring/${id}`);
    return data;
  }

  async function create(
    fields: RecurringFields,
    options: { link?: string[]; range?: MonthRange } = {},
  ): Promise<{ _id: string; linked: number; created: number; skipped: number }> {
    const { data } = await api.post('/recurring', { ...fields, type, ...options });
    return data;
  }

  async function update(id: string, fields: RecurringFields, applyTo: string[]): Promise<{ updated: number }> {
    const { data } = await api.patch(`/recurring/${id}`, { ...fields, applyTo });
    return data;
  }

  async function remove(id: string, deleteOpenFrom?: string): Promise<{ deleted: number }> {
    const query = deleteOpenFrom ? `?deleteOpenFrom=${encodeURIComponent(deleteOpenFrom)}` : '';
    const { data } = await api.delete(`/recurring/${id}${query}`);
    return data;
  }

  async function entries(id: string): Promise<RecurringEntry[]> {
    const { data } = await api.get<RecurringEntry[]>(`/recurring/${id}/entries`);
    return data;
  }

  async function createEntries(id: string, range: MonthRange): Promise<{ created: number; skipped: number }> {
    const { data } = await api.post(`/recurring/${id}/entries`, range);
    return data;
  }

  async function previewAllEntries(range: MonthRange): Promise<AllEntriesResult> {
    const query = `type=${type}&from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`;
    const { data } = await api.get<AllEntriesResult>(`/recurring/entries/preview?${query}`);
    return data;
  }

  async function createAllEntries(range: MonthRange): Promise<AllEntriesResult> {
    const { data } = await api.post<AllEntriesResult>('/recurring/entries', { type, ...range });
    return data;
  }

  async function linkCandidates(entryId: string): Promise<RecurringEntry[]> {
    const { data } = await api.get<RecurringEntry[]>(`/recurring/candidates?type=${type}&entryId=${entryId}`);
    return data;
  }

  return {
    list,
    getById,
    create,
    update,
    remove,
    entries,
    createEntries,
    previewAllEntries,
    createAllEntries,
    linkCandidates,
  };
}
