<template>
  <img
    v-if="photo && !failed"
    :src="photo"
    :alt="name"
    :class="['shrink-0 rounded-full object-cover ring-1 ring-line', sizeClass]"
    referrerpolicy="no-referrer"
    @error="failed = true"
  />
  <span
    v-else
    :class="[
      'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-800 dark:bg-primary-900 dark:text-primary-200',
      sizeClass,
    ]"
    aria-hidden="true"
  >
    {{ initials }}
  </span>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(defineProps<{ name: string; photo?: string; size?: 'sm' | 'md' | 'lg' }>(), {
  photo: '',
  size: 'md',
});

const failed = ref(false);

const sizeClass = computed(
  () => ({ sm: 'h-7 w-7 text-[11px]', md: 'h-9 w-9 text-xs', lg: 'h-11 w-11 text-sm' })[props.size],
);

const initials = computed(() => {
  const parts = props.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '';
  return (first + last).toUpperCase();
});
</script>
