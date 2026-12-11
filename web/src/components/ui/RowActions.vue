<template>
  <div class="fc-row-actions flex items-center justify-end gap-0.5">
    <template v-for="action in actions" :key="action.label">
      <Button
        v-if="action.visible !== false"
        :icon="action.icon"
        text
        rounded
        severity="secondary"
        size="small"
        :aria-label="action.label"
        v-tooltip.top="action.label"
        @click.stop="action.run()"
      />
    </template>
    <Button
      icon="pi pi-ellipsis-v"
      text
      rounded
      severity="secondary"
      size="small"
      aria-haspopup="menu"
      :aria-label="$t('ui.list.moreActions')"
      v-tooltip.top="$t('ui.list.moreActions')"
      @click.stop="emit('more', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button';

export interface RowAction {
  icon: string;
  label: string;
  run: () => void;
  visible?: boolean;
}

defineProps<{ actions: RowAction[] }>();
const emit = defineEmits<{ (e: 'more', event: MouseEvent): void }>();
</script>
