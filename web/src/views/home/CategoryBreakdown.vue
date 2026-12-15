<template>
  <section :class="['fc-card p-4 md:p-5', to && 'fc-card-link']">
    <header class="mb-2 flex items-center justify-between gap-3">
      <h2 class="m-0 flex items-center gap-2.5 text-[15px] font-semibold">
        <TypeIcon :type="type" />
        <RouterLink v-if="to" :to="to" class="fc-stretched-link flex items-center gap-1.5">
          {{ title }}
          <i class="pi pi-chevron-right text-[10px] text-muted-color" aria-hidden="true" />
        </RouterLink>
        <template v-else>{{ title }}</template>
      </h2>
      <MoneyAmount v-if="rows.length" :value="total" class="text-sm font-semibold text-muted-color" />
    </header>

    <ul v-if="loading && rows.length === 0" class="m-0 list-none p-0">
      <li v-for="n in 4" :key="n" class="py-2.5">
        <div class="mb-2 flex justify-between"><Skeleton width="40%" /><Skeleton width="20%" /></div>
        <Skeleton height="0.375rem" />
      </li>
    </ul>

    <ul v-else-if="rows.length" class="m-0 list-none p-0">
      <li
        v-for="row in visibleRows"
        :key="row.key"
        class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5 py-2.5"
      >
        <span class="truncate text-sm font-medium">{{ row.name }}</span>
        <span class="flex items-baseline gap-2 text-sm">
          <MoneyAmount :value="row.amount" class="font-semibold" />
          <span class="w-10 text-right text-xs tabular-nums text-muted-color">{{ row.pct }}%</span>
        </span>
        <div class="col-span-2 h-1.5 overflow-hidden rounded-full bg-surface-100 dark:bg-surface-800" aria-hidden="true">
          <div class="h-full rounded-full bg-primary transition-[width] duration-500" :style="{ width: row.width + '%' }" />
        </div>
      </li>
    </ul>

    <EmptyState v-else :title="$t('ui.home.noData')" icon="pi pi-chart-bar" class="!py-8" />

    <button
      v-if="rows.length > LIMIT"
      type="button"
      class="relative z-[1] mt-1 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-primary hover:underline"
      @click="expanded = !expanded"
    >
      {{ expanded ? $t('ui.home.showLess') : $t('ui.home.showAll', { count: rows.length }) }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import Skeleton from 'primevue/skeleton';
import MoneyAmount from '../../components/ui/MoneyAmount.vue';
import EmptyState from '../../components/ui/EmptyState.vue';
import TypeIcon from '../../components/ui/TypeIcon.vue';
import type { CategoryTotal } from '../../composables/useTotals';

// Ranked list of categories: name, amount, share of the total and a bar scaled
// to the largest category. One hue for every bar - the ranking carries the
// meaning, so there is no per-category colour to learn.
const props = defineProps<{
  title: string;
  type: 'Despesa' | 'Receita';
  categories: CategoryTotal[];
  loading?: boolean;
  /** Screen the card opens when clicked. */
  to?: RouteLocationRaw;
}>();

const LIMIT = 6;
const expanded = ref(false);

const filtered = computed(() =>
  props.categories
    .filter((c) => c.type === props.type && c.enabled && c.totalAmount > 0)
    .slice()
    .sort((a, b) => b.totalAmount - a.totalAmount),
);

const total = computed(() => filtered.value.reduce((acc, c) => acc + c.totalAmount, 0));

const rows = computed(() => {
  const max = filtered.value[0]?.totalAmount ?? 0;
  return filtered.value.map((c) => ({
    key: c._id,
    name: c.name,
    amount: c.totalAmount,
    pct: total.value > 0 ? Math.round((c.totalAmount / total.value) * 100) : 0,
    width: max > 0 ? Math.max(2, (c.totalAmount / max) * 100) : 0,
  }));
});

const visibleRows = computed(() => (expanded.value ? rows.value : rows.value.slice(0, LIMIT)));
</script>
