<template>
  <span :class="['fc-money', toneClass]">{{ text }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatCurrency } from '../../lib/dateUtils';

const props = withDefaults(
  defineProps<{
    value: number | null | undefined;
    currency?: string | null;
    /** auto: green when positive, red when negative */
    tone?: 'default' | 'auto' | 'positive' | 'negative' | 'muted';
  }>(),
  { currency: null, tone: 'default' },
);

const text = computed(() => formatCurrency(props.value ?? 0, props.currency));

const toneClass = computed(() => {
  const v = props.value ?? 0;
  switch (props.tone) {
    case 'auto':
      return v < 0 ? 'text-negative' : v > 0 ? 'text-positive' : 'text-muted-color';
    case 'positive':
      return 'text-positive';
    case 'negative':
      return 'text-negative';
    case 'muted':
      return 'text-muted-color';
    default:
      return '';
  }
});
</script>
