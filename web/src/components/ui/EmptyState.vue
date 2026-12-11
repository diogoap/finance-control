<template>
  <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
    <span
      class="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-100 text-muted-color dark:bg-surface-800"
      aria-hidden="true"
    >
      <i :class="[icon, 'text-xl']" />
    </span>
    <p class="m-0 text-[15px] font-semibold">{{ title }}</p>
    <p v-if="description" class="m-0 mt-1 max-w-sm text-sm text-muted-color">{{ description }}</p>
    <div v-if="$slots.default" class="mt-4"><slot /></div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string; description?: string; icon?: string }>(), {
  description: '',
  icon: 'pi pi-inbox',
});
</script>
