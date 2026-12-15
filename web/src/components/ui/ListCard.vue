<template>
  <div
    role="button"
    tabindex="0"
    class="flex cursor-pointer items-center gap-3 py-[var(--fc-card-py)] pl-4 pr-1.5 transition-colors active:bg-emphasis"
    @click="emit('open')"
    @keydown.enter.prevent="emit('open')"
  >
    <slot name="leading" />
    <div class="min-w-0 flex-1">
      <div class="flex items-baseline justify-between gap-3">
        <p class="fc-card-title m-0 truncate text-[15px] font-medium">{{ title }}</p>
        <div class="shrink-0 text-[15px] font-semibold"><slot name="amount" /></div>
      </div>
      <div class="fc-card-second mt-1 flex items-center justify-between gap-3">
        <div class="fc-card-meta flex min-w-0 items-center gap-1.5 text-[13px] text-muted-color">
          <slot name="meta"><span class="truncate">{{ meta }}</span></slot>
        </div>
        <div class="shrink-0"><slot name="status" /></div>
      </div>
    </div>
    <Button
      icon="pi pi-ellipsis-v"
      text
      rounded
      severity="secondary"
      size="small"
      class="shrink-0"
      aria-haspopup="menu"
      :aria-label="$t('ui.list.moreActions')"
      @click.stop="emit('more', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button';

defineProps<{ title: string; meta?: string }>();
const emit = defineEmits<{ (e: 'open'): void; (e: 'more', event: MouseEvent): void }>();
</script>
