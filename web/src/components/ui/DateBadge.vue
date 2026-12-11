<template>
  <div
    class="fc-leading flex shrink-0 flex-col items-center justify-center rounded-xl bg-surface-100 leading-none dark:bg-surface-800"
    aria-hidden="true"
  >
    <span class="text-[10px] font-semibold uppercase tracking-wide text-muted-color">{{ month }}</span>
    <span class="mt-0.5 text-[15px] font-semibold tabular-nums">{{ day }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { fromApiDate } from '../../lib/dateUtils';
import { formatLocale } from '../../lib/userLocale';

const props = defineProps<{ date: string }>();

const local = computed(() => fromApiDate(props.date));
const day = computed(() => local.value.getDate());
const month = computed(() =>
  new Intl.DateTimeFormat(formatLocale.value, { month: 'short' }).format(local.value).replace('.', ''),
);
</script>
