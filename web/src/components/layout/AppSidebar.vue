<template>
  <aside
    class="fixed inset-y-0 left-0 z-30 hidden w-[var(--fc-rail-width)] flex-col border-r border-line bg-card md:flex lg:w-[var(--fc-sidebar-width)]"
    :aria-label="$t('navbar.brand')"
  >
    <router-link
      to="/"
      class="flex h-16 shrink-0 items-center gap-2.5 px-5 no-underline text-color max-lg:justify-center max-lg:px-0"
    >
      <AppLogo :size="30" />
      <span class="hidden text-[15px] font-semibold tracking-tight lg:inline">{{ $t('navbar.brand') }}</span>
    </router-link>

    <nav class="flex-1 overflow-y-auto px-3 pb-4">
      <template v-for="group in groups" :key="group.key">
        <template v-if="group.labelKey">
          <p
            class="hidden px-3 pb-1.5 pt-5 text-[11px] font-semibold uppercase tracking-wider text-muted-color lg:block"
          >
            {{ $t(group.labelKey) }}
          </p>
          <div class="mx-3 my-3 border-t border-line lg:hidden" />
        </template>
        <ul class="m-0 flex list-none flex-col gap-0.5 p-0" :class="{ 'pt-2': group.key === 'money' }">
          <li v-for="item in group.items" :key="item.key">
            <router-link v-slot="{ href, navigate, isExactActive }" :to="item.to" custom>
              <a
                :href="href"
                :aria-current="isExactActive ? 'page' : undefined"
                v-tooltip.right="{ value: $t(item.labelKey), disabled: isWide }"
                :class="[
                  'group flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium no-underline transition-colors max-lg:justify-center max-lg:px-0',
                  isExactActive
                    ? 'bg-highlight text-primary'
                    : 'text-muted-color hover:bg-emphasis hover:text-color',
                ]"
                @click="navigate"
              >
                <i :class="[item.icon, 'text-[15px]']" aria-hidden="true" />
                <span class="hidden lg:inline">{{ $t(item.labelKey) }}</span>
              </a>
            </router-link>
          </li>
        </ul>
      </template>
    </nav>

    <div class="shrink-0 border-t border-line p-3">
      <UserMenu />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { NAV_ITEMS } from './navItems';
import AppLogo from './AppLogo.vue';
import UserMenu from './UserMenu.vue';
import { useIsMobile } from '../../composables/useIsMobile';

// "Mobile" here means narrower than the full sidebar: below 1024px it shrinks to an icon rail.
const { isMobile: isRail } = useIsMobile('(max-width: 1023.98px)');
const isWide = computed(() => !isRail.value);

const groups = computed(() => [
  { key: 'money', labelKey: '', items: NAV_ITEMS.filter((i) => i.group === 'money') },
  { key: 'manage', labelKey: 'ui.nav.manage', items: NAV_ITEMS.filter((i) => i.group === 'manage') },
]);
</script>
