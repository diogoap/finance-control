<template>
  <span class="inline-flex items-center align-middle">
    <AccountIcon
      v-for="(account, i) in shown"
      :key="account._id ?? i"
      :account="account"
      :size="size"
      :ring="accounts.length > 1"
      :class="i > 0 && '-ml-1'"
    />
    <span
      v-if="hidden.length"
      v-tooltip.top="hiddenNames"
      role="img"
      :aria-label="hiddenNames"
      class="-ml-1 inline-flex shrink-0 items-center justify-center rounded-full bg-surface-200 font-semibold leading-none text-muted-color ring-2 ring-card dark:bg-surface-700"
      :style="{ width: sizeValue, height: sizeValue, fontSize: `calc(${sizeValue} * 0.4)` }"
    >
      +{{ hidden.length }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AccountIcon from './AccountIcon.vue';
import { ACCOUNT_ICON_SIZES, type AccountIconSize, type AccountLook } from '../../lib/accountIcons';

// Overlapping account icons for entries split across several accounts.
const props = withDefaults(
  defineProps<{ accounts: AccountLook[]; size?: AccountIconSize; max?: number }>(),
  { size: 'sm', max: 3 },
);

// With one extra account, showing it beats a "+1" chip of the same width.
const shown = computed(() =>
  props.accounts.length <= props.max ? props.accounts : props.accounts.slice(0, props.max - 1),
);
const hidden = computed(() => props.accounts.slice(shown.value.length));
const hiddenNames = computed(() => hidden.value.map((a) => a.name).join(', '));
const sizeValue = computed(() => ACCOUNT_ICON_SIZES[props.size]);
</script>
