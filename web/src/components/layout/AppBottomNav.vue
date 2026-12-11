<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    :aria-label="$t('navbar.brand')"
  >
    <ul class="m-0 grid h-[var(--fc-bottom-nav-height)] list-none grid-cols-5 p-0">
      <li v-for="item in tabs" :key="item.key">
        <router-link v-slot="{ href, navigate, isExactActive }" :to="item.to" custom>
          <a
            :href="href"
            :aria-current="isExactActive ? 'page' : undefined"
            :class="tabClass(isExactActive)"
            @click="navigate"
          >
            <span :class="pillClass(isExactActive)">
              <i :class="[item.icon, 'text-[17px]']" aria-hidden="true" />
            </span>
            <span class="max-w-full truncate px-1">{{ $t(item.shortLabelKey ?? item.labelKey) }}</span>
          </a>
        </router-link>
      </li>
      <li>
        <button
          type="button"
          :class="[tabClass(moreActive || sheetVisible), 'w-full cursor-pointer border-0 bg-transparent']"
          :aria-expanded="sheetVisible"
          @click="sheetVisible = true"
        >
          <span :class="pillClass(moreActive || sheetVisible)">
            <i class="pi pi-ellipsis-h text-[17px]" aria-hidden="true" />
          </span>
          <span>{{ $t('ui.nav.more') }}</span>
        </button>
      </li>
    </ul>
  </nav>

  <Drawer
    v-model:visible="sheetVisible"
    position="bottom"
    :show-close-icon="false"
    :block-scroll="true"
    class="fc-sheet"
    :pt="{ root: { style: 'height: auto' } }"
  >
    <template #container="{ closeCallback }">
      <div class="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
        <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-300 dark:bg-surface-600" aria-hidden="true" />
        <div class="mb-3 flex items-center gap-3 px-2">
          <UserAvatar :name="session.name || session.email" :photo="session.photo" size="lg" />
          <div class="min-w-0">
            <p class="m-0 truncate text-[15px] font-semibold">{{ session.name }}</p>
            <p class="m-0 truncate text-sm text-muted-color">{{ session.email }}</p>
          </div>
        </div>

        <ul class="m-0 list-none rounded-xl border border-line p-1">
          <li v-for="item in moreItems" :key="item.key">
            <router-link
              :to="item.to"
              class="flex h-12 items-center gap-3 rounded-lg px-3 text-[15px] font-medium no-underline text-color active:bg-emphasis"
              active-class="!text-primary"
              exact-active-class="bg-highlight"
              @click="closeCallback()"
            >
              <i :class="[item.icon, 'w-5 text-center text-base text-muted-color']" aria-hidden="true" />
              {{ $t(item.labelKey) }}
              <i class="pi pi-chevron-right ml-auto text-xs text-muted-color" aria-hidden="true" />
            </router-link>
          </li>
        </ul>

        <ul class="m-0 mt-3 list-none rounded-xl border border-line p-1">
          <li>
            <button type="button" :class="sheetButtonClass" @click="closeCallback(); openSettings()">
              <i class="pi pi-cog w-5 text-center text-base text-muted-color" aria-hidden="true" />
              {{ $t('navbar.settings') }}
            </button>
          </li>
          <li>
            <button type="button" :class="sheetButtonClass" @click="closeCallback(); signOut(false)">
              <i class="pi pi-sign-out w-5 text-center text-base text-muted-color" aria-hidden="true" />
              {{ $t('navbar.logoff.currentSession') }}
            </button>
          </li>
          <li>
            <button type="button" :class="[sheetButtonClass, 'text-negative']" @click="closeCallback(); signOut(true)">
              <i class="pi pi-sign-out w-5 text-center text-base" aria-hidden="true" />
              {{ $t('navbar.logoff.allSessions') }}
            </button>
          </li>
        </ul>
      </div>
    </template>
  </Drawer>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import Drawer from 'primevue/drawer';
import { NAV_ITEMS } from './navItems';
import UserAvatar from './UserAvatar.vue';
import { getSession } from '../../lib/session';
import { useAppChrome } from '../../composables/useAppChrome';

const route = useRoute();
const { openSettings, signOut } = useAppChrome();
const session = getSession();

const sheetVisible = ref(false);

const tabs = NAV_ITEMS.filter((i) => i.tab);
const moreItems = NAV_ITEMS.filter((i) => !i.tab);
const moreActive = computed(() => moreItems.some((i) => i.to === route.path));

const sheetButtonClass =
  'flex h-12 w-full cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent px-3 text-left text-[15px] font-medium text-color active:bg-emphasis';

function tabClass(active: boolean): string {
  return [
    'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium no-underline transition-colors',
    active ? 'text-primary' : 'text-muted-color',
  ].join(' ');
}

function pillClass(active: boolean): string {
  return [
    'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
    active ? 'bg-highlight' : '',
  ].join(' ');
}
</script>

<style>
.fc-sheet.p-drawer {
  border-top-left-radius: 20px;
  border-top-right-radius: 20px;
  border: 0;
  background: var(--fc-card-bg);
}
</style>
