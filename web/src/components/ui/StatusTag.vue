<template>
  <span
    :class="[
      'fc-status inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold leading-5',
      toneClass,
    ]"
  >
    <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { StatusTone } from '../../lib/statusTags';

const props = defineProps<{ tone: StatusTone; label: string }>();

const toneClass = computed(
  () =>
    ({
      positive: 'bg-positive/10 text-positive',
      negative: 'bg-negative/10 text-negative',
      warning: 'bg-warning/10 text-warning',
      neutral: 'bg-surface-100 text-muted-color dark:bg-surface-800',
    })[props.tone],
);
</script>
