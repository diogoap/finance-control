<template>
  <template v-if="route.matched.length > 0">
    <RouterView v-if="isPublic" />
    <AppShell v-else>
      <RouterView v-slot="{ Component, route: viewRoute }">
        <Transition name="fc-page" mode="out-in">
          <component :is="Component" :key="viewRoute.path" />
        </Transition>
      </RouterView>
    </AppShell>
  </template>
  <Toast :position="isMobile ? 'top-center' : 'top-right'" />
  <ConfirmDialog />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import Toast from 'primevue/toast';
import ConfirmDialog from 'primevue/confirmdialog';
import AppShell from './components/layout/AppShell.vue';
import { useIsMobile } from './composables/useIsMobile';
import { htmlLang } from './i18n';

const route = useRoute();
const { isMobile } = useIsMobile();

// Login / logoff render on their own, without the sidebar and bottom bar.
const isPublic = computed(() => route.meta.public === true);

onMounted(() => {
  document.documentElement.lang = htmlLang();
});
</script>

<style>
.fc-page-enter-active,
.fc-page-leave-active {
  transition:
    opacity 140ms ease,
    transform 140ms ease;
}
.fc-page-enter-from {
  opacity: 0;
  transform: translateY(4px);
}
.fc-page-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .fc-page-enter-active,
  .fc-page-leave-active {
    transition: none;
  }
}
</style>
