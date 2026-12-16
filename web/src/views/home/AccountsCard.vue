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

    <AccountBalanceList :accounts="accounts" :loading="loading" />
  </section>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router';
import AccountBalanceList from '../../components/ui/AccountBalanceList.vue';
import type { AccountTotal } from '../../composables/useTotals';

defineProps<{ accounts: AccountTotal[]; loading?: boolean }>();
</script>
