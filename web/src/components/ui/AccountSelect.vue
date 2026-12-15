<template>
  <Select v-model="model" :options="accounts" option-label="name" option-value="_id" v-bind="$attrs">
    <template #value="{ placeholder }">
      <span v-if="selected" class="flex min-w-0 items-center gap-2">
        <AccountIcon :account="selected" size="xs" :tooltip="false" aria-hidden="true" />
        <span class="truncate">{{ selected.name }}</span>
      </span>
      <template v-else>{{ placeholder }}</template>
    </template>
    <template #option="{ option }">
      <span class="flex min-w-0 items-center gap-2">
        <AccountIcon :account="option" size="xs" :tooltip="false" aria-hidden="true" />
        <span class="truncate">{{ option.name }}</span>
      </span>
    </template>
  </Select>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Select from 'primevue/select';
import AccountIcon from './AccountIcon.vue';
import type { Account } from '../../composables/useReferenceData';

// Account dropdown that shows each account's icon next to its name.
// Other Select props (id, invalid, placeholder…) pass straight through.
defineOptions({ inheritAttrs: false });

const model = defineModel<string | null | undefined>();
const props = defineProps<{ accounts: Account[] }>();

const selected = computed(() => props.accounts.find((a) => a._id === model.value) ?? null);
</script>
