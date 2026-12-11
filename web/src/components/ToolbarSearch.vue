<template>
  <IconField class="w-full">
    <InputIcon class="pi pi-search text-muted-color" />
    <InputText
      :model-value="modelValue"
      class="w-full"
      :placeholder="placeholder"
      :aria-label="placeholder"
      @update:model-value="emitValue"
      @keydown.esc="clear"
    />
    <InputIcon
      v-if="modelValue"
      class="pi pi-times cursor-pointer text-muted-color hover:text-color"
      role="button"
      :aria-label="$t('common.actions.close')"
      @click="clear"
    />
  </IconField>
</template>

<script setup lang="ts">
import IconField from 'primevue/iconfield';
import InputIcon from 'primevue/inputicon';
import InputText from 'primevue/inputtext';

defineProps<{
  modelValue: string;
  placeholder: string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

function emitValue(value: string | undefined) {
  emit('update:modelValue', value ?? '');
}

function clear() {
  emit('update:modelValue', '');
}
</script>
