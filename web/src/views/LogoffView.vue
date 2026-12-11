<template>
  <div class="flex min-h-dvh flex-col items-center justify-center gap-5 px-6">
    <AppLogo :size="44" />
    <div class="flex items-center gap-3 text-sm text-muted-color">
      <ProgressSpinner style="width: 1.25rem; height: 1.25rem" stroke-width="5" />
      {{ $t('ui.logoff.signingOut') }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute } from 'vue-router';
import ProgressSpinner from 'primevue/progressspinner';
import AppLogo from '../components/layout/AppLogo.vue';
import { logoff, clearSession } from '../composables/useAuth';

const route = useRoute();

onMounted(async () => {
  const allSessions = route.query.all === 'true';
  try {
    await logoff(allSessions);
  } catch {
    // best-effort: clear session locally even if the server call fails
  }
  clearSession();
  // Full navigation so the app shell (sidebar / bottom bar user menu, which
  // reads the session once at setup) reflects the cleared session.
  window.location.assign('/login');
});
</script>
