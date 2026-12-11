import { isLatePayment } from './dateUtils';

export type StatusTone = 'positive' | 'negative' | 'warning' | 'neutral';

export interface StatusInfo {
  tone: StatusTone;
  label: string;
}

type Translate = (key: string) => string;

/** Status pill for an expense or income: done (paid/received), late, or open. */
export function entryStatus(
  t: Translate,
  kind: 'expense' | 'income',
  row: { status: string; dueDate: string },
): StatusInfo {
  const done = kind === 'expense' ? row.status === 'Pago' : row.status === 'Recebido';
  if (done) return { tone: 'positive', label: t(kind === 'expense' ? 'ui.status.paid' : 'ui.status.received') };
  if (isLatePayment(true, row.dueDate)) return { tone: 'negative', label: t('ui.status.late') };
  return { tone: 'neutral', label: t('ui.status.open') };
}

export function loanStatus(t: Translate, row: { status: string; dueDate: string }): StatusInfo {
  if (row.status === 'Quitado') return { tone: 'positive', label: t('ui.status.settled') };
  if (isLatePayment(true, row.dueDate)) return { tone: 'negative', label: t('ui.status.late') };
  return { tone: 'warning', label: t('ui.status.open') };
}

export function activeStatus(t: Translate, enabled: boolean): StatusInfo {
  return enabled
    ? { tone: 'positive', label: t('ui.status.active') }
    : { tone: 'neutral', label: t('ui.status.inactive') };
}
