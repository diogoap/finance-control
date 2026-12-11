import { computed, ref } from 'vue';
import {
  getActualMonth,
  getBeginOfYear,
  getEndOfYear,
  getNextMonth,
  getPreviousMonth,
} from '../lib/dateUtils';
import { formatLocale } from '../lib/userLocale';

// One period shared by the dashboard and the dated lists (expenses, incomes,
// transfers), so moving between screens keeps the month you were looking at.
const initial = getActualMonth();
const begin = ref<Date>(initial.begin);
const end = ref<Date>(initial.end);

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function capitalize(s: string): string {
  return s.charAt(0).toLocaleUpperCase() + s.slice(1);
}

export function usePeriod() {
  function setRange(b: Date, e: Date) {
    const [first, last] = b.getTime() <= e.getTime() ? [b, e] : [e, b];
    begin.value = new Date(first.getFullYear(), first.getMonth(), first.getDate());
    end.value = new Date(last.getFullYear(), last.getMonth(), last.getDate());
  }

  /** True when the range is exactly one calendar month. */
  const isSingleMonth = computed(() => {
    const b = begin.value;
    const e = end.value;
    return b.getDate() === 1 && sameDay(e, new Date(b.getFullYear(), b.getMonth() + 1, 0));
  });

  const isCurrentMonth = computed(() => {
    const now = getActualMonth();
    return sameDay(begin.value, now.begin) && sameDay(end.value, now.end);
  });

  const label = computed(() => {
    const locale = formatLocale.value;
    if (isSingleMonth.value) {
      return capitalize(new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(begin.value));
    }
    const isWholeYear =
      begin.value.getMonth() === 0 &&
      begin.value.getDate() === 1 &&
      end.value.getMonth() === 11 &&
      end.value.getDate() === 31 &&
      begin.value.getFullYear() === end.value.getFullYear();
    if (isWholeYear) return String(begin.value.getFullYear());
    const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    return fmt.formatRange(begin.value, end.value);
  });

  return {
    begin,
    end,
    label,
    isSingleMonth,
    isCurrentMonth,
    setRange,
    previous() {
      const r = getPreviousMonth(begin.value);
      setRange(r.begin, r.end);
    },
    next() {
      const r = getNextMonth(begin.value);
      setRange(r.begin, r.end);
    },
    today() {
      const r = getActualMonth();
      setRange(r.begin, r.end);
    },
    lastMonth() {
      const r = getPreviousMonth(new Date());
      setRange(r.begin, r.end);
    },
    january() {
      const r = getBeginOfYear(begin.value);
      setRange(r.begin, r.end);
    },
    december() {
      const r = getEndOfYear(begin.value);
      setRange(r.begin, r.end);
    },
    wholeYear() {
      const y = begin.value.getFullYear();
      setRange(new Date(y, 0, 1), new Date(y, 11, 31));
    },
  };
}
