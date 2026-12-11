<template>
  <div class="min-h-dvh">
    <AppSidebar />
    <main class="min-w-0 transition-[padding] duration-200 ease-out md:pl-[var(--fc-rail-width)] lg:pl-[var(--fc-sidebar-width)]">
      <div
        class="mx-auto w-full max-w-[1320px] px-4 pb-[calc(var(--fc-bottom-nav-height)+2.5rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-6 md:px-8 md:pb-12 md:pt-8"
      >
        <slot />
      </div>
    </main>
    <AppBottomNav />
    <SettingsDialog :visible="settingsVisible" @close="closeSettings" />
  </div>
</template>

<script setup lang="ts">
import AppSidebar from './AppSidebar.vue';
import AppBottomNav from './AppBottomNav.vue';
import SettingsDialog from '../SettingsDialog.vue';
import { useAppChrome } from '../../composables/useAppChrome';

const { settingsVisible, closeSettings } = useAppChrome();
</script>
