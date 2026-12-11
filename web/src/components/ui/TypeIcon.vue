<template>
  <span
    :class="[
      'flex shrink-0 items-center justify-center',
      size === 'lg' ? 'fc-leading rounded-xl' : 'h-7 w-7 rounded-lg',
      isIncome ? 'bg-positive/10 text-positive' : 'bg-negative/10 text-negative',
    ]"
    aria-hidden="true"
  >
    <i :class="[isIncome ? 'pi pi-arrow-down-left' : 'pi pi-arrow-up-right', size === 'lg' ? 'text-sm' : 'text-[11px]']" />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

// Visual marker for a category's type: income (money in) or expense (money out).
const props = withDefaults(defineProps<{ type: string; size?: 'sm' | 'lg' }>(), { size: 'sm' });

const isIncome = computed(() => props.type === 'Receita');
</script>
