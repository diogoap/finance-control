<template>
  <button
    type="button"
    :class="[
      'flex w-full cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent p-2 text-left text-color transition-colors hover:bg-emphasis',
      { 'justify-center': compact },
    ]"
    aria-haspopup="menu"
    :aria-label="$t('ui.nav.account')"
    @click="toggle"
  >
    <UserAvatar :name="session.name || session.email" :photo="session.photo" />
    <span v-if="!compact" class="block min-w-0 flex-1">
      <span class="block truncate text-sm font-semibold">{{ session.name }}</span>
      <span class="block truncate text-xs text-muted-color">{{ session.email }}</span>
    </span>
    <i v-if="!compact" class="pi pi-ellipsis-v text-xs text-muted-color" aria-hidden="true" />
  </button>
  <Menu ref="menu" :model="items" popup />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Menu from 'primevue/menu';
import type { MenuItem } from 'primevue/menuitem';
import { getSession } from '../../lib/session';
import { useAppChrome } from '../../composables/useAppChrome';
import UserAvatar from './UserAvatar.vue';

// compact: avatar only (sidebar collapsed to the icon rail)
defineProps<{ compact?: boolean }>();

const { t } = useI18n();
const { openSettings, signOut } = useAppChrome();

// Captured once at setup; LogoffView does a full page reload so this resets.
const session = getSession();

const menu = ref();
const items = computed<MenuItem[]>(() => [
  { label: t('navbar.settings'), icon: 'pi pi-cog', command: openSettings },
  { separator: true },
  { label: t('navbar.logoff.currentSession'), icon: 'pi pi-sign-out', command: () => signOut(false) },
  { label: t('navbar.logoff.allSessions'), icon: 'pi pi-sign-out', command: () => signOut(true) },
]);

function toggle(event: Event) {
  menu.value?.toggle(event);
}
</script>
