<template>
  <div class="flex flex-col gap-3">
    <SelectButton
      v-model="preset"
      :options="presetOptions"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      class="fc-segmented fc-segmented-fit w-full"
      :aria-label="$t('ui.recurring.range.title')"
    />

    <div v-if="preset === 'custom'" class="grid grid-cols-2 gap-3">
      <div class="flex flex-col gap-1">
        <label for="recurringRangeFrom" class="text-sm font-medium">{{ $t('ui.recurring.range.from') }}</label>
        <DatePicker
          v-model="from"
          input-id="recurringRangeFrom"
          fluid
          view="month"
          date-format="mm/yy"
          show-icon
          :invalid="!!errorText"
        />
      </div>
      <div class="flex flex-col gap-1">
        <label for="recurringRangeTo" class="text-sm font-medium">{{ $t('ui.recurring.range.to') }}</label>
        <DatePicker
          v-model="to"
          input-id="recurringRangeTo"
          fluid
          view="month"
          date-format="mm/yy"
          show-icon
          :invalid="!!errorText"
        />
      </div>
    </div>

    <small v-if="errorText" class="text-negative">{{ errorText }}</small>
    <p v-else-if="summary" class="m-0 flex items-start gap-2 text-sm text-muted-color">
      <i class="pi pi-calendar mt-0.5" aria-hidden="true" />
      <span>{{ summary }}</span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import DatePicker from 'primevue/datepicker';
import SelectButton from 'primevue/selectbutton';
import { useI18n } from 'vue-i18n';
import { formatShortDate, monthlyDueDate, toApiDate } from '../../lib/dateUtils';
import { MAX_MONTHS, monthsBetween, newMonths, presetMonths, rangeError, type RangePreset } from '../../lib/recurring';
import type { RecurringKind } from '../../composables/useRecurring';

// Which months a recurring item creates entries for: the rest of this year,
// next year, or any range. Months that already have an entry are skipped.

const preset = defineModel<RangePreset>('preset', { required: true });
const from = defineModel<Date | null>('from', { required: true });
const to = defineModel<Date | null>('to', { required: true });

const props = defineProps<{
  kind: RecurringKind;
  day: number | null;
  /** Months (see `monthKey`) that already have an entry. */
  existingMonths?: Set<number>;
}>();

const { t } = useI18n();

const presetOptions = computed<{ value: RangePreset; label: string }[]>(() => [
  { value: 'restOfYear', label: t('ui.recurring.range.restOfYear') },
  { value: 'nextYear', label: t('ui.recurring.range.nextYear') },
  { value: 'custom', label: t('ui.recurring.range.custom') },
]);

watch(preset, (value) => {
  if (value === 'custom') return;
  const months = presetMonths(value);
  from.value = months.from;
  to.value = months.to;
});

const errorText = computed(() => {
  const error = rangeError(from.value, to.value);
  if (error === 'order') return t('ui.recurring.range.errorOrder');
  if (error === 'tooLong') return t('ui.recurring.range.errorTooLong', { max: MAX_MONTHS });
  return '';
});

const summary = computed(() => {
  if (!from.value || !to.value || !props.day || props.day < 1 || props.day > 31) return '';
  const fresh = newMonths(from.value, to.value, props.existingMonths);
  const skipped = monthsBetween(from.value, to.value).length - fresh.length;
  if (fresh.length === 0) return t('ui.recurring.range.allExist');

  const prefix = props.kind === 'expense' ? 'expenses' : 'incomes';
  const first = formatShortDate(toApiDate(monthlyDueDate(fresh[0], 0, props.day)));
  const last = formatShortDate(toApiDate(monthlyDueDate(fresh[fresh.length - 1], 0, props.day)));
  const creates =
    fresh.length === 1
      ? t(`${prefix}.schedule.summaryOne`, { first })
      : t(`${prefix}.schedule.summaryMany`, { count: fresh.length, first, last });
  return skipped > 0 ? `${creates} ${t('ui.recurring.range.skipped', { count: skipped }, skipped)}` : creates;
});
</script>
