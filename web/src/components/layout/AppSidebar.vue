<template>
  <aside
    class="fixed inset-y-0 left-0 z-30 hidden w-[var(--fc-rail-width)] flex-col border-r border-line bg-card transition-[width] duration-200 ease-out md:flex lg:w-[var(--fc-sidebar-width)]"
    :aria-label="$t('navbar.brand')"
  >
    <router-link
      to="/"
      :class="[
        'flex h-16 shrink-0 items-center gap-2.5 no-underline text-color',
        expanded ? 'px-5' : 'justify-center px-0',
      ]"
    >
      <AppLogo :size="30" />
      <span v-if="expanded" class="whitespace-nowrap text-[15px] font-semibold tracking-tight">
        {{ $t('navbar.brand') }}
      </span>
    </router-link>

    <nav class="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4">
      <template v-for="group in groups" :key="group.key">
        <template v-if="group.labelKey">
          <p
            v-if="expanded"
            class="m-0 whitespace-nowrap px-3 pb-1.5 pt-5 text-[11px] font-semibold uppercase tracking-wider text-muted-color"
          >
            {{ $t(group.labelKey) }}
          </p>
          <div v-else class="mx-3 my-3 border-t border-line" />
        </template>
        <ul class="m-0 flex list-none flex-col gap-0.5 p-0" :class="{ 'pt-2': group.key === 'money' }">
          <li v-for="item in group.items" :key="item.key">
            <router-link v-slot="{ href, navigate, isExactActive }" :to="item.to" custom>
              <a
                :href="href"
                :aria-current="isExactActive ? 'page' : undefined"
                :aria-label="expanded ? undefined : $t(item.labelKey)"
                v-tooltip.right="{ value: $t(item.labelKey), disabled: expanded }"
                :class="[
                  'flex h-10 items-center gap-3 rounded-lg text-sm font-medium no-underline transition-colors',
                  expanded ? 'px-3' : 'justify-center px-0',
                  isExactActive ? 'bg-highlight text-primary' : 'text-muted-color hover:bg-emphasis hover:text-color',
                ]"
                @click="navigate"
              >
                <i :class="[item.icon, 'text-[15px]']" aria-hidden="true" />
                <span v-if="expanded" class="whitespace-nowrap">{{ $t(item.labelKey) }}</span>
              </a>
            </router-link>
          </li>
        </ul>
      </template>
    </nav>

    <!-- Desktop only: below 1024px the sidebar is always the icon rail -->
    <div v-if="isWide" class="shrink-0 px-3 pb-2">
      <button
        type="button"
        :class="[
          'flex h-9 w-full cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent text-[13px] font-medium text-muted-color transition-colors hover:bg-emphasis hover:text-color',
          expanded ? 'px-3' : 'justify-center px-0',
        ]"
        :aria-expanded="expanded"
        :aria-label="expanded ? $t('ui.nav.collapse') : $t('ui.nav.expand')"
        v-tooltip.right="{ value: $t('ui.nav.expand'), disabled: expanded }"
        @click="toggleSidebar"
      >
        <i :class="[expanded ? 'pi pi-angle-double-left' : 'pi pi-angle-double-right', 'text-[13px]']" aria-hidden="true" />
        <span v-if="expanded" class="whitespace-nowrap">{{ $t('ui.nav.collapse') }}</span>
      </button>
    </div>

    <div class="shrink-0 border-t border-line p-3">
      <UserMenu :compact="!expanded" />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { NAV_ITEMS } from './navItems';
import AppLogo from './AppLogo.vue';
import UserMenu from './UserMenu.vue';
import { useIsMobile } from '../../composables/useIsMobile';
import { sidebarCollapsed, toggleSidebar } from '../../composables/useSidebar';

// Below 1024px the sidebar is always an icon rail; at desktop width the user
// can collapse it to the rail too (remembered per browser).
const { isMobile: isRail } = useIsMobile('(max-width: 1023.98px)');
const isWide = computed(() => !isRail.value);
const expanded = computed(() => isWide.value && !sidebarCollapsed.value);

const groups = computed(() => [
  { key: 'money', labelKey: '', items: NAV_ITEMS.filter((i) => i.group === 'money') },
  { key: 'manage', labelKey: 'ui.nav.manage', items: NAV_ITEMS.filter((i) => i.group === 'manage') },
]);
</script>
