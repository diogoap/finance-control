import type { Account, CategoryRef, Currency } from '../composables/useReferenceData';

/** One line of an expense or income split across accounts or categories, as the API takes it. */
export interface LineValues {
  description: string;
  amount: number;
  account_id: string;
  category_id: string;
  currency_id: string;
}

/** A line in a form, with what's needed to show it. */
export interface SplitLine extends LineValues {
  _key: string;
  _account?: Account | null;
  _category?: CategoryRef | null;
  _currency?: Currency | null;
}

export interface LineRefs {
  accounts: Account[];
  categories: CategoryRef[];
  currencies: Currency[];
}

export function linesTotal(lines: Pick<LineValues, 'amount'>[]): number {
  return lines.reduce((total, l) => total + (l.amount ?? 0), 0);
}

/** Just the saved fields, without the ones used for display. */
export function lineValues(lines: LineValues[]): LineValues[] {
  return lines.map((l) => ({
    description: l.description,
    amount: l.amount,
    account_id: l.account_id,
    category_id: l.category_id,
    currency_id: l.currency_id,
  }));
}

export function newLineKey(): string {
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function toSplitLine(line: LineValues, refs: LineRefs, key = newLineKey()): SplitLine {
  return {
    ...lineValues([line])[0],
    _account: refs.accounts.find((a) => a._id === line.account_id) ?? null,
    _category: refs.categories.find((c) => c._id === line.category_id) ?? null,
    _currency: refs.currencies.find((c) => c._id === line.currency_id) ?? null,
    _key: key,
  };
}

/** Same order as the lines of an expense or income. */
export function byDescription(a: LineValues, b: LineValues): number {
  if (a.description < b.description) return -1;
  if (a.description > b.description) return 1;
  return 0;
}
