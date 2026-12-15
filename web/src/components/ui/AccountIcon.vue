<template>
  <span
    v-tooltip.top="tooltip ? account?.name : undefined"
    role="img"
    :aria-label="account?.name"
    :class="[
      'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold leading-none',
      'inset-ring inset-ring-black/10 dark:inset-ring-white/15',
      ring && 'ring-2 ring-card',
    ]"
    :style="style"
  >
    <component :is="icon" v-if="icon" class="h-[56%] w-[56%]" aria-hidden="true" />
    <span v-else aria-hidden="true">{{ initials }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  ACCOUNT_ICON_SIZES,
  accountColor,
  accountIconComponent,
  accountInitials,
  readableTextOn,
  type AccountIconSize,
  type AccountLook,
} from '../../lib/accountIcons';

// Round badge for an account: its chosen icon (or initials) on its colour.
const props = withDefaults(
  defineProps<{
    account: AccountLook | null | undefined;
    size?: AccountIconSize;
    tooltip?: boolean;
    /** Outline in the card colour, so overlapping icons stay apart. */
    ring?: boolean;
  }>(),
  { size: 'sm', tooltip: true, ring: false },
);

const icon = computed(() => accountIconComponent(props.account?.icon));
const initials = computed(() => accountInitials(props.account?.name) || '?');

const style = computed(() => {
  const size = ACCOUNT_ICON_SIZES[props.size];
  const background = accountColor(props.account ?? {});
  return {
    width: size,
    height: size,
    fontSize: `calc(${size} * 0.4)`,
    background,
    color: readableTextOn(background),
  };
});
</script>
