<template>
  <div
    :class="[
      'relative overflow-hidden rounded-[14px] p-4 md:p-5',
      featured
        ? 'bg-gradient-to-br from-primary-800 to-primary-600 text-white shadow-[0_12px_32px_-14px_rgb(0_74_50/0.7)] dark:from-primary-900 dark:to-primary-700'
        : 'fc-card',
    ]"
  >
    <div class="flex items-center justify-between gap-3">
      <span :class="['text-[13px] font-medium md:text-sm', featured ? 'text-white/80' : 'text-muted-color']">{{ label }}</span>
      <span
        v-if="icon"
        :class="['flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', iconClass]"
        aria-hidden="true"
      >
        <i :class="[icon, 'text-sm']" />
      </span>
    </div>
    <div class="mt-2 text-[22px] font-semibold leading-tight tracking-tight md:text-2xl">
      <Skeleton v-if="loading" width="8rem" height="1.75rem" :class="featured ? '!bg-white/20' : ''" />
      <slot v-else />
    </div>
    <div v-if="$slots.hint" :class="['mt-1.5 text-xs', featured ? 'text-white/75' : 'text-muted-color']">
      <slot name="hint" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Skeleton from 'primevue/skeleton';

const props = withDefaults(
  defineProps<{
    label: string;
    icon?: string;
    tone?: 'neutral' | 'positive' | 'negative';
    featured?: boolean;
    loading?: boolean;
  }>(),
  { icon: '', tone: 'neutral', featured: false, loading: false },
);

const iconClass = computed(() => {
  if (props.featured) return 'bg-white/15 text-white';
  return {
    neutral: 'bg-surface-100 text-muted-color dark:bg-surface-800',
    positive: 'bg-positive/10 text-positive',
    negative: 'bg-negative/10 text-negative',
  }[props.tone];
});
</script>
