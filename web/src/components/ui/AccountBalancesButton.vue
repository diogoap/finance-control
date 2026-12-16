<template>
  <span class="inline-flex">
    <Button
      icon="pi pi-building-columns"
      text
      rounded
      severity="secondary"
      size="small"
      class="h-7 w-7"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-label="$t('ui.accountBalances.title')"
      v-tooltip.top="$t('ui.accountBalances.title')"
      @click="toggle"
    />

    <Popover ref="popover" @show="open = true" @hide="open = false">
      <div class="flex w-[min(22rem,calc(100vw-3rem))] flex-col">
        <div class="mb-1 flex items-center justify-between gap-3">
          <p class="m-0 text-[15px] font-semibold">{{ $t('ui.accountBalances.title') }}</p>
          <SelectButton
            v-model="mode"
            :options="modeOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            size="small"
            class="fc-segmented"
            :aria-label="$t('ui.accountBalances.title')"
          />
        </div>
        <p class="m-0 mb-2 text-xs text-muted-color">
          {{ mode === 'actual' ? $t('ui.accountBalances.actualHint') : $t('ui.accountBalances.forecastHint') }}
        </p>
        <AccountBalanceList :accounts="accounts" :loading="loading" />
      </div>
    </Popover>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Button from 'primevue/button';
import Popover from 'primevue/popover';
import SelectButton from 'primevue/selectbutton';
import { useToast } from 'primevue/usetoast';
import { useI18n } from 'vue-i18n';
import AccountBalanceList from './AccountBalanceList.vue';
import { useTotals } from '../../composables/useTotals';

// Account balances at the end of the given period. The page totals are forecasts,
// so this opens on the actual (paid / received) balances. Loads only when opened.
const props = defineProps<{ begin: Date; end: Date }>();

const toast = useToast();
const { t } = useI18n();
const { totals, loading, fetchAll } = useTotals();

const popover = ref();
const open = ref(false);
const mode = ref<'actual' | 'forecast'>('actual');
const modeOptions = computed(() => [
  { value: 'forecast', label: t('ui.home.forecast') },
  { value: 'actual', label: t('ui.home.actual') },
]);

const accounts = computed(() => {
  const current = totals.value?.current;
  if (!current) return [];
  return mode.value === 'actual' ? current.completed.accounts : current.all.accounts;
});

// Don't show the previous period's balances while the new ones load.
watch(
  () => [props.begin.getTime(), props.end.getTime()],
  () => {
    totals.value = null;
  },
);

function toggle(event: Event) {
  if (!open.value) load();
  popover.value?.toggle(event);
}

async function load() {
  try {
    await fetchAll(props.begin, props.end);
  } catch (err) {
    const status =
      (err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { status?: number } }).response?.status
        : undefined) ?? 'erro';
    toast.add({ severity: 'error', summary: t('common.errors.loadingFailed', { status }), life: 6000 });
  }
}
</script>
