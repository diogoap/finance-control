<template>
  <div class="flex flex-col gap-4">
    <div class="grid grid-cols-12 gap-3">
      <div class="col-span-12 sm:col-span-5 flex flex-col gap-1">
        <label for="scheduleFirstMonth" class="text-sm font-medium">{{ $t('ui.schedule.fields.firstMonth') }}</label>
        <DatePicker
          v-model="firstMonth"
          input-id="scheduleFirstMonth"
          fluid
          view="month"
          date-format="mm/yy"
          show-icon
          :invalid="!!errors?.firstMonth"
        />
        <small v-if="errors?.firstMonth" class="text-negative">{{ errors.firstMonth }}</small>
      </div>
      <div class="col-span-6 sm:col-span-4 flex flex-col gap-1">
        <label for="scheduleCount" class="text-sm font-medium">{{ countLabel }}</label>
        <InputNumber
          v-model="count"
          input-id="scheduleCount"
          fluid
          :min="1"
          :max="999"
          :use-grouping="false"
          :invalid="!!errors?.count"
        />
        <small v-if="errors?.count" class="text-negative">{{ errors.count }}</small>
      </div>
      <div class="col-span-6 sm:col-span-3 flex flex-col gap-1">
        <label for="scheduleDay" class="text-sm font-medium">{{ $t('ui.schedule.fields.day') }}</label>
        <InputNumber
          v-model="day"
          input-id="scheduleDay"
          fluid
          :min="1"
          :max="31"
          :use-grouping="false"
          :invalid="!!errors?.day"
        />
        <small v-if="errors?.day" class="text-negative">{{ errors.day }}</small>
      </div>
    </div>

    <p v-if="summary" class="m-0 flex items-start gap-2 text-sm text-muted-color">
      <i class="pi pi-calendar mt-0.5" aria-hidden="true" />
      <span>
        {{ summary }}
        <template v-if="day && day > 28">{{ $t('ui.schedule.dayHint') }}</template>
      </span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import DatePicker from 'primevue/datepicker';
import InputNumber from 'primevue/inputnumber';
import { useI18n } from 'vue-i18n';
import { formatShortDate, monthlyDueDate, toApiDate } from '../lib/dateUtils';

// "First month / how many / day of the month" fields shared by the Generate and
// Repeat dialogs, with a one-line summary of the due dates they produce.

const firstMonth = defineModel<Date | null>('firstMonth', { required: true });
const count = defineModel<number | null>('count', { required: true });
const day = defineModel<number | null>('day', { required: true });

const props = defineProps<{
  kind: 'expense' | 'income';
  countLabel: string;
  errors?: { firstMonth?: string; count?: string; day?: string };
}>();

const { t } = useI18n();

const summary = computed(() => {
  const n = count.value ?? 0;
  if (!firstMonth.value || n < 1 || !day.value || day.value > 31) return '';
  const prefix = props.kind === 'expense' ? 'expenses' : 'incomes';
  const first = formatShortDate(toApiDate(monthlyDueDate(firstMonth.value, 0, day.value)));
  if (n === 1) return t(`${prefix}.schedule.summaryOne`, { first });
  const last = formatShortDate(toApiDate(monthlyDueDate(firstMonth.value, n - 1, day.value)));
  return t(`${prefix}.schedule.summaryMany`, { count: n, first, last });
});
</script>
