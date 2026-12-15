<template>
  <section class="fc-card fc-card-link flex flex-col p-4 md:p-5">
    <header class="mb-2 flex items-center justify-between gap-3">
      <h2 class="m-0 flex items-center gap-2.5 text-[15px] font-semibold">
        <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-highlight text-primary" aria-hidden="true">
          <i class="pi pi-building-columns text-[11px]" />
        </span>
        <RouterLink :to="{ name: 'accounts' }" class="fc-stretched-link flex items-center gap-1.5">
          {{ $t('ui.home.accounts') }}
          <i class="pi pi-chevron-right text-[10px] text-muted-color" aria-hidden="true" />
        </RouterLink>
      </h2>
    </header>

    <ul v-if="loading && enabled.length === 0" class="m-0 list-none p-0">
      <li v-for="n in 4" :key="n" class="flex justify-between py-3"><Skeleton width="45%" /><Skeleton width="25%" /></li>
    </ul>

    <ul v-else-if="enabled.length" class="m-0 list-none divide-y divide-line-subtle p-0">
      <li v-for="account in enabled" :key="account._id" class="flex items-center justify-between gap-3 py-2.5">
        <span class="flex min-w-0 items-center gap-2">
          <AccountIcon :account="account" size="md" :tooltip="false" aria-hidden="true" class="mr-0.5" />
          <span class="truncate text-sm font-medium">{{ account.name }}</span>
          <span
            v-if="account._currency?.currencyCode"
            class="shrink-0 rounded-md bg-surface-100 px-1.5 py-0.5 text-[10px] font-semibold text-muted-color dark:bg-surface-800"
          >
            {{ account._currency.currencyCode }}
          </span>
        </span>
        <MoneyAmount
          :value="account.actualBalance"
          :currency="account._currency?.currencyCode"
          :tone="account.actualBalance < 0 ? 'negative' : 'default'"
          class="text-sm font-semibold"
        />
      </li>
    </ul>

    <EmptyState v-else :title="$t('ui.home.noAccounts')" icon="pi pi-building-columns" class="!py-8" />

    <footer v-if="totals.length" class="mt-auto border-t border-line pt-3">
      <p class="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-color">
        {{ $t('ui.home.totals') }}
      </p>
      <div v-for="item in totals" :key="item.code" class="flex justify-between py-0.5 text-sm">
        <span class="text-muted-color">{{ item.code }}</span>
        <MoneyAmount :value="item.amount" :currency="item.code" :tone="item.amount < 0 ? 'negative' : 'default'" class="font-semibold" />
      </div>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import Skeleton from 'primevue/skeleton';
import AccountIcon from '../../components/ui/AccountIcon.vue';
import MoneyAmount from '../../components/ui/MoneyAmount.vue';
import EmptyState from '../../components/ui/EmptyState.vue';
import type { AccountTotal } from '../../composables/useTotals';

const props = defineProps<{ accounts: AccountTotal[]; loading?: boolean }>();

const enabled = computed(() => props.accounts.filter((a) => a.enabled));

// Balances can't be added across currencies, so the footer sums per currency.
const totals = computed(() => {
  const byCode = new Map<string, number>();
  for (const a of enabled.value) {
    const code = a._currency?.currencyCode;
    if (!code) continue;
    byCode.set(code, (byCode.get(code) ?? 0) + (a.actualBalance ?? 0));
  }
  return [...byCode.entries()].map(([code, amount]) => ({ code, amount: Math.round(amount * 100) / 100 }));
});
</script>
