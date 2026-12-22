<template>
  <Dialog
    :visible="visible"
    :header="$t('ui.recurring.range.title')"
    modal
    :style="{ width: 'min(32rem, 95vw)' }"
    :closable="false"
    @update:visible="emit('close')"
  >
    <div v-if="loading" class="flex justify-center py-8">
      <ProgressSpinner style="width: 3rem; height: 3rem" />
    </div>

    <div v-else-if="recurring" class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
        <div class="min-w-0">
          <p class="m-0 truncate text-[15px] font-medium">{{ recurring.description }}</p>
          <div class="mt-1 flex min-w-0 items-center gap-1.5 text-[13px] text-muted-color">
            <AccountIcon v-if="recurring._account" :account="recurring._account" size="xs" />
            <span class="truncate">{{ recurring._category?.name }}</span>
          </div>
        </div>
        <MoneyAmount
          :value="recurring.amount"
          :currency="recurring._currency?.currencyCode"
          class="shrink-0 text-[15px] font-semibold"
        />
      </div>

      <RecurringRangePicker
        v-model:preset="preset"
        v-model:from="from"
        v-model:to="to"
        :kind="kind"
        :day="recurring.day"
        :existing-months="existingMonths"
      />
    </div>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="emit('close')" />
      <Button
        :label="$t('ui.recurring.range.create')"
        icon="pi pi-calendar-plus"
        :disabled="loading || submitting || !canCreate"
        @click="handleSubmit"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';
import AccountIcon from '../ui/AccountIcon.vue';
import MoneyAmount from '../ui/MoneyAmount.vue';
import RecurringRangePicker from './RecurringRangePicker.vue';
import { useRecurring, type Recurring, type RecurringKind } from '../../composables/useRecurring';
import {
  defaultPreset,
  entryMonths,
  newMonths,
  presetMonths,
  rangeError,
  toMonthRange,
  type RangePreset,
} from '../../lib/recurring';

// More entries for an existing recurring item, e.g. next year's.

const props = defineProps<{
  visible: boolean;
  kind: RecurringKind;
  recurring: Recurring | null;
}>();

const emit = defineEmits<{
  (e: 'done', result: { created: number; skipped: number }): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
  (e: 'save-error', status: number | string): void;
}>();

const recurringApi = useRecurring(props.kind);

const loading = ref(false);
const submitting = ref(false);
const existingMonths = ref<Set<number>>(new Set());
const preset = ref<RangePreset>('restOfYear');
const from = ref<Date | null>(null);
const to = ref<Date | null>(null);

const canCreate = computed(
  () => !!from.value && !!to.value && !rangeError(from.value, to.value) && newMonths(from.value, to.value, existingMonths.value).length > 0,
);

watch(
  () => [props.visible, props.recurring] as const,
  async ([visible, recurring]) => {
    if (!visible || !recurring) return;
    loading.value = true;
    try {
      existingMonths.value = entryMonths(await recurringApi.entries(recurring._id));
      preset.value = defaultPreset(recurring.lastDueDate);
      const months = presetMonths(preset.value === 'custom' ? 'restOfYear' : preset.value);
      from.value = months.from;
      to.value = months.to;
    } catch (err) {
      emit('load-error', extractStatus(err));
      emit('close');
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!props.recurring || !from.value || !to.value || !canCreate.value) return;
  submitting.value = true;
  try {
    emit('done', await recurringApi.createEntries(props.recurring._id, toMonthRange(from.value, to.value)));
  } catch (err) {
    emit('save-error', extractStatus(err));
  } finally {
    submitting.value = false;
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
