<template>
  <div>
    <PageHeader :title="$t('ui.home.title')">
      <template #summary>
        <span>{{ mode === 'forecast' ? $t('ui.home.forecastHint') : $t('ui.home.actualHint') }}</span>
      </template>
    </PageHeader>

    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <PeriodSwitcher />
      <SelectButton
        v-model="mode"
        :options="modeOptions"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        class="fc-segmented w-full sm:w-auto"
        :aria-label="$t('ui.home.title')"
      />
    </div>

    <div class="mb-4 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <KpiCard
        :label="$t('ui.home.income')"
        icon="pi pi-arrow-down-left"
        tone="positive"
        :loading="loading"
        :to="{ name: 'incomes' }"
      >
        <MoneyAmount :value="bucket.totalIncomes" />
      </KpiCard>
      <KpiCard
        :label="$t('ui.home.expenses')"
        icon="pi pi-arrow-up-right"
        tone="negative"
        :loading="loading"
        :to="{ name: 'expenses' }"
      >
        <MoneyAmount :value="bucket.totalExpenses" />
        <template v-if="spentShare !== null" #hint>
          {{ $t('ui.home.ofIncome', { pct: spentShare }) }}
        </template>
      </KpiCard>
      <KpiCard :label="$t('ui.home.periodBalance')" icon="pi pi-chart-line" :loading="loading">
        <MoneyAmount :value="bucket.partialBalance" tone="auto" />
        <template #hint>
          {{ otherModeLabel }} <MoneyAmount :value="otherBucket.partialBalance" />
        </template>
      </KpiCard>
      <KpiCard :label="$t('ui.home.finalBalance')" icon="pi pi-wallet" featured :loading="loading">
        <MoneyAmount :value="bucket.actualBalance" />
        <template #hint>
          {{ $t('ui.home.loans') }} <MoneyAmount :value="bucket.totalLoans" />
        </template>
      </KpiCard>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div class="flex flex-col gap-4 lg:col-span-2">
        <CategoryBreakdown
          :title="$t('ui.home.expensesByCategory')"
          type="Despesa"
          :categories="bucket.categories"
          :loading="loading"
          :to="{ name: 'expenses' }"
        />
        <CategoryBreakdown
          :title="$t('ui.home.incomeByCategory')"
          type="Receita"
          :categories="bucket.categories"
          :loading="loading"
          :to="{ name: 'incomes' }"
        />
      </div>
      <AccountsCard :accounts="bucket.accounts" :loading="loading" class="lg:self-start" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import SelectButton from 'primevue/selectbutton';
import { useToast } from 'primevue/usetoast';
import { useI18n } from 'vue-i18n';
import PageHeader from '../components/ui/PageHeader.vue';
import PeriodSwitcher from '../components/ui/PeriodSwitcher.vue';
import KpiCard from '../components/ui/KpiCard.vue';
import MoneyAmount from '../components/ui/MoneyAmount.vue';
import { useTotals, emptyBucket } from '../composables/useTotals';
import { usePeriod } from '../composables/usePeriod';
import CategoryBreakdown from './home/CategoryBreakdown.vue';
import AccountsCard from './home/AccountsCard.vue';

type Mode = 'forecast' | 'actual';
const MODE_KEY = 'home.mode';

const toast = useToast();
const { t } = useI18n();
const { totals, loading, fetchAll: fetchTotals } = useTotals();
const { begin, end } = usePeriod();

const mode = ref<Mode>(readMode());
const modeOptions = computed(() => [
  { value: 'forecast', label: t('ui.home.forecast') },
  { value: 'actual', label: t('ui.home.actual') },
]);

const bucket = computed(() => bucketFor(mode.value));

// The Period balance card also shows the other mode's figure, so both can be compared.
const otherMode = computed<Mode>(() => (mode.value === 'forecast' ? 'actual' : 'forecast'));
const otherBucket = computed(() => bucketFor(otherMode.value));
const otherModeLabel = computed(() =>
  otherMode.value === 'forecast' ? t('ui.home.forecast') : t('ui.home.actual'),
);

const spentShare = computed(() => {
  const income = bucket.value.totalIncomes;
  return income > 0 ? Math.round((bucket.value.totalExpenses / income) * 100) : null;
});

onMounted(fetchAll);
watch([begin, end], fetchAll);
watch(mode, (value) => {
  try {
    window.localStorage.setItem(MODE_KEY, value);
  } catch {
    // storage unavailable (private mode): the choice just isn't remembered
  }
});

// Forecast = every entry in the period; Actual = only paid / received ones.
function bucketFor(value: Mode) {
  const current = totals.value?.current;
  if (!current) return emptyBucket();
  return value === 'forecast' ? current.all : current.completed;
}

function readMode(): Mode {
  try {
    return window.localStorage.getItem(MODE_KEY) === 'actual' ? 'actual' : 'forecast';
  } catch {
    return 'forecast';
  }
}

async function fetchAll() {
  try {
    await fetchTotals(begin.value, end.value);
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: t('common.errors.loadingFailed', { status: extractStatus(err) }),
      life: 6000,
    });
  }
}

function extractStatus(err: unknown): number | string {
  if (err && typeof err === 'object' && 'response' in err) {
    const r = (err as { response?: { status?: number } }).response;
    return r?.status ?? 'erro';
  }
  return 'erro';
}
</script>
