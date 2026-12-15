<template>
  <span
    :class="[
      'fc-status inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-0.5 text-xs font-semibold leading-5',
      iconOnly ? 'px-[7px]' : 'px-2',
      toneClass,
    ]"
    :title="iconOnly ? label : undefined"
  >
    <i v-if="icon" :class="[icon, 'text-[10px]']" aria-hidden="true" />
    <span v-else class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
    <span :class="iconOnly && 'sr-only'">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { StatusTone } from '../../lib/statusTags';

// `icon` (a PrimeIcons class) replaces the dot, for tags that describe a setting rather than a status.
// `iconOnly` hides the label visually (screen readers and hover still get it) where space is tight.
const props = defineProps<{ tone: StatusTone; label: string; icon?: string; iconOnly?: boolean }>();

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
