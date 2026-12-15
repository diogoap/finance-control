<template>
  <span
    v-tooltip.top="tooltip ? account?.name : undefined"
    role="img"
    :aria-label="account?.name"
    :class="[
      'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold leading-none',
      'inset-ring inset-ring-black/10 dark:inset-ring-white/15',
      ring && 'ring-2 ring-card',
    ]"
    :style="style"
  >
    <template v-if="imageUrl">
      <img :src="imageUrl" alt="" class="absolute inset-0 h-full w-full object-cover" @error="failedUrl = imageUrl" />
      <!-- The image covers the inset ring, so redraw it on top -->
      <span class="absolute inset-0 rounded-full inset-ring inset-ring-black/10 dark:inset-ring-white/15" aria-hidden="true" />
    </template>
    <component :is="icon" v-else-if="icon" class="h-[56%] w-[56%]" aria-hidden="true" />
    <span v-else aria-hidden="true">{{ initials }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  ACCOUNT_ICON_SIZES,
  accountColor,
  accountIconComponent,
  accountInitials,
  readableTextOn,
  type AccountIconSize,
  type AccountLook,
} from '../../lib/accountIcons';
import { loadAccountImage, peekAccountImage } from '../../lib/accountImages';

// Round badge for an account: its uploaded image, else its chosen icon (or initials), on its colour.
const props = withDefaults(
  defineProps<{
    account: AccountLook | null | undefined;
    size?: AccountIconSize;
    tooltip?: boolean;
    /** Outline in the card colour, so overlapping icons stay apart. */
    ring?: boolean;
    /**
     * Overrides the account's uploaded image (the form's unsaved preview).
     * A URL shows that image, null shows none, and leaving it out uses the account's own.
     */
    imageSrc?: string | null;
  }>(),
  { size: 'sm', tooltip: true, ring: false, imageSrc: undefined },
);

const icon = computed(() => accountIconComponent(props.account?.icon));
const initials = computed(() => accountInitials(props.account?.name) || '?');

const loadedUrl = ref<string | null>(null);
const failedUrl = ref<string | null>(null);

watch(
  () => [props.account?._id, props.account?.imageVersion, props.imageSrc !== undefined] as const,
  async ([id, version, overridden]) => {
    loadedUrl.value = null;
    if (overridden || !id || !version) return;
    loadedUrl.value = peekAccountImage(id, version) ?? null;
    if (loadedUrl.value) return;
    try {
      const url = await loadAccountImage(id, version);
      if (props.account?._id === id && props.account?.imageVersion === version) loadedUrl.value = url;
    } catch {
      // Keep showing the icon or initials.
    }
  },
  { immediate: true },
);

const imageUrl = computed(() => {
  const url = props.imageSrc !== undefined ? props.imageSrc : loadedUrl.value;
  return url && url !== failedUrl.value ? url : null;
});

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
