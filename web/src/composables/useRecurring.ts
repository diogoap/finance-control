import api from '../lib/api';
import type { Account, CategoryRef, Currency } from './useReferenceData';

export type RecurringKind = 'expense' | 'income';
export type RecurringType = 'Despesa' | 'Receita';

/** What the user edits on a recurring expense or income. */
export interface RecurringFields {
  description: string;
  day: number;
  amount: number;
  scheduledPayment?: boolean;
  account_id: string;
  category_id: string;
  currency_id: string;
  notes?: string;
}

export interface Recurring extends RecurringFields {
  _id: string;
  type: RecurringType;
  _account?: Account | null;
  _category?: CategoryRef | null;
  _currency?: Currency | null;
  /** Due date of the last entry it created, or null if none are left. */
  lastDueDate?: string | null;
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
  detail?: unknown[];
}

/** First and last month to create entries for (API dates on the 1st of each month). */
export interface MonthRange {
  from: string;
  to: string;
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

  async function linkCandidates(entryId: string): Promise<RecurringEntry[]> {
    const { data } = await api.get<RecurringEntry[]>(`/recurring/candidates?type=${type}&entryId=${entryId}`);
    return data;
  }

  return { list, getById, create, update, remove, entries, createEntries, linkCandidates };
}
