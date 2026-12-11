<template>
  <header class="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-6">
    <div class="min-w-0">
      <h1 class="m-0 text-[26px] font-semibold leading-tight tracking-tight md:text-[28px]">{{ title }}</h1>
      <div v-if="$slots.summary" class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-color">
        <slot name="summary" />
      </div>
    </div>
    <div v-if="$slots.actions || primaryLabel" class="flex items-center gap-2">
      <slot name="actions" />
      <Button
        v-if="primaryLabel"
        :label="primaryLabel"
        :icon="primaryIcon"
        class="hidden md:inline-flex"
        @click="emit('primary')"
      />
    </div>
  </header>

  <!-- Phones: the main action becomes a floating button above the bottom bar -->
  <Teleport v-if="primaryLabel" to="body">
    <Button
      :icon="primaryIcon"
      :aria-label="primaryLabel"
      class="fc-fab md:!hidden"
      @click="emit('primary')"
    />
  </Teleport>
</template>

<script setup lang="ts">
import Button from 'primevue/button';

withDefaults(defineProps<{ title: string; primaryLabel?: string; primaryIcon?: string }>(), {
  primaryLabel: '',
  primaryIcon: 'pi pi-plus',
});

const emit = defineEmits<{ (e: 'primary'): void }>();
</script>

<style>
.p-button.fc-fab {
  position: fixed;
  right: 1rem;
  bottom: calc(var(--fc-bottom-nav-height) + 1rem + env(safe-area-inset-bottom));
  z-index: 35;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 1.1rem;
  font-size: 1.15rem;
  box-shadow:
    0 10px 24px -8px color-mix(in srgb, var(--p-primary-color) 70%, transparent),
    0 2px 6px -1px rgb(0 0 0 / 0.15);
}
.p-button.fc-fab .p-button-icon {
  font-size: 1.15rem;
}
</style>
