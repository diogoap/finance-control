import { ref } from 'vue';
import api from '../lib/api';
import { buildDateRangeQuery } from '../lib/dateUtils';

export interface AccountTotal {
  _id: string;
  name: string;
  enabled: boolean;
  icon?: string | null;
  color?: string | null;
  imageVersion?: string | null;
  initialBalance: number;
  actualBalance: number;
  currency_id?: string;
  _currency?: { _id: string; currencyCode: string } | null;
}

export interface CategoryTotal {
  _id: string;
  name: string;
  type: 'Despesa' | 'Receita';
  enabled: boolean;
  totalAmount: number;
}

export interface TotalsBucket {
  previousBalance: number;
  totalIncomes: number;
  totalExpenses: number;
  partialBalance: number;
  totalLoans: number;
  actualBalance: number;
  accounts: AccountTotal[];
  categories: CategoryTotal[];
}

export interface TotalsResponse {
  previous: {
    all: Omit<TotalsBucket, 'categories'>;
    completed: Omit<TotalsBucket, 'categories'>;
  };
  current: {
    all: TotalsBucket;
    completed: TotalsBucket;
  };
}

export function emptyBucket(): TotalsBucket {
  return {
    previousBalance: 0,
    totalIncomes: 0,
    totalExpenses: 0,
    partialBalance: 0,
    totalLoans: 0,
    actualBalance: 0,
    accounts: [],
    categories: [],
  };
}

export function useTotals() {
  const totals = ref<TotalsResponse | null>(null);
  const loading = ref(false);

  async function fetchAll(begin: Date, end: Date) {
    loading.value = true;
    try {
      const filter = buildDateRangeQuery(begin, end);
      const { data } = await api.get<TotalsResponse>(`/totals?${filter}`);
      totals.value = data;
    } finally {
      loading.value = false;
    }
  }

  return { totals, loading, fetchAll };
}
