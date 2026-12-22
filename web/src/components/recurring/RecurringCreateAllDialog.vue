<template>
  <Dialog
    :visible="visible"
    :header="$t('ui.recurring.range.title')"
    modal
    :style="{ width: 'min(32rem, 95vw)' }"
    :closable="false"
    @update:visible="emit('close')"
  >
    <div class="flex flex-col gap-4">
      <p class="m-0 text-sm text-muted-color">
        {{ $t(`${prefix}.recurring.createAll.intro`, { count: items.length }, items.length) }}
      </p>

      <RecurringRangePicker v-model:preset="preset" v-model:from="from" v-model:to="to" :kind="kind" :day="null" />

      <p
        v-if="!rangeError(from, to)"
        class="m-0 flex items-start gap-2 text-sm text-muted-color"
        :class="{ 'opacity-60': previewLoading && preview }"
        aria-live="polite"
      >
        <i :class="previewLoading ? 'pi pi-spin pi-spinner' : 'pi pi-calendar'" class="mt-0.5" aria-hidden="true" />
        <span>{{ summary }}</span>
      </p>
    </div>

    <template #footer>
      <Button :label="$t('common.actions.cancel')" severity="secondary" text @click="emit('close')" />
      <Button
        :label="$t('ui.recurring.range.create')"
        icon="pi pi-calendar-plus"
        :disabled="!canCreate"
        :loading="submitting"
        @click="handleSubmit"
      />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import { useI18n } from 'vue-i18n';
import RecurringRangePicker from './RecurringRangePicker.vue';
import {
  useRecurring,
  type AllEntriesResult,
  type Recurring,
  type RecurringKind,
} from '../../composables/useRecurring';
import { formatMonthRange } from '../../lib/dateUtils';
import { defaultPreset, presetMonths, rangeError, toMonthRange, type RangePreset } from '../../lib/recurring';

// Entries for every recurring expense (or income) at once, e.g. a whole new
// year. The API skips the months each one already has an entry for.

const props = defineProps<{
  visible: boolean;
  kind: RecurringKind;
  /** The recurring items in the list, to pick the default range. */
  items: Recurring[];
}>();

const emit = defineEmits<{
  (e: 'done', result: AllEntriesResult): void;
  (e: 'close'): void;
  (e: 'load-error', status: number | string): void;
  (e: 'save-error', status: number | string): void;
}>();

const { t } = useI18n();
const recurringApi = useRecurring(props.kind);

const prefix = computed(() => (props.kind === 'expense' ? 'expenses' : 'incomes'));
const preset = ref<RangePreset>('restOfYear');
const from = ref<Date | null>(null);
const to = ref<Date | null>(null);
const preview = ref<AllEntriesResult | null>(null);
const previewLoading = ref(false);
const submitting = ref(false);

const canCreate = computed(
  () => !!preview.value && preview.value.created > 0 && !previewLoading.value && !submitting.value && !rangeError(from.value, to.value),
);

const summary = computed(() => {
  const result = preview.value;
  if (!result || !from.value || !to.value) return t('ui.recurring.createAll.counting');
  if (result.created === 0) return t('ui.recurring.createAll.allExist');
  const creates = t(
    `${prefix.value}.recurring.createAll.summary`,
    { count: result.created, months: formatMonthRange(from.value, to.value) },
    result.created,
  );
  return result.skipped > 0
    ? `${creates} ${t('ui.recurring.range.skipped', { count: result.skipped }, result.skipped)}`
    : creates;
});

// Next year once all of them reach December (or December has come), as for one item.
function earliestLastDueDate(items: Recurring[]): string | null {
  let earliest: string | null = null;
  for (const item of items) {
    if (!item.lastDueDate) return null;
    if (!earliest || item.lastDueDate < earliest) earliest = item.lastDueDate;
  }
  return earliest;
}

watch(
  () => props.visible,
  (visible) => {
    if (!visible) return;
    preview.value = null;
    preset.value = defaultPreset(earliestLastDueDate(props.items));
    const months = presetMonths(preset.value === 'custom' ? 'restOfYear' : preset.value);
    from.value = months.from;
    to.value = months.to;
  },
  { immediate: true },
);

// Only the answer to the latest range counts.
let previewRequest = 0;

watch(
  () => [props.visible, from.value, to.value] as const,
  async ([visible, first, last]) => {
    if (!visible || !first || !last || rangeError(first, last)) return;
    const request = ++previewRequest;
    previewLoading.value = true;
    try {
      const result = await recurringApi.previewAllEntries(toMonthRange(first, last));
      if (request === previewRequest) preview.value = result;
    } catch (err) {
      if (request !== previewRequest) return;
      emit('load-error', extractStatus(err));
      emit('close');
    } finally {
      if (request === previewRequest) previewLoading.value = false;
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!from.value || !to.value || !canCreate.value) return;
  submitting.value = true;
  try {
    emit('done', await recurringApi.createAllEntries(toMonthRange(from.value, to.value)));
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
