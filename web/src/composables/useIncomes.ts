import { ref } from 'vue';
import api from '../lib/api';
import { buildDateRangeQuery } from '../lib/dateUtils';
import type { Account, Currency, CategoryRef } from './useReferenceData';

export type IncomeStatus = 'Em aberto' | 'Recebido';

export interface IncomeDetail {
  _id?: string;
  description: string;
  amount: number;
  account_id: string;
  category_id: string;
  currency_id: string;
  status: IncomeStatus;
  _account?: Account;
  _category?: CategoryRef;
  _currency?: Currency;
  _key?: string;
}

export interface Income {
  _id: string;
  description: string;
  dueDate: string;
  amount: number;
  amountReceived: number;
  status: IncomeStatus;
  notes?: string;
  user_id?: string;
  account_id?: string | null;
  category_id?: string | null;
  currency_id?: string | null;
  _account?: Account | null;
  _category?: CategoryRef | null;
  _currency?: Currency | null;
  _accountNames?: string;
  _categoryNames?: string;
  _currencyCodes?: string;
  recurring_id?: string | null;
  detail: IncomeDetail[];
}

export type IncomeFormPayload = Omit<Income, '_id' | '_account' | '_category' | '_currency' | '_accountNames' | '_categoryNames' | '_currencyCodes'> & {
  _id?: string | null;
};

export interface BalanceResponse {
  current: {
    all: {
      partialBalance: number;
    };
  };
}

export function compareDetails(a: IncomeDetail, b: IncomeDetail): number {
  if (a.description < b.description) return -1;
  if (a.description > b.description) return 1;
  return 0;
}

export function useIncomes() {
  const rows = ref<Income[]>([]);
  const loading = ref(false);
  const balance = ref<number>(0);

  async function fetchAll(begin: Date, end: Date) {
    loading.value = true;
    try {
      const filter = buildDateRangeQuery(begin, end);
      const [incomesResp, balanceResp] = await Promise.all([
        api.get<Income[]>(`/incomes?${filter}`),
        api.get<BalanceResponse>(`/totals/balance?${filter}`),
      ]);
      rows.value = incomesResp.data;
      balance.value = balanceResp.data?.current?.all?.partialBalance ?? 0;
    } finally {
      loading.value = false;
    }
  }

  async function getById(id: string): Promise<Income> {
    const { data } = await api.get<Income>(`/incomes/${id}`);
    return data;
  }

  async function create(income: IncomeFormPayload): Promise<void> {
    await api.post('/incomes', income);
  }

  async function update(income: IncomeFormPayload): Promise<void> {
    if (!income._id) throw new Error('Income id is required for update');
    await api.patch(`/incomes/${income._id}`, income);
  }

  async function remove(id: string): Promise<void> {
    await api.delete(`/incomes/${id}`);
  }

  async function receive(id: string): Promise<void> {
    await api.patch(`/incomes/${id}?receive=true`);
  }

  async function unreceive(id: string): Promise<void> {
    await api.patch(`/incomes/${id}?receive=false`);
  }

  return {
    rows,
    loading,
    balance,
    fetchAll,
    getById,
    create,
    update,
    remove,
    receive,
    unreceive,
  };
}
